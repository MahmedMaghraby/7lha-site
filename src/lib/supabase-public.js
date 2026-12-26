// The public half of the Supabase connection: the project URL and the anon key.
//
// Both are public by design — the anon key is shipped to every browser that uses
// the site, and it is protected by row-level security, not by secrecy. It is
// written here rather than read from build env because the Cloudflare build has
// no PUBLIC_SUPABASE_* variables set, and a page that silently does nothing is
// worse than a key that is already visible in devtools.
//
// What the anon role may do: insert an attempt, read the published content, and
// call centre_stats(token), which returns one centre's numbers for the token it
// is given. It may not read attempts, referral codes, or another centre's row.
export const SUPABASE_URL = 'https://ylsxufyurxyfojgwywbg.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlsc3h1Znl1cnh5Zm9qZ3d5d2JnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyMDM5NTksImV4cCI6MjExMzc3OTk1OX0.tPqv3C4A2rwX0SSIDOURtAlfeXHLMFMJFzmIpkilviQ';
