/* One-time keyset write for the site's unified password.
   Stores nothing itself: the keyset lives in the repo as 0-keyset.json and is
   written here through the GitHub API. Only encrypted blobs are stored. */
const crypto = require("crypto");

const REPO = "amerkarim114-hab/Codewithayansh-Rebuilds";
const FILE = "0-keyset.json";

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(obj));
}

function len(s) {
  try { return Buffer.from(String(s), "base64").length; } catch (e) { return -1; }
}

async function readStore() {
  const url = `https://api.github.com/repos/${REPO}/contents/${FILE}`;
  const r = await fetch(url, {
    headers: {
      Authorization: "Bearer " + process.env.GH_TOKEN,
      Accept: "application/vnd.github+json",
      "User-Agent": "site-gate",
    },
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("read " + r.status);
  const d = await r.json();
  return { sha: d.sha, json: JSON.parse(Buffer.from(d.content, "base64").toString("utf8")) };
}

async function writeStore(obj, sha, message) {
  const url = `https://api.github.com/repos/${REPO}/contents/${FILE}`;
  const r = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: "Bearer " + process.env.GH_TOKEN,
      Accept: "application/vnd.github+json",
      "User-Agent": "site-gate",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      message,
      branch: "main",
      sha,
      content: Buffer.from(JSON.stringify(obj, null, 2)).toString("base64"),
    }),
  });
  if (!r.ok) throw new Error("write " + r.status + " " + (await r.text()).slice(0, 200));
}

module.exports = async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") return send(res, 405, { error: "method" });
  if (!process.env.GH_TOKEN) return send(res, 500, { error: "not configured" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== "object") return send(res, 400, { error: "body" });
  if (JSON.stringify(body).length > 4096) return send(res, 413, { error: "too large" });

  const ks = body.keyset || {};
  const salt = String(ks.salt || ""), wrapK = String(ks.wrapK || ""), wrapOld = String(ks.wrapOld || "");
  const iter = Number(ks.iter || 0);
  if (len(salt) !== 16 || len(wrapK) !== 60 || len(wrapOld) !== 60) return send(res, 400, { error: "keyset" });
  if (!(iter >= 100000 && iter <= 2000000)) return send(res, 400, { error: "iter" });

  let store;
  try { store = await readStore(); } catch (e) { return send(res, 502, { error: "store" }); }
  if (!store || !store.json || !store.json.setup) return send(res, 500, { error: "store" });
  const setup = store.json.setup;
  if (setup.used) return send(res, 410, { error: "used" });

  const given = crypto.createHash("sha256").update(String(body.token || "")).digest();
  const want = Buffer.from(String(setup.tokenHash || ""), "base64");
  if (want.length !== given.length || !crypto.timingSafeEqual(want, given)) return send(res, 403, { error: "token" });

  const now = new Date().toISOString();
  const next = {
    v: 2,
    iter: iter,
    salt: salt,
    wrapK: wrapK,
    wrapOld: wrapOld,
    setAt: now,
    setup: { used: true, usedAt: now },
  };
  try { await writeStore(next, store.sha, "Set the site's unified password"); }
  catch (e) { return send(res, 502, { error: "save" }); }
  return send(res, 200, { ok: true, setAt: now });
};
