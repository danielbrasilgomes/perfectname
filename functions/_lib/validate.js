// Turns a zod parse into either clean data or a 400 with a friendly message.
const { HttpError } = require('./http');

// Drops empty strings / nulls so "skipped" optional answers fall back to
// their defaults instead of failing enum validation.
function compact(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const [k, v] of Object.entries(obj)) {
    if (v === '' || v === null || v === undefined) continue;
    out[k] = v;
  }
  return out;
}

function parseOr400(schema, value) {
  const result = schema.safeParse(compact(value));
  if (!result.success) {
    const first = result.error.issues[0];
    const msg = first && first.code === 'custom' ? first.message : 'Some of your answers are invalid. Please start over.';
    throw new HttpError(400, msg);
  }
  return result.data;
}

module.exports = { parseOr400, compact };
