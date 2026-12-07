const { header, safeEqual, HttpError } = require('./_lib/http');
const rateLimit = require('./_lib/rateLimit');

// Admin-only endpoint: generates the 3 shared mockup background photos
// (business card, email signature, social media profile) via Ideogram.
// They are reused for everyone, so this is not called per user or per logo.
// Run it once per scene and save the result in public/assets/mockups/.
//
// Protected by ADMIN_SECRET, sent in the `x-admin-secret` header (never in
// the URL — query strings end up in access logs and browser history).
// Compared in constant time and rate limited, so it can't be brute-forced.
//
// Usage (each call returns ONE image/jpeg and costs 1 Ideogram generation):
//   curl -H "x-admin-secret: $ADMIN_SECRET" -o card-bg.jpg   "https://<site>/api/admin-generate-mockups?scene=card"
//   curl -H "x-admin-secret: $ADMIN_SECRET" -o email-bg.jpg  "https://<site>/api/admin-generate-mockups?scene=email"
//   curl -H "x-admin-secret: $ADMIN_SECRET" -o social-bg.jpg "https://<site>/api/admin-generate-mockups?scene=social"
// Then save the files into public/assets/mockups/.

const SCENES = {
  card: {
    aspect_ratio: 'ASPECT_4_3',
    prompt: 'professional product photography of a single blank white business card lying flat on a modern light wooden desk, soft natural window light from the side, shallow depth of field, minimalist workspace, a blurred coffee cup and pen softly out of focus in the background, photorealistic, high resolution, the business card surface is completely blank, plain white, empty, with no text, no logo, no pattern printed on it',
  },
  email: {
    aspect_ratio: 'ASPECT_4_3',
    prompt: 'professional product photography of a laptop screen showing an open email application with a composed message, a clean professional email signature block near the bottom of the message with a single blank plain white circular logo placeholder next to the sender name and contact details, soft office lighting, shallow depth of field, photorealistic, high resolution, the circular logo placeholder is completely blank and empty with no text, no logo, no pattern',
  },
  social: {
    aspect_ratio: 'ASPECT_1_1',
    prompt: 'professional product photography of a smartphone screen showing a social media profile page, a single blank plain white circular profile picture placeholder centered near the top of the screen, soft studio lighting, shallow depth of field, photorealistic, high resolution, the circular profile picture placeholder is completely blank and empty with no text, no logo, no pattern',
  },
};

exports.handler = async function (event) {
  const ADMIN_SECRET = process.env.ADMIN_SECRET;
  const IDEOGRAM_API_KEY = process.env.IDEOGRAM_API_KEY || process.env.Ideogram_API;
  const text = (status, body) => ({ statusCode: status, headers: { 'Content-Type': 'text/plain' }, body });

  try {
    await rateLimit.byIp(event, 'admin', 10, 3600);
  } catch (e) {
    return text(e instanceof HttpError ? e.status : 503, 'Too many attempts.');
  }
  if (!ADMIN_SECRET || ADMIN_SECRET.length < 24 || !safeEqual(header(event, 'x-admin-secret') || '', ADMIN_SECRET)) {
    return text(401, 'Unauthorized');
  }
  const scene = (event.queryStringParameters || {}).scene;
  if (!Object.prototype.hasOwnProperty.call(SCENES, scene)) {
    return text(400, 'Unknown scene — use one of: ' + Object.keys(SCENES).join(', '));
  }
  if (!IDEOGRAM_API_KEY) return text(500, 'Image provider not configured.');

  try {
    const def = SCENES[scene];
    const ideogramRes = await fetch('https://api.ideogram.ai/generate', {
      method: 'POST',
      headers: { 'Api-Key': IDEOGRAM_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_request: {
          prompt: def.prompt,
          negative_prompt: 'text, logo, writing, letters, watermark, signage text, brand mark, illustration, cartoon, painting, low quality, blurry subject, distorted',
          model: 'V_2', aspect_ratio: def.aspect_ratio, style_type: 'REALISTIC',
          num_images: 1, magic_prompt_option: 'OFF',
        },
      }),
    });
    if (!ideogramRes.ok) {
      console.error('admin-generate-mockups: Ideogram error', ideogramRes.status, await ideogramRes.text());
      return text(502, 'Image provider error.');
    }
    const ideogramData = await ideogramRes.json();
    const tempUrl = ideogramData.data && ideogramData.data[0] && ideogramData.data[0].url;
    if (!tempUrl) return text(502, 'No image returned.');

    const imgRes = await fetch(tempUrl);
    const buffer = Buffer.from(await imgRes.arrayBuffer());
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'image/jpeg', 'Content-Disposition': 'inline; filename="' + scene + '-bg.jpg"' },
      body: buffer.toString('base64'),
      isBase64Encoded: true,
    };
  } catch (err) {
    console.error('admin-generate-mockups error:', err.message);
    return text(500, 'Error.');
  }
};
