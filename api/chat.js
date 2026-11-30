'use strict';
// Amer Bot backend. The API key lives only in the Vercel env var GROQ_API_KEY.
const SITE = require('./_site.json');
const ALLOWED = ['https://eng-amer-karim.vercel.app', 'https://amerkarim114-hab.github.io'];
const MODELS = [process.env.GROQ_MODEL, 'llama-3.3-70b-versatile', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant', 'qwen/qwen3-32b'].filter(Boolean);
const dead = new Map(); // model -> time until which to skip it

const CATW = { game: /game|play|لعب|العاب|ألعاب/i, sci: /scien|physic|chem|simulat|lab|علم|فيزياء|كيمياء|تجرب|محاكا/i, tool: /tool|calculator|convert|أدوات|اداة|أداة|حاسب/i, love: /love|heart|romantic|حب|قلب|رومانس/i, ui: /\bui\b|component|button|واجه|زرار/i, art: /\bart\b|visual|فن|رسم/i, algo: /algorithm|sort|search|خوارزم/i };
function relevant(text) {
  const words = (text.toLowerCase().match(/[a-z0-9]{3,}/g) || []);
  const cats = Object.keys(CATW).filter(k => CATW[k].test(text));
  const scored = [];
  for (const it of SITE.items || []) {
    const hay = (it[0] + ' ' + it[1]).toLowerCase();
    let sc = 0;
    for (const w of words) if (hay.includes(w)) sc += 2;
    if (cats.includes(it[2])) sc += 1;
    if (sc) scored.push([sc, it]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  return scored.slice(0, 40).map(x => x[1][1] + ' (' + x[1][0] + ', ' + x[1][2] + ')').join('; ');
}
const hits = new Map(); // best-effort per-instance limiter
function limited(ip) {
  const now = Date.now(), w = hits.get(ip) || [];
  const recent = w.filter(t => now - t < 3600e3);
  const lastMin = recent.filter(t => now - t < 60e3).length;
  if (lastMin >= 20 || recent.length >= 300) { hits.set(ip, recent); return true; }
  recent.push(now); hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}
function cors(req, res) {
  const o = req.headers.origin;
  if (o && ALLOWED.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
const send = (res, code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); };
module.exports = async (req, res) => {
  cors(req, res);
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const origin = req.headers.origin;
  if (!origin || !ALLOWED.includes(origin)) return send(res, 403, { error: 'origin' });
  const key = process.env.GROQ_API_KEY;
  if (!key) return send(res, 503, { error: 'not_configured' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  if (limited(ip)) return send(res, 429, { error: 'rate' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object' || body.website) return send(res, 400, { error: 'bad' });
  const m = Array.isArray(body.messages) ? body.messages.slice(-24) : [];
  if (!m.length || m.some(x => !x || (x.role !== 'user' && x.role !== 'assistant') || typeof x.content !== 'string' || !x.content.trim() || x.content.length > 1500)) return send(res, 400, { error: 'bad' });
  if (m[m.length - 1].role !== 'user') return send(res, 400, { error: 'bad' });
  const rel = relevant(m.filter(x => x.role === 'user').slice(-2).map(x => x.content).join(' '));
  const msgs = [{ role: 'system', content: SITE.system + (rel ? '\nRelevant projects for this question: ' + rel + '.' : '') }].concat(m.map(x => ({ role: x.role, content: x.content })));
  try {
    let r = null, lastStatus = 0; const tried = [];
    const deadline = Date.now() + 24000;
    const now = Date.now();
    let order = MODELS.filter(x => !(dead.get(x) > now));
    if (!order.length) order = MODELS.slice();
    for (const model of order) {
      const left = deadline - Date.now();
      if (left < 2500) break;
      try {
        r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
          body: JSON.stringify(Object.assign({ model, messages: msgs, temperature: 0.5, max_tokens: 1500 }, /gpt-oss/.test(model) ? { reasoning_effort: 'low' } : {}, /qwen/.test(model) ? { reasoning_effort: 'none' } : {})),
          signal: AbortSignal.timeout(Math.min(12000, left))
        });
      } catch (e) { r = null; dead.set(model, Date.now() + 60e3); continue; }
      lastStatus = r.status; tried.push(model.split('/').pop() + ':' + r.status);
      if (r.ok) {
        const j0 = await r.json().catch(() => null);
        const c0 = j0 && ((j0.choices || [])[0] || {}).message;
        const t0 = c0 && typeof c0.content === 'string' ? c0.content.replace(/<think>[\s\S]*?<\/think>/g, '').trim() : '';
        if (t0) return send(res, 200, { reply: t0.slice(0, 4000), model });
        tried.push(model.split('/').pop() + ':empty'); continue;
      }
      if (r.status === 401 || r.status === 403) return send(res, 502, { error: 'upstream', status: r.status });
      dead.set(model, Date.now() + (r.status === 429 ? 45e3 : r.status === 404 || r.status === 400 ? 600e3 : 60e3));
    }
    return send(res, 503, { error: lastStatus === 429 || lastStatus === 0 ? 'busy' : 'upstream', status: lastStatus, tried });
  } catch (e) { return send(res, 502, { error: 'upstream' }); }
};
