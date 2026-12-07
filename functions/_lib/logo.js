// Business rules for the logo generator.
//
// The browser sends only the structured answers; the server validates them
// and builds the Ideogram prompt. Art direction lives here.
const { z } = require('zod');
const { cleanText, INDUSTRIES } = require('./naming');

// Visual style presets. The browser only knows the key.
const STYLE_PRESETS = {
  any: '',
  flat: 'white background, flat vector, no gradients, no shadows',
  bw: 'black and white only, high contrast, bold shapes',
  colorful: 'colorful gradient, vibrant and energetic',
  metallic: '3D embossed metallic effect, premium feel',
};

const TONES = ['professional', 'playful', 'bold & edgy', 'minimal & elegant', 'trustworthy', 'innovative', 'warm & friendly'];

const LogoAnswers = z.object({
  desc: cleanText(300).refine((s) => s.length >= 2, 'Please describe your brand.'),
  industry: z.enum(INDUSTRIES).optional(),
  style: z.enum(Object.keys(STYLE_PRESETS)).optional().default('any'),
  tone: z.enum(TONES).optional().default('professional'),
  colors: cleanText(80).optional().default(''),
  slogan: cleanText(60).optional().default(''),
  details: cleanText(500).optional().default(''),
});

function buildLogoPrompt(a) {
  const parts = [a.desc];
  if (a.industry) parts.push('industry: ' + a.industry);
  if (STYLE_PRESETS[a.style]) parts.push(STYLE_PRESETS[a.style]);
  parts.push('brand tone: ' + a.tone);
  if (a.colors) {
    parts.push('color palette: ' + a.colors + ' — use these colors specifically, keep the palette to 2-3 colors total for a clean, versatile mark');
  } else {
    parts.push('choose a clean, professional color palette that fits the brand tone (max 2-3 colors, not more)');
  }
  if (a.slogan) parts.push('include the tagline text "' + a.slogan.replace(/"/g, "'") + '"');
  if (a.details) parts.push('additional guidance from the client: ' + a.details);
  parts.push('pure white background', 'professional logo design suitable for print and digital use', 'no watermark, no extra text besides the requested tagline');
  return parts.join(', ');
}

function briefForCheck(a) {
  return [
    'Business/brand: ' + a.desc,
    'Industry: ' + (a.industry || '(not specified)'),
    'Requested visual style: ' + (STYLE_PRESETS[a.style] || '(not specified)'),
    'Brand tone: ' + a.tone,
    'Color palette: ' + (a.colors || '(not specified)'),
    'Slogan: ' + (a.slogan || '(none)'),
    'Additional details from client: ' + (a.details || '(none)'),
  ].join('\n');
}

module.exports = { LogoAnswers, buildLogoPrompt, briefForCheck, STYLE_PRESETS };
