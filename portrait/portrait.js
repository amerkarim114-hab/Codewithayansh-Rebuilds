/* Geometric Particle Portrait Reveal — vanilla Canvas 2D, no dependencies.
   Samples a portrait into a luminous point cloud, assembles it with staggered
   easing, links near neighbors, and runs blue circuit pulses over the mesh. */
(function () {
  var canvas = document.getElementById('pp');
  var ctx = canvas.getContext('2d');
  var replayBtn = document.getElementById('pp-replay');
  var reduceBox = document.getElementById('pp-reduce');
  var upload = document.getElementById('pp-upload');
  var status = document.getElementById('pp-status');

  var NAVY = '#070b16';
  var particles = [];
  var links = [];
  var traces = [];
  var t0 = 0;
  var REVEAL_MS = 4200;
  var raf = null;
  var W = 0, H = 0, DPR = 1;

  function palette(luma) {
    if (luma > 200) return 'rgba(235,245,255,.95)';
    if (luma > 140) return 'rgba(160,220,255,.9)';
    if (luma > 80) return 'rgba(90,180,255,.85)';
    return 'rgba(60,120,220,.8)';
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    var box = canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(box.width));
    H = Math.max(1, Math.round(box.height));
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function sample(img) {
    var maxSide = 420;
    var scale = Math.min(maxSide / img.width, maxSide / img.height, 1);
    var iw = Math.max(2, Math.round(img.width * scale));
    var ih = Math.max(2, Math.round(img.height * scale));
    var off = document.createElement('canvas');
    off.width = iw; off.height = ih;
    var octx = off.getContext('2d');
    octx.drawImage(img, 0, 0, iw, ih);
    var data = octx.getImageData(0, 0, iw, ih).data;

    var isMobile = Math.min(W, H) < 560;
    var budget = isMobile ? 3800 : 9500;
    var step = 2;
    // luminance grid
    var lum = new Float32Array(iw * ih);
    for (var pi = 0; pi < iw * ih; pi++) {
      lum[pi] = 0.299 * data[pi * 4] + 0.587 * data[pi * 4 + 1] + 0.114 * data[pi * 4 + 2];
    }
    function L(x, y) {
      x = x < 0 ? 0 : (x >= iw ? iw - 1 : x);
      y = y < 0 ? 0 : (y >= ih ? ih - 1 : y);
      return lum[y * iw + x];
    }
    // score = edge strength (features) + brightness, biased toward the center
    var pts = [];
    for (var y = 1; y < ih - 1; y += step) {
      for (var x = 1; x < iw - 1; x += step) {
        var g = Math.abs(L(x + 1, y) - L(x - 1, y)) + Math.abs(L(x, y + 1) - L(x, y - 1));
        var l0 = L(x, y);
        var dc = Math.sqrt(Math.pow(x / iw - 0.5, 2) + Math.pow(y / ih - 0.5, 2)) * 2;
        var cw = Math.max(0.08, 1.3 - dc * 1.05);
        var score = (g * 3 + l0 * 0.25) * cw;
        if (score > 22) pts.push({ x: x / iw, y: y / ih, l: l0, s: score });
      }
    }
    pts.sort(function (a, b) { return b.s - a.s; });
    if (pts.length > budget) pts = pts.slice(0, budget);

    // map into canvas, centered, preserving aspect
    var pad = 0.08;
    var availW = W * (1 - pad * 2), availH = H * (1 - pad * 2);
    var s = Math.min(availW / iw, availH / ih);
    var ox = (W - iw * s) / 2, oy = (H - ih * s) / 2;

    particles = pts.map(function (p, idx) {
      var ang = Math.random() * Math.PI * 2;
      var rad = Math.max(W, H) * (0.55 + Math.random() * 0.5);
      return {
        sx: W / 2 + Math.cos(ang) * rad,
        sy: H / 2 + Math.sin(ang) * rad,
        tx: ox + p.x * iw * s,
        ty: oy + p.y * ih * s,
        delay: (p.y * 0.55 + Math.random() * 0.45) * 0.6,
        size: p.l > 140 ? 1.8 : (p.l > 60 ? 1.4 : 1.1),
        color: palette(p.l),
        wob: Math.random() * Math.PI * 2
      };
    });

    buildLinks(s * step);
  }

  function buildLinks(maxDist) {
    links = [];
    traces = [];
    var cell = 28;
    var grid = {};
    function key(x, y) { return x + ':' + y; }
    particles.forEach(function (p, i) {
      var k = key(Math.floor(p.tx / cell), Math.floor(p.ty / cell));
      (grid[k] = grid[k] || []).push(i);
    });
    var maxD = Math.max(18, maxDist * 4);
    particles.forEach(function (p, i) {
      var cx = Math.floor(p.tx / cell), cy = Math.floor(p.ty / cell);
      var made = 0;
      for (var dx = -1; dx <= 1 && made < 2; dx++) {
        for (var dy = -1; dy <= 1 && made < 2; dy++) {
          var bucket = grid[key(cx + dx, cy + dy)] || [];
          for (var b = 0; b < bucket.length && made < 2; b++) {
            var j = bucket[b];
            if (j <= i) continue;
            var q = particles[j];
            var d = Math.hypot(p.tx - q.tx, p.ty - q.ty);
            if (d < maxD) { links.push([i, j]); made++; }
          }
        }
      }
    });
    // circuit traces: a subset of links carrying pulses
    var n = Math.min(60, Math.floor(links.length / 8));
    for (var t = 0; t < n; t++) {
      traces.push({
        link: links[Math.floor(Math.random() * links.length)],
        phase: Math.random(),
        speed: 0.0006 + Math.random() * 0.0012
      });
    }
  }

  function drawBackground(now) {
    ctx.fillStyle = NAVY;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(80,140,220,.07)';
    ctx.lineWidth = 1;
    for (var x = 0; x <= W; x += 44) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (var y = 0; y <= H; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // corner calibration ticks
    ctx.strokeStyle = 'rgba(120,190,255,.35)';
    var m = 14, L = 12;
    [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(function (c) {
      ctx.beginPath();
      ctx.moveTo(c[0], c[1] + c[3] * L); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0] + c[2] * L, c[1]);
      ctx.stroke();
    });
    // scanning sweep during reveal
    var p = Math.min(1, (now - t0) / REVEAL_MS);
    if (p < 1) {
      var sy = p * H;
      var grad = ctx.createLinearGradient(0, sy - 30, 0, sy);
      grad.addColorStop(0, 'rgba(90,180,255,0)');
      grad.addColorStop(1, 'rgba(90,180,255,.12)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, sy - 30, W, 30);
    }
  }

  function frame(now) {
    if (!t0) t0 = now;
    var elapsed = now - t0;
    var reduce = reduceBox.checked;
    drawBackground(now);

    var done = 0;
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var pr = reduce ? 1 : Math.min(1, Math.max(0, (elapsed / REVEAL_MS - p.delay) / 0.4));
      var e = 1 - Math.pow(1 - pr, 3);
      var wob = (1 - e) * 6;
      p.cx = p.sx + (p.tx - p.sx) * e + (reduce ? 0 : Math.sin(now / 700 + p.wob) * wob * 0.3);
      p.cy = p.sy + (p.ty - p.sy) * e + (reduce ? 0 : Math.cos(now / 800 + p.wob) * wob * 0.3);
      if (pr >= 1) done++;
    }
    var assembled = done / Math.max(1, particles.length);

    // mesh links fade in once most particles arrived
    if (assembled > 0.7 || reduce) {
      var la = reduce ? 0.35 : Math.min(0.35, (assembled - 0.7) * 2);
      ctx.strokeStyle = 'rgba(90,160,255,' + la.toFixed(3) + ')';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (var l = 0; l < links.length; l++) {
        var a = particles[links[l][0]], b = particles[links[l][1]];
        ctx.moveTo(a.cx, a.cy); ctx.lineTo(b.cx, b.cy);
      }
      ctx.stroke();
      // circuit pulses
      if (!reduce) {
        ctx.fillStyle = 'rgba(140,220,255,.95)';
        for (var t = 0; t < traces.length; t++) {
          var tr = traces[t];
          if (!tr.link) continue;
          var pa = particles[tr.link[0]], pb = particles[tr.link[1]];
          var k = ((now * tr.speed + tr.phase) % 1);
          var px = pa.cx + (pb.cx - pa.cx) * k;
          var py = pa.cy + (pb.cy - pa.cy) * k;
          ctx.beginPath(); ctx.arc(px, py, 1.6, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    for (var i2 = 0; i2 < particles.length; i2++) {
      var q = particles[i2];
      ctx.fillStyle = q.color;
      ctx.fillRect(q.cx, q.cy, q.size, q.size);
    }

    status.textContent = '';
    if (assembled < 1 || !reduce) {
      raf = requestAnimationFrame(frame);
    } else {
      raf = null; // static final frame under reduce-motion
    }
  }

  function start(img) { resize(); sample(img); t0 = 0; if (raf) cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }

  function loadSrc(src) {
    var img = new Image();
    img.onload = function () { start(img); };
    img.onerror = function () { status.textContent = 'تعذر تحميل الصورة.'; };
    img.src = src;
  }

  replayBtn.addEventListener('click', function () { t0 = 0; if (!raf) raf = requestAnimationFrame(frame); });
  reduceBox.addEventListener('change', function () { t0 = 0; if (!raf) raf = requestAnimationFrame(frame); });
  upload.addEventListener('change', function () {
    var f = upload.files && upload.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () { loadSrc(r.result); };
    r.readAsDataURL(f);
  });
  window.addEventListener('resize', function () { if (particles.length) { resize(); if (!raf) raf = requestAnimationFrame(frame); } });

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reduceBox.checked = true;
  }
  try { if (new URLSearchParams(location.search).has('t')) reduceBox.checked = true; } catch (e) {}
  loadSrc('../amer.jpg');
})();
