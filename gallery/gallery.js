(() => {
  const cards = [...document.querySelectorAll('.pcard')];
  if (!cards.length) return;
  const input = document.getElementById('q');
  const chips = [...document.querySelectorAll('.chips button')];
  const countEl = document.getElementById('shown');
  const moreBtn = document.getElementById('more');
  const PAGE = 60;
  let cat = 'all', shown = PAGE;
  const fromHash = () => {
    const m = (location.hash || '').match(/cat=([a-z]+)/);
    return m && document.querySelector('.chips button[data-cat="' + m[1] + '"]') ? m[1] : null;
  };
  function apply() {
    const q = (input.value || '').trim().toLowerCase();
    let n = 0;
    cards.forEach(c => {
      const okCat = cat === 'all' || (cat === 'featured' ? c.dataset.featured === '1' : c.dataset.cat === cat);
      const okQ = !q || c.dataset.text.includes(q);
      const vis = okCat && okQ;
      c.dataset.match = vis ? '1' : '0';
      if (vis) { n++; c.hidden = n > shown; } else { c.hidden = true; }
    });
    countEl.textContent = n;
    if (moreBtn) moreBtn.hidden = n <= shown;
    document.querySelectorAll('.sec[data-cat]').forEach(s => {
      const vis = cards.filter(c => c.dataset.cat === s.dataset.cat && c.dataset.match === '1').length;
      const cnt = s.querySelector('.cnt');
      if (cnt) cnt.textContent = vis + ' مشروع';
      const note = s.querySelector('.catdesc');
      if (note) note.hidden = cat !== 'all';
      s.hidden = vis === 0 && !(note && cat === 'all');
    });
  }
  input.addEventListener('input', () => { shown = PAGE; apply(); });
  chips.forEach(b => b.addEventListener('click', () => {
    cat = b.dataset.cat; shown = PAGE;
    chips.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    apply();
  }));
  if (moreBtn) moreBtn.addEventListener('click', () => { shown += PAGE; apply(); });
  const h = fromHash();
  if (h) { cat = h; chips.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.cat === h))); }
  apply();
  window.addEventListener('hashchange', () => {
    const k = fromHash();
    if (k) { cat = k; chips.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.cat === k))); apply(); }
  });
})();
