/* Shared by the four "By industry" pages. Each part starts only if its element is on the page. */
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

  /* ---------- Canvas helpers (same as the home page) ---------- */
  function fit(canvas, onResize) {
    const S = { w: 1, h: 1, ctx: canvas.getContext('2d') };
    S.resize = function () {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      S.w = Math.max(1, canvas.clientWidth); S.h = Math.max(1, canvas.clientHeight);
      canvas.width = Math.round(S.w * dpr); canvas.height = Math.round(S.h * dpr);
      S.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (onResize) onResize();
    };
    if ('ResizeObserver' in window) new ResizeObserver(S.resize).observe(canvas);
    else window.addEventListener('resize', S.resize);
    return S;
  }
  // Runs draw(dtMs) each frame while on screen and motion is allowed; otherwise one still frame.
  function makeLoop(el, draw) {
    let raf = 0, last = 0, visible = !('IntersectionObserver' in window);
    function frame(t) { const dt = last ? Math.min(50, t - last) : 16; last = t; draw(dt); raf = requestAnimationFrame(frame); }
    function update() {
      const run = visible && !reduced;
      if (run && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
      if (!run) draw(0);
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; update(); }).observe(el);
    motionListeners.push(update);
    update();
  }

  /* PLACEHOLDER — city-grid canvas: slow-moving points of light on a dark grid. */
  function initCityCanvas(canvas, opts) {
    if (!canvas) return;
    const gap = opts.gap;
    let pts = [];
    function newPoint() {
      const horizontal = Math.random() < 0.5, span = horizontal ? S.h : S.w;
      return { horizontal: horizontal, line: Math.floor(Math.random() * (span / gap + 1)) * gap,
        pos: Math.random() * (horizontal ? S.w : S.h), speed: rand(6, 26) * (Math.random() < 0.5 ? -1 : 1),
        size: rand(0.9, 2.2), warm: Math.random() < 0.6 };
    }
    function seed() { const n = Math.round((S.w + S.h) / gap * opts.density); pts = []; for (let i = 0; i < n; i++) pts.push(newPoint()); }
    function draw(dt) {
      const c = S.ctx, w = S.w, h = S.h;
      c.clearRect(0, 0, w, h); c.lineWidth = 1;
      for (let x = 0, i = 0; x <= w; x += gap, i++) {
        c.strokeStyle = i % 4 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.045)';
        c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, h); c.stroke();
      }
      for (let y = 0, j = 0; y <= h; y += gap, j++) {
        c.strokeStyle = j % 4 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.045)';
        c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(w, y + 0.5); c.stroke();
      }
      for (const p of pts) {
        const len = p.horizontal ? w : h;
        p.pos += p.speed * dt / 1000;
        if (p.pos > len + 40) p.pos = -40; else if (p.pos < -40) p.pos = len + 40;
        const x = p.horizontal ? p.pos : p.line, y = p.horizontal ? p.line : p.pos;
        const tail = 34 * Math.sign(p.speed);
        const tx = p.horizontal ? x - tail : x, ty = p.horizontal ? y : y - tail;
        const rgb = p.warm ? '255,217,160' : '255,255,255';
        const g = c.createLinearGradient(x, y, tx, ty);
        g.addColorStop(0, 'rgba(' + rgb + ',0.55)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
        c.strokeStyle = g; c.lineWidth = p.size;
        c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
        const halo = c.createRadialGradient(x, y, 0, x, y, p.size * 7);
        halo.addColorStop(0, 'rgba(' + rgb + ',0.35)'); halo.addColorStop(1, 'rgba(' + rgb + ',0)');
        c.fillStyle = halo; c.beginPath(); c.arc(x, y, p.size * 7, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(' + rgb + ',0.95)'; c.beginPath(); c.arc(x, y, p.size, 0, 6.2832); c.fill();
      }
    }
    const S = fit(canvas, () => { seed(); draw(0); });
    S.resize();
    makeLoop(canvas, draw);
  }
  initCityCanvas($('#hero-canvas'), { gap: 56, density: 1.3 });
  initCityCanvas($('#closing-canvas'), { gap: 72, density: 0.8 });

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

  /* ---------- Consumer apps: filter chips toggle, and the count follows ---------- */
  (function initFilters() {
    const host = $('#mock-filters');
    if (!host) return;
    const chips = $$('button.chip', host), count = $('.count', host);
    function sync() {
      const n = chips.filter(c => c.getAttribute('aria-pressed') === 'true').length;
      count.textContent = n === 0 ? 'No filter set' : n === 1 ? '1 filter set' : n + ' filters set';
    }
    chips.forEach(c => c.addEventListener('click', () => {
      const on = c.getAttribute('aria-pressed') !== 'true';
      c.setAttribute('aria-pressed', String(on)); c.classList.toggle('on', on); sync();
    }));
    sync();
  })();

  /* ---------- Cities: five questions, each a different view of the same map ----------
     PLACEHOLDER: the streets and places are drawn in code and are examples, not a real district. */
  (function initMap() {
    const map = $('#map'), list = $('#ask-list');
    if (!map || !list) return;
    // Streets, in percentages of the map. Main streets are wider.
    const V = [14, 36, 61, 84], H = [22, 50, 76];
    const streets = $('.streets', map);
    V.forEach((x, i) => { const s = document.createElement('i'); s.className = 'st' + (i === 1 ? ' main' : ''); s.style.cssText = 'top:0;bottom:0;left:' + x + '%;width:' + (i === 1 ? 3 : 1) + 'px'; streets.appendChild(s); });
    H.forEach((y, i) => { const s = document.createElement('i'); s.className = 'st' + (i === 1 ? ' main' : ''); s.style.cssText = 'left:0;right:0;top:' + y + '%;height:' + (i === 1 ? 3 : 1) + 'px'; streets.appendChild(s); });
    // Places: x, y, kind, then flags. Kinds: sit, play, learn, meet.
    // Flags: s = side street or upper floor, n = arrived this year, g = left this year,
    //        v = a kind no official category describes, then an optional tag for the price view.
    const P = [
      [18, 14, 'sit', ''], [27, 18, 'learn', 's', 'Walk-ups'], [44, 12, 'meet', ''], [56, 17, 'play', 'sn', '€14 an hour'],
      [70, 13, 'sit', 's'], [90, 18, 'learn', 'g'], [8, 33, 'play', 's'], [22, 40, 'sit', 'n', '2-hour limit'],
      [31, 30, 'meet', 'sv'], [41, 44, 'sit', ''], [52, 33, 'learn', 'sv'], [66, 41, 'play', '', 'HK$90 an hour'],
      [75, 30, 'sit', 'sg'], [92, 39, 'meet', 's'], [10, 57, 'learn', ''], [25, 62, 'play', 'sn', '¥1,600 an hour'],
      [40, 56, 'sit', ''], [47, 66, 'meet', 'sv'], [57, 58, 'sit', 'g'], [69, 64, 'learn', 's', 'Book ahead'],
      [80, 55, 'play', ''], [91, 66, 'sit', 'sn'], [6, 82, 'meet', 's'], [20, 88, 'sit', '', '£4 minimum spend'],
      [30, 80, 'learn', 'sn'], [43, 86, 'play', 's'], [55, 81, 'sit', ''], [68, 90, 'meet', 'g'],
      [77, 82, 'learn', 's', 'S$25 a class'], [93, 86, 'play', 's']
    ];
    P.forEach(p => {
      const flags = p[3], d = document.createElement('i');
      d.className = 'dot ' + p[2] + (flags.includes('s') ? ' side' : '') + (flags.includes('n') ? ' new' : '') + (flags.includes('g') ? ' gone' : '') + (flags.includes('v') ? ' novel' : '') + (p[4] ? ' priced' : '');
      d.style.left = p[0] + '%'; d.style.top = p[1] + '%';
      map.appendChild(d);
      if (p[4]) { const t = document.createElement('span'); t.className = 'tagm t1' + (p[0] > 60 ? ' left' : ''); t.textContent = p[4]; t.style.left = p[0] + '%'; t.style.top = p[1] + '%'; map.appendChild(t); }
    });
    const novel = document.createElement('span'); novel.className = 'tagm t4'; novel.textContent = 'No official category'; novel.style.left = '52%'; novel.style.top = '33%'; map.appendChild(novel);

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
    function stop() { clearInterval(auto); auto = 0; }
    buttons.forEach((b, k) => {
      b.addEventListener('click', () => { stop(); show(k); });
      b.addEventListener('mouseenter', () => { stop(); show(k); });
      b.addEventListener('focus', () => { stop(); show(k); });
    });
    show(0);
    // Until someone picks a question, the views take turns while the map is on screen.
    onceVisible(map, () => {
      if (reduced) return;
      auto = setInterval(() => { if (!document.hidden) show((Number(map.getAttribute('data-view')) + 1) % buttons.length); }, 3800);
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
