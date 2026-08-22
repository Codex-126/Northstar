import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const { id } = await params;
  const { data: resource, error } = await supabase.from('resources').select('storage_path').eq('id', id).eq('user_id', user.id).single();
  if (error) return NextResponse.json({ error: 'Resource not found' }, { status: 404 });
  const { data, error: urlError } = await supabase.storage.from('northstar-files').createSignedUrl(resource.storage_path, 60);
  return urlError ? NextResponse.json({ error: urlError.message }, { status: 500 }) : NextResponse.json({ url: data.signedUrl });
}
