// GET /api/get-config — public, non-secret configuration for the browser.
//
// The Supabase ANON key is designed to be public (it only grants what the
// Row Level Security policies allow). The SERVICE key never leaves the
// functions.
const { withHandler, json } = require('./_lib/http');

exports.handler = withHandler(['GET'], async (event) => {
  return json(event, 200, {
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  }, { 'Cache-Control': 'public, max-age=300' });
});
