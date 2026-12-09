module.exports = async function handler(req, res) {
  const HOST = "https://blob.vercel-storage.com";
  const out = {};
  const auth = { Authorization: "Bearer " + process.env.BLOB_READ_WRITE_TOKEN };
  try {
    const put = await fetch(HOST + "/selftest.json", {
      method: "PUT",
      headers: Object.assign({}, auth, {
        "x-api-version": "7", "x-content-type": "application/json",
        "x-add-random-suffix": "0", "x-allow-overwrite": "1",
      "x-vercel-blob-access": "private",
      }),
      body: JSON.stringify({ t: Date.now() }),
    });
    out.put = put.status;
    out.putBody = (await put.text()).slice(0, 300);
    const list = await fetch(HOST + "?prefix=selftest&limit=5", { headers: auth });
    out.list = list.status;
    out.listBody = (await list.text()).slice(0, 300);
    const lj = JSON.parse(out.listBody);
    if (lj.blobs && lj.blobs[0]) {
      const rd = await fetch(lj.blobs[0].url, { headers: auth });
      out.read = rd.status;
      out.readBody = (await rd.text()).slice(0, 200);
    }
  } catch (e) { out.err = String(e); }
  res.setHeader("content-type", "application/json");
  res.statusCode = 200;
  res.end(JSON.stringify(out));
};
