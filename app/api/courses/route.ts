import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ courses: [] });
  const { data, error } = await supabase.from('courses').select('id,code,name,color').eq('user_id', user.id).order('code');
  return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ courses: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const body = await request.json() as { code?: string; name?: string; color?: string };
  if (!body.code?.trim() || !body.name?.trim()) return NextResponse.json({ error: 'Course code and name are required' }, { status: 400 });
  let { data: semester } = await supabase.from('semesters').select('id').eq('user_id', user.id).eq('is_active', true).maybeSingle();
  if (!semester) {
    const year = new Date().getFullYear();
    const { data, error } = await supabase.from('semesters').insert({ user_id: user.id, name: 'Current semester', starts_on: `${year}-01-01`, ends_on: `${year}-12-31`, is_active: true }).select('id').single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    semester = data;
  }
  const { data, error } = await supabase.from('courses').insert({ user_id: user.id, semester_id: semester.id, code: body.code.trim().toUpperCase(), name: body.name.trim(), color: body.color || '#1d5c4c' }).select('id,code,name,color').single();
  return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ course: data }, { status: 201 });
}
