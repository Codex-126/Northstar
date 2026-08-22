import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data, error } = await supabase.from('calendar_event_refs')
    .select('google_event_id,event_title,starts_at,ends_at,status')
    .eq('user_id', user.id).neq('status', 'cancelled').gte('ends_at', new Date().toISOString())
    .order('starts_at').limit(12);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ events: data ?? [] });
}
