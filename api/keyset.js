/* Public read of the site's keyset: only wrapped keys, never the password. */
const HOST = "https://blob.vercel-storage.com";
const PATH = "keyset.json";

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(obj));
}

module.exports = async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, { error: "method" });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return send(res, 500, { error: "not configured" });
  try {
    const r = await fetch(HOST + "?prefix=keyset&limit=10", {
      headers: { Authorization: "Bearer " + process.env.BLOB_READ_WRITE_TOKEN },
    });
    if (!r.ok) return send(res, 502, { error: "store" });
    const j = await r.json();
    const blobs = (j.blobs || []).filter((b) => b.pathname === PATH);
    if (!blobs.length) return send(res, 200, { setup: { used: false } });
    const b = blobs.sort((x, y) => String(y.uploadedAt).localeCompare(String(x.uploadedAt)))[0];
    const rr = await fetch(b.url, { headers: { Authorization: "Bearer " + process.env.BLOB_READ_WRITE_TOKEN } });
    if (!rr.ok) return send(res, 502, { error: "store" });
    const ks = await rr.json();
    return send(res, 200, { v: ks.v, iter: ks.iter, salt: ks.salt, wrapK: ks.wrapK, wrapOld: ks.wrapOld, setAt: ks.setAt, setup: { used: true } });
  } catch (e) {
    return send(res, 502, { error: "store" });
  }
};
