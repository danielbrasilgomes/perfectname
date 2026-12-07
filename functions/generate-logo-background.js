// Netlify Background Function — the "-background" suffix makes Netlify run
// this asynchronously (up to 15 minutes) and answer the caller with 202.
// Results are written to the logo_jobs table and the browser polls it.
//
// Not callable from the browser: it only runs when start-logo.js (which
// already charged the attempt) calls it with the INTERNAL_FUNCTION_SECRET
// header, and it reads the prompt from the job row in the database, never
// from the request body. Each job can only be claimed once (status
// pending -> processing), so replaying the call does nothing.
const { getAdmin } = require('./_lib/supabase');
const { header, safeEqual } = require('./_lib/http');
const Jimp = require('jimp');

async function buildTile(fontSrc, opacity) {
  const font = await Jimp.loadFont(fontSrc);
  const tile = new Jimp(360, 140, 0x00000000);
  tile.print(font, 0, 40, 'PERFECTNAME.NET');
  tile.print(font, 0, 90, 'PREVIEW - NOT LICENSED');
  tile.rotate(-28, true);
  tile.opacity(opacity);
  return tile;
}

async function watermarkImage(buffer) {
  const image = await Jimp.read(buffer);

  // Most generated logos have a light/white background (it's baked into
  // the prompt), so a white-only watermark would be nearly invisible.
  // Stamp BOTH a dark and a light pass, offset from each other, so the
  // mark stays legible no matter what the logo's background color is.
  const darkTile = await buildTile(Jimp.FONT_SANS_32_BLACK, 0.30);
  const lightTile = await buildTile(Jimp.FONT_SANS_16_WHITE, 0.30);

  for (let y = -darkTile.bitmap.height; y < image.bitmap.height; y += darkTile.bitmap.height - 30) {
    for (let x = -darkTile.bitmap.width; x < image.bitmap.width; x += darkTile.bitmap.width - 20) {
      image.composite(darkTile, x, y, { mode: Jimp.BLEND_SOURCE_OVER, opacitySource: 1 });
      image.composite(lightTile, x + 90, y + 70, { mode: Jimp.BLEND_SOURCE_OVER, opacitySource: 1 });
    }
  }

  // Slightly darken + downscale so the preview is unmistakably a preview,
  // never a usable final asset even if someone screenshots it.
  image.resize(560, Jimp.AUTO);
  return image.getBufferAsync(Jimp.MIME_PNG);
}


exports.handler = async function (event) {
  if (!process.env.INTERNAL_FUNCTION_SECRET || !safeEqual(header(event, 'x-internal-secret') || '', process.env.INTERNAL_FUNCTION_SECRET)) {
    console.warn('generate-logo-background: rejected call without a valid internal secret');
    return { statusCode: 401, body: '' };
  }

  const supabase = getAdmin();
  let jobId = null;
  try {
    const body = JSON.parse(event.body || '{}');
    jobId = typeof body.jobId === 'string' && /^[0-9a-f-]{36}$/i.test(body.jobId) ? body.jobId : null;
    if (!jobId) return { statusCode: 400, body: '' };

    // Atomically claim the job: only a 'pending' job can move to 'processing'.
    const { data: job } = await supabase
      .from('logo_jobs')
      .update({ status: 'processing', updated_at: new Date().toISOString() })
      .eq('id', jobId).eq('status', 'pending')
      .select('id, prompt')
      .maybeSingle();
    if (!job) { jobId = null; return { statusCode: 409, body: '' }; }

    const ideogramRes = await fetch('https://api.ideogram.ai/generate', {
      method: 'POST',
      headers: { 'Api-Key': process.env.IDEOGRAM_API_KEY || process.env.Ideogram_API, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_request: {
          prompt: job.prompt,
          negative_prompt: 'photograph, photorealistic, blurry, watermark, low quality, distorted letters',
          model: 'V_2', aspect_ratio: 'ASPECT_1_1', style_type: 'DESIGN',
          num_images: 1, magic_prompt_option: 'OFF'
        }
      })
    });
    if (!ideogramRes.ok) throw new Error('Ideogram generation failed (' + ideogramRes.status + ')');
    const ideogramData = await ideogramRes.json();
    const tempUrl = ideogramData.data && ideogramData.data[0] && ideogramData.data[0].url;
    if (!tempUrl || !/^https:\/\//.test(tempUrl)) throw new Error('No image returned');

    const imgRes = await fetch(tempUrl);
    if (!imgRes.ok) throw new Error('Could not download generated image (' + imgRes.status + ')');
    const rawBuffer = Buffer.from(await imgRes.arrayBuffer());

    // Clean (unwatermarked) bytes go to a PRIVATE bucket only — they are
    // never sent to the browser until the user pays (see unlock-logo.js).
    const up = await supabase.storage.from('logos-temp').upload(jobId + '.png', rawBuffer, { contentType: 'image/png', upsert: true });
    if (up.error) throw new Error('Storage upload failed: ' + up.error.message);

    const watermarkedBuffer = await watermarkImage(rawBuffer);
    await supabase.from('logo_jobs').update({
      status: 'done', preview_base64: watermarkedBuffer.toString('base64'), updated_at: new Date().toISOString()
    }).eq('id', jobId);
    return { statusCode: 200, body: '' };
  } catch (err) {
    // Full detail goes to the function log; the user only sees a generic
    // message, and the attempt is given back.
    console.error('generate-logo-background error:', err.message);
    if (jobId) {
      await supabase.rpc('fail_logo_job_and_refund', { p_job_id: jobId, p_error: 'We could not generate this logo. Your attempt was refunded — please try again.' });
    }
    return { statusCode: 500, body: '' };
  }
};
