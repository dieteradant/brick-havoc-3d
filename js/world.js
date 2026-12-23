'use strict';
/* Build-style world: sectors (polygons with a floor and a ceiling) joined by portals.
   You only draw polygons; the compiler nests them, splits shared edges and links the portals.
   Layers let sectors overlap on the map (rooms under roofs, sewers under streets). */
const VX = [], VY = [];              // live vertex positions; moving sectors rewrite theirs
const SECT = [], WALLS = [], SN = {}; // sectors, walls, sectors by name
const defs = [];
const R = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];           // edges: s e n w
const NGON = (cx, cy, rx, ry, n, off = 0) => Array.from({ length: n }, (_, i) => [cx+Math.cos(off+i/n*6.2832)*rx, cy+Math.sin(off+i/n*6.2832)*ry]);
const ROT = (cx, cy, w, h, a) => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x, y]) => [cx+Math.cos(a)*x*w/2-Math.sin(a)*y*h/2, cy+Math.sin(a)*x*w/2+Math.cos(a)*y*h/2]);
/** f floor, c ceiling, L light 0..1, ft/ct/wt textures, side: what neighbours see on my flanks (string or [s,e,n,w]),
    w:{s,e,n,w} per-edge texture, sky, water, layers, slope:[x0,y0,sx,sy], mid:{edge:tex}, mirror:edge */
function S(name, poly, o = {}) { defs.push({ name, poly, layers: [0], ...o }); }
/** doorway through a wall: frame + door + frame. ax 'y' = you walk along y */
function DOOR(name, x1, y1, x2, y2, ax, o) {
  const b = { f: o.f ?? .15, c: (o.f ?? .15) + (o.h || 2.5), ft: o.ft || 'trim', ct: 'trim', wt: 'trim', L: o.L ?? .55 }, y = ax === 'y', a0 = y ? y1 : x1, a1 = y ? y2 : x2, m = (a0+a1)/2, t = .12, r = (p, q) => y ? R(x1, p, x2, q) : R(p, y1, q, y2);
  S(name+'A', r(a0, m-t), { ...b, layers: o.layA || o.layers || [0] }); S(name+'B', r(m+t, a1), { ...b, layers: o.layB || o.layers || [0] });
  S(name, r(m-t, m+t), { ...b, c: b.f, side: o.tex, door: { open: b.c-.06, key: o.key, speed: o.speed || 3.2, auto: o.auto ?? 4 }, layers: o.layD || o.layers || [0] });
}
const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i+1) % p.length]; a += p[i][0]*q[1]-q[0]*p[i][1]; } return a/2; };
const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length-1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0]) c = !c; return c; };
const onEdge = (p, x, y) => p.some((a, i) => { const b = p[(i+1) % p.length], l = Math.hypot(b[0]-a[0], b[1]-a[1]), d = Math.abs((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/l, t = ((x-a[0])*(b[0]-a[0])+(y-a[1])*(b[1]-a[1]))/l/l; return d < 1e-4 && t > -1e-4 && t < 1.0001; });

function compileWorld() {
  VX.length = VY.length = SECT.length = WALLS.length = 0; for (const k in SN) delete SN[k];
  const key = (x, y) => Math.round(x*1000)+','+Math.round(y*1000), vid = new Map();
  const vert = (x, y, g) => { const k = key(x, y)+g; let i = vid.get(k); if (i === undefined) { i = VX.length; VX.push(x); VY.push(y); vid.set(k, i); } return i; };
  for (const d of defs) if (area(d.poly) < 0) { d.poly = d.poly.slice().reverse(); }
  defs.forEach((d, id) => { d.A = area(d.poly);
    const s = d.sec = { id, name: d.name, f: d.f, c: d.c, L: d.L ?? .6, L0: d.L ?? .6, flash: 0, vis: d.vis ?? .33, ft: TEX[d.ft || 'concrete'], ct: d.sky ? null : TEX[d.ct || 'ceil'], sky: !!d.sky, water: d.water ?? null, wtex: TEX[d.wtex || 'water'], slime: d.wtex === 'slime',
      sl: d.slope || null, door: d.door || null, hp: d.hp || 0, kind: d.kind || null, link: d.link || null, layers: d.layers, walls: [], cx: 0, cy: 0, secret: d.secret || 0, sound: d.sound || null, data: d, vis_: 0, stepf: d.f, name0: d.name, x0: 0, x1: 0, y0: 0, y1: 0 };
    SECT.push(s); SN[d.name] = s; s.cx = d.poly.reduce((a, p) => a+p[0], 0)/d.poly.length; s.cy = d.poly.reduce((a, p) => a+p[1], 0)/d.poly.length;
    s.x0 = Math.min(...d.poly.map(p => p[0])); s.x1 = Math.max(...d.poly.map(p => p[0])); s.y0 = Math.min(...d.poly.map(p => p[1])); s.y1 = Math.max(...d.poly.map(p => p[1])); });
  // edges, nesting
  const E = defs.map(() => []);
  const sideTex = (d, i) => Array.isArray(d.side) ? d.side[i % d.side.length] : d.side;
  defs.forEach((d, id) => { const n = d.poly.length, g = d.mov ? '#'+id : '';
    for (let i = 0; i < n; i++) { const a = d.poly[i], b = d.poly[(i+1)%n], e = 'senw'[i]; E[id].push({ a, b, g, own: d, i, lay: d.layers, tex: d.w?.[n === 4 ? e : i] || d.wt || 'concrete', mid: d.mid?.[e], mirror: !!d.mirror && d.mirror === e, off: 0, len: Math.hypot(b[0]-a[0], b[1]-a[1]) }); }
    for (const L of d.layers) { let best = null; for (const p of defs) { if (p === d || !p.layers.includes(L) || p.A <= d.A+1e-6 || (best && p.A >= best.A)) continue;
        const c = d.poly.reduce((s, q) => [s[0]+q[0]/n, s[1]+q[1]/n], [0, 0]); if (inPoly(p.poly, c[0], c[1]) && d.poly.every(q => inPoly(p.poly, q[0], q[1]) || onEdge(p.poly, q[0], q[1]))) best = p; }
      if (!best) continue; const pid = defs.indexOf(best); if (d.layers.length === 1) d.parent = best;
      for (let i = 0; i < n; i++) { const a = d.poly[i], b = d.poly[(i+1)%n]; E[pid].push({ a: b, b: a, g, own: d, i, lay: [L], tex: sideTex(d, i) || best.wt || 'concrete', off: 0, len: Math.hypot(b[0]-a[0], b[1]-a[1]) }); } } });
  // split at every foreign vertex lying on an edge
  const pts = new Map(); for (const d of defs) if (!d.mov) for (const p of d.poly) pts.set(key(p[0], p[1]), p); const P = [...pts.values()];
  E.forEach((list, id) => { const out = []; for (const e of list) { const { a, b } = e, l = e.len, cut = []; if (!e.g) for (const p of P) { const t = ((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l; if (t < .002 || t > l-.002) continue; if (Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/l < .001) cut.push([t, p]); }
      cut.sort((x, y) => x[0]-y[0]); let q = a, o = 0; for (const [t, p] of [...cut, [l, b]]) { out.push({ ...e, a: q, b: p, off: o }); q = p; o = t; } } E[id] = out; });
  // opposite edges inside one sector cancel (children touching each other or the rim)
  E.forEach((list, id) => { const dead = new Set(), m = new Map(); list.forEach((e, i) => { for (const L of e.lay) m.set(key(...e.a)+'|'+key(...e.b)+'|'+e.g+'|'+L, i); });
    list.forEach((e, i) => { for (const L of e.lay) { const j = m.get(key(...e.b)+'|'+key(...e.a)+'|'+e.g+'|'+L); if (j !== undefined) { dead.add(i); dead.add(j); } } }); E[id] = list.filter((_, i) => !dead.has(i)); });
  const link = new Map();
  E.forEach((list, id) => { const s = SECT[id]; for (const e of list) { const w = { a: vert(e.a[0], e.a[1], e.g), b: vert(e.b[0], e.b[1], e.g), s, nb: null, nw: null, tex: TEX[e.tex], up: null, low: null, mid: e.mid ? TEX[e.mid] : null, midhp: e.mid ? (e.own.midhp ?? 1) : 0, mirror: e.mirror, off: e.off, len: e.len, lay: e.lay, sh: 0, id: WALLS.length };
      if (!w.tex) throw Error('no texture '+e.tex+' in '+s.name); const nx = Math.abs(e.b[1]-e.a[1])/Math.max(.001, Math.hypot(e.b[0]-e.a[0], e.b[1]-e.a[1])); w.sh = nx*2.4; s.walls.push(w); WALLS.push(w); for (const L of e.lay) link.set(w.a+'|'+w.b+'|'+L, w); } });
  const cand = w => { for (const L of [...w.lay].sort((a, b) => b-a)) { const o = link.get(w.b+'|'+w.a+'|'+L); if (o && o.s !== w.s) return o; } return null; };
  for (const w of WALLS) { const o = cand(w); if (o && cand(o) === w) { w.nb = o.s; w.nw = o; } }
  for (const w of WALLS) { w.up = w.low = w.tex; if (!w.nb) continue; const d = w.nb.data; if (d.side) { const i = d.poly.length === 4 ? nearestEdge(d.poly, (VX[w.a]+VX[w.b])/2, (VY[w.a]+VY[w.b])/2) : 0; w.low = TEX[sideTex(d, i)]; if (d.door || d.upside) w.up = w.low; }
    if (w.mid && !w.nw.mid) { w.nw.mid = w.mid; w.nw.midhp = w.midhp; } }
}
const nearestEdge = (p, x, y) => { let b = 0, bd = 1e9; p.forEach((a, i) => { const q = p[(i+1)%p.length], l = Math.hypot(q[0]-a[0], q[1]-a[1]), t = clamp(((x-a[0])*(q[0]-a[0])+(y-a[1])*(q[1]-a[1]))/l/l, 0, 1), d = Math.hypot(a[0]+(q[0]-a[0])*t-x, a[1]+(q[1]-a[1])*t-y); if (d < bd) { bd = d; b = i; } }); return b; };

const floorAt = (s, x, y) => s.sl ? s.f + s.sl[2]*(x-s.sl[0]) + s.sl[3]*(y-s.sl[1]) : s.f;
function inside(s, x, y) { let c = false; const w = s.walls; for (let i = 0; i < w.length; i++) { const ay = VY[w[i].a], by = VY[w[i].b]; if ((ay > y) !== (by > y)) { const ax = VX[w[i].a]; if (x < (VX[w[i].b]-ax)*(y-ay)/(by-ay)+ax) c = !c; } } return c; }
/** follow a point from sector `from` through portals; null if it left the world */
function findSector(x, y, from, depth = 5) { if (inside(from, x, y)) return from; const seen = new Set([from]); let q = [from];
  for (let d = 0; d < depth; d++) { const n = []; for (const s of q) for (const w of s.walls) if (w.nb && !seen.has(w.nb)) { if (inside(w.nb, x, y)) return w.nb; seen.add(w.nb); n.push(w.nb); } q = n; } return null; }
function sectorAt(x, y, layer = 0) { let b = null; for (const s of SECT) if (s.layers.includes(layer) && inside(s, x, y)) b = s; return b; }
const openOf = (w, x, y) => Math.min(w.s.c, w.nb.c) - Math.max(floorAt(w.s, x, y), floorAt(w.nb, x, y));

/** straight line through the portals. Returns {t,x,y,z,s,w,part} where part = wall|up|low|mid|floor|ceil|sky|none. dir need not be unit length: t is in units of dir */
function trace(x, y, z, s, dx, dy, dz, maxT, passMid) {
  let t0 = 0; for (let n = 0; n < 80; n++) {
    let bt = 1e9, bw = null; for (const w of s.walls) { const ax = VX[w.a], ay = VY[w.a], ex = VX[w.b]-ax, ey = VY[w.b]-ay, den = dx*ey-dy*ex; if (den <= 1e-9) continue; const t = ((ax-x)*ey-(ay-y)*ex)/den, u = ((ax-x)*dy-(ay-y)*dx)/den; if (u < -1e-6 || u > 1.000001 || t < t0-1e-5 || t >= bt) continue; bt = t; bw = w; }
    const fz = floorAt(s, x+dx*t0, y+dy*t0); let tf = 1e9, tc = 1e9; // floor (possibly sloped) and ceiling
    { const sl = s.sl ? s.sl[2]*dx+s.sl[3]*dy : 0, a = floorAt(s, x, y), v = dz-sl; if (v < -1e-9) tf = (a-z)/v; else if (z+dz*t0 < fz-1e-4) tf = t0; if (dz > 1e-9) tc = (s.c-z)/dz; }
    const m = Math.min(bt, tf, tc); if (m > maxT) return { t: maxT, x: x+dx*maxT, y: y+dy*maxT, z: z+dz*maxT, s, w: null, part: 'none' };
    const P = (t, part, w) => ({ t, x: x+dx*t, y: y+dy*t, z: z+dz*t, s, w, part });
    if (tf <= bt && tf <= tc) return P(Math.max(tf, t0), 'floor', null); if (tc <= bt) return P(tc, s.sky ? 'sky' : 'ceil', null);
    if (!bw) return P(t0, 'none', null); const hz = z+dz*bt; if (!bw.nb) return P(bt, 'wall', bw);
    const hx = x+dx*bt, hy = y+dy*bt; if (hz <= floorAt(bw.nb, hx, hy)) return P(bt, 'low', bw); if (hz >= bw.nb.c) return P(bt, s.sky && bw.nb.sky ? 'sky' : 'up', bw);
    if (bw.mid && !(passMid && passMid(bw))) return P(bt, 'mid', bw); s = bw.nb; t0 = bt; }
  return { t: t0, x, y, z, s, w: null, part: 'none' }; }
const seeThrough = w => w.mid !== TEX.movie && w.mid !== TEX.screenoff;
function canSee(a, az, b, bz) { const r = trace(a.x, a.y, az, a.sec, b.x-a.x, b.y-a.y, bz-az, 1, seeThrough); return r.part === 'none'; }
