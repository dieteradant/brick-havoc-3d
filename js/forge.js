'use strict';
/* SPRITE FORGE. In the nineties studios modelled characters in 3D and pre-rendered them to
   low-res 8-angle sprites. This does the same at load time: a tiny ray-tracer for ellipsoids,
   boxes and cones that bakes to the 256-colour palette.
   Model space: +x forward, +y left, +z up. Origin = the sprite's anchor (its feet). */
class Forge {
  constructor(w, h, scale, cx, cy, yaw = 0, pitch = .12, persp = 0) {
    this.w = w; this.h = h; this.S = scale; this.cx = cx; this.cy = cy; this.D = persp;
    this.col = new Float32Array(w * h * 3); this.z = new Float32Array(w * h).fill(-1e9); this.em = new Uint8Array(w * h);
    const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    this.R = [-s, c, 0]; this.W = [c*cp, s*cp, sp]; this.U = [-c*sp, -s*sp, cp];
    this.m = [1,0,0, 0,1,0, 0,0,1]; this.t = [0,0,0]; this.k = 1; this.st = [];
  }
  push() { this.st.push([this.m.slice(), this.t.slice(), this.k]); return this; }
  pop() { [this.m, this.t, this.k] = this.st.pop(); return this; }
  pt(p) { const m = this.m, k = this.k, x = p[0]*k, y = p[1]*k, z = p[2]*k; return [m[0]*x+m[1]*y+m[2]*z+this.t[0], m[3]*x+m[4]*y+m[5]*z+this.t[1], m[6]*x+m[7]*y+m[8]*z+this.t[2]]; }
  move(x, y, z) { this.t = this.pt([x, y, z]); return this; }
  size(k) { this.k *= k; return this; }
  mul(b) { const a = this.m, o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(a[r*3]*b[c] + a[r*3+1]*b[3+c] + a[r*3+2]*b[6+c]); this.m = o; return this; }
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([1,0,0, 0,c,-s, 0,s,c]); }
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([c,0,s, 0,1,0, -s,0,c]); }
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([c,-s,0, s,c,0, 0,0,1]); }
  /* generic primitive: hit(o,d,out) in local space writes out = [t,nx,ny,nz,u,v] */
  prim(c, rad, color, o, hit) {
    const p = this.pt(c), { R, U, W, S, w, h, D, k } = this, m = this.m;
    const vx = p[0]*R[0]+p[1]*R[1]+p[2]*R[2], vy = p[0]*U[0]+p[1]*U[1]+p[2]*U[2], vz = p[0]*W[0]+p[1]*W[1]+p[2]*W[2];
    let f = 1; if (D) { if (vz > D - .05) f = 20; else f = D / (D - vz); }
    const r = rad * k * S * f * (D ? 1.5 : 1) + 2, sx = this.cx + vx*S*f, sy = this.cy - vy*S*f;
    const x0 = Math.max(0, sx-r|0), x1 = Math.min(w-1, sx+r|0), y0 = Math.max(0, sy-r|0), y1 = Math.min(h-1, sy+r|0);
    const out = [0,0,0,0,0,0], O = [0,0,0], V = [0,0,0], fn = typeof color === 'function', ns = o.n ?? .12;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = (x + .5 - this.cx) / S, py = (this.cy - y - .5) / S;
      let ax, ay, az, dx, dy, dz; // view-space ray
      if (D) { ax = 0; ay = 0; az = D; const l = Math.hypot(px, py, D); dx = px/l; dy = py/l; dz = -D/l; } else { ax = px; ay = py; az = 50; dx = 0; dy = 0; dz = -1; }
      const mx = ax*R[0]+ay*U[0]+az*W[0]-p[0], my = ax*R[1]+ay*U[1]+az*W[1]-p[1], mz = ax*R[2]+ay*U[2]+az*W[2]-p[2];
      const nx = dx*R[0]+dy*U[0]+dz*W[0], ny = dx*R[1]+dy*U[1]+dz*W[1], nz = dx*R[2]+dy*U[2]+dz*W[2];
      O[0] = (m[0]*mx+m[3]*my+m[6]*mz)/k; O[1] = (m[1]*mx+m[4]*my+m[7]*mz)/k; O[2] = (m[2]*mx+m[5]*my+m[8]*mz)/k;
      V[0] = m[0]*nx+m[3]*ny+m[6]*nz; V[1] = m[1]*nx+m[4]*ny+m[7]*nz; V[2] = m[2]*nx+m[5]*ny+m[8]*nz;
      if (!hit(O, V, out) || out[0] <= 0) continue;
      const t = out[0], dep = az + dz*t*k, i = y*w+x; if (dep <= this.z[i]) continue;
      const lx = out[1], ly = out[2], lz = out[3];
      const gx = m[0]*lx+m[1]*ly+m[2]*lz, gy = m[3]*lx+m[4]*ly+m[5]*lz, gz = m[6]*lx+m[7]*ly+m[8]*lz;
      const nX = gx*R[0]+gy*R[1]+gz*R[2], nY = gx*U[0]+gy*U[1]+gz*U[2], nZ = gx*W[0]+gy*W[1]+gz*W[2];
      const hx = O[0]+V[0]*t, hy = O[1]+V[1]*t, hz = O[2]+V[2]*t;
      let c3 = fn ? color(out[4], out[5], lx, ly, lz, hx, hy, hz) : color; if (!c3) continue;
      this.z[i] = dep; const em = o.em || c3[3]; this.em[i] = em ? 1 : 0;
      let v = 1;
      if (!em) {
        const df = Math.max(0, nX*-.48 + nY*.62 + nZ*.62);
        v = .2 + .92*df + .1*Math.max(0, nX) * (1 - nZ);
        v *= 1 - ns/2 + ns * hash(hx*40|0, hy*40|0, hz*40|0);
        const sp = o.spec ? Math.pow(Math.max(0, nX*-.32 + nY*.42 + nZ*.85), 22) * o.spec * 255 : 0;
        this.col[i*3] = c3[0]*v+sp; this.col[i*3+1] = c3[1]*v+sp; this.col[i*3+2] = c3[2]*v+sp;
      } else { this.col[i*3] = c3[0]; this.col[i*3+1] = c3[1]; this.col[i*3+2] = c3[2]; }
    }
    return this;
  }
  ell(x, y, z, rx, ry, rz, col, o = {}) {
    return this.prim([x, y, z], Math.max(rx, ry, rz), col, o, (O, V, q) => {
      const a = O[0]/rx, b = O[1]/ry, c = O[2]/rz, d = V[0]/rx, e = V[1]/ry, f = V[2]/rz;
      const A = d*d+e*e+f*f, B = a*d+b*e+c*f, C = a*a+b*b+c*c-1, D = B*B-A*C; if (D < 0) return false;
      const t = (-B-Math.sqrt(D))/A; q[0] = t; let nx = (a+d*t)/rx, ny = (b+e*t)/ry, nz = (c+f*t)/rz; const l = Math.hypot(nx, ny, nz);
      q[1] = nx/l; q[2] = ny/l; q[3] = nz/l; q[4] = Math.atan2(b+e*t, a+d*t); q[5] = c+f*t; return true; });
  }
  ball(x, y, z, r, col, o) { return this.ell(x, y, z, r, r, r, col, o); }
  /** box centred at x,y,z; sizes are full widths. Colour functions get u,v in 0..1 (v down) and the face normal */
  box(x, y, z, sx, sy, sz, col, o = {}) {
    const H = [sx/2, sy/2, sz/2];
    return this.prim([x, y, z], Math.hypot(...H), col, o, (O, V, q) => {
      let t0 = -1e9, t1 = 1e9, ax = -1, sg = 0;
      for (let i = 0; i < 3; i++) { const d = Math.abs(V[i]) < 1e-9 ? 1e-9 : V[i]; let a = (-H[i]-O[i])/d, b = (H[i]-O[i])/d, s = -1; if (a > b) { const c = a; a = b; b = c; s = 1; }
        if (a > t0) { t0 = a; ax = i; sg = s; } if (b < t1) t1 = b; }
      if (t0 > t1) return false; q[0] = t0; q[1] = q[2] = q[3] = 0; q[1+ax] = sg;
      const X = (O[0]+V[0]*t0)/sx+.5, Y = (O[1]+V[1]*t0)/sy+.5, Z = (O[2]+V[2]*t0)/sz+.5;
      if (ax === 0) { q[4] = sg > 0 ? Y : 1-Y; q[5] = 1-Z; } else if (ax === 1) { q[4] = sg > 0 ? 1-X : X; q[5] = 1-Z; } else { q[4] = Y; q[5] = 1-X; }
      return true; });
  }
  /** cone / cylinder along local z, r1 at the bottom, r2 at the top */
  cyl(x, y, z, r1, r2, h, col, o = {}) {
    const a = (r1+r2)/2, k = (r2-r1)/h, H = h/2;
    return this.prim([x, y, z], Math.hypot(Math.max(r1, r2), H), col, o, (O, V, q) => {
      let best = 1e9; const e = a + k*O[2], A = V[0]*V[0]+V[1]*V[1]-k*k*V[2]*V[2], B = O[0]*V[0]+O[1]*V[1]-k*V[2]*e, C = O[0]*O[0]+O[1]*O[1]-e*e, D = B*B-A*C;
      if (D >= 0 && Math.abs(A) > 1e-9) for (const s of [-1, 1]) { const t = (-B+s*Math.sqrt(D))/A, z2 = O[2]+V[2]*t;
        if (t < best && t > 0 && Math.abs(z2) <= H && a+k*z2 >= 0) { const nx = O[0]+V[0]*t, ny = O[1]+V[1]*t; if (nx*V[0]+ny*V[1]-k*(a+k*z2)*V[2] > 0) continue;
          best = t; const l = Math.hypot(nx, ny, k*(a+k*z2)); q[1] = nx/l; q[2] = ny/l; q[3] = -k*(a+k*z2)/l; q[4] = Math.atan2(ny, nx)/6.2832+.5; q[5] = .5-z2/h; } }
      if (Math.abs(V[2]) > 1e-6) for (const s of [-1, 1]) { const t = (s*H-O[2])/V[2], X = O[0]+V[0]*t, Y = O[1]+V[1]*t, r = s > 0 ? r2 : r1;
        if (t > 0 && t < best && X*X+Y*Y <= r*r && V[2]*s < 0) { best = t; q[1] = q[2] = 0; q[3] = s; q[4] = X/r; q[5] = Y/r; } }
      if (best === 1e9) return false; q[0] = best; return true; });
  }
  /** tapered tube between two points */
  tube(a, b, r1, r2, col, o = {}) {
    const d = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], l = Math.hypot(...d) || 1e-6;
    this.push().move(a[0], a[1], a[2]).rz(Math.atan2(d[1], d[0])).ry(Math.acos(clamp(d[2]/l, -1, 1)));
    this.cyl(0, 0, l/2, r1, r2, l, col, o); return this.pop();
  }
  /** limb: tube with round ends */
  limb(a, b, r1, r2, col, o) { this.tube(a, b, r1, r2, col, o); this.ball(a[0], a[1], a[2], r1, col, o); return this.ball(b[0], b[1], b[2], r2, col, o); }
  /** quantise, darken contours, trim. Result: {w,h,d,ox,oy,ppu}; (ox,oy) = anchor pixel */
  bake(o = {}) {
    const { w, h, z, col } = this, out = new Uint8Array(w*h).fill(CLEAR); let x0 = w, x1 = -1, y0 = h, y1 = -1; const lim = (o.edge ?? .1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y*w+x; if (z[i] < -1e8) continue;
      let k = 1; if (!this.em[i]) { const a = x ? z[i-1] : z[i], b = x < w-1 ? z[i+1] : z[i], c = y ? z[i-w] : z[i], d = y < h-1 ? z[i+w] : z[i];
        if (Math.max(a, b, c, d) - z[i] > lim) k = .62; else if (Math.min(a, b, c, d) < -1e8) k = .7; }
      out[i] = quant(col[i*3]*k, col[i*3+1]*k, col[i*3+2]*k, x, y, o.dither ?? 12, this.em[i]);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 0; }
    const W = x1-x0+1, H = y1-y0+1, d = new Uint8Array(W*H); for (let y = 0; y < H; y++) d.set(out.subarray((y+y0)*w+x0, (y+y0)*w+x0+W), y*W);
    return { w: W, h: H, d, ox: this.cx-x0, oy: this.cy-y0, ppu: this.S };
  }
}
