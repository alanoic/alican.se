// The page title becomes the suggested file name when someone prints the page to PDF.
const pageTitle = document.title;
addEventListener('beforeprint', () => { document.title = 'Alican Bircan CV'; });
addEventListener('afterprint', () => { document.title = pageTitle; });

// The destructible name. Each letter is cut into Voronoi cells. A hit throws the pieces
// around with simple physics, then every piece finds its way home again.
(() => {
  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.shards');
  const button = document.querySelector('.break');
  const ctx = canvas.getContext('2d');
  if (!ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  hero.classList.add('breakable');
  button.hidden = false;

  const GRAVITY = 1900, AIR_TIME = 1.9, RETURN_TIME = .85;
  let shards = [], svg = null, running = false, last = 0, W = 0, H = 0, ratio = 1;

  // Keep the part of a polygon that lies nearer to site a than to site b.
  function clip(poly, a, b) {
    const nx = b[0] - a[0], ny = b[1] - a[1];
    const c = nx * (a[0] + b[0]) / 2 + ny * (a[1] + b[1]) / 2;
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const dp = nx * p[0] + ny * p[1] - c, dq = nx * q[0] + ny * q[1] - c;
      if (dp <= 0) out.push(p);
      if (dp * dq < 0) {
        const t = dp / (dp - dq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  }

  function area(poly) {
    let s = 0;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) s += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
    return s / 2;
  }

  function build() {
    svg = [...hero.querySelectorAll('.name')].find(s => s.getBoundingClientRect().width > 0);
    if (!svg) return false;
    const box = svg.getBoundingClientRect(), base = hero.getBoundingClientRect(), view = svg.viewBox.baseVal;
    const scale = box.width / view.width;
    const ox = box.left - base.left - view.x * scale, oy = box.top - base.top - view.y * scale;
    W = base.width; H = base.height;
    ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);

    shards = [];
    const size = Math.max(20, box.width / 26);
    for (const path of svg.querySelectorAll('path')) {
      const contours = path.getAttribute('d').split('M').filter(Boolean).map(c =>
        c.replace('Z', '').split('L').map(p => { const [x, y] = p.split(' '); return [ox + x * scale, oy + y * scale]; }));
      const xs = contours[0].map(p => p[0]), ys = contours[0].map(p => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const sites = [];
      for (let y = y0; y < y1; y += size) for (let x = x0; x < x1; x += size)
        sites.push([x + Math.random() * size, y + Math.random() * size]);

      for (const site of sites) {
        const near = sites.filter(s => s !== site && Math.hypot(s[0] - site[0], s[1] - site[1]) < size * 4);
        const pieces = contours.map(c => near.reduce((poly, s) => poly.length ? clip(poly, site, s) : poly, c)).filter(p => p.length > 2);
        if (!pieces.length) continue;
        const total = Math.abs(pieces.reduce((s, p) => s + area(p), 0));
        if (total < 3) continue;
        let hx = 0, hy = 0;
        for (const p of pieces[0]) { hx += p[0] / pieces[0].length; hy += p[1] / pieces[0].length; }
        const shape = new Path2D();
        for (const p of pieces) { p.forEach((q, i) => shape[i ? 'lineTo' : 'moveTo'](q[0] - hx, q[1] - hy)); shape.closePath(); }
        shards.push({ shape, hx, hy, x: hx, y: hy, vx: 0, vy: 0, a: 0, va: 0, t: 0, vt: 0, r: Math.sqrt(total) / 2, state: 'home', clock: 0 });
      }
    }
    return shards.length > 0;
  }

  function hit(x, y, radius, power) {
    if (!running && !build()) return;
    for (const s of shards) {
      const dx = s.x - x, dy = s.y - y, d = Math.hypot(dx, dy) || 1;
      if (d > radius) continue;
      const force = power * (1 - d / radius * .75) * (.6 + Math.random() * .8);
      s.vx = dx / d * force + (Math.random() - .5) * 180;
      s.vy = dy / d * force * .8 - power * .45 * Math.random();
      s.va = (Math.random() - .5) * 12;
      s.vt = (Math.random() - .5) * 16;
      s.state = 'wait';
      s.clock = d / 2600;
      s.stay = AIR_TIME + d / radius * .35 + Math.random() * .25;
    }
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }

  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`;
  const ICE = [234, 252, 250], SHADE = [122, 196, 200], ORCHID = [229, 139, 242], VIOLET = [150, 84, 176];

  function step(s, dt) {
    if (s.state === 'home') return;
    s.clock += s.state === 'wait' ? -dt : dt;
    if (s.state === 'wait') { if (s.clock <= 0) { s.state = 'fly'; s.clock = 0; } return; }
    if (s.state === 'fly') {
      s.vy += GRAVITY * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt; s.t += s.vt * dt;
      const floor = H - s.r;
      if (s.y > floor) { s.y = floor; s.vy *= -.38; s.vx *= .7; s.va *= .6; s.vt *= .5; }
      if (s.x < s.r || s.x > W - s.r) { s.x = Math.max(s.r, Math.min(W - s.r, s.x)); s.vx *= -.6; }
      if (s.clock > s.stay) {
        const turn = v => Math.atan2(Math.sin(v), Math.cos(v));
        s.from = [s.x, s.y, turn(s.a), turn(s.t)]; s.state = 'return'; s.clock = 0;
      }
      return;
    }
    const p = Math.min(1, s.clock / RETURN_TIME), k = 1 - (p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
    s.x = s.hx + (s.from[0] - s.hx) * k; s.y = s.hy + (s.from[1] - s.hy) * k; s.a = s.from[2] * k; s.t = s.from[3] * k;
    if (p === 1) { s.state = 'home'; s.x = s.hx; s.y = s.hy; s.a = s.t = s.vx = s.vy = 0; }
  }

  function draw(s) {
    const tilt = Math.cos(s.t), front = tilt >= 0, flat = Math.abs(tilt) < .06 ? .06 * (front ? 1 : -1) : tilt;
    const c = Math.cos(s.a), n = Math.sin(s.a);
    if (s.state !== 'home' && s.state !== 'wait') {
      ctx.setTransform(ratio * c * flat, ratio * n * flat, -ratio * n, ratio * c, ratio * (s.x + 2.5), ratio * (s.y + 4));
      ctx.fillStyle = '#084f5b';
      ctx.fill(s.shape);
    }
    ctx.setTransform(ratio * c * flat, ratio * n * flat, -ratio * n, ratio * c, ratio * s.x, ratio * s.y);
    ctx.fillStyle = front ? mix(SHADE, ICE, tilt ** 2) : mix(VIOLET, ORCHID, tilt ** 2);
    ctx.fill(s.shape);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(.033, (now - last) / 1000); last = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let busy = false;
    for (const s of shards) { step(s, dt); if (s.state === 'home') draw(s); else busy = true; }
    for (const s of shards) if (s.state !== 'home') draw(s);
    svg.style.opacity = 0;
    if (busy) requestAnimationFrame(frame); else stop();
  }

  function stop() {
    running = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (svg) svg.style.opacity = '';
  }

  for (const s of hero.querySelectorAll('.name')) s.addEventListener('click', e => {
    const base = hero.getBoundingClientRect();
    hit(e.clientX - base.left, e.clientY - base.top, Math.max(130, s.clientWidth * .24), 900);
  });

  button.addEventListener('click', () => {
    const base = hero.getBoundingClientRect(), box = [...hero.querySelectorAll('.name')].find(s => s.clientWidth).getBoundingClientRect();
    hit(box.left - base.left + box.width / 2, box.top - base.top + box.height * .6, box.width * .7, 1100);
  });

  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; stop(); } });
  addEventListener('beforeprint', stop);

  // One small piece breaks off shortly after load, to show what the name is made of.
  setTimeout(() => {
    if (document.hidden || running || scrollY > 100) return;
    const base = hero.getBoundingClientRect(), box = [...hero.querySelectorAll('.name')].find(s => s.clientWidth).getBoundingClientRect();
    hit(box.right - base.left, box.top - base.top, Math.max(70, box.width * .12), 480);
  }, 900);
})();
