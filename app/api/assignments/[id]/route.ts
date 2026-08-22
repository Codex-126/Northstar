import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const allowed = new Set(['not_started', 'in_progress', 'submitted', 'graded', 'canceled']);
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const { id } = await params;
  const { status } = await request.json() as { status?: string };
  if (!status || !allowed.has(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  const { error } = await supabase.from('assignments').update({ status }).eq('id', id).eq('user_id', user.id);
  return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true });
}
