import { createClient } from "@supabase/supabase-js";

/** Browser client for the PUBLIC forms, deliberately session-less.
 *
 *  The cookie-aware `createBrowserClient` picks up an admin's Supabase session
 *  when one is signed in on the same domain, which sends the request as role
 *  `authenticated` — and the public insert/upload policies are granted `to
 *  anon`, so the write is refused with "new row violates row-level security
 *  policy". Visitors are anonymous by definition here, so pin the role. */
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
}
