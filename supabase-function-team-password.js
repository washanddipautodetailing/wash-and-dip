// Supabase Edge Function, deployed as "swift-responder": lets an admin set the password of someone on the team list.
// Install: Supabase → Edge Functions → Deploy a new function → Via Editor → paste this and deploy. team.js must call it by its deployed name.
// If signed-in admins get a 401 from Supabase itself, turn "Verify JWT with legacy secret" off: the code below checks every caller anyway.
// The secret key is provided by Supabase inside the function. It never reaches the browser.
import { createClient } from 'npm:@supabase/supabase-js@2';

const env = name => Deno.env.get(name);
const key = (dictionary, legacy) => JSON.parse(env(dictionary) || '{}').default ?? env(legacy);
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    // Who is asking? Everything here runs with the caller's own rights.
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '');
    const options = { auth: { persistSession: false, autoRefreshToken: false } };
    const caller = createClient(env('SUPABASE_URL'), key('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'), { ...options, global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: me } = await caller.auth.getUser(token);
    if (!me?.user) return reply(401, { error: 'Please sign in again.' });
    const { data: role } = await caller.rpc('my_role');
    if (role !== 'admin') return reply(403, { error: 'Only admins can set passwords.' });

    const body = await req.json().catch(() => ({}));
    const email = String(body.email ?? '').trim().toLowerCase(), password = String(body.password ?? '');
    if (password.length < 8 || password.length > 72) return reply(400, { error: 'The password must be 8 to 72 characters.' });
    if (email === me.user.email?.toLowerCase()) return reply(400, { error: 'Use "Forgot password?" on the sign-in page to change your own password.' });
    // Only people on the team list: an admin can't take over a customer's account by accident.
    const { data: team, error: teamError } = await caller.from('staff').select('email');
    if (teamError) throw teamError;
    if (!team.some(m => m.email.toLowerCase() === email)) return reply(400, { error: 'Add this email to the team first.' });

    const { auth: { admin } } = createClient(env('SUPABASE_URL'), key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'), options);
    const created = await admin.createUser({ email, password, email_confirm: true });
    if (!created.error) return reply(200, { created: true });
    if (created.error.code !== 'email_exists') return reply(400, { error: created.error.message });
    // The account exists. generateLink is the way to look it up by email; it does not send anything.
    const found = await admin.generateLink({ type: 'recovery', email });
    if (found.error) throw found.error;
    const changed = await admin.updateUserById(found.data.user.id, { password, email_confirm: true });
    if (changed.error) return reply(400, { error: changed.error.message });
    return reply(200, { created: false });
  } catch (e) {
    console.error(e);
    return reply(500, { error: 'The password could not be set. Please try again.' });
  }
});
