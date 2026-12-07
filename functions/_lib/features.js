// Feature switches read from environment variables.
//
// LOGO_GENERATOR_ENABLED=true turns the paid logo generator on. Any other
// value (or none) keeps it off: the site shows it as "coming soon" and the
// endpoints that start a generation or a purchase answer 503.
const { HttpError } = require('./http');

function logoEnabled() {
  return String(process.env.LOGO_GENERATOR_ENABLED || '').trim().toLowerCase() === 'true';
}

function requireLogoEnabled() {
  if (!logoEnabled()) {
    throw new HttpError(503, 'The logo generator is coming soon.', { code: 'LOGO_DISABLED' });
  }
}

module.exports = { logoEnabled, requireLogoEnabled };
