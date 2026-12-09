/* One-time keyset write for the site's unified password.
   The keyset holds only wrapped keys; it lives in a private Vercel Blob store,
   so the static site never serves it directly and only this function can write it. */
const crypto = require("crypto");

const HOST = "https://blob.vercel-storage.com";
const PATH = "keyset.json";
const TOKEN_HASH = process.env.SETUP_TOKEN_HASH || "ciWDfwZ5b2ZFzy7rc8cr5cUNcNbML14uAY4tOy2ZKCE=";

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(obj));
}

function blen(s) {
  try { return Buffer.from(String(s), "base64").length; } catch (e) { return -1; }
}

function auth() {
  return { Authorization: "Bearer " + process.env.BLOB_READ_WRITE_TOKEN };
}

async function findKeyset() {
  const r = await fetch(HOST + "?prefix=keyset&limit=10", { headers: auth() });
  if (!r.ok) throw new Error("list " + r.status);
  const j = await r.json();
  const blobs = (j.blobs || []).filter((b) => b.pathname === PATH);
  if (!blobs.length) return null;
  const b = blobs.sort((x, y) => String(y.uploadedAt).localeCompare(String(x.uploadedAt)))[0];
  const rr = await fetch(b.url, { headers: auth() });
  if (!rr.ok) throw new Error("get " + rr.status);
  return { url: b.url, json: await rr.json() };
}

async function putKeyset(obj, name) {
  const r = await fetch(HOST + "/" + (name || PATH), {
    method: "PUT",
    headers: Object.assign(auth(), {
      "x-api-version": "7",
      "x-content-type": "application/json",
      "x-add-random-suffix": "0",
      "x-allow-overwrite": "1",
      "x-vercel-blob-access": "private",
    }),
    body: JSON.stringify(obj),
  });
  if (!r.ok) throw new Error("put " + r.status + " " + (await r.text()).slice(0, 200));
}

module.exports = async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") return send(res, 405, { error: "method" });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return send(res, 500, { error: "not configured" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== "object") return send(res, 400, { error: "body" });
  if (JSON.stringify(body).length > 4096) return send(res, 413, { error: "too large" });

  const ks = body.keyset || {};
  const salt = String(ks.salt || ""), wrapK = String(ks.wrapK || ""), wrapOld = String(ks.wrapOld || "");
  const vsalt = String(ks.vsalt || ""), verifier = String(ks.verifier || "");
  const iter = Number(ks.iter || 0);
  if (blen(salt) !== 16 || blen(wrapK) !== 60 || blen(wrapOld) !== 60) return send(res, 400, { error: "keyset" });
  if (blen(vsalt) !== 16 || blen(verifier) !== 32) return send(res, 400, { error: "keyset" });
  if (!(iter >= 100000 && iter <= 2000000)) return send(res, 400, { error: "iter" });

  let existing = null;
  try { existing = await findKeyset(); } catch (e) { return send(res, 502, { error: "store" }); }
  const already = !!(existing && existing.json && existing.json.setup && existing.json.setup.used);
  const storedToken = (existing && existing.json && existing.json.setup && existing.json.setup.tokenHash) || null;
  const given = crypto.createHash("sha256").update(String(body.token || "")).digest();
  const want = Buffer.from(TOKEN_HASH, "base64");
  const tokenOk = given.length === want.length && crypto.timingSafeEqual(given, want);
  const tokenFresh = tokenOk && storedToken !== TOKEN_HASH;
  let usedAt = null;

  if (already) {
    const cur = Buffer.from(String(body.cur || ""), "base64");
    const stored = Buffer.from(String(existing.json.verifier || ""), "base64");
    const curOk = cur.length === stored.length && cur.length === 32 && crypto.timingSafeEqual(cur, stored);
    if (!curOk && !tokenFresh) return send(res, 403, { error: tokenOk ? "used" : "auth" });
    usedAt = existing.json.setup.usedAt || new Date().toISOString();
  } else {
    if (!tokenOk) return send(res, 403, { error: "token" });
    usedAt = new Date().toISOString();
  }

  if (body.dry) {
    try { await putKeyset({ v: 2, dry: true, at: new Date().toISOString() }, "keyset-dry.json"); }
    catch (e) { return send(res, 502, { error: "save", detail: String(e).slice(0, 200) }); }
    return send(res, 200, { ok: true, dry: true });
  }

  const now = new Date().toISOString();
  try {
    await putKeyset({ v: 2, iter: iter, salt: salt, wrapK: wrapK, wrapOld: wrapOld, vsalt: vsalt, verifier: verifier, setAt: now, setup: { used: true, usedAt: usedAt, tokenHash: TOKEN_HASH } });
  } catch (e) {
    return send(res, 502, { error: "save", detail: String(e).slice(0, 200) });
  }
  return send(res, 200, { ok: true, setAt: now });
};
