import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

async function ensureStarterData() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null };
  await supabase.from('profiles').upsert({ id: user.id, display_name: user.user_metadata.full_name ?? user.email?.split('@')[0] });
  return { supabase, user };
}

export async function GET() {
  const { supabase, user } = await ensureStarterData();
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const { data, error } = await supabase.from('assignments').select('id,name,type,due_at,estimated_minutes,status,priority,completion_percentage,courses(code,color)').order('due_at');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const assignments = (data ?? []).map((a) => { const course = Array.isArray(a.courses) ? a.courses[0] : a.courses; return { ...a, dueAt: a.due_at, estimatedMinutes: a.estimated_minutes, courseCode: course?.code ?? 'Course', courseColor: course?.color ?? '#1d5c4c' }; });
  return NextResponse.json({ assignments });
}

export async function POST(request: Request) {
  const { supabase, user } = await ensureStarterData();
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const body = await request.json() as { name?: string; courseId?: string; type?: string; dueAt?: string; estimatedMinutes?: number };
  if (!body.name || !body.courseId || !body.type || !body.dueAt || !Number.isFinite(body.estimatedMinutes)) return NextResponse.json({ error: 'Invalid assignment' }, { status: 400 });
  const { data, error } = await supabase.from('assignments').insert({ user_id: user.id, course_id: body.courseId, name: body.name.trim(), type: body.type, due_at: body.dueAt, estimated_minutes: Math.max(5, Math.round(body.estimatedMinutes!)) }).select('id,name,type,due_at,estimated_minutes,status,priority,completion_percentage,courses(code,color)').single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const course = Array.isArray(data.courses) ? data.courses[0] : data.courses;
  const templates: Record<string, string[]> = { Paper:['Choose angle and sources','Create outline','Write first draft','Revise and submit'], Exam:['Gather study material','Review core concepts','Practice problems','Final review'], Reading:['Read and annotate','Write notes or response'], Project:['Define deliverables','Build first version','Review and submit'] };
  const tasks = templates[body.type] ?? ['Define the next step','Complete the work','Review and submit'];
  await supabase.from('subtasks').insert(tasks.map((title, position) => ({ assignment_id:data.id, user_id:user.id, title, position, estimated_minutes:Math.max(5,Math.round((body.estimatedMinutes ?? 60)/tasks.length)), weight:position === tasks.length-1 ? 2 : 1 })));
  return NextResponse.json({ assignment: { ...data, dueAt: data.due_at, estimatedMinutes: data.estimated_minutes, courseCode: course?.code ?? 'Course', courseColor: course?.color ?? '#1d5c4c' } }, { status: 201 });
}
