import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const bucket = 'northstar-files';
const maxBytes = 20 * 1024 * 1024;

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const { data, error } = await supabase.from('resources').select('id,filename,content_type,size_bytes,created_at,courses(code),assignments(name)').eq('user_id', user.id).order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ resources: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const form = await request.formData();
  const file = form.get('file');
  const courseId = String(form.get('courseId') || '') || null;
  const assignmentId = String(form.get('assignmentId') || '') || null;
  if (!(file instanceof File) || !file.size) return NextResponse.json({ error: 'Choose a file to upload' }, { status: 400 });
  if (file.size > maxBytes) return NextResponse.json({ error: 'Files must be 20 MB or smaller' }, { status: 400 });
  const cleanName = file.name.replace(/[^a-zA-Z0-9._ -]/g, '_');
  const path = `${user.id}/${crypto.randomUUID()}-${cleanName}`;
  const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
  if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 500 });
  const { data, error } = await supabase.from('resources').insert({ user_id: user.id, course_id: courseId, assignment_id: assignmentId, storage_path: path, filename: file.name, content_type: file.type || 'application/octet-stream', size_bytes: file.size }).select('id,filename,content_type,size_bytes,created_at,courses(code),assignments(name)').single();
  if (error) { await supabase.storage.from(bucket).remove([path]); return NextResponse.json({ error: error.message }, { status: 500 }); }
  return NextResponse.json({ resource: data }, { status: 201 });
}
