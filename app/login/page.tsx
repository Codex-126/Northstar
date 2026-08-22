'use client';
import { createClient } from '@/lib/supabase/client';

export default function Login() {
  async function signIn() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/auth/callback`, scopes: 'https://www.googleapis.com/auth/calendar.readonly', queryParams: { access_type: 'offline', prompt: 'consent' } } });
  }
  return <main className="login"><section><span className="login-mark">N</span><p>WELCOME TO NORTHSTAR</p><h1>Your semester, pointed in the right direction.</h1><button onClick={signIn}>Continue with Google</button><small>Northstar requests calendar access only after you choose to connect it.</small></section></main>;
}
