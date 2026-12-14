// POST /api/chat-continue  { tool, answers, avoidNames, request, lang }
// "Keep chatting" follow-ups after the first batch ("more like this",
// "shorter ones"…). Each call sends a compact brief built on the server from
// the validated answers + the names already shown — never the transcript —
// so token cost per turn stays flat.
const { withHandler, json, parseJsonBody, HttpError } = require('./_lib/http');
const { parseOr400 } = require('./_lib/validate');
const rateLimit = require('./_lib/rateLimit');
const logs = require('./_lib/logs');
const { completeJson } = require('./_lib/anthropic');
const { SCHEMAS, TOOLS, LANGS, cleanText, buildFollowUpRequest, parseReply } = require('./_lib/naming');

exports.handler = withHandler(['POST'], async (event) => {
  const body = parseJsonBody(event, 16 * 1024);
  if (!TOOLS.includes(body.tool)) throw new HttpError(400, 'Unknown tool.');
  const lang = LANGS.includes(body.lang) ? body.lang : 'en';
  const answers = parseOr400(SCHEMAS[body.tool], body.answers);
  const request = cleanText(300).parse(String(body.request || ''));
  const avoidNames = (Array.isArray(body.avoidNames) ? body.avoidNames : [])
    .slice(-40)
    .map((n) => cleanText(60).parse(String(n)))
    .filter(Boolean);

  await rateLimit.byIp(event, 'chat', 20, 600);
  await rateLimit.byIp(event, 'chat-day', 120, 86400);
  await rateLimit.hitGlobal('names-global-day', Number(process.env.AI_GLOBAL_DAILY_CAP || 3000), 86400);

  const req = buildFollowUpRequest(body.tool, answers, lang, request, avoidNames);
  const reply = await completeJson({ system: req.system, user: req.user, schema: req.schema, maxTokens: 4000 });
  const { intro, names } = parseReply(body.tool, reply, answers);
  if (!names.length) throw new HttpError(502, 'Could not generate names right now. Please try again.');

  await logs.count([['service', 'names-more:' + body.tool], ['service-lang', lang]]);
  return json(event, 200, { intro, names });
});
