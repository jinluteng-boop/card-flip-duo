/** Persistent, locally breakable coating for the soft-body toy. No host APIs. */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const THICKNESS = { thin: 2, medium: 4, thick: 6 };
function seeded(seed) { let n = Number(seed) >>> 0; return () => { n = Math.imul(n, 1664525) + 1013904223 >>> 0; return n / 4294967296; }; }
function rgb(hex) { const s = /^#[0-9a-f]{6}$/i.test(hex || '') ? hex.slice(1) : 'f3d47a'; return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)); }
function blend(a, b, t, alpha = 1) { const aa = rgb(a), bb = rgb(b); return 'rgba(' + aa.map((v, i) => Math.round(lerp(v, bb[i], t))).join(',') + ',' + alpha + ')'; }
function tint(hex, amount, alpha = 1) { const c = rgb(hex).map(v => Math.round(amount >= 0 ? lerp(v, 255, amount) : lerp(v, 65, -amount))); return 'rgba(' + c.join(',') + ',' + alpha + ')'; }
function inside(point, polygon) {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) result = !result;
  }
  return result;
}
function polygonPath(ctx, points, begin = true) {
  if (begin) ctx.beginPath();
  if (!points.length) return;
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
}
function clipHalfPlane(polygon, nx, ny, distance) {
  const out = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    const da = a.x * nx + a.y * ny - distance, db = b.x * nx + b.y * ny - distance;
    const aIn = da <= 1e-9, bIn = db <= 1e-9;
    if (aIn) out.push(a);
    if (aIn !== bIn) { const t = da / (da - db); out.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) }); }
  }
  return out;
}
function makeCells(outline, box, rand) {
  const x0 = box.left - .08, x1 = box.right + .08, y0 = box.top - .08, y1 = box.bottom + .08;
  const columns = 6, rows = 5, sites = [];
  for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
    sites.push({ x: lerp(x0, x1, (col + .5 + (rand() - .5) * .6) / columns), y: lerp(y0, y1, (row + .5 + (rand() - .5) * .6) / rows) });
  }
  const full = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  return sites.map((site, index) => {
    let vertices = full;
    for (let j = 0; j < sites.length && vertices.length; j++) {
      if (j === index) continue;
      const other = sites[j], nx = other.x - site.x, ny = other.y - site.y;
      const edge = (other.x * other.x + other.y * other.y - site.x * site.x - site.y * site.y) / 2;
      vertices = clipHalfPlane(vertices, nx, ny, edge);
    }
    const visible = inside(site, outline) || vertices.some(p => inside(p, outline)) || outline.some(p => inside(p, vertices));
    return { vertices, center: site, visible, boundary: !vertices.every(p => inside(p, outline)), broken: false, cracked: false, jitter: rand() * .14 };
  }).filter(cell => cell.vertices.length >= 3 && cell.visible);
}
function coatingPaint(design, box, makeCanvas) {
  const color = design.accent || '#f3d47a';
  const canvas = makeCanvas(512, 512);
  if (!canvas || typeof canvas.getContext !== 'function') throw new Error('Crust paint requires an offscreen Canvas 2D surface');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Crust paint Canvas 2D is unavailable');
  ctx.translate(256, 256); ctx.scale(512 / 6, 512 / 6);
  const colorField = ctx.createLinearGradient(box.left, box.top, box.right * .6, box.bottom);
  if (design.pattern === 'rainbow') {
    ['#ffb7d0', '#ffd5b1', '#fff1a9', '#b5eacb', '#a9daf1', '#c4b3ee'].forEach((c, i) => colorField.addColorStop(i / 5, blend(c, color, .32)));
  } else {
    colorField.addColorStop(0, tint(color, .55)); colorField.addColorStop(.42, tint(color, .08));
    colorField.addColorStop(1, design.pattern === 'gradient' ? blend(color, design.color, .48) : tint(color, -.23));
  }
  ctx.fillStyle = colorField; ctx.fillRect(-3, -3, 6, 6);
  if (design.pattern === 'marble') {
    ctx.lineWidth = .1; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); const y = -.8 + i * .42;
      ctx.moveTo(-1.7, y); ctx.bezierCurveTo(-.6, y - .35, .35, y + .35, 1.7, y - .1);
      ctx.strokeStyle = i % 2 ? blend(color, design.color, .45, .38) : 'rgba(255,255,255,.5)'; ctx.stroke();
    }
  }
  const glow = ctx.createRadialGradient(-.38, -.48, .03, -.18, -.22, 1.5);
  glow.addColorStop(0, 'rgba(255,255,255,.38)'); glow.addColorStop(.55, 'rgba(255,255,255,.05)'); glow.addColorStop(1, 'rgba(91,61,87,.13)');
  ctx.fillStyle = glow; ctx.fillRect(-3, -3, 6, 6);
  return canvas;
}

export function createCrust(design, outline, box, { makeCanvas, onCrack } = {}) {
  const thickness = Object.prototype.hasOwnProperty.call(THICKNESS, design.crust) ? design.crust : 'medium';
  const steps = THICKNESS[thickness], color = design.accent || '#f3d47a';
  const rand = seeded((Number(design.seed) || 7) + 8177);
  const cells = makeCells(outline, box, rand);
  let paint = coatingPaint(design, box, makeCanvas), events = 0, progress = 0, broken = false;
  let fissures = [], particles = [], gesture = null, destroyed = false;

  function materialPoint(p, warp) {
    // Approximate the inverse of the smooth body warp only at fracture events.
    let q = { x: clamp(p.x, box.left, box.right), y: clamp(p.y, box.top, box.bottom) };
    for (let i = 0; i < 4; i++) {
      const w = warp(q.x, q.y);
      q = { x: clamp(q.x + (p.x - w.x) * .65, box.left, box.right), y: clamp(q.y + (p.y - w.y) * .65, box.top, box.bottom) };
    }
    return q;
  }
  function addFissures(at, strength) {
    for (let ray = 0; ray < 3; ray++) {
      const a = ray / 3 * TAU + rand() * .65, length = .32 + rand() * .4 + strength * .12;
      const points = [{ x: at.x, y: at.y }];
      for (let k = 1; k <= 6; k++) {
        const t = k / 6, side = (rand() - .5) * .09;
        points.push({ x: at.x + Math.cos(a) * length * t + Math.sin(a) * side, y: at.y + Math.sin(a) * length * t - Math.cos(a) * side });
      }
      fissures.push(points);
    }
    fissures = fissures.slice(-30);
  }
  function detach(cell, at, warp) {
    cell.broken = true;
    const vertices = cell.vertices.map(p => warp(p.x, p.y));
    const center = vertices.reduce((p, v) => ({ x: p.x + v.x / vertices.length, y: p.y + v.y / vertices.length }), { x: 0, y: 0 });
    const clip = cell.boundary ? outline.map(p => { const q = warp(p.x, p.y); return { x: q.x - center.x, y: q.y - center.y }; }) : null;
    particles.push({ vertices: vertices.map(v => ({ x: v.x - center.x, y: v.y - center.y })), clip, x: center.x, y: center.y, vx: (cell.center.x - at.x) * .68 + (rand() - .5) * .3, vy: -.3 - rand() * .4, spin: (rand() - .5) * 2.3, angle: 0, age: 0, life: .7 + rand() * .38 });
  }
  function fracture(point, strength, warp, advance = true) {
    if (destroyed || broken) return false;
    const at = materialPoint(point, warp), ranked = cells.filter(c => !c.broken).sort((a, b) => Math.hypot(a.center.x - at.x, a.center.y - at.y) + a.jitter - Math.hypot(b.center.x - at.x, b.center.y - at.y) - b.jitter);
    if (!ranked.length) return false;
    strength = clamp(Number(strength) || .5, .1, 1);
    const newlyCracked = ranked.slice(0, Math.max(3, Math.ceil(cells.length * .14))).filter(c => !c.cracked);
    if (!advance && !newlyCracked.length) return false;
    for (const c of newlyCracked) c.cracked = true;
    addFissures(at, strength);
    if (advance) {
      events = Math.min(steps, events + 1); progress = events / steps; broken = events >= steps;
      const fraction = broken ? 1 : Math.pow(clamp((progress - .12) / .88, 0, 1), 1.45);
      const target = broken ? cells.length : Math.floor(cells.length * fraction);
      const already = cells.filter(c => c.broken).length;
      for (const cell of ranked.slice(0, Math.max(0, target - already))) detach(cell, at, warp);
      const network = Math.ceil(cells.length * Math.min(1, progress * 1.25));
      for (const cell of ranked.slice(0, network)) cell.cracked = true;
    }
    particles = particles.slice(-40);
    if (typeof onCrack === 'function') onCrack({ progress, broken, strength });
    return true;
  }
  function begin(point, strength, warp, first = true) {
    if (destroyed || broken) return;
    if (first) {
      gesture = { age: 0, continued: false, secondary: false, strength: clamp(Number(strength) || .5, .1, 1) };
      fracture(point, strength, warp, true);
    } else if (gesture && !gesture.secondary) {
      gesture.secondary = true;
      fracture(point, (Number(strength) || .5) * .75, warp, false);
    }
  }
  function update(dt, contacts, warp) {
    if (destroyed) return;
    for (const p of particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2.6 * dt; p.angle += p.spin * dt; }
    particles = particles.filter(p => p.age < p.life);
    if (!contacts.length) { gesture = null; return; }
    if (!gesture || gesture.continued || broken) return;
    gesture.age += dt;
    let farthest = contacts[0], distance = 0;
    for (const p of contacts) { const d = Math.hypot(p.now.x - p.start.x, p.now.y - p.start.y); if (d > distance) { distance = d; farthest = p; } }
    // At most one continuation per physical gesture: no frame-rate-dependent damage.
    if (distance >= .35 || gesture.age >= .88) {
      gesture.continued = true;
      fracture({ x: lerp(farthest.start.x, farthest.now.x, .28), y: lerp(farthest.start.y, farthest.now.y, .28) }, Math.max(.55, gesture.strength), warp, true);
    }
  }
  function cellPoints(cell, warp) {
    const gap = cell.cracked ? .012 + progress * .009 : 0;
    return cell.vertices.map(p => warp(lerp(p.x, cell.center.x, gap), lerp(p.y, cell.center.y, gap)));
  }
  function draw(ctx, warp) {
    if (destroyed || broken || !paint) return;
    if (!events) { ctx.drawImage(paint, -3, -3, 6, 6); return; }
    const remaining = cells.filter(cell => !cell.broken).map(cell => ({ cell, points: cellPoints(cell, warp) }));
    for (const { cell, points } of remaining) {
      ctx.save(); polygonPath(ctx, points); ctx.clip(); ctx.drawImage(paint, -3, -3, 6, 6); ctx.restore();
      if (cell.cracked) {
        polygonPath(ctx, points); ctx.strokeStyle = tint(color, -.48, .7); ctx.lineWidth = thickness === 'thick' ? .023 : .016; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.save(); ctx.translate(-.006, -.009); polygonPath(ctx, points); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = .009; ctx.stroke(); ctx.restore();
      }
    }
    // Clip the fissures to surviving shell plates so they never ink the exposed core.
    ctx.save(); ctx.beginPath(); for (const { points } of remaining) polygonPath(ctx, points, false); ctx.clip();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const crack of fissures) {
      const points = crack.map(p => warp(p.x, p.y));
      ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      ctx.strokeStyle = tint(color, -.64, .78); ctx.lineWidth = thickness === 'thin' ? .017 : .023; ctx.stroke();
      ctx.save(); ctx.translate(-.006, -.007); ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.strokeStyle = 'rgba(255,255,255,.72)'; ctx.lineWidth = .008; ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }
  function drawParticles(ctx) {
    if (destroyed) return;
    for (const p of particles) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle); const s = 1 - p.age / p.life * .16; ctx.scale(s, s);
      ctx.globalAlpha *= Math.min(1, (1 - p.age / p.life) * 3);
      if (p.clip) { polygonPath(ctx, p.clip); ctx.clip(); }
      polygonPath(ctx, p.vertices); ctx.fillStyle = tint(color, .17); ctx.fill();
      ctx.strokeStyle = tint(color, -.4, .55); ctx.lineWidth = .012; ctx.stroke();
      if (p.vertices.length > 2) { ctx.beginPath(); ctx.moveTo(p.vertices[0].x, p.vertices[0].y); ctx.lineTo(p.vertices[1].x, p.vertices[1].y); ctx.lineTo(p.vertices[2].x, p.vertices[2].y); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = .012; ctx.stroke(); }
      ctx.restore();
    }
  }
  function reset() {
    events = 0; progress = 0; broken = false; fissures = []; particles = []; gesture = null;
    for (const cell of cells) { cell.broken = false; cell.cracked = false; }
  }
  function dynamics() {
    const t = Math.pow(progress, 2.2);
    return { spring: lerp(135, 26, t), damping: lerp(20, 9.5, t), press: lerp(.065, .34, t), stretch: lerp(.2, 1.3, t), shine: .68 };
  }
  function getState() {
    return { crustProgress: progress, crustBroken: broken, crustStage: !events ? 'intact' : broken ? 'broken' : events === 1 ? 'cracked' : 'breaking' };
  }
  function release() { gesture = null; }
  function destroy() { destroyed = true; particles = []; fissures = []; gesture = null; paint = null; }
  return { begin, update, draw, drawParticles, reset, dynamics, getState, release, destroy };
}
