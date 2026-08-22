# Northstar

Northstar is a personal student direction board built with Next.js and Supabase.

## First deployment

1. In Supabase, open **SQL Editor**, create a new query, paste the full contents of `supabase/migrations/0001_northstar.sql`, and run it.
2. In **Storage**, create a private bucket named `syllabi`. Do not make it public.
3. In **Authentication → URL Configuration**, set the Site URL to your Vercel deployment URL and add `http://localhost:3000/**` plus `https://YOUR-VERCEL-DOMAIN/**` to Redirect URLs.
4. In **Authentication → Providers → Google**, enable Google and add the client ID and client secret from Google Cloud.
5. In Vercel, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for Production, Preview, and Development.
6. Deploy from Vercel. The first visit uses Google sign-in; the Calendar connection remains deliberately disabled until the secure token-sync route is added.

## Security boundary

The migration enables Row Level Security for every user-owned table. The browser only receives the Supabase publishable key. Never add a Supabase service-role key, Google client secret, or Google refresh token to `NEXT_PUBLIC_*` variables.

## Next phase

Build the Google Calendar connection as a server-side feature: exchange OAuth codes, encrypt provider refresh tokens, perform incremental sync, detect recurring classes, and show a review step before creating any study blocks.
