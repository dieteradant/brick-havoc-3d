'use strict';
/* Software renderer. For every screen column a ray walks the sectors through their portals,
   painting floors, ceilings and wall slices into an 8-bit buffer. Mirrors simply bend the ray. */
const FAR = 1e9;
class View {
  constructor(W, H) { this.resize(W, H); }
  resize(W, H) { this.W = W; this.H = H; this.fb = new Uint8Array(W*H); this.zb = new Float32Array(W*H); this.K = new Float32Array(H);
    this.mo = new Int16Array(W); this.mT = new Float32Array(W); this.mA = new Int16Array(W); this.mB = new Int16Array(W); this.ang = new Float32Array(W);
    this.mq = []; this.mn = 0; this.mirrors = []; }
  /** cam {x,y,z,a,pitch,sec}; flash lowers shade everywhere (muzzle flash / night vision) */
  render(cam, ents, o = {}) {
    const { W, H, fb, zb, K } = this, F = this.F = o.F || H*.72, hor = this.hor = H/2 + (cam.pitch || 0)*F; this.cam = cam; this.boost = o.boost || 0; this.mn = 0; this.mirrors.length = 0; this.time = o.time || 0; const stamp = this.stamp = ++View.stamp;
    for (let y = 0; y < H; y++) K[y] = (y+.5-hor)/F; fb.fill(0); zb.fill(FAR);
    const dx = Math.cos(cam.a), dy = Math.sin(cam.a), rx = dy, ry = -dx; this.dx = dx; this.dy = dy; this.rx = rx; this.ry = ry;
    for (let x = 0; x < W; x++) { const c = (x+.5-W/2)/F; this.mo[x] = -1; this.column(x, cam.sec, cam.x, cam.y, cam.z, dx+rx*c, dy+ry*c, stamp); }
    this.sprites(ents, cam.x, cam.y, dx, dy, rx, ry, -1, cam.self);
    for (let i = 0; i < this.mirrors.length; i++) { const w = this.mirrors[i], ax = VX[w.a], ay = VY[w.a], ex = VX[w.b]-ax, ey = VY[w.b]-ay, l = ex*ex+ey*ey; const rf = (x, y) => { const k = 2*(x*ex+y*ey)/l; return [k*ex-x, k*ey-y]; };
      const p = rf(cam.x-ax, cam.y-ay), d = rf(dx, dy), r = rf(rx, ry); this.sprites(ents, p[0]+ax, p[1]+ay, d[0], d[1], r[0], r[1], i, null); }
    this.masks(); }
  sky(x, y0, y1, a) { const t = TEX.sky, { W, fb, hor, H } = this, u = ((a/6.28318+2)*t.w | 0) & t.mw, k = 240/H; for (let y = y0, i = y0*W+x; y < y1; y++, i += W) fb[i] = t.d[clamp((y-hor)*k*.8+206 | 0, 0, 255)*t.w+u]; }
  /** horizontal surface: z = a + b*t along this ray */
  flat(x, y0, y1, tx, a, b, ez, ox, oy, dx, dy, s, base) { const { W, fb, zb, K } = this, d = tx.d, mw = tx.mw, mh = tx.mh, w = tx.w, sc = tx.s, vis = s.vis, e = ez-a;
    for (let y = y0, i = y0*W+x; y < y1; y++, i += W) { let t = e/(K[y]+b); if (!(t > 0)) t = 200; const u = (ox+dx*t)*sc & mw, v = (oy+dy*t)*sc & mh; let l = base+t*vis | 0; l = l < 0 ? 0 : l > 31 ? 31 : l; fb[i] = SHADE[l<<8 | d[v*w+u]]; zb[i] = t; } }
  /** wall slice; ref = world z where v=0; vs = texels per unit of height */
  slice(x, y0, y1, tx, t, uf, ref, vs, ez, lvl) { if (y1 <= y0) return; const { W, fb, zb, K, F } = this, u = tx.mw ? uf & tx.mw : clamp(uf | 0, 0, tx.w-1), d = tx.d, w = tx.w, h = tx.h, mh = tx.mh; let v = (ref-ez+K[y0]*t)*vs; const dv = t/F*vs, sh = (lvl < 0 ? 0 : lvl > 31 ? 31 : lvl | 0)<<8;
    if (mh) for (let y = y0, i = y0*W+x; y < y1; y++, i += W, v += dv) { fb[i] = SHADE[sh | d[(v & mh)*w+u]]; zb[i] = t; }
    else for (let y = y0, i = y0*W+x; y < y1; y++, i += W, v += dv) { let q = v | 0; q = q < 0 ? 0 : q >= h ? h-1 : q; fb[i] = SHADE[sh | d[q*w+u]]; zb[i] = t; } }
  mask(x, y0, y1, t, w, uf, ref, vs, tx, lvl, kind, s, a) { if (y1 <= y0) return; let m = this.mq[this.mn]; if (!m) m = this.mq[this.mn] = { x: 0, y0: 0, y1: 0, t: 0, uf: 0, ref: 0, vs: 0, tx: null, lvl: 0, kind: 0, s: null, ox: 0, oy: 0, dx: 0, dy: 0 }; this.mn++; m.x = x; m.y0 = y0; m.y1 = y1; m.t = t; m.uf = uf; m.ref = ref; m.vs = vs; m.tx = tx; m.lvl = lvl; m.kind = kind; m.s = s; if (a) { m.ox = a[0]; m.oy = a[1]; m.dx = a[2]; m.dy = a[3]; } }
  column(x, s, ox, oy, ez, dx, dy, stamp) {
    const { H, hor, F } = this; let top = 0, bot = H, t0 = .0001, bounce = 0;
    for (let n = 0; n < 90; n++) { s.vis_ = stamp;
      let bt = 1e9, bw = null, bu = 0; const ws = s.walls;
      for (let i = 0; i < ws.length; i++) { const w = ws[i], ax = VX[w.a]-ox, ay = VY[w.a]-oy, ex = VX[w.b]-VX[w.a], ey = VY[w.b]-VY[w.a], den = dx*ey-dy*ex; if (den <= 1e-9) continue; const t = (ax*ey-ay*ex)/den; if (t < t0-1e-4 || t >= bt) continue; const u = (ax*dy-ay*dx)/den; if (u < -1e-6 || u > 1.000001) continue; bt = t; bw = w; bu = u; }
      if (!bw) return; const t = bt < .01 ? .01 : bt, k = F/t, base = (1-s.L)*22 - s.flash - this.boost;
      const under = s.water !== null && ez < s.water, cz = under ? Math.min(s.c, s.water) : s.c, sky = s.sky && !under;
      let fa = s.f, fb = 0; if (s.sl) { fa = s.f+s.sl[2]*(ox-s.sl[0])+s.sl[3]*(oy-s.sl[1]); fb = s.sl[2]*dx+s.sl[3]*dy; } const fz = fa+fb*t;
      const Yc = hor+(ez-cz)*k, Yf = hor+(ez-fz)*k; let yc = Math.ceil(Yc-.5), yf = Math.ceil(Yf-.5); yc = yc < top ? top : yc > bot ? bot : yc; yf = yf < yc ? yc : yf > bot ? bot : yf;
      if (yc > top) { if (sky) this.sky(x, top, yc, Math.atan2(dy, dx)); else this.flat(x, top, yc, under && s.c > s.water ? s.wtex : s.ct || s.ft, cz, 0, ez, ox, oy, dx, dy, s, base+1.5); }
      if (yf < bot) this.flat(x, yf, bot, s.ft, fa, fb, ez, ox, oy, dx, dy, s, base);
      if (s.water !== null && !under) { // translucent water plane seen from above
        const w0 = Math.ceil(hor+(ez-s.water)*F/(t0 < .01 ? .01 : t0)-.5), w1 = Math.ceil(hor+(ez-s.water)*k-.5); this.mask(x, Math.max(top, w1), Math.min(bot, w0), t0+.01, null, 0, s.water, 0, s.wtex, base, 2, s, [ox, oy, dx, dy, ez]); }
      const w = bw, lvl = base+w.sh+t*s.vis, uw = w.len-w.off-bu*Math.hypot(VX[w.b]-VX[w.a], VY[w.b]-VY[w.a]);
      if (w.mirror && bounce < 2) { let id = this.mirrors.indexOf(w); if (id < 0) { id = this.mirrors.length; this.mirrors.push(w); } if (!bounce) { this.mo[x] = id; this.mT[x] = t; this.mA[x] = yc; this.mB[x] = yf; } this.mask(x, yc, yf, t, w, uw*32, cz, 32, TEX.glass, lvl, 3, s);
        const px = ox+dx*t, py = oy+dy*t, ex = VX[w.b]-VX[w.a], ey = VY[w.b]-VY[w.a], q = 2*(dx*ex+dy*ey)/(ex*ex+ey*ey); dx = q*ex-dx; dy = q*ey-dy; ox = px-dx*t; oy = py-dy*t; t0 = t; top = yc; bot = yf; bounce++; if (top >= bot) return; continue; }
      const nb = w.nb;
      if (!nb) { const T = w.tex; if (T.fit) this.slice(x, yc, yf, T, t, uw/w.len*T.w, cz, T.h/Math.max(.01, cz-fz), ez, lvl); else this.slice(x, yc, yf, T, t, uw*T.s, 0, T.s, ez, lvl); return; }
      const nund = nb.water !== null && ez < nb.water && under, nc = nund ? Math.min(nb.c, nb.water) : nb.c, nf = nb.sl ? floorAt(nb, ox+dx*t, oy+dy*t) : nb.f;
      let y2 = yc, y3 = yf;
      if (nc < cz && !(sky && nb.sky)) { y2 = Math.ceil(hor+(ez-nc)*k-.5); y2 = y2 < yc ? yc : y2 > yf ? yf : y2; const T = w.up, D = nb.door; if (T.fit) this.slice(x, yc, y2, T, t, uw/w.len*T.w, D ? nc+(D.open-nb.f) : cz, T.h/(D ? D.open-nb.f : cz-nc), ez, lvl); else this.slice(x, yc, y2, T, t, uw*T.s, D ? nc : 0, T.s, ez, lvl); }
      if (nf > fz) { y3 = Math.ceil(hor+(ez-nf)*k-.5); y3 = y3 < y2 ? y2 : y3 > yf ? yf : y3; const T = w.low; if (T.fit) this.slice(x, y3, yf, T, t, uw/w.len*T.w, nf, T.h/Math.max(.01, nf-fz), ez, lvl); else this.slice(x, y3, yf, T, t, uw*T.s, T.h <= 32 || nb.data.peg ? nf : 0, T.s, ez, lvl); }
      if (y2 >= y3) return; top = y2; bot = y3;
      if (w.mid) { const T = w.mid, hi = Math.min(cz, nc), lo = Math.max(fz, nf); if (!seeThrough(w)) { this.slice(x, top, bot, T, t, uw/w.len*T.w, hi, T.h/(hi-lo), ez, lvl); return; } this.mask(x, top, bot, t, w, T.fit ? uw/w.len*T.w : uw*T.s, T.fit ? hi : 0, T.fit ? T.h/(hi-lo) : T.s, T, lvl, T === TEX.glass ? 1 : 0, s); }
      s = nb; t0 = bt; } }
  masks() { const q = this.mq, n = this.mn, { W, fb, zb, K } = this, ez = this.cam.z; if (!n) return; const ord = this.ord && this.ord.length >= n ? this.ord : (this.ord = new Array(n*2).fill(0)); const list = []; for (let i = 0; i < n; i++) list.push(q[i]); list.sort((a, b) => b.t-a.t);
    for (const m of list) { const T = m.tx, d = T.d;
      if (m.kind === 2) { for (let y = m.y0, i = y*W+m.x; y < m.y1; y++, i += W) { const t = (ez-m.s.water)/K[y]; if (!(t > 0) || zb[i] < t-.02) continue; let l = m.lvl+t*m.s.vis | 0; l = l < 0 ? 0 : l > 31 ? 31 : l; const c = SHADE[l<<8 | d[((m.oy+m.dy*t)*32 & 63)*64+((m.ox+m.dx*t)*32 & 63)]]; fb[i] = TRANS[c<<8 | fb[i]]; } continue; }
      const u = T.mw ? m.uf & T.mw : clamp(m.uf | 0, 0, T.w-1), sh = (m.lvl < 0 ? 0 : m.lvl > 31 ? 31 : m.lvl | 0)<<8;
      for (let y = m.y0, i = y*W+m.x; y < m.y1; y++, i += W) { if (zb[i] < m.t-.01) continue; const v = (m.ref-ez+K[y]*m.t)*m.vs, c = d[(T.mh ? v & T.mh : clamp(v | 0, 0, T.h-1))*T.w+u]; if (c === CLEAR) continue;
        if (m.kind === 0) { fb[i] = SHADE[sh | c]; zb[i] = m.t; } else { const g = PAL[c*3] > 150; if (m.kind === 1 || g) { if (g || ((m.x+y) & 1)) fb[i] = TRANS[SHADE[sh | c]<<8 | fb[i]]; } } } } }
  /** billboards, wall decals and floor decals; m >= 0 draws them again as seen in mirror m */
  sprites(ents, cx, cy, dx, dy, rx, ry, m, self) {
    const { W, H, fb, zb, F, hor, stamp } = this, ez = this.cam.z, late = [];
    for (let pass = 0; pass < 2; pass++) for (const e of pass ? late : ents) { if (e === self || e.hidden || e.dead_ || e.sec.vis_ !== stamp) continue; if (!pass && e.trans) { late.push(e); continue; }
      const X = e.x-cx, Y = e.y-cy, t = X*dx+Y*dy; if (e.flat === 1) { this.decal(e, cx, cy, dx, dy, rx, ry, m); continue; } if (t < .12) continue; if (e.flat === 2) { this.pool(e, cx, cy, dx, dy, rx, ry, m, t); continue; }
      const sp = SPR[e.spr]; if (!sp) continue; const fr = sp.f[Math.min(e.frame | 0, sp.f.length-1)]; let im = fr[0]; if (sp.a > 1) im = fr[Math.round((Math.atan2(cy-e.y, cx-e.x)-e.ang)/6.28318*sp.a+sp.a*4) % sp.a];
      const sc = (e.scale || 1)*F/t/im.ppu, sx = W/2+(X*rx+Y*ry)*F/t, w = im.w*sc, h = im.h*sc; let x0 = sx-(m >= 0 ? im.w-im.ox : im.ox)*sc; const y0 = hor+(ez-e.z)*F/t-im.oy*sc; if (x0 > W || x0+w < 0 || y0 > H || y0+h < 0 || w < .5) continue;
      const s = e.sec; let l = e.bright ? 0 : (1-s.L)*22+t*s.vis-s.flash-this.boost | 0; l = l < 0 ? 0 : l > 31 ? 31 : l; const sh = l<<8, a = Math.max(0, Math.ceil(x0-.5)), b = Math.min(W, Math.ceil(x0+w-.5)), c = Math.max(0, Math.ceil(y0-.5)), d = Math.min(H, Math.ceil(y0+h-.5)), D = im.d, tz = t-(e.bias || .04), iv = 1/sc;
      for (let x = a; x < b; x++) { let y1 = c, y2 = d; if (m >= 0) { if (this.mo[x] !== m || t < this.mT[x]) continue; if (this.mA[x] > y1) y1 = this.mA[x]; if (this.mB[x] < y2) y2 = this.mB[x]; } else if (this.mo[x] >= 0 && t > this.mT[x]) continue;
        let u = (x+.5-x0)*iv | 0; if (m >= 0) u = im.w-1-u; if (u < 0 || u >= im.w) continue; let v = (y1+.5-y0)*iv;
        for (let y = y1, i = y1*W+x; y < y2; y++, i += W, v += iv) { const q = D[(v | 0)*im.w+u]; if (q === CLEAR || q === undefined || zb[i] < tz) continue; if (e.trans) fb[i] = TRANS[q<<8 | fb[i]]; else { fb[i] = SHADE[sh | q]; zb[i] = t; } } } } }
  decal(e, cx, cy, dx, dy, rx, ry, m) { // upright, lying against a wall; e.ang = outward normal
    const T = TEX[e.tex], { W, H, fb, zb, F, hor, K } = this, ez = this.cam.z, nx = Math.cos(e.ang), ny = Math.sin(e.ang); if (!T || (cx-e.x)*nx+(cy-e.y)*ny <= .01) return; // back side
    const hw = e.w/2, tx = -ny, ty = nx, P = [-1, 1].map(s => { const X = e.x+tx*hw*s-cx, Y = e.y+ty*hw*s-cy; return [X*dx+Y*dy, X*rx+Y*ry]; }); let [p, q] = P; if (p[0] < .05 && q[0] < .05) return;
    const pr = v => v[0] < .05 ? null : W/2+v[1]*F/v[0]; let a = pr(p), b = pr(q); if (a === null) a = p[1]+(q[1]-p[1])*((.05-p[0])/(q[0]-p[0])) < 0 ? 0 : W; if (b === null) b = q[1]+(p[1]-q[1])*((.05-q[0])/(p[0]-q[0])) < 0 ? 0 : W; const x0 = Math.max(0, Math.floor(Math.min(a, b))), x1 = Math.min(W, Math.ceil(Math.max(a, b)));
    const s = e.sec, d = T.d, zt = e.z+e.h/2, vs = T.h/e.h, sgn = m >= 0;
    for (let x = x0; x < x1; x++) { const c = (x+.5-W/2)/F, rX = dx+rx*c, rY = dy+ry*c, den = rX*nx+rY*ny; if (den > -1e-5) continue; const t = ((e.x-cx)*nx+(e.y-cy)*ny)/den; if (t < .05) continue; const along = (cx+rX*t-e.x)*tx+(cy+rY*t-e.y)*ty; if (Math.abs(along) >= hw) continue;
      const u = (along/e.w+.5)*T.w | 0; let y0 = Math.max(0, Math.ceil(hor+(ez-zt)*F/t-.5)), y1 = Math.min(H, Math.ceil(hor+(ez-zt+e.h)*F/t-.5)); if (sgn) { if (this.mo[x] !== m || t < this.mT[x]) continue; y0 = Math.max(y0, this.mA[x]); y1 = Math.min(y1, this.mB[x]); } else if (this.mo[x] >= 0 && t > this.mT[x]) continue;
      let l = e.bright ? 0 : (1-s.L)*22+t*s.vis-s.flash-this.boost | 0; l = l < 0 ? 0 : l > 31 ? 31 : l; let v = (zt-ez+K[y0]*t)*vs; const dv = t/F*vs, tz = t-.03-t*.002;
      for (let y = y0, i = y0*W+x; y < y1; y++, i += W, v += dv) { const q = d[clamp(v | 0, 0, T.h-1)*T.w+u]; if (q === CLEAR || zb[i] < tz) continue; fb[i] = SHADE[l<<8 | q]; if (t < zb[i]) zb[i] = t; } } }
  pool(e, cx, cy, dx, dy, rx, ry, m, t0) { // lying on the floor
    const T = TEX[e.tex], { W, H, fb, zb, F, hor, K } = this, ez = this.cam.z, r = e.w*.71, z = e.z+.012; if (!T || ez <= z || t0 < .2) return; const sx = W/2+((e.x-cx)*rx+(e.y-cy)*ry)*F/t0, t1 = Math.max(.15, t0-r), x0 = Math.max(0, sx-r*F/t1 | 0), x1 = Math.min(W, sx+r*F/t1+1 | 0), y0 = Math.max(0, hor+(ez-z)*F/(t0+r) | 0), y1 = Math.min(H, hor+(ez-z)*F/t1+1 | 0);
    const c = Math.cos(e.ang), s = Math.sin(e.ang), iw = T.w/e.w, S = e.sec; for (let y = y0; y < y1; y++) { const t = (ez-z)/K[y]; if (!(t > 0)) continue; let l = (1-S.L)*22+t*S.vis-S.flash-this.boost | 0; l = l < 0 ? 0 : l > 31 ? 31 : l;
      for (let x = x0, i = y*W+x0; x < x1; x++, i++) { if (Math.abs(zb[i]-t) > .02+t*.02) continue; if (m >= 0 && this.mo[x] !== m) continue; const k = (x+.5-W/2)/F, X = cx+(dx+rx*k)*t-e.x, Y = cy+(dy+ry*k)*t-e.y, u = (X*c+Y*s)*iw+T.w/2 | 0, v = (-X*s+Y*c)*iw+T.h/2 | 0; if (u < 0 || v < 0 || u >= T.w || v >= T.h) continue; const q = T.d[v*T.w+u]; if (q !== CLEAR) fb[i] = SHADE[l<<8 | q]; } } }
  /** loose pixels: sparks, blood, glass, water */
  particles(ps) { const { W, H, fb, zb, F, hor, cam, dx, dy, rx, ry } = this; for (const p of ps) { const X = p.x-cam.x, Y = p.y-cam.y, t = X*dx+Y*dy; if (t < .1 || p.sec.vis_ !== this.stamp) continue; const x = W/2+(X*rx+Y*ry)*F/t | 0, y = hor+(cam.z-p.z)*F/t | 0, r = Math.max(1, p.size*F/t | 0); if (x < 0 || y < 0 || x >= W || y >= H) continue; const c = SHADE[clamp((1-p.sec.L)*20 | 0, 0, 31)<<8 | p.c];
      for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) { const q = x+i, w = y+j; if (q < W && w < H && zb[w*W+q] > t) fb[w*W+q] = p.tr ? TRANS[c<<8 | fb[w*W+q]] : c; } } }
}
View.stamp = 0;
