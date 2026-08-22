import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new NextResponse('Sign in required', { status: 401 });
  const { id } = await params;
  const { data: resource, error } = await supabase.from('resources').select('storage_path,filename,content_type').eq('id', id).eq('user_id', user.id).single();
  if (error) return new NextResponse('Resource not found', { status: 404 });
  const { data: file, error: downloadError } = await supabase.storage.from('northstar-files').download(resource.storage_path);
  if (downloadError) return new NextResponse('File could not be opened', { status: 500 });
  const filename = resource.filename.replace(/[\r\n"]/g, '_');
  return new NextResponse(await file.arrayBuffer(), { headers: { 'Content-Type': resource.content_type, 'Content-Disposition': `inline; filename="${filename}"`, 'Cache-Control': 'private, max-age=300' } });
}
