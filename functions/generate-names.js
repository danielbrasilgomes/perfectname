// POST /api/generate-names  { tool, answers, lang, avoidNames? }
// First batch of names for the 4 AI name tools (business, baby, project,
// username). Only structured answers are accepted; the prompt is built here.
const { withHandler, json, parseJsonBody } = require('./_lib/http');
const { parseOr400 } = require('./_lib/validate');
const rateLimit = require('./_lib/rateLimit');
const logs = require('./_lib/logs');
const { completeJson } = require('./_lib/anthropic');
const { generateBusinessNames } = require('./_lib/businessNames');
const { SCHEMAS, TOOLS, LANGS, cleanText, buildFirstRequest, parseReply } = require('./_lib/naming');
const { HttpError } = require('./_lib/http');

exports.handler = withHandler(['POST'], async (event) => {
  const body = parseJsonBody(event, 8 * 1024);
  if (!TOOLS.includes(body.tool)) throw new HttpError(400, 'Unknown tool.');
  const lang = LANGS.includes(body.lang) ? body.lang : 'en';
  const answers = parseOr400(SCHEMAS[body.tool], body.answers);
  // Names this browser was already shown, so a fresh start brings new ones.
  const avoidNames = (Array.isArray(body.avoidNames) ? body.avoidNames : [])
    .slice(-40)
    .map((n) => cleanText(60).parse(String(n)))
    .filter(Boolean);

  // Free tool, no login: limit per IP and a global daily ceiling so a bot
  // can't run up the AI bill.
  await rateLimit.byIp(event, 'names', 15, 600);
  await rateLimit.byIp(event, 'names-day', 80, 86400);
  await rateLimit.hitGlobal('names-global-day', Number(process.env.AI_GLOBAL_DAILY_CAP || 3000), 86400);

  let result;
  if (body.tool === 'business') {
    result = await generateBusinessNames(answers, lang, { avoidNames });
  } else {
    const req = buildFirstRequest(body.tool, answers, lang, avoidNames);
    const reply = await completeJson({ system: req.system, user: req.user, schema: req.schema, maxTokens: 4000 });
    result = parseReply(body.tool, reply, answers);
  }
  const { intro, names } = result;
  if (!names.length) throw new HttpError(502, 'Could not generate names right now. Please try again.');

  await logs.count([['service', 'names:' + body.tool], ['service-lang', lang]]);
  return json(event, 200, { intro, names });
});
