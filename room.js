// The dark room from the app. The pointer is the torch: whatever is lit squints, and shuts its eyes once caught.
// room(canvas, scene, {onCatch, onEnd})  scene = {tall:{...}, wide:{...}, things:{...}} from assets/scene.json
export function room(canvas, scene, { onCatch = () => {}, onEnd = () => {} } = {}) {
  const c = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, cream = '#F6EFE0', ink = '#0B0D12';
  let W = 0, H = 0, dpr = 1, pic, flat = {}, eyes = [], at = { x: .42, y: .34 }, finger = null, last = 0, dawn = 0, bright = false, asleep = new Set(), running = false, moved = false;
  const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  async function pictures(id) { // both versions are flattened once, so a frame costs two pictures and a few circles
    const p = scene[id], k = Math.min(2, Math.max(W * dpr / p.w, H * dpr / p.h, .6)); const out = {};
    for (const v of ['', '_night']) {
      const o = document.createElement('canvas'); o.width = p.w * k; o.height = p.h * k; const x = o.getContext('2d'); x.scale(k, k);
      const bg = await load(`assets/room/${p.file}${v}.svg`); if (bg) x.drawImage(bg, 0, 0, p.w, p.h);
      for (const [n, X, Y, S] of p.things) { const i = await load(`assets/room/${n}${v}.svg`); if (i) x.drawImage(i, X - S / 2, Y - S / 2, S, S); }
      out[v] = o;
    }
    return out;
  }
  async function fit() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr;
    const id = W / Math.max(H, 1) > .78 ? 'wide' : 'tall';
    if (pic !== id) { pic = id; if (!flat[id]) flat[id] = await pictures(id); if (pic !== id) return; eyes = scene[id].things.map(([n, x, y, s]) => ({ n, x, y, s, open: 1, lx: 0, ly: 0, blink: Math.random() * 5, held: 0 })); canvas.classList.add('on'); }
    if (calm) frame(performance.now());
  }
  // on a very wide window the room keeps its height and fades out at the sides, so nothing that stares falls off the picture
  const place = () => { const p = scene[pic], k = pic === 'tall' ? Math.max(W / p.w, H / p.h) : Math.max(H / p.h, Math.min(W / p.w, H / (p.h * .78))), w = p.w * k, h = p.h * k; return { k, w, h, x: (W - w) * (w < W ? .8 : .5), y: pic === 'tall' ? (H - h) * .22 : 0 }; };
  function edges(p) { if (p.w >= W) return; for (const [a, b] of [[p.x - 1, p.x + p.w * .16], [p.x + p.w + 1, p.x + p.w * .9]]) { const g = c.createLinearGradient(a, 0, b, 0); g.addColorStop(0, ink); g.addColorStop(1, 'rgba(11,13,18,0)'); c.fillStyle = g; c.fillRect(Math.min(a, b), 0, Math.abs(b - a), H); } }
  function beam(o, w, q, r) { // two straight edges from a level mouth touching a round end
    const touch = (p, side) => { const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d <= r * 1.001) return null; const t = Math.atan2(dy, dx) + side * Math.asin(r / d), l = Math.sqrt(d * d - r * r); return { x: p.x + l * Math.cos(t), y: p.y + l * Math.sin(t) }; };
    const l = { x: o.x - w, y: o.y }, m = { x: o.x + w, y: o.y }, a = touch(l, -1), b = touch(m, 1); c.beginPath(); if (!a || !b) { c.arc(q.x, q.y, r, 0, 7); return; }
    c.moveTo(l.x, l.y); c.lineTo(a.x, a.y); c.arc(q.x, q.y, r, Math.atan2(a.y - q.y, a.x - q.x), Math.atan2(b.y - q.y, b.x - q.x)); c.lineTo(m.x, m.y); c.closePath();
  }
  function eye(x, y, r, lid, open, lx, ly) {
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); const p = r * .52, n = Math.max(1, Math.hypot(lx, ly)), px = x + lx / n * (r - p) * .92, py = y + ly / n * (r - p) * .92, dot = (X, Y, R, f) => { c.fillStyle = f; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill(); };
    dot(x, y, r, cream); dot(px, py, p, ink); dot(px - p * .33, py - p * .37, p * .29, '#fff');
    if (open < .99) { const s = 1 - open, Y = y - r + 2 * r * s * .97, b = r * .34 * Math.min(1, s * 2.4) * (open < .5 ? 1 : .6); c.strokeStyle = ink; c.lineWidth = Math.max(1.4, r * .1);
      if (open < .04) { dot(x, y, r, lid); c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r * .72, y + r * .12); c.quadraticCurveTo(x, y + r * .72, x + r * .72, y + r * .12); c.stroke(); }
      else { c.fillStyle = lid; c.beginPath(); c.moveTo(x - r - 1, Y - b * .3); c.quadraticCurveTo(x, Y + b, x + r + 1, Y - b * .3); c.lineTo(x + r + 1, y - r - 2); c.lineTo(x - r - 1, y - r - 2); c.fill(); c.beginPath(); c.moveTo(x - r - 1, Y - b * .3); c.quadraticCurveTo(x, Y + b, x + r + 1, Y - b * .3); c.stroke(); } }
    c.restore();
  }
  function frame(now) {
    const t = now / 1000, dt = Math.min(Math.max(t - last, 0), .05); last = t; const f = flat[pic]; if (!f) { if (running) requestAnimationFrame(frame); return; }
    const p = place(), tall = pic === 'tall', o = { x: W * (tall ? .5 : .5), y: H + 14 }, mouth = tall ? 50 : 66;
    let g = tall ? { x: .5 + .3 * Math.sin(t * .43), y: .34 + .13 * Math.sin(t * .31 + 1) } : { x: .56 + .3 * Math.sin(t * .37), y: .36 + .16 * Math.sin(t * .29 + 1) };
    if (finger) g = { x: (finger.x - p.x) / p.w, y: (finger.y - p.y) / p.h }; else if (calm) g = tall ? { x: .24, y: .3 } : { x: .46, y: .27 };
    g.x = Math.min(Math.max(g.x, .04), .96); g.y = Math.min(Math.max(g.y, .05), .76); const k = calm ? 1 : 1 - Math.exp(-dt * (finger ? 12 : 2.6)); at.x += (g.x - at.x) * k; at.y += (g.y - at.y) * k; dawn += ((bright ? 1 : 0) - dawn) * (calm ? 1 : 1 - Math.exp(-dt * 3.4));
    const q = { x: p.x + at.x * p.w, y: p.y + at.y * p.h }, r = (tall ? 92 : 118) * p.k, ax = q.x - o.x, ay = q.y - o.y, al = Math.max(ax * ax + ay * ay, 1);
    for (const e of eyes) {
      const X = p.x + e.x * p.k, Y = p.y + e.y * p.k, dx = q.x - X, dy = q.y - Y, d = Math.max(Math.hypot(dx, dy), 1), along = ((X - o.x) * ax + (Y - o.y) * ay) / al, across = Math.abs((X - o.x) * ay - (Y - o.y) * ax) / Math.sqrt(al);
      const inside = !bright && (d < r * .95 || (along > 0 && along < 1 && across < mouth + (r - mouth) * along)), done = asleep.has(e.n);
      if (d < r * .95 && !done && finger && moved) { e.held += dt; if (e.held > .45) { asleep.add(e.n); onCatch(asleep.size, eyes.length, e.n); if (asleep.size === eyes.length) setTimeout(() => { bright = true; onEnd(); }, 700); } } else if (!inside) e.held = 0;
      if (t > e.blink + .16) e.blink = t + 1.4 + Math.random() * 4.6; const blinking = !calm && t > e.blink, open = done || blinking ? 0 : inside ? .5 : 1; e.open += (open - e.open) * (calm ? 1 : 1 - Math.exp(-dt * (blinking ? 40 : 14)));
      const s = Math.min(1, d / (r * .6)), m = 1 - Math.exp(-dt * 8); e.lx += (dx / d * s - e.lx) * m; e.ly += (dy / d * s - e.ly) * m;
    }
    const all = lit => { for (const e of eyes) { const T = scene.things[e.n], u = e.s / 200; for (const [ex, ey, er] of T.eyes) eye(p.x + (e.x + (ex - 100) * u) * p.k, p.y + (e.y + (ey - 100) * u) * p.k, er * u * p.k, lit ? T.lid : T.night, e.open, e.lx, e.ly); } };
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; if (p.w < W) { c.fillStyle = ink; c.fillRect(0, 0, W, H); } c.drawImage(f._night, p.x, p.y, p.w, p.h); all(false);
    if (dawn > .01) { c.globalAlpha = dawn; c.drawImage(f[''], p.x, p.y, p.w, p.h); all(true); }
    if (dawn < .9) { c.save(); c.globalAlpha = 1 - dawn; beam(o, mouth, q, r); c.clip(); c.drawImage(f[''], p.x, p.y, p.w, p.h); all(true); c.fillStyle = 'rgba(255,184,77,.13)'; c.fillRect(0, 0, W, H); beam(o, mouth / 2, q, r * .62); c.fillStyle = 'rgba(255,242,204,.13)'; c.fill(); c.restore(); }
    edges(p);
    if (running && !calm) requestAnimationFrame(frame);
  }
  const point = e => { const b = canvas.getBoundingClientRect(); finger = { x: e.clientX - b.left, y: e.clientY - b.top }; moved = true; if (calm) frame(performance.now()); };
  const host = canvas.parentElement; host.addEventListener('pointermove', point); host.addEventListener('pointerdown', point); host.addEventListener('pointerleave', () => { finger = null; });
  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting; if (running && !was) { last = performance.now() / 1000; requestAnimationFrame(frame); } }).observe(canvas);
  return { light(on) { bright = on; if (!on) asleep.clear(); if (calm) { frame(performance.now()); } }, get bright() { return bright; } };
}
