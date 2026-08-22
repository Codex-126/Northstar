import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ courses: [] });
  const { data, error } = await supabase.from('courses').select('id,code,name,color').eq('user_id', user.id).order('code');
  return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ courses: data ?? [] });
}
