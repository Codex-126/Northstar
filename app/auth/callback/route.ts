import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const connectCalendar = url.searchParams.get('calendar') === 'connect';
  let destination = '/';
  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) destination = '/?calendar=error';
    if (connectCalendar && data.session?.provider_token && data.session.user) {
      try {
        const now = new Date();
        const until = new Date(now);
        until.setDate(until.getDate() + 42);
        const calendar = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=100&timeMin=${encodeURIComponent(now.toISOString())}&timeMax=${encodeURIComponent(until.toISOString())}`, {
          headers: { Authorization: `Bearer ${data.session.provider_token}` },
          cache: 'no-store',
        });
        if (!calendar.ok) throw new Error('Google Calendar request failed');
        const payload = await calendar.json() as { items?: Array<{ id?: string; iCalUID?: string; recurringEventId?: string; etag?: string; status?: string; summary?: string; start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string } }> };
        const events = (payload.items ?? []).filter(event => event.id).map(event => ({
          user_id: data.session!.user.id,
          google_calendar_id: 'primary',
          google_event_id: event.id!,
          recurring_event_id: event.recurringEventId ?? event.iCalUID ?? null,
          event_title: event.summary ?? 'Untitled event',
          etag: event.etag ?? null,
          status: event.status ?? 'confirmed',
          starts_at: event.start?.dateTime ?? event.start?.date ?? null,
          ends_at: event.end?.dateTime ?? event.end?.date ?? null,
          last_seen_at: new Date().toISOString(),
        }));
        if (events.length) {
          const { error: writeError } = await supabase.from('calendar_event_refs').upsert(events, { onConflict: 'user_id,google_calendar_id,google_event_id' });
          if (writeError) throw writeError;
        }
        destination = `/?calendar=connected&events=${events.length}`;
      } catch {
        destination = '/?calendar=error';
      }
    }
  }
  return NextResponse.redirect(new URL(destination, url.origin));
}
