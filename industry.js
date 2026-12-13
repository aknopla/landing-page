/* Shared by the four "By industry" pages and the two other Solutions pages. Each part starts only if its element is on the page. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- Reduced motion ---------- */
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motionQuery.matches;
  const motionListeners = [];
  const onMotionChange = () => { reduced = motionQuery.matches; motionListeners.forEach(fn => fn()); };
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange);
  else if (motionQuery.addListener) motionQuery.addListener(onMotionChange);

  // Calls fn once, the first time el is on screen.
  function onceVisible(el, fn, threshold) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold: threshold || 0.3 });
    io.observe(el);
  }

  /* ---------- Scroll-triggered reveal ---------- */
  (function initReveal() {
    const items = $$('[data-reveal]');
    if (!('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(el => io.observe(el));
  })();

  /* ---------- AI: the prompt types itself, then the three things it needs light up ---------- */
  (function initPrompt() {
    const stage = $('#prompt-stage');
    if (!stage) return;
    const box = $('.prompt', stage), quote = $('blockquote', box);
    const done = () => { box.classList.add('typed'); stage.classList.add('typed'); };
    if (reduced) { done(); return; }
    // Split the text nodes into letters, keeping the highlighted spans in place.
    const letters = [];
    (function walk(node) {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split('').forEach(ch => { const s = document.createElement('span'); s.textContent = ch; s.style.visibility = 'hidden'; letters.push(s); frag.appendChild(s); });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    })(quote);
    quote.setAttribute('aria-label', quote.textContent);
    const caret = document.createElement('span'); caret.className = 'caret'; caret.setAttribute('aria-hidden', 'true');
    quote.insertBefore(caret, quote.firstChild);
    onceVisible(box, () => {
      let i = 0;
      (function type() {
        if (i >= letters.length) { setTimeout(done, 350); return; }
        const s = letters[i++]; s.style.visibility = ''; s.after(caret);
        setTimeout(type, s.textContent === ' ' ? 60 : rand(22, 52));
      })();
    }, 0.6);
  })();

  /* ---------- Example prices: no one currency. Each [data-rotate] cycles through its list. ---------- */
  (function initRotate() {
    const items = $$('[data-rotate]');
    if (!items.length) return;
    const state = items.map(el => ({ el: el, list: el.getAttribute('data-rotate').split('|'), i: 0 }));
    setInterval(() => {
      if (document.hidden) return;
      state.forEach(s => {
        s.i = (s.i + 1) % s.list.length;
        if (reduced) { s.el.textContent = s.list[s.i]; return; }
        s.el.classList.add('swap');
        setTimeout(() => { s.el.textContent = s.list[s.i]; s.el.classList.remove('swap'); }, 300);
      });
    }, 2600);
  })();

  /* ---------- AI: a field of the record opens to the evidence behind it, one at a time ---------- */
  (function initRecord() {
    const record = $('#record');
    if (!record) return;
    const rows = $$('tr.r', record);
    function open(row) {
      rows.forEach(r => {
        const on = r === row && !r.classList.contains('open');
        r.classList.toggle('open', on);
        r.nextElementSibling.classList.toggle('open', on);
        $('button', r).setAttribute('aria-expanded', String(on));
      });
    }
    rows.forEach(r => r.addEventListener('click', () => open(r)));
  })();

  /* ---------- AI: choosing what enters a training set, by age and by what a value rests on ---------- */
  (function initDataset() {
    const host = $('#dataset');
    if (!host) return;
    const ages = $$('[data-max]', host), bases = $$('[data-basis-on]', host), rows = $$('.vals li', host), count = $('.count', host);
    function sync() {
      const max = Number((ages.find(a => a.getAttribute('aria-pressed') === 'true') || ages[0]).getAttribute('data-max'));
      const allowed = bases.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.getAttribute('data-basis-on'));
      let n = 0;
      rows.forEach(li => {
        const ok = Number(li.getAttribute('data-age')) <= max && allowed.includes(li.getAttribute('data-basis'));
        li.classList.toggle('out', !ok); if (ok) n++;
      });
      count.textContent = n + ' of ' + rows.length + ' values selected';
    }
    function press(b, on) { b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); }
    ages.forEach(a => a.addEventListener('click', () => { ages.forEach(o => press(o, o === a)); sync(); }));
    bases.forEach(b => b.addEventListener('click', () => { press(b, b.getAttribute('aria-pressed') !== 'true'); sync(); }));
    sync();
  })();

  /* ---------- Consumer apps: the filter chips narrow the list under them ---------- */
  (function initFilters() {
    const host = $('#mock-filters');
    if (!host) return;
    const chips = $$('button.chip', host), rows = $$('.res', host), count = $('.count', host);
    function sync() {
      const need = chips.filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.getAttribute('data-f'));
      let n = 0;
      rows.forEach(r => {
        const has = r.getAttribute('data-has').split(' ');
        const ok = need.every(f => has.includes(f));
        r.classList.toggle('out', !ok); if (ok) n++;
      });
      count.textContent = n + ' of ' + rows.length + ' courts fit';
    }
    chips.forEach(c => c.addEventListener('click', () => {
      const on = c.getAttribute('aria-pressed') !== 'true';
      c.setAttribute('aria-pressed', String(on)); c.classList.toggle('on', on); sync();
    }));
    sync();
  })();

  /* ---------- A short feed of changes: the oldest row comes back in at the top ---------- */
  (function initFeed() {
    const feed = $('#feed');
    if (!feed) return;
    const list = $('ul', feed), ages = ['Just now', '6 min ago', '25 min ago', '1 hour ago', '2 hours ago'];
    let timer = 0, visible = false;
    function label() { $$('li', list).forEach((li, i) => { $('.when', li).textContent = ages[Math.min(i, ages.length - 1)]; }); }
    function step() {
      if (document.hidden) return;
      const li = list.lastElementChild;
      li.classList.remove('enter'); list.insertBefore(li, list.firstChild);
      void li.offsetWidth; li.classList.add('enter'); label();
    }
    function sync() {
      clearInterval(timer); timer = 0;
      if (visible && !reduced) timer = setInterval(step, 3400);
    }
    label();
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.3 }).observe(feed);
    motionListeners.push(sync);
  })();

  /* ---------- Location analytics: a cause and its mark on the chart light up together ---------- */
  (function initCauses() {
    const chart = $('#chart'), list = $('#causes');
    if (!chart || !list) return;
    const pins = $$('.pin', chart), items = $$('li', list);
    function hot(i) { pins.forEach((p, k) => p.classList.toggle('hot', k === i)); items.forEach((li, k) => li.classList.toggle('hot', k === i)); }
    [pins, items].forEach(set => set.forEach((el, i) => {
      el.addEventListener('mouseenter', () => hot(i));
      el.addEventListener('mouseleave', () => hot(-1));
      el.addEventListener('click', () => hot(i));
    }));
  })();

  /* ---------- Cities: five questions, each a different view of the same map ----------
     The district is drawn in code from a fixed seed: streets, blocks cut into lots, one park.
     It is an example, not a real place. */
  (function initMap() {
    const map = $('#map'), list = $('#ask-list');
    if (!map || !list) return;
    const NS = 'http://www.w3.org/2000/svg', W = 1000, H = 720, svg = $('svg', map);
    let seed = 11;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    const el = (name, attrs) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); svg.appendChild(n); return n; };
    // Streets: centre lines, with the second of each direction a main street.
    const VX = [150, 390, 640, 860], HY = [170, 370, 560];
    const half = (k, n) => (k < 0 || k >= n) ? 0 : (k === 1 ? 17 : 8);
    const xs = [-30].concat(VX, [W + 30]), ys = [-30].concat(HY, [H + 30]);
    const lots = [];
    for (let c = 0; c < xs.length - 1; c++) for (let r = 0; r < ys.length - 1; r++) {
      const x0 = xs[c] + half(c - 1, VX.length), x1 = xs[c + 1] - half(c, VX.length);
      const y0 = ys[r] + half(r - 1, HY.length), y1 = ys[r + 1] - half(r, HY.length);
      if (c === 3 && r === 1) {                                   // the park
        el('rect', { class: 'park', x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: 6 });
        for (let t = 0; t < 16; t++) el('circle', { class: 'tree', cx: x0 + 16 + rnd() * (x1 - x0 - 32), cy: y0 + 16 + rnd() * (y1 - y0 - 32), r: 5 + rnd() * 6 });
        continue;
      }
      const cols = Math.max(1, Math.round((x1 - x0) / (62 + rnd() * 46))), rows = (y1 - y0) > 150 ? 2 : 1;
      const cuts = [0]; for (let i = 1; i < cols; i++) cuts.push((i + (rnd() - 0.5) * 0.36) / cols); cuts.push(1);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        if (rnd() < 0.06) continue;                               // a gap: a yard or a lane
        const split = rows === 2 ? 0.5 + (rnd() - 0.5) * 0.16 : 1;
        const lx = x0 + (x1 - x0) * cuts[i] + 2, lw = (x1 - x0) * (cuts[i + 1] - cuts[i]) - 4;
        const ly = j === 0 ? y0 + 0 : y0 + (y1 - y0) * split + 2, lh = rows === 1 ? (y1 - y0) : (j === 0 ? (y1 - y0) * split - 2 : (y1 - y0) * (1 - split) - 2);
        if (lx + lw < 6 || ly + lh < 6 || lx > W - 6 || ly > H - 6) continue;
        lots.push({ c: c, r: r, cx: lx + lw / 2, cy: ly + lh / 2, node: el('rect', { class: 'lot', x: lx, y: ly, width: lw, height: lh, rx: 3 }) });
      }
    }
    const t1 = el('text', { class: 'stname', x: 660, y: 374.5 }); t1.textContent = 'Marlow Street';
    const t2 = el('text', { class: 'stname', x: 0, y: 0, transform: 'translate(394.5 300) rotate(-90)' }); t2.textContent = 'Tanner Lane';

    // Places sit on lots that are well inside the frame.
    const inside = lots.filter(l => l.cx > 40 && l.cx < W - 40 && l.cy > 40 && l.cy < H - 70);
    for (let i = inside.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = inside[i]; inside[i] = inside[j]; inside[j] = t; }
    const kinds = ['sit', 'play', 'learn', 'meet'];
    const tags = ['Walk-ups', '€14 an hour', '2-hour limit', 'HK$90 an hour', '¥1,600 an hour', 'Book ahead', '£4 minimum spend', 'S$25 a class'];
    let novel = 0, tagged = 0;
    inside.slice(0, 34).forEach((l, i) => {
      const f = { side: rnd() < 0.42, novel: false, new: false, gone: false, priced: false };
      const roll = rnd(); if (roll < 0.17) f.new = true; else if (roll < 0.28) f.gone = true;
      if (l.c === 2 && l.r === 2 && novel < 3) { f.novel = true; novel++; }
      if (!f.gone && tagged < tags.length && i % 4 === 0) { f.priced = true; }
      const names = Object.keys(f).filter(k => f[k]).join(' ');
      l.node.setAttribute('class', 'lot ' + names);
      const d = document.createElement('i'); d.className = 'dot ' + kinds[i % 4] + ' ' + names;
      d.style.left = (l.cx / W * 100) + '%'; d.style.top = (l.cy / H * 100) + '%'; map.appendChild(d);
      const tag = (text, cls) => { const t = document.createElement('span'); t.className = 'tagm ' + cls + (l.cx > W * 0.62 ? ' left' : ''); t.textContent = text; t.style.left = d.style.left; t.style.top = d.style.top; map.appendChild(t); };
      if (f.priced) tag(tags[tagged++], 't1');
      if (f.novel && novel === 2) tag('No official category', 't4');
    });

    const captions = [
      '<span><i class="key"></i>Sit</span><span><i class="key play"></i>Play</span><span><i class="key learn"></i>Learn</span><span><i class="key meet"></i>Meet</span>',
      '<span><i class="key lit"></i>Price and terms, place by place</span>',
      '<span><i class="key lit"></i>Upper floors and side streets</span>',
      '<span><i class="key lit"></i>Arrived this year</span><span><i class="key hollow"></i>Left this year</span>',
      '<span><i class="key lit"></i>A kind of place with no official category</span>'
    ];
    const caption = $('.caption', map), buttons = $$('button', list);
    let auto = 0;
    function show(n) {
      map.setAttribute('data-view', String(n));
      caption.innerHTML = captions[n];
      buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === n)));
    }
    function stop() { clearInterval(auto); auto = 0; list.classList.remove('auto'); }
    buttons.forEach((b, k) => {
      b.addEventListener('click', () => { stop(); show(k); });
      b.addEventListener('mouseenter', () => { stop(); show(k); });
      b.addEventListener('focus', () => { stop(); show(k); });
    });
    show(Number(map.getAttribute('data-view')) || 0);
    // Until someone picks a question, the views take turns while the map is on screen.
    onceVisible(map, () => {
      if (reduced) return;
      list.classList.add('auto');
      auto = setInterval(() => { if (!document.hidden) show((Number(map.getAttribute('data-view')) + 1) % buttons.length); }, 4200);
    }, 0.4);
  })();

  /* ---------- Top bar ---------- */
  (function initTopbar() {
    const bar = $('#topbar'), nav = $('#site-nav'), button = $('#menu-button');
    const groups = $$('.nav-group', nav);
    const onScroll = () => bar.classList.toggle('scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    function setMenu(open) { nav.classList.toggle('open', open); button.setAttribute('aria-expanded', String(open)); }
    button.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
    // Links that still point to "#" keep the page where it is.
    document.addEventListener('click', e => {
      const link = e.target.closest ? e.target.closest('a[href="#"]') : null;
      if (link) e.preventDefault();
      const group = link && link.classList.contains('nav-trigger') ? link.parentElement : null;
      groups.forEach(g => g.classList.toggle('open', g === group && !g.classList.contains('open')));
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        groups.forEach(g => g.classList.remove('open'));
        if (document.activeElement && nav.contains(document.activeElement)) document.activeElement.blur();
        setMenu(false);
      }
    });
  })();
})();
