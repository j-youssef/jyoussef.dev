{
  // Opening chart: every dot is one model, shown up to the chosen generation.
  const $ = id => document.getElementById(id);
  const cv = $('evo'), gen = $('gen'), tip = $('tip'), play = $('play');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#14231a', RED = '#ff5a36', early = [255, 255, 255], late = [47, 60, 255];
  const wobble = i => Math.sin(i * 127.1) * .5; // softens the grid left by digitising
  EVOLUTION.sort((a, b) => a[2] - b[2]);
  let dots = [], hot = null, timer = 0;

  const layout = () => {
    const w = cv.clientWidth, h = cv.clientHeight, B = h - 28;
    dots = EVOLUTION.map(([p, d, n], i) => ({
      x: 14 + Math.max(0, p + wobble(i) * .01) * (w - 34) / 1.08,
      y: B - Math.max(0, d + wobble(i + .5) * .008) * (B - 8) / .86, p, d, n,
      col: `rgb(${early.map((e, k) => Math.round(e + (late[k] - e) * n))})`
    }));
    draw();
  };
  const draw = () => {
    const w = cv.clientWidth, h = cv.clientHeight, r = devicePixelRatio || 1, g = gen.value / 600, B = h - 28;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    const c = cv.getContext('2d');
    c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
    c.font = '500 15px "Familjen Grotesk",system-ui,sans-serif';
    c.fillStyle = c.strokeStyle = INK;
    c.beginPath(); c.moveTo(8, 0); c.lineTo(8, B); c.lineTo(w, B); c.stroke();
    c.textAlign = 'left'; c.fillText('More risk (drawdown)', w * .24, 16);
    c.textAlign = 'right'; c.fillText('More profit in training', w, h - 8);
    const size = Math.max(2.2, Math.min(5, w / 260));
    for (const o of dots) {
      if (o.n > g) break;
      const age = (g - o.n) * 600, fresh = age < 22;
      c.fillStyle = fresh ? RED : o.col;
      c.beginPath(); c.arc(o.x, o.y, fresh ? size * (1.9 - age / 24) : size, 0, 7); c.fill();
    }
    if (hot) { c.lineWidth = 3; c.beginPath(); c.arc(hot.x, hot.y, size + 5, 0, 7); c.stroke(); c.lineWidth = 1; }
    $('now').textContent = gen.value;
  };
  const stop = () => { cancelAnimationFrame(timer); timer = 0; play.textContent = 'Replay'; };
  const run = () => {
    const t0 = performance.now(), from = +gen.value >= 600 ? 1 : +gen.value;
    play.textContent = 'Pause';
    const step = t => {
      gen.value = Math.min(600, from + (t - t0) / 11);
      draw();
      if (+gen.value < 600) timer = requestAnimationFrame(step); else stop();
    };
    timer = requestAnimationFrame(step);
  };
  play.addEventListener('click', () => {
    if (!timer) return run();
    stop(); play.textContent = 'Play';
  });
  gen.addEventListener('input', () => { stop(); draw(); });

  const leave = () => { hot = null; tip.hidden = true; draw(); };
  cv.addEventListener('pointermove', e => {
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let best = 24, found = null;
    for (const o of dots) { if (o.n > gen.value / 600) break; const q = Math.hypot(o.x - x, o.y - y); if (q <= best) { best = q; found = o; } }
    if (!found) return leave();
    hot = found; draw();
    tip.textContent = `Around generation ${Math.max(1, Math.round(hot.n * 600))}\nAbout ${Math.round(hot.d * 100)}% drawdown in training`;
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(hot.x + 14, b.width - tip.offsetWidth)) + 'px';
    tip.style.top = cv.offsetTop + Math.max(0, hot.y - tip.offsetHeight - 14) + 'px';
  });
  cv.addEventListener('pointerleave', leave);
  const ro = new ResizeObserver(layout); ro.observe(cv);
  document.fonts?.ready.then(draw);
  if (!still) run();

  // PEAR demo.
  const ITEMS = [
    ['Pear', 'about 3 days left', 'Make pear and oat crumble', '3121132112231121321123112132'],
    ['Bread', 'about 2 days left', 'Make garlic croutons', '1231211321121312211231121321'],
    ['Milk', 'about 4 days left', 'Make overnight oats', '2112312113211221312113211231']
  ];
  const buttons = [...document.querySelectorAll('.pick button')], scan = $('scan');
  let wait = 0;
  const show = i => {
    document.querySelectorAll('[data-item]').forEach(g => g.toggleAttribute('hidden', +g.dataset.item !== i));
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    let x = 182, bars = '';
    for (const n of ITEMS[i][3]) { if (x > 328) break; bars += `<rect x="${x}" y="326" width="${n * 1.7}" height="88"/>`; x += n * 1.7 + 3.6; }
    $('bars').innerHTML = bars;
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => {
    show(i); clearTimeout(wait);
    scan.classList.remove('scanning'); scan.getBoundingClientRect(); scan.classList.add('scanning');
    $('found').textContent = 'Scanning…';
    wait = setTimeout(() => {
      const [name, left, recipe] = ITEMS[i], t = document.createElement('b');
      t.textContent = `${name}: ${left}`;
      $('found').replaceChildren(t, recipe);
    }, still ? 0 : 900);
  }));
  show(0);
}
