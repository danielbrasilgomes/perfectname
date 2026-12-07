// Server-side Supabase client (service role). Only ever used inside
// Netlify Functions — the browser only receives the public anon key.
const { createClient } = require('@supabase/supabase-js');

let admin = null;

function getAdmin() {
  if (admin) return admin;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_KEY not configured');
  admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

module.exports = { getAdmin };
