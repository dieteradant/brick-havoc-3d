'use strict';
/* 256-colour palette, shade tables and blend tables: the heart of the 1996 look.
   0..223   fourteen 16-step ramps (these get darker with distance and light level)
   224..254 "fullbright" colours (neon, fire, screens: never darkened)
   255      transparent */
const PAL = new Uint8Array(768), CLEAR = 255, SHADES = 32;
const SHADE = new Uint8Array(SHADES * 256);      // SHADE[level<<8 | colour]
const TRANS = new Uint8Array(65536);             // 50/50 blend
const LUT = new Uint8Array(32768), LUTB = new Uint8Array(32768); // rgb555 -> index
const RAMPS = [
  [[6,6,8],[118,118,120],[248,248,246]],   // 0 grey
  [[6,9,16],[78,96,122],[198,216,236]],    // 1 blue grey
  [[16,8,3],[112,66,32],[226,184,134]],    // 2 brown
  [[36,16,10],[188,118,78],[255,226,192]], // 3 skin
  [[20,0,0],[166,18,12],[255,118,96]],     // 4 red
  [[34,12,0],[206,92,14],[255,202,122]],   // 5 orange
  [[32,22,0],[194,152,28],[255,244,160]],  // 6 gold
  [[0,16,4],[36,122,38],[160,238,138]],    // 7 green
  [[13,15,5],[88,96,44],[198,203,138]],    // 8 olive
  [[0,17,19],[18,112,114],[150,238,228]],  // 9 teal
  [[0,3,28],[28,58,172],[150,190,255]],    // 10 blue
  [[13,3,26],[94,38,144],[214,164,255]],   // 11 purple
  [[30,0,16],[172,28,104],[255,160,208]],  // 12 pink
  [[4,5,9],[48,52,64],[122,130,148]],      // 13 asphalt
];
const BRIGHT = [[60,6,0],[120,14,0],[180,32,0],[224,66,0],[255,108,8],[255,152,24],[255,196,56],[255,232,120],[255,252,214],
  [255,30,40],[255,40,160],[255,130,220],[190,40,255],[70,70,255],[40,150,255],[40,230,255],[180,250,255],
  [20,255,120],[90,255,40],[190,255,60],[255,255,60],[255,255,255],[200,210,230],[255,140,60],[0,120,50],[0,60,120],[130,0,60],
  [120,120,255],[10,170,170],[255,90,90],[255,220,180]];
(function buildPalette() {
  RAMPS.forEach((r, i) => { for (let s = 0; s < 16; s++) for (let c = 0; c < 3; c++) {
    const t = s / 15, v = t < .5 ? r[0][c] + (r[1][c] - r[0][c]) * t * 2 : r[1][c] + (r[2][c] - r[1][c]) * (t - .5) * 2;
    PAL[(i * 16 + s) * 3 + c] = v; } });
  BRIGHT.forEach((b, i) => { for (let c = 0; c < 3; c++) PAL[(224 + i) * 3 + c] = b[c]; });
  const near = (r, g, b, lo, hi) => { let best = 0, bd = 1e9;
    for (let i = lo; i < hi; i++) { const dr = PAL[i*3]-r, dg = PAL[i*3+1]-g, db = PAL[i*3+2]-b, d = dr*dr*.9 + dg*dg*1.3 + db*db*.8;
      if (d < bd) { bd = d; best = i; } } return best; };
  for (let i = 0; i < 32768; i++) { const r = (i>>10)*8.22, g = (i>>5&31)*8.22, b = (i&31)*8.22;
    LUT[i] = near(r, g, b, 0, 224); LUTB[i] = near(r, g, b, 224, 255); }
  for (let l = 0; l < SHADES; l++) for (let i = 0; i < 256; i++) {
    if (i >= 224 || !l) { SHADE[l*256+i] = i; continue; }
    const k = Math.pow(1 - l / (SHADES + 1), 1.15); // slight drift to cold blue in the dark
    SHADE[l*256+i] = near(PAL[i*3]*k, PAL[i*3+1]*k, PAL[i*3+2]*k + (1-k)*7, 0, 224); }
  for (let a = 0; a < 256; a++) for (let b = 0; b < 256; b++)
    TRANS[a<<8|b] = a === 255 || b === 255 ? a : LUT[((PAL[a*3]+PAL[b*3])>>4)<<10 | ((PAL[a*3+1]+PAL[b*3+1])>>4)<<5 | (PAL[a*3+2]+PAL[b*3+2])>>4];
})();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v => (v + .5) / 16 - .5);
/** rgb (0..255) to palette index with ordered dithering; em = use fullbright range */
function quant(r, g, b, x, y, amp = 14, em = 0) {
  const d = BAYER[(y & 3) * 4 + (x & 3)] * amp;
  r = clamp(r + d, 0, 255) >> 3; g = clamp(g + d, 0, 255) >> 3; b = clamp(b + d, 0, 255) >> 3;
  return (em ? LUTB : LUT)[r << 10 | g << 5 | b];
}
/* deterministic noise */
function hash(x, y = 0, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function vnoise(x, y, wrap = 0, s = 0) { // value noise, optionally tiling
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, m = v => wrap ? ((v % wrap) + wrap) % wrap : v;
  const u = fx*fx*(3-2*fx), v = fy*fy*(3-2*fy);
  return lerp(lerp(hash(m(xi), m(yi), s), hash(m(xi+1), m(yi), s), u), lerp(hash(m(xi), m(yi+1), s), hash(m(xi+1), m(yi+1), s), u), v); }
function fbm(x, y, wrap = 0, s = 0, oct = 3) { let a = 0, k = .5, n = 0; for (let i = 0; i < oct; i++) { a += vnoise(x, y, wrap, s + i) * k; n += k; k *= .5; x *= 2; y *= 2; wrap *= 2; } return a / n; }
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
