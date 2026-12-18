/*! AK Motion Layer v1.0 — motion.js
 *  One drop-in file that gives a static page real, restrained motion.
 *
 *  Install (two lines, nothing else):
 *      <link rel="stylesheet" href="motion.css">
 *      <script src="motion.js" defer></script>
 *
 *  What it does, and why:
 *    - Reveal: sections compose themselves as they enter (stagger 55-60ms,
 *      capped) so the eye is led down the page instead of hitting a wall of cards.
 *    - Heading rule: the small gold bar under each h2 draws in once, marking
 *      the start of a section.
 *    - Cards/buttons: press and hover feedback so the page feels alive to touch.
 *    - Ambient drift: slow movement on decorative layers only (class="akm-amb").
 *    - Count-up: <b data-akm-count>500</b> counts once when it comes into view.
 *    - Parallax: data-akm-parallax="0.12" on a decorative layer, scroll-linked.
 *
 *  Honest defaults:
 *    - prefers-reduced-motion: reduce -> this file does nothing at all.
 *    - No IntersectionObserver -> nothing is hidden, page is unchanged.
 *    - Nothing is hidden until this file has run, so content can never be
 *      trapped invisible by a JS or CSS failure.
 *    - Animates opacity/transform only: no layout shift, no reflow on scroll.
 *
 *  Opt out anywhere with data-akm="off".
 */
(function (w, d) {
  'use strict';
  var root = d.documentElement;
  if (!w.IntersectionObserver || !d.querySelectorAll) return;
  var mq = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)');
  if (mq && mq.matches) return;

  var IO = w.IntersectionObserver;
  var vh = w.innerHeight || 800;
  var SKIP_TAGS = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|CANVAS|LINK|META|BR|HR|IFRAME|VIDEO|AUDIO|IMG)$/;
  var BLOCK_CLASSES = /(^|\s)(card|letter|wr|pj|ccard|qd|chips|filters|ctabs|stats|badges|eco-meta)(\s|$)/;

  root.classList.add('akm');

  function off(el) { return el.getAttribute('data-akm') === 'off'; }
  function usable(el) {
    return el && !SKIP_TAGS.test(el.tagName) && !off(el) && !el.hidden &&
           !el.classList.contains('akm-amb');
  }
  function kids(el) {
    var out = [], n = el.children, i;
    for (i = 0; i < n.length; i++) out.push(n[i]);
    return out;
  }

  /* ---------- 1. build the reveal plan ---------------------------------- */
  var plan = [];
  function push(el, delay, isHeading) {
    if (!usable(el)) return;
    if (isHeading) el.classList.add('akm-h');
    if (delay) el.style.setProperty('--akm-d', delay + 'ms');
    el.classList.add('akm-r');
    plan.push(el);
  }

  var secs = d.querySelectorAll('main > section, body > section');
  if (!secs.length) secs = d.querySelectorAll('main > *');
  for (var s = 0; s < secs.length; s++) {
    var sec = secs[s];
    if (off(sec)) continue;
    var list = kids(sec), base = 0, i, k;
    for (i = 0; i < list.length; i++) {
      k = list[i];
      if (!usable(k)) continue;
      var sub = kids(k);
      var isBox = /^(UL|OL|DIV|ARTICLE|FIGURE)$/.test(k.tagName) &&
                  sub.length > 1 && sub.length <= 8 &&
                  !BLOCK_CLASSES.test(k.className || '');
      if (isBox) {
        for (var j = 0; j < sub.length; j++) {
          if (usable(sub[j])) push(sub[j], base + j * 55, false);
        }
      } else {
        push(k, base, k.tagName === 'H2' || k.tagName === 'H1');
      }
      base = Math.min(base + 60, 300);
    }
  }

  /* ---------- 2. leave the first screen alone --------------------------- */
  /* Anything already on screen keeps its paint: no flash, no LCP delay. */
  var io = new IO(function (entries) {
    for (var e = 0; e < entries.length; e++) {
      var entry = entries[e];
      if (!entry.isIntersecting) continue;
      io.unobserve(entry.target);
      show(entry.target);
    }
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });

  function show(el) {
    el.classList.add('akm-on');
    var delay = parseFloat(el.style.getPropertyValue('--akm-d')) || 0;
    setTimeout(function () { el.classList.add('akm-done'); }, delay + 820);
  }

  var observe = [];
  for (i = 0; i < plan.length; i++) {
    var r = plan[i].getBoundingClientRect();
    if (r.top < vh * 0.88 && r.bottom > 0) {
      plan[i].classList.remove('akm-r');
      plan[i].classList.remove('akm-h');
      plan[i].style.removeProperty('--akm-d');
    } else {
      observe.push(plan[i]);
    }
  }
  for (i = 0; i < observe.length; i++) io.observe(observe[i]);

  /* ---------- 3. folded sections animate their content when opened ------- */
  /* A collapsed <details> has no visible body, so its cards can't reveal on
     scroll. Instead they compose themselves the moment the section opens. */
  function wireFold(f) {
    if (off(f)) return;
    var body = f.querySelector('.fold-body') || f.lastElementChild;
    if (!body || body.tagName === 'SUMMARY') return;
    var played = false;
    function play() {
      if (played) return;
      played = true;
      var ks = kids(body), shown = [], n = 0, k;
      for (var q = 0; q < ks.length; q++) {
        k = ks[q];
        if (!usable(k)) continue;
        k.classList.add('akm-r');
        k.style.setProperty('--akm-d', Math.min(n * 60, 240) + 'ms');
        shown.push(k);
        n++;
      }
      w.requestAnimationFrame(function () {
        w.requestAnimationFrame(function () {
          for (var z = 0; z < shown.length; z++) {
            shown[z].classList.add('akm-on');
            (function (el, dly) {
              setTimeout(function () { el.classList.add('akm-done'); }, dly + 900);
            })(shown[z], Math.min(z * 60, 240));
          }
        });
      });
    }
    f.addEventListener('toggle', function () { if (f.open) play(); });
    if (f.open) play();
  }
  var folds = d.querySelectorAll('details.fold, details[data-akm-fold]');
  for (i = 0; i < folds.length; i++) wireFold(folds[i]);

  /* ---------- 4. ambient layers rest while off screen -------------------- */
  var amb = d.querySelectorAll('.akm-amb');
  if (amb.length) {
    var ambIO = new IO(function (entries) {
      for (var e = 0; e < entries.length; e++) {
        entries[e].target.style.animationPlayState =
          entries[e].isIntersecting ? 'running' : 'paused';
      }
    }, { threshold: 0 });
    for (i = 0; i < amb.length; i++) ambIO.observe(amb[i]);
  }

  /* ---------- 4. numbers that count up ---------------------------------- */
  var AR = '٠١٢٣٤٥٦٧٨٩', LA = '0123456789';
  function toLatin(t) {
    return t.replace(/[٠-٩]/g, function (c) { return LA.charAt(AR.indexOf(c)); });
  }
  var nums = d.querySelectorAll('[data-akm-count]');
  function countUp(el) {
    var raw = String(el.getAttribute('data-akm-count') || el.textContent);
    var m = toLatin(raw).match(/[0-9][0-9,]*/);
    if (!m) return;
    var target = parseInt(m[0].replace(/,/g, ''), 10);
    if (!(target > 1)) return;
    var pre = raw.slice(0, m.index), post = raw.slice(m.index + m[0].length);
    var arabic = /[٠-٩]/.test(raw);
    function fmt(n) {
      var s = String(n);
      if (arabic) s = s.replace(/[0-9]/g, function (c) { return AR.charAt(+c); });
      return pre + s + post;
    }
    var t0 = 0, dur = 900;
    function frame(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(target * eased));
      if (p < 1) w.requestAnimationFrame(frame);
      else el.textContent = raw;
    }
    w.requestAnimationFrame(frame);
  }
  if (nums.length) {
    var numIO = new IO(function (entries) {
      for (var e = 0; e < entries.length; e++) {
        if (!entries[e].isIntersecting) continue;
        numIO.unobserve(entries[e].target);
        countUp(entries[e].target);
      }
    }, { threshold: 0.4 });
    for (i = 0; i < nums.length; i++) numIO.observe(nums[i]);
  }

  /* ---------- 5. scroll progress + parallax (one scroll listener) -------- */
  var bar = d.createElement('div');
  bar.className = 'akm-progress';
  bar.setAttribute('aria-hidden', 'true');
  d.body.appendChild(bar);

  var layers = d.querySelectorAll('[data-akm-parallax]');
  var hoverless = w.matchMedia && w.matchMedia('(hover: none)').matches;
  var ticking = false;
  var draw = function () {
    ticking = false;
    var max = d.documentElement.scrollHeight - vh;
    var y = w.pageYOffset || d.documentElement.scrollTop || 0;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0).toFixed(4) + ')';
    for (var l = 0; l < layers.length; l++) {
      var el = layers[l], b = el.getBoundingClientRect();
      var speed = parseFloat(el.getAttribute('data-akm-parallax')) || 0.1;
      el.style.transform = 'translate3d(0,' + ((b.top + b.height / 2 - vh / 2) * speed).toFixed(1) + 'px,0)';
    }
  };
  function onScroll() {
    if (!ticking) { ticking = true; w.requestAnimationFrame(draw); }
  }
  w.addEventListener('scroll', onScroll, { passive: true });
  w.addEventListener('resize', onScroll, { passive: true });
  if (hoverless) layers = [];
  draw();
})(window, document);
