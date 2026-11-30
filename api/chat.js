'use strict';
// Amer Bot backend. The API key lives only in the Vercel env var GROQ_API_KEY.
const SITE = require('./_site.json');
const ALLOWED = ['https://eng-amer-karim.vercel.app', 'https://amerkarim114-hab.github.io'];
const MODELS = [process.env.GROQ_MODEL, 'llama-3.1-8b-instant', 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile'].filter(Boolean);
const hits = new Map(); // best-effort per-instance limiter
function limited(ip) {
  const now = Date.now(), w = hits.get(ip) || [];
  const recent = w.filter(t => now - t < 3600e3);
  const lastMin = recent.filter(t => now - t < 60e3).length;
  if (lastMin >= 8 || recent.length >= 60) { hits.set(ip, recent); return true; }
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
  const m = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
  if (!m.length || m.some(x => !x || (x.role !== 'user' && x.role !== 'assistant') || typeof x.content !== 'string' || !x.content.trim() || x.content.length > 600)) return send(res, 400, { error: 'bad' });
  if (m[m.length - 1].role !== 'user') return send(res, 400, { error: 'bad' });
  const msgs = [{ role: 'system', content: SITE.system }].concat(m.map(x => ({ role: x.role, content: x.content })));
  try {
    let r;
    for (const model of MODELS) {
      r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify({ model, messages: msgs, temperature: 0.5, max_tokens: 500 }),
        signal: AbortSignal.timeout(20000)
      });
      if (r.status !== 404 && r.status !== 400) break;
    }
    if (r.status === 429) return send(res, 503, { error: 'busy' });
    if (!r.ok) return send(res, 502, { error: 'upstream', status: r.status });
    const j = await r.json();
    const text = (((j.choices || [])[0] || {}).message || {}).content;
    const tx = typeof text === 'string' ? text.trim() : '';
    if (!tx) return send(res, 502, { error: 'empty' });
    return send(res, 200, { reply: tx.slice(0, 2000) });
  } catch (e) { return send(res, 502, { error: 'upstream' }); }
};
