/* Orbit — Solar System Explorer
   Hand-written in plain JavaScript. No libraries, no build step.
   Author: Amer Karim */

(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var TILT = 0.45;                       // vertical squash that gives the flat plane a 3D feel
  var START = Date.UTC(2026, 10, 28);    // simulation begins 28 Nov 2026
  var DAY_MS = 86400000;

  /* ------------------------------------------------------------------ data */

  var SUN = {
    id: 'sun',
    name: 'Sun',
    kind: 'Star',
    radius: 26,
    color: '#ffc46b',
    stats: [
      ['Diameter', '1,392,700 km'],
      ['Mass', '333,000 Earths'],
      ['Surface temp.', '5,500 °C'],
      ['Core temp.', '15 million °C'],
      ['Age', '4.6 billion years']
    ],
    desc: 'The star at the centre of the system. It holds 99.8% of the mass here, and its gravity sets the pace of every orbit on this map.'
  };

  var PLANETS = [
    {
      id: 'mercury', name: 'Mercury', kind: 'Planet',
      aAU: 0.387, e: 0.206, period: 87.97, radius: 4.2,
      color: '#b8b0a4', light: '#ddd5c8', shade: '#4d4740',
      angle0: 0.8,
      stats: [['Diameter', '4,879 km'], ['Distance from Sun', '57.9 million km'], ['Day length', '58.6 Earth days'], ['Year length', '88 Earth days'], ['Moons', '0'], ['Temperature', '-173 to 427 °C']],
      desc: 'The smallest planet and the closest to the Sun. With almost no atmosphere to hold heat, its surface swings from scorching noon to a freezing night.'
    },
    {
      id: 'venus', name: 'Venus', kind: 'Planet',
      aAU: 0.723, e: 0.007, period: 224.7, radius: 6.6,
      color: '#e6c07a', light: '#ffe7b4', shade: '#7a5c22',
      angle0: 2.1,
      stats: [['Diameter', '12,104 km'], ['Distance from Sun', '108.2 million km'], ['Day length', '243 Earth days'], ['Year length', '224.7 Earth days'], ['Moons', '0'], ['Temperature', '464 °C average']],
      desc: 'Earth’s near-twin in size, wrapped in a thick carbon-dioxide blanket. The greenhouse effect makes it the hottest planet, and it spins backwards.'
    },
    {
      id: 'earth', name: 'Earth', kind: 'Planet',
      aAU: 1, e: 0.017, period: 365.25, radius: 7,
      color: '#5aa9e6', light: '#a8dcff', shade: '#123a5c',
      angle0: 4.4,
      stats: [['Diameter', '12,742 km'], ['Distance from Sun', '149.6 million km'], ['Day length', '24 hours'], ['Year length', '365.25 days'], ['Moons', '1'], ['Temperature', '-88 to 58 °C']],
      desc: 'The only world we know of with liquid water on the surface and life. Its single large moon steadies the tilt that gives us seasons.'
    },
    {
      id: 'mars', name: 'Mars', kind: 'Planet',
      aAU: 1.524, e: 0.093, period: 687, radius: 5.4,
      color: '#d2683f', light: '#ff9f6d', shade: '#5c2415',
      angle0: 5.6,
      stats: [['Diameter', '6,779 km'], ['Distance from Sun', '227.9 million km'], ['Day length', '24.6 hours'], ['Year length', '687 Earth days'], ['Moons', '2'], ['Temperature', '-140 to 20 °C']],
      desc: 'A cold desert with the tallest volcano and the deepest canyon in the solar system. Rust in its dust gives the planet its colour.'
    },
    {
      id: 'jupiter', name: 'Jupiter', kind: 'Gas giant',
      aAU: 5.203, e: 0.049, period: 4332.6, radius: 16,
      color: '#d8b08c', light: '#f6dcc0', shade: '#6b4a31',
      angle0: 1.2, bands: true,
      stats: [['Diameter', '139,820 km'], ['Distance from Sun', '778.5 million km'], ['Day length', '9.9 hours'], ['Year length', '11.9 Earth years'], ['Moons', '95 known'], ['Temperature', '-145 °C']],
      desc: 'The giant of the family, more massive than every other planet combined. Its Great Red Spot is a storm wider than Earth that has run for centuries.'
    },
    {
      id: 'saturn', name: 'Saturn', kind: 'Gas giant',
      aAU: 9.537, e: 0.056, period: 10759, radius: 14,
      color: '#e3cf9a', light: '#fbeec5', shade: '#7b6634',
      angle0: 3.3, rings: true,
      stats: [['Diameter', '116,460 km'], ['Distance from Sun', '1.43 billion km'], ['Day length', '10.7 hours'], ['Year length', '29.5 Earth years'], ['Moons', '146 known'], ['Temperature', '-178 °C']],
      desc: 'A gas giant light enough to float on water, circled by rings of ice and rock only tens of metres thick in places.'
    },
    {
      id: 'uranus', name: 'Uranus', kind: 'Ice giant',
      aAU: 19.19, e: 0.047, period: 30687, radius: 10,
      color: '#8fd4dd', light: '#cdf3f8', shade: '#2f6a74',
      angle0: 0.2,
      stats: [['Diameter', '50,724 km'], ['Distance from Sun', '2.87 billion km'], ['Day length', '17.2 hours'], ['Year length', '84 Earth years'], ['Moons', '28 known'], ['Temperature', '-195 °C']],
      desc: 'Tipped almost onto its side, Uranus rolls around the Sun instead of spinning upright, which gives it 21-year-long seasons.'
    },
    {
      id: 'neptune', name: 'Neptune', kind: 'Ice giant',
      aAU: 30.07, e: 0.009, period: 60190, radius: 9.5,
      color: '#4a6fe0', light: '#8aa6ff', shade: '#152a63',
      angle0: 2.7,
      stats: [['Diameter', '49,244 km'], ['Distance from Sun', '4.5 billion km'], ['Day length', '16.1 hours'], ['Year length', '164.8 Earth years'], ['Moons', '16 known'], ['Temperature', '-200 °C']],
      desc: 'The farthest planet, found by mathematics before anyone saw it. Winds here reach 2,000 km/h, the fastest measured in the solar system.'
    }
  ];

  /* ------------------------------------------------------------- elements */

  var canvas = document.getElementById('sky');
  var ctx = canvas.getContext('2d');
  var infoEl = document.getElementById('info');
  var dateEl = document.getElementById('sim-date');
  var rateEl = document.getElementById('sim-rate');
  var playBtn = document.getElementById('btn-play');
  var resetBtn = document.getElementById('btn-reset');
  var speedEl = document.getElementById('speed');
  var focusEl = document.getElementById('focus');
  var orbitsEl = document.getElementById('toggle-orbits');
  var labelsEl = document.getElementById('toggle-labels');

  var ICON_PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';
  var ICON_PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.2 19 12 8 18.8z"/></svg>';

  /* ---------------------------------------------------------------- state */

  var state = {
    days: 0,
    rate: 3.2,
    playing: true,
    showOrbits: true,
    showLabels: true,
    zoom: 1,
    panX: 0,
    panY: 0,
    targetZoom: 1,
    targetPanX: 0,
    targetPanY: 0,
    selected: null,
    hover: null,
    stars: [],
    w: 1,
    h: 1,
    dpr: 1,
    dragging: false,
    dragMoved: 0,
    lastX: 0,
    lastY: 0
  };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------ geometry */

  // Display orbit radius. Real distances are compressed so the inner planets
  // stay visible next to Neptune, while keeping their order and spacing.
  function orbitRadius(aAU) {
    return 62 + 68 * Math.pow(aAU, 0.55);
  }

  function planetPosition(p, days) {
    var theta = p.angle0 + TAU * (days / p.period);
    var a = orbitRadius(p.aAU);
    var r = a * (1 - p.e * p.e) / (1 + p.e * Math.cos(theta));
    return { theta: theta, x: r * Math.cos(theta), z: r * Math.sin(theta) };
  }

  function baseScale() {
    return Math.min(state.w / 1120, state.h / 760);
  }

  function project(x, z) {
    var s = baseScale() * state.zoom;
    return {
      x: state.w / 2 + state.panX + x * s,
      y: state.h / 2 + state.panY + z * s * TILT,
      s: s
    };
  }

  function sunScreen() {
    return project(0, 0);
  }

  /* --------------------------------------------------------------- stars */

  function makeStars() {
    var count = Math.round((state.w * state.h) / 5200);
    count = Math.max(90, Math.min(count, 520));
    var stars = [];
    for (var i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * state.w,
        y: Math.random() * state.h,
        r: Math.random() * 1.2 + 0.25,
        a: Math.random() * 0.55 + 0.2,
        phase: Math.random() * TAU,
        speed: 0.4 + Math.random() * 1.2
      });
    }
    state.stars = stars;
  }

  function drawStars(t) {
    for (var i = 0; i < state.stars.length; i++) {
      var st = state.stars[i];
      var twinkle = reduceMotion ? 1 : 0.75 + 0.25 * Math.sin(t * st.speed + st.phase);
      ctx.globalAlpha = st.a * twinkle;
      ctx.fillStyle = '#dce9ff';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------- drawing */

  function drawOrbit(p) {
    var a = orbitRadius(p.aAU);
    var b = a * Math.sqrt(1 - p.e * p.e);
    var c = a * p.e;
    var isSelected = state.selected && state.selected.id === p.id;

    ctx.beginPath();
    for (var i = 0; i <= 128; i++) {
      var ang = (i / 128) * TAU;
      var x = a * Math.cos(ang) - c;
      var z = b * Math.sin(ang);
      var pt = project(x, z);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = isSelected ? 'rgba(95, 227, 255, 0.55)' : 'rgba(140, 170, 210, 0.16)';
    ctx.lineWidth = isSelected ? 1.4 : 1;
    ctx.stroke();
  }

  function drawSun(t) {
    var c = sunScreen();
    var r = Math.max(6, SUN.radius * c.s);
    var pulse = reduceMotion ? 1 : 1 + 0.02 * Math.sin(t * 1.6);

    var glow = ctx.createRadialGradient(c.x, c.y, r * 0.2, c.x, c.y, r * 4.6);
    glow.addColorStop(0, 'rgba(255, 190, 90, 0.5)');
    glow.addColorStop(0.35, 'rgba(255, 150, 60, 0.14)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r * 4.6, 0, TAU);
    ctx.fill();

    var core = ctx.createRadialGradient(c.x - r * 0.25, c.y - r * 0.3, r * 0.1, c.x, c.y, r * pulse);
    core.addColorStop(0, '#fff7dd');
    core.addColorStop(0.55, '#ffd177');
    core.addColorStop(1, '#e08a2c');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r * pulse, 0, TAU);
    ctx.fill();
  }

  function drawPlanet(p, pos) {
    var pt = project(pos.x, pos.z);
    var r = Math.max(2.4, p.radius * pt.s);
    var sun = sunScreen();

    // direction from planet toward the sun, used for the lit side
    var dx = sun.x - pt.x;
    var dy = sun.y - pt.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    dx /= len; dy /= len;

    if (p.rings) drawRings(pt, r, true);

    var grad = ctx.createRadialGradient(
      pt.x + dx * r * 0.45, pt.y + dy * r * 0.45, r * 0.08,
      pt.x, pt.y, r * 1.06
    );
    grad.addColorStop(0, p.light);
    grad.addColorStop(0.55, p.color);
    grad.addColorStop(1, p.shade);

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, TAU);
    ctx.fillStyle = grad;
    ctx.fill();

    if (p.bands && r > 5) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, TAU);
      ctx.clip();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = p.shade;
      for (var i = -2; i <= 2; i++) {
        ctx.fillRect(pt.x - r, pt.y + (i * r) / 3.1 - r * 0.06, r * 2, r * 0.12);
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    if (p.rings) drawRings(pt, r, false);

    if (state.selected && state.selected.id === p.id) {
      ctx.beginPath();
      ctx.setLineDash([3, 4]);
      ctx.arc(pt.x, pt.y, r + 8, 0, TAU);
      ctx.strokeStyle = 'rgba(95, 227, 255, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawRings(pt, r, back) {
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.scale(1, TILT);
    var inner = r * 1.45;
    var outer = r * 2.25;
    var grad = ctx.createRadialGradient(0, 0, inner, 0, 0, outer);
    grad.addColorStop(0, 'rgba(230, 210, 165, 0.05)');
    grad.addColorStop(0.35, 'rgba(233, 214, 172, 0.55)');
    grad.addColorStop(0.7, 'rgba(205, 182, 138, 0.28)');
    grad.addColorStop(1, 'rgba(200, 180, 140, 0.02)');
    ctx.beginPath();
    if (back) ctx.arc(0, 0, outer, Math.PI, TAU);
    else ctx.arc(0, 0, outer, 0, Math.PI);
    ctx.arc(0, 0, inner, back ? 0 : Math.PI, back ? Math.PI : TAU, true);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  function drawLabel(p, pos, placed) {
    var pt = project(pos.x, pos.z);
    var r = Math.max(2.4, p.radius * pt.s);
    var isSelected = state.selected && state.selected.id === p.id;
    var text = p.name.toUpperCase();

    ctx.font = '600 11px "Inter", system-ui, sans-serif';
    var w = ctx.measureText(text).width;
    var offsets = [r + 13, -(r + 13)];
    var chosen = null;

    for (var i = 0; i < offsets.length; i++) {
      var box = { x: pt.x - w / 2 - 4, y: pt.y + offsets[i] - 8, w: w + 8, h: 16 };
      var clash = false;
      for (var j = 0; j < placed.length; j++) {
        var o = placed[j];
        if (box.x < o.x + o.w && box.x + box.w > o.x && box.y < o.y + o.h && box.y + box.h > o.y) {
          clash = true;
          break;
        }
      }
      if (!clash) { chosen = { y: pt.y + offsets[i], box: box }; break; }
    }

    if (!chosen) return;
    placed.push(chosen.box);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isSelected ? 'rgba(235, 246, 255, 0.95)' : 'rgba(178, 196, 219, 0.72)';
    ctx.fillText(text, pt.x, chosen.y);
  }

  function draw(t) {
    ctx.clearRect(0, 0, state.w, state.h);
    drawStars(t);

    if (state.showOrbits) {
      for (var i = 0; i < PLANETS.length; i++) drawOrbit(PLANETS[i]);
    }

    drawSun(t);

    var bodies = PLANETS.map(function (p) {
      return { p: p, pos: planetPosition(p, state.days) };
    });
    bodies.sort(function (a, b) { return a.pos.z - b.pos.z; });

    for (var j = 0; j < bodies.length; j++) drawPlanet(bodies[j].p, bodies[j].pos);

    if (state.showLabels) {
      var placed = [];
      for (var k = 0; k < bodies.length; k++) drawLabel(bodies[k].p, bodies[k].pos, placed);
    }
  }

  /* -------------------------------------------------------------- camera */

  function focusZoomFor(p) {
    if (p.aAU <= 0.75) return 2.9;
    if (p.aAU <= 1.6) return 2.5;
    if (p.aAU <= 6) return 2.1;
    return 1.8;
  }

  function updateCamera(dt) {
    if (state.selected && state.selected.id !== 'sun') {
      var pos = planetPosition(state.selected, state.days);
      var s = baseScale() * state.targetZoom;
      state.targetPanX = -pos.x * s;
      state.targetPanY = -pos.z * s * TILT;
      state.targetZoom = focusZoomFor(state.selected);
    } else if (state.selected && state.selected.id === 'sun') {
      state.targetPanX = 0;
      state.targetPanY = 0;
      state.targetZoom = 1.15;
    }

    var k = 1 - Math.exp(-dt * 5.5);
    state.zoom += (state.targetZoom - state.zoom) * k;
    state.panX += (state.targetPanX - state.panX) * k;
    state.panY += (state.targetPanY - state.panY) * k;
  }

  /* ---------------------------------------------------------------- info */

  function renderInfo(body) {
    var rows = body.stats.map(function (pair) {
      return '<li><span>' + pair[0] + '</span><strong>' + pair[1] + '</strong></li>';
    }).join('');

    infoEl.innerHTML =
      '<div class="info-head">' +
        '<span class="info-dot" style="background:' + body.color + ';color:' + body.color + '"></span>' +
        '<h2>' + body.name + '</h2>' +
        '<span class="info-kind">' + body.kind + '</span>' +
      '</div>' +
      '<p class="info-desc">' + body.desc + '</p>' +
      '<ul class="info-stats">' + rows + '</ul>';
  }

  function select(body) {
    state.selected = body;
    var narrow = window.matchMedia('(max-width: 780px)').matches;
    if (body) {
      renderInfo(body);
      focusEl.value = body.id;
      if (narrow) infoEl.classList.add('is-open');
    } else {
      infoEl.classList.remove('is-open');
      state.selected = null;
      state.targetZoom = 1;
      state.targetPanX = 0;
      state.targetPanY = 0;
      focusEl.value = 'free';
      renderInfo(SUN);
    }
  }

  /* ------------------------------------------------------------- readout */

  function formatDate(days) {
    var d = new Date(START + days * DAY_MS);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
  }

  function formatRate(rate) {
    if (rate < 1) return (rate * 24).toFixed(1) + ' h/s';
    if (rate < 10) return rate.toFixed(1) + ' d/s';
    if (rate < 100) return Math.round(rate) + ' d/s';
    return Math.round(rate) + ' d/s';
  }

  function updateReadout() {
    dateEl.textContent = formatDate(state.days);
    rateEl.textContent = state.playing ? formatRate(state.rate) : 'paused';
  }

  /* ------------------------------------------------------------ controls */

  function setPlaying(on) {
    state.playing = on;
    playBtn.innerHTML = on ? ICON_PAUSE : ICON_PLAY;
    playBtn.setAttribute('aria-label', on ? 'Pause the simulation' : 'Resume the simulation');
    playBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    updateReadout();
  }

  function setRateFromSlider(value) {
    state.rate = 0.02 * Math.pow(10, (value / 100) * 4);
    updateReadout();
  }

  function resetView() {
    state.selected = null;
    focusEl.value = 'free';
    state.targetZoom = 1;
    state.targetPanX = 0;
    state.targetPanY = 0;
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    renderInfo(SUN);
  }

  playBtn.addEventListener('click', function () { setPlaying(!state.playing); });
  resetBtn.addEventListener('click', resetView);
  speedEl.addEventListener('input', function () { setRateFromSlider(Number(speedEl.value)); });
  orbitsEl.addEventListener('change', function () { state.showOrbits = orbitsEl.checked; });
  labelsEl.addEventListener('change', function () { state.showLabels = labelsEl.checked; });

  focusEl.addEventListener('change', function () {
    var id = focusEl.value;
    if (id === 'free') { select(null); return; }
    if (id === 'sun') { select(SUN); return; }
    for (var i = 0; i < PLANETS.length; i++) {
      if (PLANETS[i].id === id) { select(PLANETS[i]); return; }
    }
  });

  /* ----------------------------------------------------------- pointer */

  function hitTest(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var mx = clientX - rect.left;
    var my = clientY - rect.top;
    var best = null;
    var bestDist = Infinity;

    for (var i = 0; i < PLANETS.length; i++) {
      var p = PLANETS[i];
      var pos = planetPosition(p, state.days);
      var pt = project(pos.x, pos.z);
      var r = Math.max(10, p.radius * pt.s + 8);
      var d = Math.hypot(pt.x - mx, pt.y - my);
      if (d < r && d < bestDist) { best = p; bestDist = d; }
    }

    if (!best) {
      var sun = sunScreen();
      var sunR = Math.max(14, SUN.radius * sun.s + 8);
      if (Math.hypot(sun.x - mx, sun.y - my) < sunR) best = SUN;
    }
    return best;
  }

  canvas.addEventListener('pointerdown', function (e) {
    state.dragging = true;
    state.dragMoved = 0;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!state.dragging) return;
    var dx = e.clientX - state.lastX;
    var dy = e.clientY - state.lastY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.dragMoved += Math.abs(dx) + Math.abs(dy);

    if (state.selected) {
      state.selected = null;
      focusEl.value = 'free';
      state.targetZoom = state.zoom;
    }

    state.panX += dx;
    state.panY += dy;
    state.targetPanX = state.panX;
    state.targetPanY = state.panY;
  });

  canvas.addEventListener('pointerup', function (e) {
    if (!state.dragging) return;
    state.dragging = false;
    if (state.dragMoved < 6) {
      var body = hitTest(e.clientX, e.clientY);
      select(body || null);
    }
  });

  canvas.addEventListener('pointercancel', function () { state.dragging = false; });

  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    var factor = Math.exp(-e.deltaY * 0.0015);
    var next = Math.min(9, Math.max(0.35, state.targetZoom * factor));
    state.targetZoom = next;
    if (state.selected && state.selected.id === 'sun') {
      state.targetPanX = 0;
      state.targetPanY = 0;
    }
  }, { passive: false });

  /* ---------------------------------------------------------- keyboard */

  window.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;

    if (e.code === 'Space') {
      e.preventDefault();
      setPlaying(!state.playing);
    } else if (e.key === '+' || e.key === '=') {
      state.targetZoom = Math.min(9, state.targetZoom * 1.2);
    } else if (e.key === '-' || e.key === '_') {
      state.targetZoom = Math.max(0.35, state.targetZoom / 1.2);
    } else if (e.key === 'Escape') {
      select(null);
    } else if (e.key === 'ArrowLeft') {
      state.targetPanX += 40; state.panX += 40;
    } else if (e.key === 'ArrowRight') {
      state.targetPanX -= 40; state.panX -= 40;
    } else if (e.key === 'ArrowUp') {
      state.targetPanY += 40; state.panY += 40;
    } else if (e.key === 'ArrowDown') {
      state.targetPanY -= 40; state.panY -= 40;
    }
  });

  /* ------------------------------------------------------------- resize */

  function resize() {
    var rect = canvas.getBoundingClientRect();
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.w = Math.max(1, rect.width);
    state.h = Math.max(1, rect.height);
    canvas.width = Math.round(state.w * state.dpr);
    canvas.height = Math.round(state.h * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    makeStars();
  }

  window.addEventListener('resize', resize);
  if (window.ResizeObserver) {
    new ResizeObserver(resize).observe(canvas.parentElement);
  }

  /* --------------------------------------------------------------- loop */

  var last = 0;

  function frame(now) {
    if (!last) last = now;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (state.playing) state.days += dt * state.rate;

    updateCamera(dt);
    draw(now / 1000);
    updateReadout();

    requestAnimationFrame(frame);
  }

  /* --------------------------------------------------------------- boot */

  function boot() {
    var i;
    for (i = 0; i < PLANETS.length; i++) {
      var opt = document.createElement('option');
      opt.value = PLANETS[i].id;
      opt.textContent = PLANETS[i].name;
      focusEl.appendChild(opt);
    }

    resize();
    renderInfo(SUN);
    setRateFromSlider(Number(speedEl.value));
    setPlaying(!reduceMotion);
    requestAnimationFrame(frame);
  }

  boot();
})();
