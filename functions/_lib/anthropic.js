// Thin wrapper around the official Anthropic SDK. The API key is read from
// the environment by the SDK itself and never leaves the server.
//
// Models are configurable without a code change:
//   ANTHROPIC_MODEL_NAMES  — first batch of names        (default claude-sonnet-4-6)
//   ANTHROPIC_MODEL_FAST   — follow-ups and brief check  (default claude-haiku-4-5)
const Anthropic = require('@anthropic-ai/sdk');
const { HttpError } = require('./http');

let client = null;
function getClient() {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY not configured');
    client = new Anthropic({ timeout: 25000, maxRetries: 1 });
  }
  return client;
}

const MODELS = {
  names: () => process.env.ANTHROPIC_MODEL_NAMES || 'claude-sonnet-4-6',
  fast: () => process.env.ANTHROPIC_MODEL_FAST || 'claude-haiku-4-5',
};

/** Returns the concatenated text of the reply. Provider errors become a generic 502. */
async function complete({ model, system, user, maxTokens }) {
  try {
    const response = await getClient().messages.create({
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    });
    if (response.stop_reason === 'refusal') throw new HttpError(422, 'We could not generate results for that request. Try rephrasing it.');
    return response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (err instanceof Anthropic.RateLimitError) {
      console.error('anthropic rate limited:', err.message);
      throw new HttpError(503, 'We are very busy right now. Please try again in a minute.');
    }
    console.error('anthropic error:', err && err.status, err && err.message);
    throw new HttpError(502, 'The AI service is unavailable right now. Please try again.');
  }
}

module.exports = { complete, MODELS };
