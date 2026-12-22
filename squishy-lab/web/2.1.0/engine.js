import { createCrust } from './crust.js';

/**
 * Host-driven Canvas 2D port of ../src/engine.js.
 * Original silhouettes, soft-body springs, face, palette and decorations retained.
 * The host owns timing, input, viewport transforms, scene backgrounds and lifecycle.
 * dt is seconds. Points and rectangles use the parent's logical scene coordinates.
 */

const TAU = Math.PI * 2;
const materialProfiles = {
  foam: { spring: 19, damping: 10.4, press: .26, stretch: .94, shine: .32 },
  jelly: { spring: 96, damping: 7.5, press: .24, stretch: 1.05, shine: 1 },
  slime: { spring: 17, damping: 7.6, press: .32, stretch: 1.5, shine: .84 },
  cloud: { spring: 42, damping: 12.4, press: .32, stretch: .88, shine: .18 },
  crunch: { spring: 26, damping: 9.5, press: .34, stretch: 1.3, shine: .68 }
};
const defaults = { material: 'foam', shape: 'cat', color: '#f7aac4', accent: '#b7a0ed', pattern: 'gradient', face: 'happy', decoration: 'none', softness: 55, seed: 7, crust: 'medium' };
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const lerp = (a, b, t) => a + (b - a) * t;
function seeded(seed) { let n = Number(seed) >>> 0; return function () { n = Math.imul(n, 1664525) + 1013904223 >>> 0; return n / 4294967296; }; }
function rgb(hex) {
  const clean = /^#[0-9a-f]{6}$/i.test(hex || '') ? hex.slice(1) : 'f7aac4';
  return [0, 2, 4].map(i => parseInt(clean.slice(i, i + 2), 16));
}
function mix(a, b, t, alpha) {
  const aa = rgb(a), bb = rgb(b), values = aa.map((v, i) => Math.round(lerp(v, bb[i], t)));
  return alpha === undefined ? 'rgb(' + values.join(',') + ')' : 'rgba(' + values.join(',') + ',' + alpha + ')';
}
function inside(p, points) {
  let found = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) found = !found;
  }
  return found;
}
function resample(points, count) {
  const lengths = [], total = points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length];
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    lengths.push(len); return sum + len;
  }, 0);
  if (!total || !Number.isFinite(total)) return [];
  const out = []; let edge = 0, passed = 0;
  for (let i = 0; i < count; i++) {
    const at = i / count * total;
    while (edge < points.length - 1 && passed + lengths[edge] < at) passed += lengths[edge++];
    const p = points[edge], q = points[(edge + 1) % points.length], t = lengths[edge] ? (at - passed) / lengths[edge] : 0;
    out.push({ x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) });
  }
  return out;
}
function smoothAnchors(anchors, count) {
  const dense = [];
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[(i - 1 + anchors.length) % anchors.length], b = anchors[i], c = anchors[(i + 1) % anchors.length], d = anchors[(i + 2) % anchors.length];
    for (let j = 0; j < 12; j++) {
      const t = j / 12, t2 = t * t, t3 = t2 * t;
      dense.push({ x: .5 * ((2 * b[0]) + (-a[0] + c[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (-a[0] + 3 * b[0] - 3 * c[0] + d[0]) * t3), y: .5 * ((2 * b[1]) + (-a[1] + c[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (-a[1] + 3 * b[1] - 3 * c[1] + d[1]) * t3) });
    }
  }
  return resample(dense, count);
}
function shapePoints(design) {
  const shape = (design || {}).shape || 'cat';
  let p;
  if (shape === 'custom' && Array.isArray(design.customPoints)) {
    const clean = design.customPoints.filter(v => v && Number.isFinite(v.x) && Number.isFinite(v.y)).map(v => ({x: clamp(v.x, -2, 2), y: clamp(v.y, -2, 2)}));
    if (clean.length >= 8) {
      const xs = clean.map(v => v.x), ys = clean.map(v => v.y);
      const width = Math.max(...xs) - Math.min(...xs), height = Math.max(...ys) - Math.min(...ys);
      if (width > .08 && height > .08) {
        const scale = 1.9 / Math.max(width, height), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
        p = resample(clean.map(v => ({x: (v.x - cx) * scale, y: (v.y - cy) * scale})), 112);
      }
    }
  }
  if (!p || !p.length) {
    const anchors = {
      cat: [[0,-.67],[.43,-.68],[.75,-.98],[.9,-.76],[.82,-.25],[.94,.2],[.8,.65],[.42,.87],[0,.91],[-.42,.87],[-.8,.65],[-.94,.2],[-.82,-.25],[-.9,-.76],[-.75,-.98],[-.43,-.68]],
      bunny: [[0,-.4],[.17,-.43],[.2,-.96],[.39,-1.18],[.56,-1.03],[.53,-.55],[.49,-.3],[.79,-.05],[.88,.38],[.66,.77],[0,.91],[-.66,.77],[-.88,.38],[-.79,-.05],[-.49,-.3],[-.53,-.55],[-.56,-1.03],[-.39,-1.18],[-.2,-.96],[-.17,-.43]],
      bear: [[0,-.68],[.4,-.6],[.56,-.9],[.83,-.94],[1,-.74],[.9,-.43],[.83,-.26],[.96,.21],[.77,.7],[.35,.9],[0,.92],[-.35,.9],[-.77,.7],[-.96,.21],[-.83,-.26],[-.9,-.43],[-1,-.74],[-.83,-.94],[-.56,-.9],[-.4,-.6]],
      toast: [[-.56,-.9],[0,-1],[.6,-.87],[.87,-.64],[.86,-.32],[.7,-.2],[.74,.66],[.6,.84],[-.6,.84],[-.74,.66],[-.7,-.2],[-.86,-.32],[-.87,-.64]],
      cloud: [[0,-.72],[.25,-.92],[.6,-.86],[.79,-.51],[1,-.25],[.98,.12],[.77,.32],[.73,.61],[.4,.79],[.06,.7],[-.25,.84],[-.58,.69],[-.68,.42],[-.97,.31],[-1,-.03],[-.8,-.29],[-.72,-.65],[-.41,-.8]],
      mushroom: [[0,-.95],[.5,-.81],[.86,-.44],[.98,-.1],[.84,.14],[.48,.22],[.4,.79],[.24,.94],[-.24,.94],[-.4,.79],[-.48,.22],[-.84,.14],[-.98,-.1],[-.86,-.44],[-.5,-.81]],
      heart: [[0,-.54],[.34,-.88],[.73,-.85],[.96,-.53],[.92,-.07],[.64,.39],[0,.95],[-.64,.39],[-.92,-.07],[-.96,-.53],[-.73,-.85],[-.34,-.88]],
      planet: [[0,-.84],[.54,-.65],[.74,-.36],[1.09,-.39],[1.16,-.2],[.86,.09],[.69,.6],[.29,.87],[-.25,.85],[-.63,.58],[-1.08,.4],[-1.16,.21],[-.83,-.05],[-.73,-.45],[-.36,-.79]]
    };
    if (anchors[shape]) p = smoothAnchors(anchors[shape], 112);
    else {
      const raw = [];
      for (let i = 0; i < 224; i++) {
        const a = i / 224 * TAU - Math.PI / 2;
        let r = 1;
        if (shape === 'star') r = .77 + .22 * Math.cos(5 * (a + Math.PI / 2));
        else if (shape === 'flower') r = .79 + .17 * Math.cos(7 * (a + Math.PI / 2));
        else r = .87 + .07 * Math.sin(3 * a + .6) + .035 * Math.sin(5 * a);
        raw.push({x: Math.cos(a) * r, y: Math.sin(a) * r * (shape === 'blob' ? .9 : 1)});
      }
      p = resample(raw, 112);
    }
  }
  return p;
}
function bounds(points) {
  return points.reduce((b,p) => ({left: Math.min(b.left,p.x), right: Math.max(b.right,p.x), top: Math.min(b.top,p.y), bottom: Math.max(b.bottom,p.y)}), {left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity});
}
function path(ctx, points) {
  const first = points[0], last = points[points.length - 1];
  ctx.beginPath(); ctx.moveTo((first.x + last.x) / 2, (first.y + last.y) / 2);
  for (let i=0;i<points.length;i++) { const p=points[i], q=points[(i+1)%points.length];ctx.quadraticCurveTo(p.x,p.y,(p.x+q.x)/2,(p.y+q.y)/2); }
  ctx.closePath();
}
function ellipse(ctx,x,y,rx,ry,rotation) {ctx.beginPath();ctx.ellipse(x,y,Math.max(.001,rx),Math.max(.001,ry),rotation||0,0,TAU);ctx.fill();}
function star(ctx,x,y,r,rotation) {
  ctx.beginPath(); for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2+(rotation||0),rr=i%2?r*.44:r; const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fill();
}


// Build paint fields only when the design changes. Dynamic contours and attached
// details remain vector-rendered; these small canvases cache light and color.
function buildStaticPaint(design, profile, shapeBounds, makeCanvas) {
  function surface(w, h, render) {
    const canvas = makeCanvas(w, h);
    if (!canvas || typeof canvas.getContext !== 'function') throw new Error('makeCanvas must return a Canvas 2D surface');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Offscreen Canvas 2D context is unavailable');
    render(ctx, w, h);
    return canvas;
  }
  const body = surface(512, 512, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2); ctx.scale(w / 6, h / 6);
    const b = shapeBounds;
    const gradient = design.pattern === 'rainbow'
      ? ctx.createLinearGradient(b.left, b.top, b.right, b.bottom)
      : ctx.createLinearGradient(b.left * .6, b.top, b.right * .45, b.bottom);
    if (design.pattern === 'rainbow') {
      ['#ffb7d0', '#ffd5b1', '#fff1a9', '#b5eacb', '#a9daf1', '#c4b3ee'].forEach((color, i) => gradient.addColorStop(i / 5, color));
    } else {
      gradient.addColorStop(0, mix(design.color, '#ffffff', .48));
      gradient.addColorStop(.45, design.color);
      gradient.addColorStop(1, design.pattern === 'gradient' ? mix(design.accent, '#ffffff', .11) : mix(design.color, '#85517d', .22));
    }
    ctx.fillStyle = gradient; ctx.fillRect(-3, -3, 6, 6);
    const lighting = ctx.createRadialGradient(b.left * .5, b.top * .52, .05, b.left * .36, b.top * .3, 1.65);
    lighting.addColorStop(0, 'rgba(255,255,255,.55)');
    lighting.addColorStop(.45, 'rgba(255,255,255,.12)');
    lighting.addColorStop(1, 'rgba(95,49,99,.2)');
    ctx.fillStyle = lighting; ctx.fillRect(-3, -3, 6, 6);
  });
  const shine = surface(128, 128, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2); ctx.scale(w / .84, h / .84);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, .42);
    gradient.addColorStop(0, 'rgba(255,255,255,' + (.2 + profile.shine * .35) + ')');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient; ellipse(ctx, 0, 0, .42, .42);
  });
  const cloud = design.material === 'cloud' ? surface(64, 64, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2); ctx.scale(w / .48, h / .48);
    const gradient = ctx.createRadialGradient(-.03, -.03, 0, 0, 0, .2);
    gradient.addColorStop(0, 'rgba(255,255,255,.2)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient; ellipse(ctx, 0, 0, .2, .17);
  }) : null;
  const shadow = surface(256, 64, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2); ctx.scale(w / 2.24, h / 2.24);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.12);
    gradient.addColorStop(0, 'rgba(94,62,111,.15)');
    gradient.addColorStop(.55, 'rgba(94,62,111,.07)');
    gradient.addColorStop(1, 'rgba(94,62,111,0)');
    ctx.fillStyle = gradient; ellipse(ctx, 0, 0, 1.12, 1.12);
  });
  return { body, shine, cloud, shadow };
}

function createToy(initialDesign, options = {}) {
  if (typeof options.makeCanvas !== 'function') throw new Error('createToy requires makeCanvas(width, height) for cached paint surfaces');
  let design = Object.assign({}, defaults, initialDesign || {});
  let profile, rest, nodes, spots, grain, restBounds, paint, crust = null;
  let rect = { x: 0, y: 0, w: 500, h: 450 }, scale = 1, center = { x: 0, y: 0 };
  let destroyed = false, count = 0, elapsed = 0, holdPulse = 0, pokeRemaining = 0, maxDeformation = 0;
  let viewLimits = { left: -2.3, right: 2.3, top: -2.3, bottom: 2.3 };
  const pointers = new Map(), warpWeights = new Map();
  const reduced = !!options.reducedMotion;
  const pokeId = Symbol('squishy-poke');

  function rebuild() {
    profile = materialProfiles[design.material] || materialProfiles.foam;
    warpWeights.clear();
    rest = shapePoints(design); restBounds = bounds(rest);
    nodes = rest.map(p => ({ x: p.x, y: p.y, vx: 0, vy: 0, tx: p.x, ty: p.y }));
    const rand = seeded(design.seed || 7), samples = [];
    for (let i = 0; i < 900 && samples.length < 96; i++) {
      const p = { x: lerp(restBounds.left, restBounds.right, rand()), y: lerp(restBounds.top, restBounds.bottom, rand()) };
      if (inside(p, rest)) samples.push({ x: p.x, y: p.y, size: .022 + rand() * .035, rotation: rand() * TAU, hue: Math.floor(rand() * 5), alpha: .35 + rand() * .55 });
    }
    spots = samples.slice(0, 30); grain = samples; maxDeformation = 0; holdPulse = 0;
    if (crust) crust.destroy();
    const coreAccent = '#' + rgb(design.color).map(value => Math.round(lerp(value, 255, .56)).toString(16).padStart(2, '0')).join('');
    const coreDesign = design.material === 'crunch' ? { ...design, accent: coreAccent } : design;
    paint = buildStaticPaint(coreDesign, profile, restBounds, options.makeCanvas);
    crust = design.material === 'crunch' ? createCrust(design, rest, restBounds, { makeCanvas: options.makeCanvas, onCrack: options.onCrack }) : null;
  }
  function setRect(next) {
    if (destroyed || !next || !['x', 'y', 'w', 'h'].every(key => Number.isFinite(next[key]))) return false;
    if (next.w <= 0 || next.h <= 0) return false;
    rect = { x: next.x, y: next.y, w: next.w, h: next.h };
    scale = Math.min(rect.w * .33, rect.h * .33);
    center = { x: rect.x + rect.w * .5, y: rect.y + rect.h * .48 };
    const margin = Math.min(12, Math.min(rect.w, rect.h) * .06);
    viewLimits = {
      left: Math.max(-2.3, (rect.x - center.x + margin) / scale),
      right: Math.min(2.3, (rect.x + rect.w - center.x - margin) / scale),
      top: Math.max(-2.3, (rect.y - center.y + margin) / scale),
      bottom: Math.min(2.3, (rect.y + rect.h - center.y - margin) / scale)
    };
    return true;
  }
  function warp(x, y) {
    const key = x + ',' + y;
    let weights = warpWeights.get(key);
    if (!weights) {
      let total = 0;
      weights = rest.map(r => { const dist = (r.x - x) ** 2 + (r.y - y) ** 2, w = 1 / Math.pow(dist + .055, 1.65); total += w; return w; });
      weights = weights.map(w => w / total); warpWeights.set(key, weights);
    }
    let dx = 0, dy = 0;
    for (let i = 0; i < rest.length; i++) { dx += (nodes[i].x - rest[i].x) * weights[i]; dy += (nodes[i].y - rest[i].y) * weights[i]; }
    return { x: x + dx, y: y + dy };
  }
  function targets() {
    const softness = clamp(Number(design.softness) || 0, 0, 100) / 100;
    const presses = Array.from(pointers.values());
    const physical = crust ? crust.dynamics() : profile;
    const compression = presses.length ? physical.press * (.58 + softness * .65) * Math.min(1.35, .78 + presses.length * .22) : 0;
    let pinch = 1;
    if (presses.length > 1) {
      const a = presses[0], b = presses[1], base = Math.hypot(a.start.x - b.start.x, a.start.y - b.start.y);
      if (base > .2) pinch = clamp(Math.hypot(a.now.x - b.now.x, a.now.y - b.now.y) / base, .4, 1.7);
    }
    for (let i = 0; i < nodes.length; i++) {
      const r = rest[i], n = nodes[i];
      let tx = r.x * (1 + compression * .42), ty = r.y * (1 - compression) + compression * .16;
      for (const p of presses) {
        const dx = clamp(p.now.x - p.start.x, -1.35, 1.35), dy = clamp(p.now.y - p.start.y, -1.35, 1.35);
        const distance = (r.x - p.start.x) ** 2 + (r.y - p.start.y) ** 2;
        const weight = Math.exp(-distance / (design.material === 'slime' ? 1.28 : .94));
        tx += dx * weight * physical.stretch; ty += dy * weight * physical.stretch;
        const edgeWeight = Math.exp(-distance / .19);
        tx -= r.x * edgeWeight * compression * .18; ty -= r.y * edgeWeight * compression * .18;
      }
      if (presses.length > 1) { tx *= lerp(1, pinch, .2); ty *= lerp(1, 1 / Math.sqrt(pinch), .15); }
      n.tx = clamp(tx, viewLimits.left, viewLimits.right); n.ty = clamp(ty, viewLimits.top, viewLimits.bottom);
    }
  }
  function update(dt) {
    if (destroyed || !Number.isFinite(dt) || dt <= 0) return;
    // Ignore suspended-host gaps rather than injecting them into a spring step.
    dt = Math.min(dt, .05); elapsed += dt;
    if (pokeRemaining > 0) { pokeRemaining -= dt; if (pokeRemaining <= 0) { pointers.delete(pokeId); pokeRemaining = 0; } }
    if (crust) crust.update(dt, Array.from(pointers.values()), warp);
    targets();
    const softness = clamp(Number(design.softness) || 0, 0, 100) / 100;
    const physical = crust ? crust.dynamics() : profile;
    const spring = physical.spring * (1.5 - softness * .9) * (pointers.size ? 2.6 : 1), damping = physical.damping * (pointers.size ? 1.08 : 1);
    const steps = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / steps;
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i], r = rest[i], prev = nodes[(i - 1 + nodes.length) % nodes.length], next = nodes[(i + 1) % nodes.length], rp = rest[(i - 1 + nodes.length) % nodes.length], rn = rest[(i + 1) % nodes.length];
        const cx = ((prev.x - rp.x) + (next.x - rn.x)) * .5 - (n.x - r.x), cy = ((prev.y - rp.y) + (next.y - rn.y)) * .5 - (n.y - r.y);
        n.vx = clamp(n.vx + ((n.tx - n.x) * spring + cx * 28 - n.vx * damping) * h, -9, 9);
        n.vy = clamp(n.vy + ((n.ty - n.y) * spring + cy * 28 - n.vy * damping) * h, -9, 9);
      }
      for (const n of nodes) {
        const nx = n.x + n.vx * h, ny = n.y + n.vy * h;
        n.x = clamp(nx, viewLimits.left, viewLimits.right); n.y = clamp(ny, viewLimits.top, viewLimits.bottom);
        if (n.x !== nx) n.vx = 0; if (n.y !== ny) n.vy = 0;
      }
    }
    maxDeformation = nodes.reduce((max, n, i) => Math.max(max, Math.hypot(n.x - rest[i].x, n.y - rest[i].y)), 0);
    holdPulse = Math.max(0, holdPulse - dt * 1.7);
  }
  function drawPattern(ctx) {
    if(design.pattern==='marble'){
      ctx.globalAlpha=.4;ctx.lineWidth=.13;ctx.lineCap='round';
      for(let j=0;j<5;j++){
        ctx.strokeStyle=j%2?mix(design.accent,'#ffffff',.27):'rgba(255,255,255,.8)';
        ctx.beginPath();for(let k=0;k<=45;k++){const x=-1.6+k/45*3.2,y=-1.0+j*.48+Math.sin(x*3.1+j*.8)*.13;const p=warp(x,y);k?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}ctx.stroke();
      }ctx.globalAlpha=1;
    }
    if(design.material==='cloud'){
      for(let i=0;i<Math.min(20,grain.length);i++){const s=grain[i],p=warp(s.x,s.y);ctx.drawImage(paint.cloud,p.x-.24,p.y-.24,.48,.48);}
    }
    if(design.material==='foam'||design.material==='cloud'){
      for(const s of grain){const p=warp(s.x,s.y);ctx.fillStyle=s.hue%2?'rgba(255,255,255,.24)':'rgba(99,59,94,.055)';ellipse(ctx,p.x,p.y,s.size*.16,s.size*.13);}
    }
    if(design.shape==='toast'){
      ctx.globalAlpha=.11;ctx.strokeStyle='#9f5c30';ctx.lineWidth=.12;path(ctx,nodes);ctx.stroke();ctx.globalAlpha=1;
    }
    if(design.shape==='mushroom'){
      for(const s of spots.slice(0,15)){if(s.y>-.12)continue;const p=warp(s.x,s.y);ctx.fillStyle='rgba(255,255,255,.55)';ellipse(ctx,p.x,p.y,s.size*1.7,s.size*1.25);}
    }
    if(design.shape==='cat'||design.shape==='bunny'||design.shape==='bear'){
      const coords=design.shape==='bunny'?[[-.37,-.8],[.37,-.8]]:design.shape==='bear'?[[-.74,-.68],[.74,-.68]]:[[-.66,-.66],[.66,-.66]];
      for(const xy of coords){const p=warp(xy[0],xy[1]);ctx.fillStyle=mix(design.accent,'#ffffff',.5,.62);ellipse(ctx,p.x,p.y,design.shape==='bunny'?.065:.095,design.shape==='bunny'?.2:.11,design.shape==='cat'?(p.x>0?.45:-.45):0);}
    }
  }
  function drawDecorations(ctx) {
    if(design.decoration==='none')return;
    const colors=['#fff8ce','#fffaf5',design.accent,'#9ce9dc','#ffadc8'];
    for(let i=0;i<spots.length;i++){
      const s=spots[i];
      if(design.face!=='none'&&Math.abs(s.x)<.55&&s.y>-.18&&s.y<.52)continue;
      const p=warp(s.x,s.y);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(s.rotation);ctx.fillStyle=colors[s.hue];
      if(design.decoration==='stars')star(ctx,0,0,s.size*1.05,0);
      else if(design.decoration==='pearls'){
        ctx.fillStyle='rgba(91,48,87,.04)';ellipse(ctx,0,.013,s.size*.86,s.size*.76);ctx.fillStyle='rgba(91,48,87,.08)';ellipse(ctx,0,.01,s.size*.73,s.size*.68);ctx.fillStyle=colors[s.hue];ellipse(ctx,0,0,s.size*.64,s.size*.64);ctx.fillStyle='rgba(255,255,255,.85)';ellipse(ctx,-s.size*.17,-s.size*.2,s.size*.21,s.size*.17);
      }else{ctx.lineWidth=.023;ctx.lineCap='round';ctx.strokeStyle=colors[s.hue];ctx.beginPath();ctx.moveTo(-s.size*.72,0);ctx.lineTo(s.size*.72,0);ctx.stroke();}
      ctx.restore();
    }
  }
  function drawFace(ctx) {
    if(design.face==='none')return;
    let faceY=design.shape==='mushroom'?.52:design.shape==='bunny'?.25:.19;
    if(design.shape==='custom'&&!inside({x:0,y:faceY},rest)){faceY=0;if(!inside({x:0,y:0},rest))return;}
    const centerPoint=warp(0,faceY),right=warp(.1,faceY),down=warp(0,faceY+.1);
    ctx.save();ctx.translate(centerPoint.x,centerPoint.y);ctx.transform((right.x-centerPoint.x)/.1,(right.y-centerPoint.y)/.1,(down.x-centerPoint.x)/.1,(down.y-centerPoint.y)/.1,0,0);
    const fs=design.shape==='mushroom'?.68:1;ctx.scale(fs,fs);
    ctx.fillStyle='rgba(241,104,143,.25)';ellipse(ctx,-.36,.075,.105,.055);ellipse(ctx,.36,.075,.105,.055);
    ctx.strokeStyle='#563c59';ctx.fillStyle='#563c59';ctx.lineWidth=.031;ctx.lineCap='round';ctx.lineJoin='round';
    function eye(x,closed,wink){
      if(closed){ctx.beginPath();ctx.moveTo(x-.061,-.035);ctx.quadraticCurveTo(x,-.002,x+.061,-.035);ctx.stroke();}
      else if(wink){ctx.beginPath();ctx.moveTo(x-.052,-.075);ctx.lineTo(x+.045,-.029);ctx.lineTo(x-.052,.008);ctx.stroke();}
      else{ellipse(ctx,x,-.04,.036,.059);ctx.fillStyle='rgba(255,255,255,.9)';ellipse(ctx,x-.009,-.06,.011,.015);ctx.fillStyle='#563c59';}
    }
    eye(-.225,design.face==='sleepy',false);eye(.225,design.face==='sleepy',design.face==='wink');
    if(design.face==='sleepy'){ctx.beginPath();ctx.moveTo(-.055,.09);ctx.quadraticCurveTo(0,.132,.055,.09);ctx.stroke();}
    else{ctx.beginPath();ctx.moveTo(-.067,.065);ctx.bezierCurveTo(-.052,.149,.052,.149,.067,.065);ctx.stroke();}
    if(design.shape==='cat'){
      ctx.lineWidth=.018;ctx.globalAlpha=.55;for(const dir of[-1,1])for(let j=0;j<2;j++){ctx.beginPath();ctx.moveTo(dir*.43,.014+j*.07);ctx.lineTo(dir*.55,-.01+j*.09);ctx.stroke();}ctx.globalAlpha=1;
    }
    ctx.restore();
  }
  function draw(ctx) {
    if (destroyed || !ctx || !paint || !nodes) return;
    const b = bounds(nodes), breathing = !reduced && pointers.size === 0 ? Math.sin(elapsed * 1.3) * .008 : 0;
    ctx.save();
    // Preserve the host's current transform and all paint state.
    ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();
    const shadowY = center.y + scale * (restBounds.bottom + .17), shadowX = center.x + scale * (b.left + b.right) * .11;
    ctx.drawImage(paint.shadow, shadowX - scale * 1.12, shadowY - scale * .2016, scale * 2.24, scale * .4032);
    ctx.save(); ctx.translate(center.x, center.y + breathing * scale); ctx.scale(scale, scale);
    ctx.save(); path(ctx, nodes); ctx.clip();
    ctx.drawImage(paint.body, -3, -3, 6, 6);
    if (crust) crust.draw(ctx, warp);
    drawPattern(ctx); drawDecorations(ctx);
    const glint = warp(-.39, -.42);
    ctx.save(); ctx.translate(glint.x, glint.y); ctx.rotate(-.55); ctx.scale(.7, 1); ctx.drawImage(paint.shine, -.42, -.42, .84, .84); ctx.restore();
    if (profile.shine > .6) {
      const p = warp(-.4, -.5); ctx.fillStyle = 'rgba(255,255,255,.7)'; ellipse(ctx, p.x, p.y, .115, .043, -.53);
      const q = warp(-.55, -.34); ctx.fillStyle = 'rgba(255,255,255,.56)'; ellipse(ctx, q.x, q.y, .036, .026, -.6);
    }
    drawFace(ctx); ctx.restore();
    const edgeColor = crust && !crust.getState().crustBroken ? design.accent : design.color;
    path(ctx, nodes); ctx.strokeStyle = mix(edgeColor, '#71486f', .22, .28); ctx.lineWidth = .012; ctx.stroke();
    ctx.save(); path(ctx, nodes); ctx.clip(); ctx.translate(-.025, -.037); path(ctx, nodes); ctx.strokeStyle = 'rgba(255,255,255,' + (profile.shine > .6 ? .56 : .24) + ')'; ctx.lineWidth = .022; ctx.stroke(); ctx.restore();
    if (holdPulse > 0 && !reduced) {
      ctx.globalAlpha = holdPulse * .55; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = .012;
      for (let i = 0; i < 3; i++) {
        const a = -2.6 + i * .23;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * (1.1 + (1 - holdPulse) * .1), Math.sin(a) * (1.1 + (1 - holdPulse) * .1));
        ctx.lineTo(Math.cos(a) * (1.2 + (1 - holdPulse) * .1), Math.sin(a) * (1.2 + (1 - holdPulse) * .1)); ctx.stroke();
      }
    }
    if (crust) crust.drawParticles(ctx);
    ctx.restore(); ctx.restore();
  }
  function toWorld(p) { return { x: (p.x - center.x) / scale, y: (p.y - center.y) / scale }; }
  function begin(id, p, pressure) {
    const first = pointers.size === 0;
    pointers.set(id, { start: { x: p.x, y: p.y }, now: { x: p.x, y: p.y } });
    if (crust) crust.begin(p, pressure, warp, first);
    if (first) {
      count++; holdPulse = 1;
      if (typeof options.onSqueeze === 'function') options.onSqueeze({ count, strength: clamp(pressure || .5, 0, 1) });
    }
  }
  function pointerDown(id, p) {
    if (destroyed || !p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
    if (p.x < rect.x || p.x > rect.x + rect.w || p.y < rect.y || p.y > rect.y + rect.h) return false;
    if (pointers.has(id)) return true;
    const point = toWorld(p); if (!inside(point, nodes)) return false;
    begin(id, point, p.pressure); return true;
  }
  function pointerMove(id, p) {
    if (destroyed || !p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
    const held = pointers.get(id); if (!held) return false;
    held.now = toWorld(p); return true;
  }
  function pointerUp(id) { if (destroyed) return false; const removed = pointers.delete(id); if (!pointers.size && crust) crust.release(); return removed; }
  function releaseAll() { pointers.clear(); pokeRemaining = 0; if (crust) crust.release(); }
  function poke() {
    if (destroyed) return;
    if (crust) pointers.delete(pokeId);
    begin(pokeId, { x: 0, y: 0 }, .7); pokeRemaining = .33;
  }
  function reset() {
    if (destroyed) return;
    releaseAll();
    for (let i = 0; i < nodes.length; i++) Object.assign(nodes[i], { x: rest[i].x, y: rest[i].y, vx: 0, vy: 0, tx: rest[i].x, ty: rest[i].y });
    maxDeformation = 0; holdPulse = 0;
    if (crust) crust.reset();
  }
  function setDesign(next) {
    if (destroyed) return;
    releaseAll(); design = Object.assign({}, defaults, next || {}); count = 0; rebuild();
  }
  function getStats() { return { count, pointerCount: pointers.size, maxDeformation, settled: maxDeformation < .006 && pointers.size === 0, material: design.material, ...(crust ? crust.getState() : { crustProgress: 0, crustBroken: false, crustStage: 'none' }) }; }
  function destroy() { if (destroyed) return; releaseAll(); destroyed = true; paint = null; if (crust) crust.destroy(); crust = null; warpWeights.clear(); }
  rebuild(); setRect(rect);
  return { setDesign, setRect, update, draw, pointerDown, pointerMove, pointerUp, releaseAll, poke, reset, getStats, destroy };
}

export { createToy, shapePoints, materialProfiles };
