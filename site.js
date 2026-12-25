{
  const $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#17122b', RED = '#ff5436';

  // Focus outlines are for keyboard users only, never after a tap or click
  const keys = on => document.documentElement.classList.toggle('keys', on);
  addEventListener('keydown', () => keys(true), true); addEventListener('pointerdown', () => keys(false), true);

  // ---- Drawer: one section open at a time. On phones it opens under the tapped tile's row, and starts closed ----
  const ORDER = ['ai', 'data', 'trading', 'pear', 'hardware'];
  const NAMES = { ai: 'How I use AI', data: 'Data platforms', trading: 'Trading AI', pear: 'PEAR app', hardware: 'Hardware' };
  const phone = matchMedia('(max-width: 700px)'), drawer = $('drawer');
  const links = [...document.querySelectorAll('.tile')], tiles = links.map(a => a.parentNode);
  document.documentElement.classList.add('js');
  const slot = document.createElement('li'); slot.className = 'slot';
  let open = '';
  const beside = by => ORDER[(ORDER.indexOf(open) + by + ORDER.length) % ORDER.length];
  const place = () => {
    drawer.hidden = !open;
    if (phone.matches && open) {
      const i = ORDER.indexOf(open), last = tiles[Math.min(i | 1, tiles.length - 1)]; // tiles sit two to a row
      if (last.nextElementSibling !== slot) last.after(slot);
      if (drawer.parentNode !== slot) slot.append(drawer);
    } else { if (drawer.parentNode === slot) $('top').after(drawer); slot.remove(); }
  };
  const show = id => {
    open = id;
    ORDER.forEach(s => { $(s).hidden = s !== id; });
    links.forEach(a => { const on = a.hash === '#' + id; a.setAttribute('aria-current', on); a.setAttribute('aria-expanded', on); });
    place();
    if (!id) return;
    [['prev', 'Previous', -1], ['next', 'Next', 1]].forEach(([b, word, by]) => { const name = NAMES[beside(by)]; $(b).querySelector('span').textContent = name; $(b).setAttribute('aria-label', `${word}: ${name}`); });
    if (id === 'trading' && !still) run(true);
  };
  const go = (id, from) => {
    const tile = links[ORDER.indexOf(id)], was = tile.getBoundingClientRect().top;
    const closing = phone.matches && id === open && from === tile;
    show(closing ? '' : id);
    try { history.replaceState(null, '', closing ? location.pathname + location.search : '#' + id); } catch {}
    if (from !== tile) from?.focus({ preventScroll: true }); // moving the drawer drops focus from its buttons
    const smooth = { behavior: still ? 'auto' : 'smooth' };
    if (phone.matches) {
      if (from === tile) scrollBy(0, tile.getBoundingClientRect().top - was); // a section closing above must not move the tapped tile
      if (!closing) tile.scrollIntoView(smooth);
    } else if (from === $('next') || from === $('prev') || drawer.getBoundingClientRect().top > innerHeight * .6) drawer.scrollIntoView(smooth);
  };
  phone.addEventListener('change', () => show(open || (phone.matches ? '' : 'ai')));
  links.forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.hash.slice(1), a); }));
  $('next').addEventListener('click', e => go(beside(1), e.currentTarget));
  $('prev').addEventListener('click', e => go(beside(-1), e.currentTarget));
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (ORDER.includes(id)) go(id); });

  // ---- Capstone chart: every dot is one model, shown up to a chosen generation ----
  const MODELS = typeof EVOLUTION === 'undefined' ? [] : EVOLUTION.sort((a, b) => a[2] - b[2]);
  document.querySelectorAll('.train,.axis,#evo,.scrub').forEach(el => { el.hidden = !MODELS.length; });
  const LATE = [36, 56, 232], EARLY = [255, 198, 41];
  const wobble = i => Math.sin(i * 127.1) * .5; // softens the grid left by digitising
  const chart = (cv, labels) => {
    const me = { gen: 600, dots: [], live: false, base: document.createElement('canvas'), done: 0 }, foot = labels ? 28 : 6;
    me.draw = () => {
      const w = cv.clientWidth, h = cv.clientHeight, r = devicePixelRatio || 1, B = h - foot;
      if (!w || !h) return;
      if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
      const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
      if (labels) {
        c.font = '600 15px Gabarito,system-ui,sans-serif'; c.fillStyle = c.strokeStyle = INK;
        c.beginPath(); c.moveTo(8, 0); c.lineTo(8, B); c.lineTo(w, B); c.stroke();
        c.textAlign = 'right'; c.fillText('More profit in training', w, h - 8);
      }
      const size = labels ? Math.max(2.2, Math.min(5, w / 260)) : Math.max(1.4, w / 200);
      const dot = (to, o, s, col) => { to.fillStyle = col; to.beginPath(); to.arc(o.x, o.y, s, 0, 7); to.fill(); };
      // Settled dots are painted once onto a hidden copy, so each frame only draws the newest (red) ones
      const age = o => me.gen - o.n * 600, old = me.live ? 22 : 0, base = me.base, b = base.getContext('2d');
      if (base.width !== cv.width || base.height !== cv.height || (me.done && age(me.dots[me.done - 1]) < old)) { base.width = cv.width; base.height = cv.height; me.done = 0; }
      b.setTransform(r, 0, 0, r, 0, 0);
      for (; me.done < me.dots.length && age(me.dots[me.done]) >= old; me.done++) dot(b, me.dots[me.done], size, me.dots[me.done].col);
      if (base.width && base.height) c.drawImage(base, 0, 0, w, h);
      for (let i = me.done; i < me.dots.length && age(me.dots[i]) >= 0; i++) dot(c, me.dots[i], size * (1.9 - age(me.dots[i]) / 24), RED);
    };
    const layout = () => {
      const w = cv.clientWidth, B = cv.clientHeight - foot;
      me.dots = MODELS.map(([p, d, n], i) => ({
        x: 14 + Math.max(0, p + wobble(i) * .01) * (w - 34) / 1.08,
        y: B - Math.max(0, d + wobble(i + .5) * .008) * (B - 8) / .86, n,
        col: `rgb(${EARLY.map((e, k) => Math.round(e + (LATE[k] - e) * n))})`
      }));
      me.base.width = me.done = 0;
      me.draw();
    };
    me.watch = new ResizeObserver(layout); me.watch.observe(cv);
    return me;
  };
  const END = 622; // runs a little past 600 so the newest (red) dots settle into their color
  const mini = chart($('mini'), false), big = chart($('evo'), true);
  // The monitor on the bench loops the same timelapse: play, rest on the finished picture, fade, start again.
  // It runs at about 30 frames a second, and stops while it is off screen
  if (!still && MODELS.length) {
    const cv = $('mini'), REST = 420, FADE = 50;
    let at = 1, last = 0, frame = 0;
    const step = t => {
      frame = requestAnimationFrame(step);
      if (last && t - last < 32) return;
      if (last) at += Math.min(t - last, 100) / 11;
      last = t;
      if (at > END + REST + FADE) at = 1;
      cv.style.opacity = at > END + REST ? 0 : 1;
      if (at < END || mini.live) { mini.gen = Math.min(at, END); mini.live = at < END; mini.draw(); }
    };
    mini.gen = 1; mini.live = true;
    mini.seen = new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); last = 0; if (e.isIntersecting) frame = requestAnimationFrame(step); });
    mini.seen.observe(cv);
  }
  const gen = $('gen'), play = $('play');
  let timer = 0;
  const set = (at = +gen.value) => { big.gen = at; $('now').textContent = gen.value; big.draw(); };
  const stop = text => { cancelAnimationFrame(timer); timer = 0; big.live = false; big.draw(); play.textContent = text; };
  const run = fresh => {
    cancelAnimationFrame(timer);
    const from = fresh || +gen.value >= 600 ? 1 : +gen.value; let t0 = 0;
    play.textContent = 'Pause';
    const step = t => {
      if (open !== 'trading') return stop('Play');
      t0 ||= t; const at = from + (t - t0) / 11; gen.value = Math.min(600, at); big.live = true; set(at);
      if (at < END) timer = requestAnimationFrame(step); else stop('Replay');
    };
    timer = requestAnimationFrame(step);
  };
  play.addEventListener('click', () => timer ? stop('Play') : run());
  gen.addEventListener('input', () => { big.gen = +gen.value; stop(+gen.value >= 600 ? 'Replay' : 'Play'); set(); });

  // ---- Checkers: the four that checked this site, then example goals for other kinds of project ----
  const CREWS = {
    'This site': [['Content', 'Every line earns its place'], ['Design', 'The look fits the message'], ['Interface', 'Works on every screen size'], ['Facts and privacy', 'Claims are true, nothing private']],
    'Data pipeline': [['Accuracy', 'Every number matches its source'], ['Reliability', 'Recovers from failures and runs on time'], ['Privacy', 'Personal data is protected at every step'], ['Performance', 'Stays fast and affordable as data grows']],
    'AI feature': [['Grounding', 'Answers come from real sources'], ['Usefulness', 'Answers solve what the user asked'], ['Security', "Attacks can't steer it or expose data"], ['Efficiency', 'Replies stay quick and affordable']],
    'Dashboard': [['Metrics', 'Every number uses the agreed definition'], ['Clarity', 'The main point is obvious at a glance'], ['Accessibility', 'Everyone can read it and use it'], ['Speed', 'Loads fast, even with lots of data']]
  };
  const CAUGHT = $('caught').textContent;
  const crew = kind => {
    [...$('kinds').children].forEach(b => b.setAttribute('aria-pressed', b.textContent === kind));
    $('crew').innerHTML = CREWS[kind].map(([goal, means]) => `<li><svg viewBox="0 0 80 72" aria-hidden="true"><use href="#checker"/></svg><span><b>${goal}</b>${means}</span></li>`).join('');
    $('caught').textContent = kind === 'This site' ? CAUGHT : 'Example goals for this kind of project.';
  };
  Object.keys(CREWS).forEach(kind => { const b = document.createElement('button'); b.type = 'button'; b.textContent = kind; b.addEventListener('click', () => crew(kind)); $('kinds').append(b); });
  crew('This site');

  // ---- PEAR demo ----
  const ITEMS = [
    ['Pear', 'about 3 days left', 'Make pear and oat crumble', '3121132112231121321123112132'],
    ['Bread', 'about 2 days left', 'Make garlic croutons', '1231211321121312211231121321'],
    ['Milk', 'about 4 days left', 'Make overnight oats', '2112312113211221312113211231']
  ];
  const buttons = [...document.querySelectorAll('.demo .pick button')], scan = $('scan');
  let wait = 0;
  const pick = i => {
    document.querySelectorAll('[data-item]').forEach(g => g.toggleAttribute('hidden', +g.dataset.item !== i));
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    let x = 182, bars = '';
    for (const n of ITEMS[i][3]) { if (x > 328) break; bars += `<rect x="${x}" y="326" width="${n * 1.7}" height="88"/>`; x += n * 1.7 + 3.6; }
    $('bars').innerHTML = bars;
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => {
    pick(i); clearTimeout(wait);
    scan.classList.remove('scanning'); scan.getBoundingClientRect(); scan.classList.add('scanning');
    $('found').textContent = 'Scanning…';
    wait = setTimeout(() => { const [name, left, recipe] = ITEMS[i], t = document.createElement('b'); t.textContent = `${name}: ${left}`; $('found').replaceChildren(t, recipe); }, still ? 0 : 900);
  }));
  pick(0);

  // ---- Clock and camera ----
  const tick = () => {
    const f = o => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', ...o }).format(new Date());
    $('clock').textContent = f({ hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/, '');
    $('day').textContent = f({ weekday: 'short', month: 'short', day: 'numeric' });
  };
  tick(); setInterval(tick, 5000);
  const look = e => {
    const b = $('lens').getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(20, d / 8);
    $('eye').setAttribute('transform', `translate(${x / d * k} ${y / d * k})`);
  };
  addEventListener('pointermove', look, { passive: true }); addEventListener('pointerdown', look, { passive: true });

  // ---- Career chart: the bars and list are in index.html; touching one lights up its partner ----
  const light = e => {
    const k = e.target.closest?.('[data-k]')?.dataset.k;
    $('path').querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x.dataset.k === k));
  };
  ['pointerover', 'click', 'focusin'].forEach(type => $('path').addEventListener(type, light));
  $('path').addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') light({ target: document }); });

  const start = location.hash.slice(1);
  show(ORDER.includes(start) ? start : phone.matches ? '' : 'ai');
  document.documentElement.classList.add('ready');
  document.fonts?.ready.then(() => { big.draw(); });
}
