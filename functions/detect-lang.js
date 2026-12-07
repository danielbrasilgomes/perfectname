// GET /api/detect-lang — suggests the UI language from the visitor's country.
//
// Uses the country header Netlify adds to every request (x-country),
// falling back to Accept-Language. The visitor's IP never leaves the platform.
const { withHandler, json, header } = require('./_lib/http');

const COUNTRY_LANG = {
  BR: 'pt', PT: 'pt',
  ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', VE: 'es', EC: 'es', BO: 'es', PY: 'es', UY: 'es', DO: 'es',
  FR: 'fr', BE: 'fr', CH: 'fr', DE: 'de', AT: 'de', IT: 'it', NL: 'nl', PL: 'pl', TR: 'tr',
  JP: 'ja', KR: 'ko', CN: 'zh', TW: 'zh', HK: 'zh',
};
const SUPPORTED = ['en', 'pt', 'es', 'fr', 'de', 'it', 'nl', 'pl', 'tr', 'ja', 'ko', 'zh'];

exports.handler = withHandler(['GET'], async (event) => {
  const country = String(header(event, 'x-country') || '').toUpperCase().slice(0, 2);
  let lang = COUNTRY_LANG[country];
  if (!lang) {
    const al = String(header(event, 'accept-language') || '').slice(0, 2).toLowerCase();
    lang = SUPPORTED.includes(al) ? al : 'en';
  }
  return json(event, 200, { lang, country: country || 'unknown' }, { 'Cache-Control': 'private, max-age=3600' });
});
