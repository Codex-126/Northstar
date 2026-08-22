import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const allowed = new Set(['not_started', 'in_progress', 'submitted', 'graded', 'canceled']);
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const { id } = await params;
  const { data: assignment, error } = await supabase.from('assignments').select('id,name,type,due_at,estimated_minutes,status,completion_percentage,courses(id,code,color)').eq('id', id).eq('user_id', user.id).single();
  if (error) return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
  const course = Array.isArray(assignment.courses) ? assignment.courses[0] : assignment.courses;
  const { data: resources } = await supabase.from('resources').select('id,filename,content_type,size_bytes,assignment_id').eq('user_id', user.id).or(`assignment_id.eq.${id},and(course_id.eq.${course?.id},assignment_id.is.null)`).order('created_at', { ascending: false });
  const { data: subtasks } = await supabase.from('subtasks').select('id,title,weight,completed_at').eq('assignment_id', id).eq('user_id', user.id).order('position');
  const { data: logs } = await supabase.from('assignment_work_logs').select('id,note,minutes,created_at').eq('assignment_id', id).order('created_at', { ascending: false });
  return NextResponse.json({ assignment: { ...assignment, dueAt: assignment.due_at, estimatedMinutes: assignment.estimated_minutes, courseCode: course?.code ?? 'Course', courseColor: course?.color ?? '#1d5c4c', resources: resources ?? [], subtasks: subtasks ?? [], logs: logs ?? [] } });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const { id } = await params; const { note, completion } = await request.json() as { note?: string; completion?: number };
  if (!note?.trim() || !Number.isFinite(completion) || completion! < 1) return NextResponse.json({ error: 'Add what you completed and its percentage.' }, { status: 400 });
  const { data: assignment, error } = await supabase.from('assignments').select('estimated_minutes,completion_percentage').eq('id', id).eq('user_id', user.id).single();
  if (error) return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
  const percentage = Math.min(100, Math.round(assignment.completion_percentage + completion!));
  const { error: logError } = await supabase.from('assignment_work_logs').insert({ assignment_id: id, user_id: user.id, note: note.trim(), minutes: null });
  if (logError) return NextResponse.json({ error: logError.message }, { status: 500 });
  const { error: updateError } = await supabase.from('assignments').update({ completion_percentage: percentage, status: percentage >= 100 ? 'submitted' : 'in_progress' }).eq('id', id).eq('user_id', user.id);
  return updateError ? NextResponse.json({ error: updateError.message }, { status: 500 }) : NextResponse.json({ completion: percentage });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const { id } = await params; const { error } = await supabase.from('assignments').delete().eq('id', id).eq('user_id', user.id);
  return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const { id } = await params;
  const { status, completionPercentage } = await request.json() as { status?: string; completionPercentage?: number };
  if (status && !allowed.has(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  if (!status && !Number.isFinite(completionPercentage)) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  const update: { status?: string; completion_percentage?: number } = {};
  if (status) update.status = status;
  if (Number.isFinite(completionPercentage)) update.completion_percentage = Math.min(100, Math.max(0, Math.round(completionPercentage!)));
  const { error } = await supabase.from('assignments').update(update).eq('id', id).eq('user_id', user.id);
  return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true });
}
