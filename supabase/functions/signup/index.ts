// Inscription sans e-mail de confirmation : crée le compte déjà confirmé.
// Le client se connecte ensuite avec signInWithPassword.
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'METHOD' });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return reply(400, { error: 'BAD_JSON' }); }
  const s = (k: string, max: number) => String(b[k] ?? '').trim().slice(0, max);
  const email = s('email', 254).toLowerCase(), password = String(b.password ?? ''), full_name = s('full_name', 120), phone = s('phone', 30);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return reply(400, { error: 'INVALID_EMAIL' });
  if (password.length < 6 || password.length > 72) return reply(400, { error: 'WEAK_PASSWORD' });
  if (!full_name) return reply(400, { error: 'NAME_REQUIRED' });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name, phone } });
  if (error) {
    const m = (error.message || '').toLowerCase();
    if (m.includes('already') || m.includes('registered') || m.includes('exists')) return reply(409, { error: 'ALREADY_REGISTERED' });
    return reply(400, { error: 'SIGNUP_FAILED' });
  }
  return reply(200, { ok: true });
});
