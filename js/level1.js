'use strict';
/* E1M1: LAST CALL BOULEVARD
   Rooftop -> (vent) maintenance room -> alley -> street -> bar (blue key) -> cinema (red key)
   -> security office (gate lever) -> crash site. Sewer and three more secrets on the side. */
const LEVEL1 = { name: 'LAST CALL BOULEVARD', par: 420, music: 'havoc', start: [6.5, -13, .75],
  build() {
    defs.length = 0; const SKY = { c: 14, sky: 1 };
    // ---- street
    S('street', R(0, 1, 64, 13), { f: 0, ...SKY, ft: 'asphalt', wt: 'facade2', L: .52 });
    S('lane', R(0, 6, 64, 8), { f: 0, ...SKY, ft: 'lane', wt: 'facade2', L: .52 });
    S('swN', R(0, 13, 64, 16), { f: .15, ...SKY, ft: 'sidewalk', wt: 'facade', side: 'curb', L: .55 }); S('swS', R(0, -2, 64, 1), { f: .15, ...SKY, ft: 'sidewalk', wt: 'brick', side: 'curb', L: .55 });
    for (const [i, x] of [6, 30, 54].entries()) S('glowN'+i, R(x-2, 13, x+2, 16), { f: .15, ...SKY, ft: 'sidewalk', wt: 'facade', side: 'curb', L: .95 });
    for (const [i, x] of [12, 44].entries()) S('glowS'+i, R(x-2, -2, x+2, 1), { f: .15, ...SKY, ft: 'sidewalk', wt: 'brick', side: 'curb', L: .95 });
    const car = (n, x, y, a) => { S(n, ROT(x, y, 4.3, 1.8, a), { f: .82, ...SKY, ft: 'carpaint', side: ['carside', 'carend', 'carside', 'carend'], L: .55, hp: 70, kind: 'car' }); S(n+'c', ROT(x-Math.cos(a)*.2, y-Math.sin(a)*.2, 2.2, 1.55, a), { f: 1.42, ...SKY, ft: 'carpaint', side: 'cabin', L: .55, hp: 70, kind: 'car', link: n }); };
    car('car1', 10.5, 9.8, 0); car('car2', 36, 3, .12); car('car3', 25, 10.8, -.45); car('car4', 57, 9.7, 1.1);
    S('barric', R(1, 3, 2.2, 11), { f: 1.6, ...SKY, ft: 'concrete', side: 'hazard', L: .5 });
    // ---- rooftop start, vent shaft, maintenance room (layer 1)
    S('roof', R(4, -16, 20, -2), { f: 9, ...SKY, ft: 'gravel', wt: 'brickdark', side: 'facade', L: .6 });
    S('ledgeE', R(19.3, -9.5, 20, -2), { f: 9.45, ...SKY, ft: 'concrete', wt: 'brickdark', side: 'facade', L: .6 }); S('ledgeN', R(4, -2.7, 19.3, -2), { f: 9.45, ...SKY, ft: 'concrete', wt: 'brickdark', side: 'facade', L: .6 });
    S('ac', R(7, -7, 10, -4.6), { f: 10.3, ...SKY, ft: 'metal', side: 'ventgrate', L: .6 });
    S('vent0', R(14, -9, 15.8, -7.2), { f: 9, ...SKY, ft: 'grate', wt: 'metal', side: 'metal', L: .5, hp: 5, kind: 'grate', link: { below: 5.8, to: 'vent1' } });
    S('vent1', R(14, -9, 15.8, -7.2), { f: 0, c: 9, ft: 'grate', ct: 'metal', wt: 'metal', side: 'metal', L: .6, layers: [1], link: { above: 6.2, to: 'vent0' } });
    S('maint', R(6, -14, 17, -4), { f: 0, c: 3.6, ft: 'concrete', ct: 'metal', wt: 'concrete', L: .7, layers: [1] });
    S('mshelf', R(6, -12, 7, -7), { f: 1.1, c: 3.6, ft: 'metal', ct: 'metal', wt: 'concrete', side: 'shelf', L: .7, layers: [1] });
    DOOR('mdoor', 17, -12, 20, -10.4, 'x', { f: 0, tex: 'doormetal', layA: [1], layD: [0, 1], layB: [0, 1] });
    // ---- alley, cracked wall secret, manhole
    S('alley', R(20, -22, 24, -2), { f: 0, ...SKY, ft: 'asphalt', wt: 'brickdark', L: .42 });
    S('crack', R(24, -9.4, 24.6, -7.4), { f: 0, c: 0, ft: 'rock', ct: 'rock', wt: 'rock', side: 'crack', upside: 1, L: .4, kind: 'crack', open: 2.4 });
    S('sec1', R(24.6, -11, 29, -5), { f: 0, c: 2.8, ft: 'concrete', ct: 'darkceil', wt: 'brick', L: .45, secret: 1 });
    S('man0', R(21.4, -19, 23, -17.4), { f: -5, ...SKY, ft: 'concrete', wt: 'sewer', side: 'sewer', L: .3, link: { below: -2.2, to: 'man2' } });
    // ---- sewer (layer 2)
    const SW = { layers: [2], ct: 'concrete', wt: 'sewer' };
    S('sewer', R(16, -24, 40, -14), { ...SW, f: -7, c: -3.4, ft: 'concrete', L: .42, sound: 'drip' }); S('canal', R(16, -20.4, 40, -16.6), { ...SW, f: -10, c: -3.4, water: -7.35, wtex: 'slime', ft: 'sewer', L: .45 });
    S('man2', R(21.4, -19, 23, -17.4), { ...SW, f: -10, c: 0, water: -7.35, wtex: 'slime', ft: 'sewer', L: .7, link: { above: -1.8, to: 'man0' } });
    S('tunnel', R(8, -19.5, 16, -17.5), { ...SW, f: -10, c: -8.1, water: -7.35, wtex: 'slime', ft: 'sewer', L: .5 }); S('cave', R(-2, -23, 8, -14), { layers: [2], ct: 'rock', wt: 'rock', f: -10, c: -3, water: -7.35, wtex: 'slime', ft: 'rock', L: .6, secret: 1 });
    S('caveL', R(-2, -22, 3, -15), { layers: [2], ct: 'rock', wt: 'rock', side: 'rock', f: -7.1, c: -3, ft: 'rock', L: .85 });
    S('sewN', R(29, -14, 33, 1.2), { ...SW, f: -7, c: -3.4, ft: 'grate', L: .5 });
    S('lift2', R(30, -1.6, 32, .4), { ...SW, f: -7, c: -3.4, ft: 'hazard', ct: 'hazard', wt: 'metal', L: .9, link: { above: -1.8, to: 'lift0' }, kind: 'sewlift' });
    S('lift0', R(30, -1.6, 32, .4), { f: .15, ...SKY, ft: 'hazard', wt: 'metal', side: 'metal', L: .55, link: { below: -2.2, to: 'lift2' } });
    // ---- THE RUSTY NAIL
    const BAR = { ct: 'darkceil', wt: 'barwall', L: .66 };
    DOOR('bdoor', 13, 16, 15, 17, 'y', { tex: 'doorwood' });
    S('bwin', R(18, 16, 25, 17), { f: 1.05, c: 3.3, ft: 'bartop', ct: 'trim', wt: 'trim', side: 'brick', L: .7, mid: { s: 'glass' } });
    S('bar', R(6, 17, 28, 31), { f: .15, c: 4.2, ft: 'planks', ...BAR });
    S('bshelf', R(6, 21, 6.7, 28), { f: 1.15, c: 4.2, ft: 'bartop', ...BAR, side: 'shelf', mirror: 'w', L: .85 });
    S('counter', R(9, 20, 10, 29), { f: 1.2, c: 4.2, ft: 'bartop', ...BAR, side: 'counter', L: .85 });
    S('glowP', R(13.6, 17.8, 19.6, 22), { f: .15, c: 4.2, ft: 'planks', ...BAR, L: .92 });
    S('rim', R(15, 19, 18.2, 20.8), { f: 1.06, c: 4.2, ft: 'bartop', ...BAR, side: 'poolside', L: .95 }); S('felt', R(15.15, 19.15, 18.05, 20.65), { f: 1, c: 4.2, ft: 'felt', wt: 'bartop', ct: 'darkceil', side: 'bartop', L: 1 });
    S('stage', R(22, 26, 28, 31), { f: .6, c: 4.2, ft: 'planks', ...BAR, w: { e: 'curtain', n: 'curtain' }, side: 'counter', L: .9 });
    DOOR('odoor', 17, 31, 18.6, 32, 'y', { tex: 'doorwood' });
    S('office', R(14, 32, 24, 39), { f: .15, c: 3.2, ft: 'officecarpet', wt: 'officewall', L: .7 }); S('odesk', R(18, 36, 21.4, 37.4), { f: .95, c: 3.2, ft: 'bartop', wt: 'officewall', side: 'shelf', L: .7 });
    DOOR('tdoor', 28, 20, 29, 21.5, 'x', { tex: 'doorwood' });
    const WC = { ct: 'ceillamp', wt: 'tile', c: 3.2 };
    S('toilet', R(29, 17, 34, 28), { f: .15, ft: 'check', ...WC, L: .85 }); S('niche', R(34, 18, 34.12, 23), { f: 1.15, c: 2.4, ft: 'tile', ct: 'tile', wt: 'tile', L: .9, mirror: 'e' });
    for (const [i, x] of [30.6, 32.3].entries()) S('part'+i, R(x, 25.42, x+.1, 28), { f: 2.25, ft: 'trim', ...WC, side: 'stall', L: .85 });
    for (const [i, a, b] of [[0, 29.05, 30.62], [1, 30.76, 32.32], [2, 32.46, 33.95]]) S('stall'+i, R(a, 25.28, b, 25.36), { f: 2.15, ft: 'trim', ...WC, side: 'stall', L: .85, mov: { hx: a, hy: 25.32 }, kind: 'swing' });
    // ---- STARDUST cinema
    DOOR('cdoor', 46, 16, 50, 17, 'y', { tex: 'doorglass', h: 2.8 });
    const LOB = { c: 5, ct: 'darkceil', wt: 'lobby', ft: 'carpet' };
    S('lobby', R(40, 17, 56, 27), { f: .15, ...LOB, L: .78 }); S('candy', R(52, 19.5, 53, 25), { f: 1.2, ...LOB, ft: 'bartop', side: 'counter', L: .85 }); S('ticket', R(42, 19, 43.5, 20.5), { f: 1.3, ...LOB, ft: 'bartop', side: 'counter', L: .8 });
    DOOR('adoor', 47, 27, 49, 28, 'y', { tex: 'doorblue', key: 'blue' });
    const slope = y => .15-(y-28)*.11, AUD = { c: 5.6, ct: 'darkceil', wt: 'curtain' };
    S('aud', R(40, 28, 57, 46), { f: .15, ...AUD, ft: 'carpet', slope: [40, 28, 0, -.11], L: .45 });
    for (let i = 0; i < 6; i++) { const y = 31+i*2; for (const [n, a, b] of [['a', 41.5, 46.8], ['b', 49.4, 55]]) S('row'+n+i, R(a, y, b, y+.7), { f: slope(y)+.85, ...AUD, ft: 'curtain', side: 'seat', L: .45 }); }
    S('screen', R(43, 46, 54, 46.3), { f: slope(46)+.9, c: 5.2, ft: 'trim', ct: 'trim', wt: 'trim', side: 'curtain', L: .5, mid: { s: 'movie' }, midhp: 100 });
    S('backst', R(43, 46.3, 54, 50.5), { f: slope(46)+.7, c: 5.2, ft: 'planks', ct: 'darkceil', wt: 'brick', L: .6, secret: 1 });
    DOOR('bodoor', 57, 33, 58, 34.6, 'x', { f: slope(34.6), tex: 'doorwood' });
    const fb = slope(34.6), BO = { c: 4.4, ct: 'ceil', wt: 'officewall', L: .6 };
    S('booth', R(58, 28, 64, 40), { f: fb, ...BO, ft: 'concrete' }); for (let i = 0; i < 4; i++) S('bst'+i, R(60, 32.4-i*.6, 62, 33-i*.6), { f: fb+.42*(i+1), ...BO, ft: 'metal', side: 'trim' });
    S('proj', R(58, 28, 64, 30.6), { f: fb+.42*5, ...BO, ft: 'metal', side: 'metal' }); S('bowin', R(57, 28.6, 58, 30.2), { f: 2.6, c: 3.9, ft: 'trim', ct: 'trim', wt: 'trim', L: .6, mid: { w: 'glass' } });
    // ---- VOLT security
    const SEC = { f: .15, c: 3.6, ft: 'officecarpet', wt: 'officewall' };
    DOOR('sdoor', 39, -3, 41, -2, 'y', { tex: 'doorred', key: 'red' });
    S('secur', R(32, -20, 48, -3), { ...SEC, L: .72 }); S('lampS', R(36, -12, 42, -8), { ...SEC, ct: 'ceillamp', L: .95 }); S('sdesk', R(33.5, -17.6, 40.5, -16.6), { ...SEC, f: .95, ft: 'metal', side: 'shelf', L: .72 });
    S('swall', R(42.5, -20, 42.8, -13), { ...SEC, f: 3.6, side: 'officewall' }); for (let i = 0; i < 2; i++) S('rack'+i, R(44, -11+i*3.2, 47, -10+i*3.2), { ...SEC, f: 2.3, ft: 'metal', side: 'rack', L: .72 });
    S('case', R(48, -17, 49, -14), { f: .85, c: 2.6, ft: 'metal', ct: 'ceillamp', wt: 'metal', side: 'officewall', L: 1, mid: { w: 'glass' }, kind: 'alarmcase' });
    // ---- quarantine gate and crash site
    S('gate', R(64, -2, 65, 16), { f: 0, c: 0, ft: 'metal', ct: 'metal', wt: 'metal', side: 'gate', L: .5, door: { open: 6.5, speed: 1.6, auto: 0, locked: 'gate' } });
    S('plaza', R(65, -14, 98, 28), { f: 0, ...SKY, ft: 'asphalt', wt: 'facade', w: { s: 'facade2', n: 'facade2' }, L: .5 });
    S('crater', NGON(83, 7, 13, 13, 14), { f: -.55, ...SKY, ft: 'rock', side: 'rock', L: .5 }); S('crater2', NGON(83, 7, 10, 10, 12), { f: -1.1, ...SKY, ft: 'rock', side: 'rock', L: .55 });
    S('moat', NGON(84, 7, 6.6, 5, 12, .2618), { f: -1.3, ...SKY, ft: 'lava', side: 'rock', L: .8, vis: .2, kind: 'lava' });
    S('ship', NGON(84, 7, 5.6, 4, 12, .2618), { f: .35, ...SKY, ft: 'hull', side: 'hull', L: .6 }); S('ship2', NGON(84, 7, 4.3, 3, 12), { f: 1.3, ...SKY, ft: 'hull', side: 'hull', L: .7 }); S('dome', NGON(84, 7, 2.4, 1.8, 10), { f: 2.5, ...SKY, ft: 'slime', side: 'hull', L: .95 });
    for (const [i, x, y, a] of [[0, 70, -7, .4], [1, 71, 21, -.3], [2, 92, -8, .9], [3, 92, 22, .2]]) S('rub'+i, ROT(x, y, 3.4, 1.6, a), { f: 1.5, ...SKY, ft: 'rock', side: 'concrete', L: .5 });
  },
  populate() {
    const W = wallAt, A = add;
    // roof
    W('billboard', 'roof', 6.5, -15.9, 11.4, { w: 5.2, h: 2.6 }); A('i_clip', 13, -4.4); A('i_health', 17.5, -14.5); A('crateS', 17, -13, { drop: 'i_shells' }); A('camera', 19.6, -2.35, { z: 9.45, ang: 1 }); A('stool', 5.5, -9.5); A('bottle0', 5.1, -9.1); A('bottle1', 5.2, -9.9); A('trash', 11, -14.8);
    W('graffiti2', 'roof', 12.5, -15.9, 10.3, { w: 1.7, h: .85 });
    // maintenance
    const M = { layer: 1 }; A('i_shotgun', 6.5, -9.5, { ...M, z: 1.1 }); A('i_shells', 6.5, -8, { ...M, z: 1.1 }); A('desklamp', 6.5, -11.3, { ...M, z: 1.1, lights: ['maint', 'mshelf'], dim: .2 }); A('crateS', 8.5, -5.2, { ...M, drop: 'i_health' }); A('crateS', 9.5, -5.1, { ...M, drop: 'i_clip' }); A('barrel', 16.2, -4.9, M); A('hangbulb', 11.5, -9, { ...M, z: 2.7, lights: ['maint', 'mshelf'], dim: .28 }); W('switch0', 'maint', 16.9, -9.6, 1.35, { layer: 1, lights: ['maint', 'mshelf'] }); W('poster3', 'maint', 11, -13.9, 1.7, { layer: 1 }); A('vending', 13, -4.4, { ...M, ang: -1.57 });
    // alley
    A('dumpster', 21, -5.6, { ang: 0, drop: 'i_armor' }); A('trash', 20.6, -8); A('trash', 23.4, -14.4); A('barrel', 23.3, -8.2); A('barrel', 23.4, -10); A('i_clip', 22, -21); W('graffiti', 'alley', 20.1, -16, 1.9, { w: 3.6, h: 1.2 }); W('sconce', 'alley', 20.1, -9.7, 3, { lights: ['alley'], dim: .3 }); A('crateS', 20.7, -21.2, { drop: 'i_bomb' }); A('barrel', 23.3, -21);
    A('i_rpg', 27, -8); A('i_rockets', 28.2, -9.5); A('i_mega', 28.2, -6.4); W('poster2', 'sec1', 26.5, -5.1, 1.6);
    // sewer & cave
    const Z = { layer: 2 }; A('i_shells', 38, -15, Z); A('i_health', 18, -23, Z); A('barrel', 34, -15, Z); A('i_bomb', 37.5, -22.6, Z); W('sconce', 'sewer', 28, -23.9, -4.5, { ...Z, lights: ['sewer', 'canal'], dim: .2 }); W('switch0', 'sewN', 32.9, -.6, -5.6, { ...Z, act: 'sewlift' }); W('poster3', 'sewN', 29.1, -8, -5.3, Z);
    A('i_jet', 0, -18.5, Z); A('i_nv', .8, -21, Z); A('i_rockets', .8, -16.2, Z); A('i_crystal', -1, -20.5, Z);
    // street
    for (const x of [6, 30, 54]) A('lamp', x, 13.5, { lights: ['glowN'+[6, 30, 54].indexOf(x)], dim: .42 }); for (const x of [12, 44]) A('lamp', x, .4, { lights: ['glowS'+[12, 44].indexOf(x)], dim: .42 });
    A('hydrant', 16.5, 13.6); A('hydrant', 50.5, .3); A('trash', 11.5, 15.4); A('trash', 38.5, 15.2); A('trash', 47.5, -1.4); A('barrel', 27.5, -.9); A('barrel', 61, 14.6); A('barrel', 62, 13.6); A('tireS', 22, 8.6); A('crateS', 3.4, 12, { drop: 'i_health' }); A('crateS', 60.6, .2, { drop: 'i_shells' });
    W('neonbar', 'swN', 14, 15.9, 4.4, { w: 3.6, h: 1.5, neon: 1 }); W('neonopen', 'swN', 21.5, 15.9, 3.9, { w: 1.4, h: .6, neon: 1 }); W('neoncinema', 'swN', 48, 15.9, 4.9, { w: 6.4, h: 1.95, neon: 1 }); W('neonpawn', 'swS', 24.6, -1.9, 3, { w: 2.6, h: 1.3, neon: 1 }); W('poster1', 'swN', 44.4, 15.9, 1.7); W('poster2', 'swN', 51.6, 15.9, 1.7); W('billboard', 'swS', 53, -1.9, 7, { w: 7, h: 3.5 });
    W('atm', 'swS', 43, -1.9, 1.35); W('phone', 'swN', 33, 15.9, 1.45); W('poster3', 'swN', 35, 15.9, 1.6); W('graffiti', 'swS', 58, -1.9, 1.7, { w: 3.6, h: 1.2 }); A('i_clip', 1, 14.6); A('i_armor', 62.6, -1); A('i_health', 34, 5.4); A('i_shells', 21, .3); A('camera', 63.4, 15.6, { z: 4, ang: -2.4 }); A('fire', 60.5, 9.2, { scale: .8 });
    // bar
    for (let i = 0; i < 9; i++) A('bottle'+i % 3, 6.35, 21.5+i*.72, { z: 1.15 }); for (let i = 0; i < 5; i++) A('stool', 10.7, 20.9+i*1.7); for (const y of [21.4, 23.6, 27.6]) A('mug', 9.6, y, { z: 1.2 }); A('bottle1', 9.4, 25, { z: 1.2 }); A('desklamp', 9.5, 20.5, { z: 1.2 });
    A('hangbulb', 16.6, 19.9, { z: 3.1, lights: ['glowP', 'rim', 'felt'], dim: .3 }); A('jukebox', 26.9, 17.6, { ang: 1.9 }); A('arcade', 27.4, 23.6, { ang: 3.14 }); A('table', 21, 22.6); A('chair', 21, 23.8, { ang: -1.57 }); A('chair', 22.3, 22.4, { ang: 3.14 }); A('table', 13.2, 26.5); A('chair', 13.3, 27.7, { ang: -1.57 }); A('tv', 6.35, 20.5, { z: 2.9, ang: 0 });
    A('mic', 25, 28); A('speaker', 22.8, 30.2, { ang: -1.3 }); A('speaker', 27.2, 30.2, { ang: -1.9 }); W('dart', 'bar', 12, 30.9, 1.9, { w: .8, h: .8 }); W('poster2', 'bar', 15, 30.9, 1.8); W('poster1', 'bar', 27.9, 19, 1.8); W('switch0', 'bar', 15.6, 17.1, 1.4, { lights: ['bar', 'counter', 'bshelf', 'glowP', 'rim', 'felt', 'stage'] }); A('plant', 6.6, 17.7); A('trash', 27.4, 25.3);
    rackBalls();
    // office
    A('i_blue', 19.7, 36.25, { z: .95 }); A('computer', 18.6, 36.8, { z: .95, ang: 1.57 }); A('desklamp', 21, 36.6, { z: .95, lights: ['office', 'odesk'], dim: .25 }); A('chair', 19.4, 38, { ang: -1.57 }); A('safe', 14.6, 33, { ang: 0, drop: 'i_medkit' }); A('plant', 23.4, 38.4); W('monitor', 'office', 14.1, 36, 1.8, { cam: 0 }); W('poster1', 'office', 21, 38.9, 1.7); A('i_clip', 23.3, 33);
    // toilets
    for (const [i, x] of [29.8, 31.5, 33.2].entries()) A('toilet', x, 27.6, { ang: -1.57, n: i }); for (const y of [19, 20.5, 22]) A('sink', 33.7, y, { ang: 3.14 }); for (const x of [30.2, 31.3, 32.4]) W('urinal', 'toilet', x, 17.1, .85); W('dryer', 'toilet', 29.1, 18.6, 1.4); W('graffiti2', 'toilet', 29.1, 23.4, 1.7, { w: 1.5, h: .75 }); A('i_health', 31.5, 26.6); W('switch0', 'toilet', 29.1, 22.1, 1.4, { lights: ['toilet', 'niche', 'part0', 'part1', 'stall0', 'stall1', 'stall2'] });
    // cinema
    A('popcorn', 54.8, 21, { ang: 3.14 }); A('vending', 55.5, 24.3, { ang: 3.14 }); A('i_can', 52.5, 24, { z: 1.2 }); A('standee', 41.2, 25, { ang: -.6 }); A('plant', 40.8, 17.8); A('plant', 55.2, 17.8); A('camera', 40.4, 26.6, { z: 4, ang: -.7 }); W('poster1', 'lobby', 40.1, 21.5, 1.9); W('poster2', 'lobby', 40.1, 23, 1.9); W('poster1', 'lobby', 44.5, 26.9, 1.9); W('switch0', 'lobby', 50.4, 26.9, 1.4, { lights: ['lobby', 'candy', 'ticket'] }); A('i_shells', 52.5, 20.3, { z: 1.2 }); A('i_armor', 42.7, 19.7, { z: 1.3 }); A('trash', 45.2, 17.7); A('computer', 42.5, 20, { z: 1.3, ang: 3.14 });
    A('i_health', 56.2, 44); A('i_clip', 40.8, 44.6); A('i_shells', 48.2, 44.8); A('projector', 58.9, 29.4, { ang: 2.75 }); A('i_red', 62.8, 29.4); W('lever1', 'proj', 63.9, 29, 2.9, { act: 'movie' }); A('tireS', 62.8, 38.8); A('crateS', 63, 36, { drop: 'i_clip' }); A('chair', 60.4, 29, { ang: 3.1 }); W('monitor', 'booth', 63.9, 34.6, 1.3, { cam: 1 });
    A('i_shrink', 48.4, 48.6); A('i_mega', 45, 49.5); A('i_holo', 52, 49.4); A('i_crystal', 49.6, 49);
    // security
    for (const [i, x] of [34.5, 37, 39.5].entries()) W('monitor', 'secur', x, -19.9, 2, { cam: i, w: 1.9, h: 1.45 }); for (const x of [34.6, 37.2, 39.6]) A('computer', x, -17.1, { z: .95, ang: 1.57 }); for (const x of [35, 38]) A('chair', x, -15.8, { ang: -1.57 }); A('i_ripper', 48.6, -15.5, { z: .85 }); A('i_chain', 48.6, -16.4, { z: .85 }); A('i_chain', 48.6, -14.6, { z: .85 }); A('barrel', 47.2, -18.8); W('lever0', 'secur', 47.9, -5, 1.4, { act: 'gate' }); W('poster3', 'secur', 32.1, -9, 1.7); A('i_armor', 33, -4); A('i_medkit', 45, -19); A('vending', 32.6, -13, { ang: 0 }); A('plant', 33, -19.2); W('switch0', 'secur', 41.6, -3.1, 1.4, { lights: ['secur', 'lampS', 'sdesk', 'rack0', 'rack1', 'swall'] });
    // crash site
    for (const [x, y] of [[74, 13], [90, 16], [78, -4], [94, 2], [75, 2]]) A('fire', x, y, { scale: 1.2 }); for (const [x, y] of [[67, -12], [67, 26], [96, -12], [96, 26]]) A('i_rockets', x, y); A('i_mega', 96.5, 7); A('i_chain', 67, 24); A('i_chain', 95, -11); A('i_armor', 67, -10.4); A('i_health', 94, 25); A('i_health', 72, -12); for (const [x, y] of [[73, 24], [88, -11], [95, 14], [69, 0]]) A('barrel', x, y); for (const [x, y] of [[78.4, 7], [89.6, 7], [84, 3], [84, 11]]) W('bigbutton', 'moat', x, y, -.4); A('lamp', 67.5, 12, {}); A('lamp', 67.5, 2, {});
    // the opposition: [type, x, y, angle, minimum skill, options]
    for (const [t, x, y, a, sk, o] of [ ['grunt', 22, -13, 1.6, 0], ['grunt', 22.6, -4, -1.6, 1], ['grunt', 26, 7, 3.1, 0], ['grunt', 33, 11, 3.4, 0], ['rhino', 41, 9.5, 3.1, 0], ['grunt', 52, 4.5, 3, 1], ['floater', 46, 7, 3.1, 0, { dz: 2.4 }], ['rhino', 60, 12, 3.3, 2], ['floater', 18, 9, 0, 2, { dz: 3 }],
      ['grunt', 8, 24, 0, 0], ['grunt', 19, 24, -1.8, 0], ['grunt', 24.6, 29, -2, 1], ['rhino', 21, 28.6, -1.8, 1], ['grunt', 31.5, 24, -1.6, 0], ['rhino', 19, 34, -1.5, 0], ['grunt', 33.2, 26.6, -1.57, 2],
      ['grunt', 44, 23, -1.2, 0], ['grunt', 54.4, 22.4, 3.1, 0], ['rhino', 51, 19, -1.6, 1], ['floater', 48, 40, -1.6, 0, { dz: 2 }], ['grunt', 43, 43.6, -1.4, 0], ['grunt', 53, 43.6, -1.6, 0], ['floater', 44, 36, -1.6, 1, { dz: 2.6 }], ['rhino', 48.2, 44, -1.6, 2], ['grunt', 61, 37, 1, 0],
      ['rhino', 38, -10, 1.6, 0], ['grunt', 34, -14, 1.2, 0], ['grunt', 45.5, -16.5, 1.4, 0], ['rhino', 46, -4.2, 3, 2], ['floater', 30, -18.5, 3, 0, { layer: 2, dz: 4 }], ['grunt', 37, -15, 3.1, 0, { layer: 2 }], ['grunt', 31, -6, -1.6, 1, { layer: 2 }], ['floater', 3, -18, 0, 1, { layer: 2, dz: 3 }],
      ['floater', 80, 18, -2, 0, { dz: 4 }], ['grunt', 74, 20, -2.4, 0], ['grunt', 75, -6, 2.4, 0], ['rhino', 90, -3, 3, 1], ['floater', 88, -6, 2.6, 1, { dz: 4 }], ['boss', 92, 7, 3.14, 0] ]) if (sk <= G.skill) A(t, x, y, { ang: a, ...(o || {}) });
    G.cams = [{ x: 63, y: 15.4, z: 4.4, a: -2.62, pitch: -.18, sec: sectorAt(63, 15.4) }, { x: 40.6, y: 26.4, z: 4.2, a: -.72, pitch: -.3, sec: sectorAt(40.6, 26.4) }, { x: 67, y: 25, z: 6, a: -.86, pitch: -.18, sec: sectorAt(67, 25) }];
  } };
