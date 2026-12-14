// Thin wrapper around the official Anthropic SDK. The API key is read from
// the environment by the SDK itself and never leaves the server.
//
// The models are fixed here, in code, so an old environment variable can
// never silently change them: Sonnet for names, Haiku for the FAQ assistant. Replies are constrained to a JSON schema
// (structured outputs), so the parser never has to guess where the JSON is.
// On Sonnet, if the model declines a request, the API retries it once on
// Anthropic's recommended fallback model inside the same call (server-side
// fallbacks). Haiku has no server-side fallback.
const Anthropic = require('@anthropic-ai/sdk');
const { HttpError } = require('./http');

const MODEL = 'claude-sonnet-5-5';
const HELP_MODEL = 'claude-haiku-5-5';
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

let client = null;
function getClient() {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY not configured');
    client = new Anthropic({ timeout: 25000, maxRetries: 1 });
  }
  return client;
}

/**
 * Sends one request and returns the parsed JSON object the model produced.
 * effort: 'low' keeps chat replies fast; raise it only where quality needs it.
 * Provider errors become generic HTTP errors (details only in the log).
 */
async function completeJson({ model = MODEL, system, user, messages, schema, maxTokens, effort = 'low' }) {
  const params = {
    model,
    max_tokens: maxTokens,
    system,
    messages: messages || [{ role: 'user', content: user }],
    output_config: { effort, format: { type: 'json_schema', schema } },
  };
  let response;
  try {
    if (model === MODEL) {
      response = await getClient().beta.messages.create(Object.assign(params, { betas: [FALLBACK_BETA], fallbacks: 'default' }));
    } else {
      // Short factual answers: no extended thinking, so replies stay fast.
      response = await getClient().messages.create(Object.assign(params, { thinking: { type: 'disabled' } }));
    }
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      console.error('anthropic rate limited:', err.message);
      throw new HttpError(503, 'We are very busy right now. Please try again in a minute.');
    }
    console.error('anthropic error:', err && err.status, err && err.message);
    throw new HttpError(502, 'The AI service is unavailable right now. Please try again.');
  }
  if (response.stop_reason === 'refusal') {
    throw new HttpError(422, 'We could not generate results for that request. Try rephrasing it.');
  }
  if (response.stop_reason === 'max_tokens') {
    console.error('anthropic reply cut at max_tokens', maxTokens);
    throw new HttpError(502, 'Could not generate names right now. Please try again.');
  }
  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  try {
    return JSON.parse(text);
  } catch (e) {
    console.error('anthropic reply was not valid JSON');
    throw new HttpError(502, 'Could not generate names right now. Please try again.');
  }
}

module.exports = { completeJson, MODEL, HELP_MODEL };
