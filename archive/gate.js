/* Eng. Amer Karim - archive gate. AES-GCM 256, key from PBKDF2-SHA256 (600k).
   The ciphertext is the only thing on the server; decryption happens in the browser.
   Nothing is sent anywhere. */
(function () {
  "use strict";
  var SALT_B64 = "AJPiMYpk+dnDv64XTpTXgQ==";
  var ITER = 600000;
  var dec = new TextDecoder(), enc = new TextEncoder();

  function b64ToBuf(b) {
    var s = atob(b), a = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a.buffer;
  }

  function derive(pass) {
    return crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveBits"])
      .then(function (m) {
        return crypto.subtle.deriveBits(
          { name: "PBKDF2", hash: "SHA-256", salt: new Uint8Array(b64ToBuf(SALT_B64)), iterations: ITER },
          m, 256);
      })
      .then(function (bits) {
        return crypto.subtle.importKey("raw", bits, { name: "AES-GCM" }, false, ["decrypt"]);
      });
  }

  function gunzip(buf) {
    if (typeof DecompressionStream === "undefined") return Promise.resolve(buf);
    var ds = new DecompressionStream("gzip");
    var stream = new Blob([buf]).stream().pipeThrough(ds);
    return new Response(stream).arrayBuffer();
  }

  function fail(msg) {
    var e = document.getElementById("gate-err");
    if (e) { e.textContent = msg; e.hidden = false; }
    var b = document.getElementById("gate-btn");
    if (b) { b.disabled = false; b.textContent = "افتح"; }
    var i = document.getElementById("gate-pass");
    if (i) { i.value = ""; i.focus(); }
  }

  function unlock(pass) {
    var btn = document.getElementById("gate-btn");
    if (btn) { btn.disabled = true; btn.textContent = "لحظة…"; }
    var err = document.getElementById("gate-err");
    if (err) err.hidden = true;

    derive(pass)
      .then(function (key) {
        return fetch("index.html.enc", { cache: "no-store" }).then(function (r) {
          if (!r.ok) throw new Error("fetch " + r.status);
          return r.arrayBuffer();
        }).then(function (buf) {
          var iv = new Uint8Array(buf, 0, 12);
          var ct = buf.slice(12);
          return crypto.subtle.decrypt({ name: "AES-GCM", iv: iv }, key, ct);
        });
      })
      .then(gunzip)
      .then(function (plain) {
        var html = dec.decode(plain);
        document.open();
        document.write(html);
        document.close();
      })
      .catch(function () {
        fail("كلمة السر مش صح. جرّب تاني.");
      });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("gate-form");
    if (!form) return;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var i = document.getElementById("gate-pass");
      if (i && i.value) unlock(i.value);
    });
  });
})();
