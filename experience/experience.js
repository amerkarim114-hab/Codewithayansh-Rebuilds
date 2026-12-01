/* AMER — The Engineering Experience: merged interactive systems + sound engine.
   Everything runs locally; files and goals never leave the device. */
(function () {
  function $(id) { return document.getElementById(id); }
  var root = $('xpRoot');

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('xpToast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ---------- starfield ---------- */
  var sky = $('xpStars'), sctx = sky.getContext('2d'), stars = [];
  function resizeSky() {
    var d = Math.min(devicePixelRatio || 1, 2);
    sky.width = innerWidth * d; sky.height = innerHeight * d;
    sctx.setTransform(d, 0, 0, d, 0, 0);
    stars = [];
    var n = Math.min(160, Math.floor(innerWidth / 7));
    for (var i = 0; i < n; i++) stars.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: Math.random() * 1.2 + .2, v: Math.random() * .2 + .04, a: Math.random() * .7 + .1 });
  }
  function drawStars() {
    sctx.clearRect(0, 0, innerWidth, innerHeight);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.y += s.v; if (s.y > innerHeight) { s.y = 0; s.x = Math.random() * innerWidth; }
      sctx.globalAlpha = s.a; sctx.fillStyle = '#b9eaff';
      sctx.beginPath(); sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); sctx.fill();
    }
    sctx.globalAlpha = 1;
    requestAnimationFrame(drawStars);
  }
  addEventListener('resize', resizeSky); resizeSky(); drawStars();

  /* ---------- 01 dream gift ---------- */
  var giftStep = 0, giftStage = $('xpGiftStage');
  function gift() {
    if (giftStep === 0) {
      giftStage.innerHTML = '<div style="font-size:2rem;animation:xp-bob 1s infinite">🌷🌷🌷<br>🌷🌷🌷</div>';
      giftStep = 1;
      setTimeout(function () {
        if (giftStep === 1) { giftStage.innerHTML = '<button class="xp-btn" id="xpGiftOpen" type="button">✉️ OPEN THE LETTER</button>'; $('xpGiftOpen').addEventListener('click', gift); giftStep = 2; }
      }, 950);
    } else if (giftStep === 2) {
      giftStage.innerHTML = '<div class="paper">Dear Amer,<br>كل خطوة في طريق الهندسة تستحق أن تُبنى بعناية. استمر في التعلّم والتجربة.<br><b>FUTURE ENGINEER — AK</b></div>';
      giftStep = 3;
    }
  }
  $('xpGiftBtn').addEventListener('click', gift);
  $('xpGiftReset').addEventListener('click', function () {
    giftStep = 0;
    giftStage.innerHTML = '<button class="heart-btn" id="xpGiftBtn" type="button">💜</button>';
    $('xpGiftBtn').addEventListener('click', gift);
  });

  /* ---------- 02 letter ---------- */
  var letterOpen = false;
  function toggleLetter() {
    letterOpen = !letterOpen;
    $('xpLetter').hidden = !letterOpen;
  }
  $('xpLetterBtn').addEventListener('click', toggleLetter);
  $('xpEnv').addEventListener('click', toggleLetter);
  $('xpEnv').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') toggleLetter(); });

  /* ---------- 03 progress ---------- */
  $('xpProgress').addEventListener('input', function (e) {
    $('xpMission').textContent = 'MISSION ' + e.target.value + '%';
  });

  /* ---------- 05 focus mode ---------- */
  var focusOn = false, sw = $('xpSwitch');
  function toggleFocus() {
    focusOn = !focusOn;
    sw.classList.toggle('on', focusOn);
    sw.setAttribute('aria-checked', focusOn ? 'true' : 'false');
    $('xpSwitchLabel').textContent = 'FOCUS MODE / ' + (focusOn ? 'ON' : 'OFF');
    root.classList.toggle('focused', focusOn);
    $('xpFocusStation').classList.add('keep');
  }
  sw.addEventListener('click', toggleFocus);
  sw.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') toggleFocus(); });

  /* ---------- 06 phrase ---------- */
  var alt = false;
  $('xpPhraseBtn').addEventListener('click', function () {
    alt = !alt;
    $('xpPhrase').innerHTML = alt ? 'I <span>♥</span> ENGINEERING' : 'I LOVE YOU';
  });

  /* ---------- 08 intention ---------- */
  var saved = null;
  try { saved = localStorage.getItem('xp-intention'); } catch (e) {}
  if (saved) $('xpGoalOut').textContent = 'CURRENT INTENTION / ' + saved;
  $('xpGoalBtn').addEventListener('click', function () {
    var v = $('xpGoal').value.trim();
    if (!v) { $('xpGoalOut').textContent = 'Write one clear goal first.'; return; }
    try { localStorage.setItem('xp-intention', v); } catch (e) {}
    $('xpGoalOut').textContent = 'CURRENT INTENTION / ' + v;
    $('xpGoal').value = '';
  });

  /* ---------- 09 sound engine ---------- */
  var audio = $('xpAudio'), tracks = [], idx = 0;
  var aCtx = null, analyser = null, freq = null, muted = false;
  function fmt(t) { return !Number.isFinite(t) ? '00:00' : String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0'); }

  function renderTracks() {
    $('xpTrackCount').textContent = tracks.length + ' TRACK' + (tracks.length === 1 ? '' : 'S');
    var pl = $('xpPlaylist'); pl.innerHTML = '';
    if (!tracks.length) { pl.innerHTML = '<div class="track">No tracks yet — add MP3, WAV, M4A…</div>'; return; }
    tracks.forEach(function (t, i) {
      var row = document.createElement('div');
      row.className = 'track' + (i === idx ? ' active' : '');
      var name = document.createElement('span'); name.textContent = (i === idx ? '▶ ' : '') + (i + 1) + '. ' + t.name;
      var st = document.createElement('span'); st.textContent = i === idx ? 'NOW' : '';
      row.append(name, st);
      row.addEventListener('click', function () { loadTrack(i, true); });
      pl.append(row);
    });
  }

  function loadTrack(i, autoplay) {
    if (!tracks.length) return;
    idx = ((i % tracks.length) + tracks.length) % tracks.length;
    audio.src = tracks[idx].url;
    $('xpSeekFill').style.width = '0';
    renderTracks();
    if (autoplay) playAudio();
  }

  $('xpMusic').addEventListener('change', function (e) {
    var added = 0;
    for (var f of e.target.files) {
      if (f.type.indexOf('audio/') === 0) { tracks.push({ name: f.name, url: URL.createObjectURL(f) }); added++; }
    }
    if (added) { loadTrack(tracks.length - 1, false); toast(added + ' track(s) added — on your device only.'); }
    else toast('No supported audio files selected.');
    e.target.value = '';
  });

  async function setupAudio() {
    if (!aCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { $('xpAudioStatus').textContent = 'Audio analysis unavailable in this browser; playback may still work.'; return; }
      aCtx = new AC();
      analyser = aCtx.createAnalyser();
      analyser.fftSize = 256; analyser.smoothingTimeConstant = .84;
      var srcNode = aCtx.createMediaElementSource(audio);
      srcNode.connect(analyser); analyser.connect(aCtx.destination);
      freq = new Uint8Array(analyser.frequencyBinCount);
    }
    if (aCtx.state === 'suspended') await aCtx.resume();
  }

  async function playAudio() {
    if (!tracks.length) { $('xpMusic').click(); return; }
    try {
      await setupAudio();
      await audio.play();
      $('xpPlay').textContent = 'Ⅱ';
      $('xpRecord').classList.add('playing');
      $('xpAudioStatus').textContent = 'LIVE AUDIO ANALYSIS ACTIVE — frequencies are driving the scene.';
    } catch (e) { toast('Tap play again to allow audio playback.'); }
  }
  function playPause() {
    if (audio.paused) playAudio();
    else { audio.pause(); $('xpPlay').textContent = '▶'; $('xpRecord').classList.remove('playing'); }
  }
  function nextTrack() { if (tracks.length) loadTrack(idx + 1, true); }
  function prevTrack() { if (tracks.length) loadTrack(idx - 1, true); }

  $('xpPlay').addEventListener('click', playPause);
  $('xpNext').addEventListener('click', nextTrack);
  $('xpPrev').addEventListener('click', prevTrack);
  $('xpMute').addEventListener('click', function () {
    muted = !muted; audio.muted = muted;
    $('xpMute').textContent = muted ? '🔇' : '🔊';
    toast(muted ? 'Audio muted' : 'Audio unmuted');
  });
  $('xpVol').addEventListener('input', function (e) { audio.volume = e.target.value / 100; });
  audio.volume = .9;

  audio.addEventListener('ended', nextTrack);
  audio.addEventListener('error', function () { if (tracks.length) toast('This file could not be played.'); });
  audio.addEventListener('timeupdate', function () {
    $('xpElapsed').textContent = fmt(audio.currentTime);
    $('xpTotal').textContent = fmt(audio.duration);
    $('xpSeekFill').style.width = (audio.duration ? audio.currentTime / audio.duration * 100 : 0) + '%';
  });
  $('xpSeek').addEventListener('click', function (e) {
    if (!audio.duration) return;
    var r = e.currentTarget.getBoundingClientRect();
    audio.currentTime = (e.clientX - r.left) / r.width * audio.duration;
  });

  /* ---------- visualizer ---------- */
  var wave = $('xpWave'), wctx = wave.getContext('2d'), level = 0;
  function visualizer() {
    var w = wave.clientWidth, h = wave.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (wave.width !== Math.floor(w * dpr)) { wave.width = Math.floor(w * dpr); wave.height = Math.floor(h * dpr); }
    wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wctx.clearRect(0, 0, w, h);
    var energy = 0;
    if (analyser && freq && !audio.paused) {
      analyser.getByteFrequencyData(freq);
      var sum = 0; for (var k = 0; k < freq.length; k++) sum += freq[k];
      energy = sum / (freq.length * 255);
    }
    level += (energy - level) * .18;
    var bars = 58, gap = 3, bw = (w - gap * (bars - 1)) / bars;
    for (var i = 0; i < bars; i++) {
      var v = (analyser && freq && !audio.paused) ? freq[Math.floor(i / bars * freq.length)] / 255 : .05 + Math.sin(Date.now() / 900 + i * .4) * .025;
      var bh = Math.max(3, v * h * .82 + level * 8), x = i * (bw + gap), y = (h - bh) / 2;
      var g = wctx.createLinearGradient(0, y, 0, y + bh);
      g.addColorStop(0, '#b59aff'); g.addColorStop(.55, '#76e6e8'); g.addColorStop(1, '#456d9b');
      wctx.fillStyle = g; wctx.globalAlpha = .5 + v * .5;
      wctx.fillRect(x, y, bw, bh);
    }
    wctx.globalAlpha = 1;
    $('xpRecord').style.filter = 'drop-shadow(0 0 ' + (8 + level * 35) + 'px #76e6e8)';
    requestAnimationFrame(visualizer);
  }
  visualizer();

  addEventListener('beforeunload', function () { tracks.forEach(function (t) { URL.revokeObjectURL(t.url); }); });
})();
