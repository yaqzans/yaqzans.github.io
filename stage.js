/* Copyright 2027 Shamvi Md Abdullah (https://shamvi.me). All rights reserved. The design, code and animations may not be copied or reused without permission. Not covered: the DINish font and the Z-Anatomy body model, which keep their own licences. */
// One set of points that becomes every piece of work. Each scene says where point i belongs right now.
const TAU = Math.PI * 2, { sin, cos, min, max, abs, hypot, exp, floor, sqrt } = Math;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const FULL = 13000, N = matchMedia('(max-width:760px)').matches || matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency <= 4 ? 6000 : FULL;
const slim = () => innerWidth < innerHeight * .8 ? .74 : 1; // wide shapes shrink on a phone held upright
const INK = [.925, .91, .87];
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = new Float32Array(max(N, 13000) * 4); for (let i = 0; i < N * 4; i++) R[i] = rnd(); for (let i = N * 4; i < R.length; i++) R[i] = Math.random();              // four fixed random numbers per point
const out = new Float32Array(7);                         // x y z  r g b  size, filled by the scenes
const put = (x, y, z, b, s = 1, c = INK) => { out[0] = x; out[1] = y; out[2] = z; out[3] = c[0] * b; out[4] = c[1] * b; out[5] = c[2] * b; out[6] = s };
const M = { x: 9, y: 9, in: false, down: false, t: 0 };  // the pointer, in stage units
const near = (x, y, r) => { const d = hypot(x - M.x, y - M.y) / r; return d < 1 ? (1 - d * d) ** 2 : 0 };
export let note = '';                                    // live line of text under the title
let body = null, data = null;

/* the hand: 21 joints, the same ones the webcam tracks */
const FING = [[-.26, -.62, -52, .30, .25, .20, .088], [-.27, .02, -9, .36, .22, .17, .074], [-.08, .08, -1, .41, .26, .18, .076], [.115, .035, 7, .37, .24, .17, .072], [.29, -.07, 16, .28, .17, .14, .062]];
const J = FING.map(() => [0, 1, 2, 3].map(() => [0, 0, 0])), curl = [.1, .1, .1, .1, .1];
const LINKS = []; for (let f = 0; f < 5; f++) { for (let k = 0; k < 3; k++) LINKS.push([f, k, f, k + 1]); if (f) LINKS.push([-1, 0, f, 0]); } LINKS.push([-1, 0, 0, 0], [1, 0, 2, 0], [2, 0, 3, 0], [3, 0, 4, 0]);
const WR = [0, -.95, 0], jt = (f, k) => f < 0 ? WR : J[f][k];
const hand = {
  view: () => [.22 * (M.in ? clamp(M.x, -1, 1) : sin(clock * .5) * .7) - .18, .10 + .10 * (M.in ? clamp(M.y, -1, 1) : cos(clock * .4)), .82, .16],
  tick(dt) {
    for (let f = 0; f < 5; f++) {
      const tip = J[f][3], want = M.down ? 1 : M.in ? .06 + 1.0 * near(tipRest[f][0], tipRest[f][1], .42) : .10 + .55 * max(0, sin(clock * 1.15 - f * .62)) ** 6;
      curl[f] += (want - curl[f]) * min(1, dt * 7);
      const [x, y, deg, a, b, c] = FING[f], th = deg * TAU / 360, dx = sin(th), dy = cos(th), p = J[f]; p[0][0] = x; p[0][1] = y; p[0][2] = f ? 0 : .06;
      let bend = 0; const L = [a, b, c]; for (let k = 0; k < 3; k++) { bend += curl[f] * (f ? [1.15, 1.45, .95][k] : [.35, .7, .8][k]) + .07; const q = p[k + 1], o = p[k], side = f ? 0 : curl[f] * .22; q[0] = o[0] + L[k] * (dx * cos(bend) + side); q[1] = o[1] + L[k] * dy * cos(bend); q[2] = o[2] + L[k] * sin(bend) }
    }
    const shut = curl.filter(c => c > .6).length; note = M.in ? (shut ? `${shut} finger${shut > 1 ? 's' : ''} closed` : 'Touch a finger') : 'Touch a finger';
  },
  at(i) {
    const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3];
    if (i < N * .055) { const [f, k, g, h] = LINKS[i % LINKS.length], p = jt(f, k), q = jt(g, h), t = b; return put(mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t) + .10, .9, .8) }
    if (i < N * .085) { const n = i % 21, p = n == 20 ? WR : J[floor(n / 4)][n % 4], r = .022 * sqrt(b), th = a * TAU; return put(p[0] + cos(th) * r, p[1] + sin(th) * r, p[2] + .10, 1.25, 1.25) }
    let nx, ny, nz, x, y, z;
    if (a < .60) {                                        // fingers
      const f = floor(b * 5), F = FING[f], tot = F[3] + F[4] + F[5]; let t = c * tot, k = 0; while (k < 2 && t > F[3 + k]) { t -= F[3 + k]; k++ } t /= F[3 + k];
      const p = J[f][k], q = J[f][k + 1], w = d * TAU, r = F[6] * (1 - .13 * (k + t)) * (k == 2 && t > .8 ? sqrt(max(0, 1 - ((t - .8) / .2) ** 2)) * .9 + .1 : 1) * (1 + .10 * cos(t * TAU));
      let ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2]; const l = hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l;
      const th = F[2] * TAU / 360, sx = cos(th), sy = -sin(th); const vx = sy * uz, vy = -sx * uz, vz = sx * uy - sy * ux;
      nx = sx * cos(w) + vx * sin(w); ny = sy * cos(w) + vy * sin(w); nz = vz * sin(w); x = p[0] + ux * l * t + nx * r; y = p[1] + uy * l * t + ny * r; z = p[2] + uz * l * t + nz * r;
    } else if (a < .88) {                                 // palm
      const v = c, w = b * TAU, hw = mix(.185, .355, v ** .8) + (v < .55 ? .05 * sin(v / .55 * Math.PI) : 0), cx = mix(0, .012, v) - (v < .6 ? .03 : 0), th = .115 - .03 * v; const e = cos(w); nx = e * .6; nz = sin(w); ny = .1;
      x = cx + e * hw; y = -.95 + v * (1.0 - .10 * abs(e) ** 3); z = nz * th * (1 - .35 * e * e);
    } else { const v = c ** .7, w = b * TAU, r = .175 + .045 * v; nx = cos(w); nz = sin(w) * .8; ny = 0; x = nx * r * 1.05 + (d - .5) * v * v * .25; y = -.95 - v * .75; z = nz * r * .7; return put(x, y + .12, z, (.18 + .55 * max(0, -.45 * nx + .8 * nz)) * (1 - v) ** 1.3, .85) }
    const li = max(0, -.5 * nx + .32 * ny + .78 * nz), rim = (1 - abs(nz)) ** 3; put(x, y + .0, z, .07 + .66 * li + .34 * rim, .85 + .3 * d);
  }
};
const tipRest = FING.map(F => { const l = F[3] + F[4] + F[5], t = F[2] * TAU / 360; return [(F[0] + sin(t) * l * .78) * .82, (F[1] + cos(t) * l * .78) * .82 + .16] });

/* football: real team shapes, a move that builds up, and you attract the pass */
const hue = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16) / 255), GRASS = hue('#2fae66'), CREAM = hue('#fff3dc'), yellow = hue('#f4b821'), men = Array.from({ length: 22 }, () => [0, 0]), trail = []; const ball = { a: 5, b: 5, t: 1, x: 0, y: 0 }; let shape = 0, passes = 0;
const PT = .80, tilt = (x, y) => [x / 66 * 1.12, y / 66 * 1.12];
const lines = []; { const L = (a, b, c, d) => lines.push([hypot(c - a, d - b), 0, a, b, c, d]), C = (x, y, r, a, b) => lines.push([r * (b - a), 1, x, y, r, a, b]); L(-65, -43, 65, -43); L(-65, 43, 65, 43); L(-65, -43, -65, 43); L(65, -43, 65, 43); L(0, -43, 0, 43); C(0, 0, 11, 0, TAU); for (const s of [-1, 1]) { L(65 * s, -25, 45 * s, -25); L(65 * s, 25, 45 * s, 25); L(45 * s, -25, 45 * s, 25); L(65 * s, -11, 58 * s, -11); L(65 * s, 11, 58 * s, 11); L(58 * s, -11, 58 * s, 11) } }
const lineLen = lines.reduce((s, l) => s + l[0], 0);
const pitch = {
  view: () => [(M.in ? M.x * .10 : 0), -.84, slim(), 0],
  start() { trail.length = 0; passes = 0 },
  tick(dt) {
    const s = data.shapes[shape], o = data.shapes[(shape + 5) % data.shapes.length], k = min(1, dt * 1.6);
    for (let i = 0; i < 11; i++) { const p = men[i], q = men[i + 11], wob = sin(clock * .8 + i * 1.7) * 1.3; p[0] += (s[1][i][0] + wob + ball.x * .10 - p[0]) * k; p[1] += (s[1][i][1] + cos(clock * .7 + i) * 1.3 - p[1]) * k; q[0] += (-o[2][i][0] - wob + ball.x * .12 - q[0]) * k; q[1] += (o[2][i][1] + ball.y * .15 - q[1]) * k }
    ball.t += dt / PT; if (ball.t >= 1) {
      if (ball.a != ball.b) { trail.push([ball.a, ball.b, clock]); if (trail.length > 7) trail.shift(); passes++ } ball.a = ball.b;
      if (passes && passes % 9 == 0) { shape = (shape + 1) % data.shapes.length; passes++ }
      const me = men[ball.a], mx = M.x / slim() / 1.12 * 66, my = M.y / .67 / slim() / 1.12 * 66; let best = -1, bs = 1e9;
      for (let i = 1; i < 11; i++) { if (i == ball.a) continue; const p = men[i], d = hypot(p[0] - me[0], p[1] - me[1]); if (d < 9 || d > 62) continue; const sc = M.in ? hypot(p[0] - mx, p[1] - my) + d * .15 : abs(d - 24) + Math.random() * 34 - p[0] * .15; if (sc < bs) { bs = sc; best = i } } ball.b = best < 0 ? 5 : best; ball.t = 0
    }
    const e = ease(clamp(ball.t * 1.35)), p = men[ball.a], q = men[ball.b]; ball.x = mix(p[0], q[0], e); ball.y = mix(p[1], q[1], e); note = `${data.shapes[shape][0]}. Move, and the pass comes to you`;
  },
  at(i) {
    const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3]; let x, y;
    if (i < N * .26) { let t = i / (N * .26) * lineLen, k = 0; while (t > lines[k][0] && k < lines.length - 1) t -= lines[k++][0]; const l = lines[k], u = t / l[0]; if (l[1]) { const an = mix(l[5], l[6], u); x = l[2] + cos(an) * l[4]; y = l[3] + sin(an) * l[4] } else { x = mix(l[2], l[4], u); y = mix(l[3], l[5], u) } const p = tilt(x, y); return put(p[0], p[1], 0, .55, .8, CREAM) }
    if (i < N * .30) { const an = a * TAU, r = 1.5 * sqrt(b), p = tilt(ball.x + cos(an) * r, ball.y + sin(an) * r); return put(p[0], p[1], .05 + .16 * sin(min(1, ball.t * 1.35) * Math.PI) * (hypot(men[ball.a][0] - men[ball.b][0], men[ball.a][1] - men[ball.b][1]) > 30 ? 1 : .15), 1.25, 1.2, yellow) }
    if (i < N * .42) { const n = i % 8, l = n == 7 ? [ball.a, ball.b, clock] : trail[trail.length - 1 - n]; if (!l) return put(ball.x / 60, ball.y / 60, 0, 0, 0); const p = men[l[0]], q = n == 7 ? [ball.x, ball.y] : men[l[1]], f = n == 7 ? 1 : max(0, 1 - n / 7), t = tilt(mix(p[0], q[0], b), mix(p[1], q[1], b)); return put(t[0], t[1], .012, f * .95, .8, n == 7 || n < 2 ? yellow : INK) }
    const m = i % 22, p = men[m], mine = m < 11;
    if (i < N * .80) { const an = a * TAU, ring = b < .5, r = mine ? 2.35 * sqrt(c) : ring ? 2.3 : 2.3 * sqrt(c), t = tilt(p[0] + cos(an) * r, p[1] + sin(an) * r); return put(t[0], t[1], .02, mine ? 1.0 : ring ? .85 : .08, mine ? 1 : .85, mine ? yellow : CREAM) }
    const an = a * TAU, r = 15 * sqrt(-2 * Math.log(b + .02)) * .42, t = tilt(clamp(p[0] + cos(an) * r, -64, 64), clamp(p[1] + sin(an) * r, -42, 42)); put(t[0], t[1], 0, mine ? .62 : .42, .9, GRASS)
  }
};

/* the election: a parliament of voters, and yours is the hand that turns them */
const RED = [.86, .22, .16], amber = [1, .69, .16], seat = [], bought = new Float32Array(N); { const rows = 24; let tot = 0; for (let r = 0; r < rows; r++) tot += .46 + r * .034; let k = 0; for (let r = 0; r < rows; r++) { const rad = .46 + r * .034, n = r == rows - 1 ? N - k : Math.round(N * rad / tot); for (let j = 0; j < n; j++, k++) { const an = Math.PI * (j + .5) / n, bl = floor((an / Math.PI) * 7 - .001 + .5); seat.push([-cos(an) * rad, sin(an) * rad, r, an / Math.PI + (R[k * 4] - .5) * .07]) } } }
const vote = {
  view: () => [M.in ? M.x * .08 : 0, -.26, .90 * slim(), -.44 * slim()],
  start() { bought.fill(0) },
  tick(dt) {
    let own = 0; const auto = !M.in && !calm, ax = cos(clock * .35) * .95, ay = .1 + abs(sin(clock * .5)) * .85;
    for (let i = 0; i < N; i++) { const s = seat[i], base = s[3] < .38; const k = slim(), px = s[0] * .90 * k, py = (s[1] * .87 - .44) * k, d = auto ? hypot(px - ax, s[1] - ay) : hypot(px - M.x, py - M.y); if (d < .15 && R[i * 4 + 1] < dt * 9) bought[i] = 1; else if (bought[i] > 0) bought[i] = max(0, bought[i] - dt * .022 * R[i * 4 + 2]); if (base || bought[i] > .02) own++ }
    const p = Math.round(own / N * 100); note = p > 50 ? `You hold ${p}%. He won` : `You hold ${p}%. You need 51`;
  },
  at(i) { const s = seat[i], on = s[3] < .38, b = bought[i], jump = b > .97 ? (b - .97) * 2.6 : 0; put(s[0], s[1], jump, on ? 1.0 : b > .02 ? 1.05 : .30, on || b > .02 ? 1 : .8, b > .02 && !on ? amber : on ? RED : INK) }
};

/* the launcher: a flat grid and the lens that grows under your thumb */
const APPC = ['#ff7040', '#f2be4b', '#73bd79', '#70aeff', '#f4f1ea', '#e0578a', '#a98bff', '#4cc3b4', '#f4f1ea'].map(hue), COL = 6, ROW = 9, lens = { x: 0, y: 0, p: 0 };
const grid = {
  view: () => [0, 0, .94, 0],
  tick(dt) { const auto = !M.in, tx = auto ? sin(clock * .7) * .36 : M.x, ty = auto ? cos(clock * .53) * .6 : M.y, k = min(1, dt * 9); lens.x += (tx - lens.x) * k; lens.y += (ty - lens.y) * k; const on = auto || (abs(M.x) < .75 && abs(M.y) < 1.05); lens.p += ((on ? 1 : 0) - lens.p) * k; note = 'Every app on one screen. Slide over it' },
  at(i) {
    const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2];
    if (i < N * .10) { const w = .60, h = .985, r = .09, per = 4 * (w + h); let t = i / (N * .10) * per, x, y; if (t < 2 * w) { x = -w + t; y = h } else if ((t -= 2 * w) < 2 * h) { x = w; y = h - t } else if ((t -= 2 * h) < 2 * w) { x = w - t; y = -h } else { t -= 2 * w; x = -w; y = -h + t } const ex = abs(x) - (w - r), ey = abs(y) - (h - r); if (ex > 0 && ey > 0) { const l = hypot(ex, ey) || 1; x = Math.sign(x) * (w - r + ex / l * r); y = Math.sign(y) * (h - r + ey / l * r) } return put(x, y, 0, .5, .8) }
    const n = i % (COL * ROW), gx = (n % COL - (COL - 1) / 2) * .185, gy = (floor(n / COL) - (ROW - 1) / 2) * .195, dx = gx - lens.x, dy = gy - lens.y, d = hypot(dx, dy), f = d < .52 ? (1 - d / .52) ** 2 * lens.p : 0, push = d > .001 ? f * .34 * min(1, d / .16) * .30 / d : 0, s = .047 * (1 + 1.75 * f), an = a * TAU, kind = (n * 7) % 5; let r = b < .42 ? 1 : sqrt(c), x = cos(an) * r, y = sin(an) * r, br = b < .42 ? .80 : .20;
    if (b >= .42) { if (kind == 0 && abs(x) < .28) br = .95; if (kind == 1 && hypot(x, y) < .5) br = .95; if (kind == 2 && y > x) br = .8; if (kind == 3 && abs(y) < .24) br = .95; if (kind == 4 && hypot(x, y) > .62) br = .85 }
    put(clamp(gx + dx * push + x * s, -.56, .56), clamp(gy + dy * push + y * s, -.94, .94), f * .1, br * (.72 + .60 * f), .85 + .5 * f, APPC[(n * 5) % 9])
  }
};

/* the body: muscles on the outside, bones where you look */
const MUS = ['#e8573f', '#d9452f', '#f06a4c', '#c93c2c'].map(hue), orange = [1, .80, .30]; let peel = [9, 9], yaw = 0, hot = -1; const heat = new Float32Array(256);
const B0 = new Float32Array(6), B1 = new Float32Array(6), bodyAt = (i, bone) => { const k = floor(i * FULL / N) * 3, p = bone ? body.b : body.m, n = bone ? body.bn : body.mn, o = bone ? B1 : B0; o[0] = p[k] / 27000; o[1] = p[k + 1] / 27000; o[2] = p[k + 2] / 27000; o[3] = n[k] / 127; o[4] = n[k + 1] / 127; o[5] = n[k + 2] / 127; return o };
const man = {
  view: () => [yaw, 0, 1.02, 0],
  tick(dt) { yaw += ((M.in ? clamp(M.x, -1.3, 1.3) * 1.5 : clock * .35 % TAU) - yaw) * min(1, dt * (M.in ? 4 : 2)); if (yaw > TAU - .1 && !M.in) yaw = 0;
    let best = .13, id = -1; if (M.in) for (let i = 0; i < N; i += 3) { const p = bodyAt(i, 0), x = p[0] * cos(yaw) + p[2] * sin(yaw), z = p[2] * cos(yaw) - p[0] * sin(yaw); if (z < 0) continue; const d = hypot(x - M.x, p[1] - M.y); if (d < best) { best = d; id = body.u[floor(i * FULL / N)] } } hot = id; for (let k = 0; k < 256; k++) heat[k] += ((k == id ? 1 : 0) - heat[k]) * min(1, dt * 8); note = id >= 0 && data.muscles[id] ? data.muscles[id] : 'Point at a muscle. Hold to see the bones'; bones += ((M.down ? 1 : 0) - bones) * min(1, dt * 5) },
  at(i) {
    const p = bodyAt(i, 0), c = cos(yaw), s = sin(yaw), sweep = clamp(bones * 1.5 - (p[1] + 1) * .25), x0 = p[0] * c + p[2] * s, q = sweep > .001 ? bodyAt(i, 1) : p, e = ease(sweep), nx = mix(p[3], q[3], e), ny = mix(p[4], q[4], e), nz = mix(p[5], q[5], e), wx = nx * c + nz * s, wz = nz * c - nx * s, li = max(0, -.55 * wx + .35 * ny + .72 * wz), rim = wz > -.2 ? (1 - abs(wz)) ** 3 : 0, h = heat[body.u[floor(i * FULL / N)]] * (1 - e), b = (wz < -.15 ? .035 : .10 + .85 * li + .30 * rim) * (1 + e * .35);
    if (h > .02) return put(mix(p[0], q[0], e), mix(p[1], q[1], e), mix(p[2], q[2], e), b + .35 * h * (wz > -.1), 1 + .35 * h, [mix(INK[0], orange[0], h), mix(INK[1], orange[1], h), mix(INK[2], orange[2], h)]);
    const id = body.u[floor(i * FULL / N)], tone = MUS[id % 4]; put(mix(p[0], q[0], e), mix(p[1], q[1], e), mix(p[2], q[2], e), b * (1 + .25 * (1 - e)), 1, [mix(tone[0], .93, e), mix(tone[1], .90, e), mix(tone[2], .84, e)])
  }
}; let bones = 0;

/* simulated blood: cells in a slow current */
const red = [.93, .20, .17], cells = Array.from({ length: 30 }, (_, k) => [rnd() * 3 - 1.5, rnd() * 1.8 - .9, rnd() * .8 - .4, rnd() * TAU, rnd() * TAU, .5 + rnd() * .5, 0, 0]);
const blood = {
  view: () => [0, 0, 1, 0], tick(dt) { for (const c of cells) { const d = hypot(c[0] - M.x, c[1] - M.y), f = d < .5 ? (1 - d / .5) * 2.4 : 0; c[6] += ((c[0] - M.x) / (d + .01) * f - c[6]) * dt * 3; c[7] += ((c[1] - M.y) / (d + .01) * f - c[7]) * dt * 3; c[0] += dt * (.16 * c[5] + c[6]); c[1] += dt * (c[7] + sin(clock * .5 + c[3]) * .02); c[3] += dt * .35 * c[5]; c[4] += dt * .22; if (c[0] > 1.55) c[0] = -1.55; if (c[0] < -1.6) c[0] = 1.5; c[1] = clamp(c[1], -1, 1) } note = 'Behaves like blood. Push through it' },
  at(i) { const c = cells[i % 30], a = R[i * 4] * TAU, r = sqrt(R[i * 4 + 1]), side = R[i * 4 + 2] < .5 ? 1 : -1, th = .20 * (.32 + 1.35 * r * r - 1.60 * r ** 4) * sqrt(max(0, 1.02 - r * r)), S = .20; let x = cos(a) * r * S, y = sin(a) * r * S, z = side * th * S * 2.2, nz = side; const p = c[3], q = c[4]; let y1 = y * cos(p) - z * sin(p), z1 = y * sin(p) + z * cos(p); const n1 = nz * cos(p), x2 = x * cos(q) + z1 * sin(q), z2 = z1 * cos(q) - x * sin(q); const fade = clamp((1.5 - abs(c[0])) * 3), li = .18 + .75 * max(0, n1 * cos(q)) * (.35 + .65 * r) + .30 * r ** 6; put(c[0] + x2, c[1] + y1, c[2] + z2, li * fade * (.65 + c[2] * .6), .95, i % 30 % 4 == 0 ? red : INK) }
};

/* big engineering: a bridge that carries your weight */
const bridge = {
  view: () => [(M.in ? M.x : sin(clock * .3)) * .25 + .55, .12, .86 * slim(), .06], tick() { note = 'Lean on the deck' },
  at(i) {
    const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], sd = c < .5 ? -.13 : .13, mx = M.in ? clamp(M.x, -1.2, 1.2) : sin(clock * .6) * .8, sag = x => -.10 * exp(-(((x - mx) / .32) ** 2)) * (1 - min(1, abs(x) / 1.5)), T = .62, deck = -.32, cable = x => { const u = abs(x) < T ? x / T : (abs(x) - T) / .78; return abs(x) < T ? -.20 + .72 * u * u : .52 - .80 * u + .02 * u };
    if (a < .30) { const x = b * 2.8 - 1.4, e = R[i * 4 + 3]; return put(x, deck + sag(x) + (e < .3 ? .035 : 0), e < .3 ? sd : (c - .5) * .26, e < .3 ? .85 : .30, .9) }
    if (a < .46) { const x = b * 2.8 - 1.4; return put(x, max(deck, cable(x)) + sag(x) * .6, sd, .95, 1) }
    if (a < .70) { const x = (floor(b * 40) / 40 + .0125) * 2.8 - 1.4, t = R[i * 4 + 3], top = max(deck, cable(x)); return put(x, mix(deck + sag(x), top + sag(x) * .6, t), sd, .34, .75) }
    if (a < .90) { const s = b < .5 ? -T : T, t = R[i * 4 + 3], w = .035; const k = floor(c * 8); return put(s + (k % 2 ? w : -w), mix(-.85, .56, t), k < 4 ? -.13 : .13, .80, .95) }
    const s = b < .5 ? -T : T, k = floor(c * 6), t = R[i * 4 + 3]; put(s, -.75 + k * .24, mix(-.13, .13, t), .7, .9)
  }
};

const words = {}; function wordPts(t) { if (words[t]) return words[t]; const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), F = '600 190px "Nirmala UI","Noto Sans Bengali","Bangla Sangam MN",DINish,Bahnschrift,sans-serif'; x.font = F; const w = Math.ceil(x.measureText(t).width) + 40; c.width = w; c.height = 330; x.font = F; x.fillStyle = '#fff'; x.fillText(t, 20, 215); const d = x.getImageData(0, 0, w, 330).data, on = []; let lo = 330, hi = 0; for (let v = 0; v < 330; v += 2) for (let u = 0; u < w; u += 2) if (d[(v * w + u) * 4 + 3] > 130) { on.push([u, v]); lo = min(lo, v); hi = max(hi, v) } const k = min(2.0 / w, .80 / (hi - lo)), out = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const p = on[floor(R[i * 4 + 2] * on.length)], ed = [[-6, 0], [6, 0], [0, -6], [0, 6]].some(q => { const o = ((p[1] + q[1]) * w + p[0] + q[0]) * 4 + 3; return !(d[o] > 130) }); out[i * 3] = (p[0] + R[i * 4] * 2 - w / 2) * k; out[i * 3 + 1] = ((lo + hi) / 2 - p[1] - R[i * 4 + 1] * 2) * k; out[i * 3 + 2] = ed ? 1 : .34 } return words[t] = out }
const say = (list, label) => { let at0 = 0, was = 0, sw = -9; return {
  view: () => [(M.in ? M.x : sin(clock * .4)) * .22, 0, 1, 0], start() { sw = -9 },
  tick() { const n = list.length, k = n < 2 ? 0 : M.in ? clamp(floor((M.x + .85) / 1.7 * n), 0, n - 1) : floor(clock / 3.6) % n; if (k != at0) { was = at0; at0 = k; sw = clock } note = label ? label[at0] : '' },
  at(i) { const q = wordPts(list[at0]), p = wordPts(list[was]), e = ease(clamp((clock - sw - R[i * 4 + 3] * .45) / .6)), j = i * 3, f = near(q[j], q[j + 1], .26); put(mix(p[j], q[j], e), mix(p[j + 1], q[j + 1], e) + sin(e * Math.PI) * (R[i * 4] - .5) * .22, f * .22 + sin(e * Math.PI) * .25 * (R[i * 4 + 1] - .5), mix(p[j + 2], q[j + 2], e) * (.85 + f * .5), .95) }
} };
for (let i = N == FULL ? 417 : 555; i--;) rnd();          // keeps the front page layout exactly as it was
/* the front door: the same graph, with one equal dot for every way in */
export const tint = { work: [1, .70, .22], research: [.52, .74, .56], apps: [.90, .38, .28], cv: INK, about: [.74, .62, .84] };
const DK = ['work', 'research', 'apps', 'cv', 'about'], HP = [INK, tint.work, tint.research, tint.apps, tint.about], DC = [1, 2, 3, 0, 4], tall = () => TALL; let TALL = innerWidth < innerHeight; addEventListener('resize', () => TALL = innerWidth < innerHeight);
const hp = [[-.78, .56, .1], [.42, .70, -.05], [.92, .02, .1], [.16, -.66, .05], [-.80, -.17, -.05]], HN = 64, he = []; {
  let t = 0; while (hp.length < HN && t++ < 20000) { const p = [rnd() * 2.7 - 1.35, rnd() * 1.9 - .95, rnd() * 1.1 - .55]; if (!(p[0] < -.62 && p[1] < -.36) && hp.every((q, j) => hypot(p[0] - q[0], p[1] - q[1]) > (j < 5 ? .21 : .165)) && hp.slice(0, 5).every(q => !(p[0] > q[0] && p[0] < q[0] + .62 && abs(p[1] - q[1]) < .12))) hp.push(p) } while (hp.length < HN) hp.push([rnd() * 2.6 - 1.3, .93, 0]);
  hp.forEach((p, i) => hp.map((q, j) => [hypot(p[0] - q[0], p[1] - q[1], (p[2] - q[2]) * .4), j]).sort((a, b) => a[0] - b[0]).slice(1, i < 5 ? 7 : 4).forEach(([, j]) => { if (!he.some(e => (e[0] == i && e[1] == j) || (e[0] == j && e[1] == i))) he.push([i, j]) }));
} const hb = hp.map((_, i) => he.filter(e => e[0] == i || e[1] == i).map(e => e[0] == i ? e[1] : e[0])), hc = new Uint8Array(HN), hg = new Float32Array(HN), hq = [], swell = new Float32Array(5); hc.set(DC); for (let i = 5; i < HN; i++) { const u = hb[i].filter(j => j < i).map(j => hc[j]); hc[i] = [0, 2, 1, 4, 3].find(c => !u.includes(c)) ?? 0 }
let ht = 0, hl = -1, wave = new Float32Array(HN).fill(9); export const door = { on: -1 };
const HX = hp.map(() => [0, 0, 0]), hx = (i, o) => { const q = HX[i]; o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; return o }, moveNodes = () => { for (let i = 0; i < HN; i++) node(i, HX[i]) }, node = (i, o) => { const p = hp[i], k = tall() ? 1 : 0, w = .012 * sin(clock * .6 + i * 2.1); o[0] = p[0] * (k ? (i == 2 ? .22 : i == 1 ? .30 : .60) : 1) + w; o[1] = p[1] * (k ? (i == 1 ? 1.62 : i == 0 ? 1.12 : 1.28) : 1) + (k && i == 2 ? .13 : 0) + .012 * cos(clock * .5 + i); o[2] = p[2]; return o }, HA = [0, 0, 0], HB = [0, 0, 0];
const ripple = i => { wave.fill(9); const d = new Int8Array(HN).fill(-1), q = [i]; d[i] = 0; while (q.length) { const a = q.shift(); for (const j of hb[a]) if (d[j] < 0) { d[j] = d[a] + 1; q.push(j) } } for (let j = 0; j < HN; j++) wave[j] = -d[j] * .13 };
let ringGap = 0; export const labels = [];                                // width and height of each word in pixels, plus where it starts
const LBOX = Array.from({ length: 5 }, () => [9, 9, 9, 9]), clear = (x, y, e = 0) => { let k = 1; for (const l of LBOX) { const dx = max(l[0] - x, x - l[1], 0), dy = max(l[2] - y, y - l[3], 0), d = max(dx, dy) - e; if (d <= 0) return 0; if (d < .03) k = min(k, d / .03) } return k };
const hub = {
  view: () => [(M.in ? clamp(M.x, -1.4, 1.4) * .10 : sin(clock * .22) * .10), (M.in ? -clamp(M.y, -1, 1) * .07 : .03 * cos(clock * .3)), 1, 0],
  tick(dt) {
    moveNodes(); for (let i = 0; i < 5 && labels[i]; i++) { hx(i, HA); const u = place[2] * innerHeight; if (i == 0) { const g = ((tall() ? .165 : .108) + .035) * u + 10, el = document.body.style; if (abs(g - ringGap) > .5) { ringGap = g; el.setProperty('--ring', g.toFixed(1) + 'px'); dispatchEvent(new Event('labels')) } } }
    let b = door.on; if (b < 0 && M.in) { let bd = .13; for (let i = 0; i < 5; i++) { hx(i, HA); const d = hypot(HA[0] - M.x, HA[1] - M.y); if (d < bd) { bd = d; b = i } } }
    if (b != hl) { hl = b; if (b >= 0) ripple(b) } for (let i = 0; i < 5; i++) swell[i] += ((i == b ? 1 : 0) - swell[i]) * min(1, dt * 9); hub.near = b;
    for (let i = 0; i < HN; i++) { hg[i] *= exp(-dt * 2); wave[i] += dt } ht -= dt; if (ht < 0) { ht = .15; const paint = (i, c) => { if (i < 5) return; hc[i] = c; hg[i] = 1; for (const j of hb[i]) if (j > 4 && hc[j] == c && !hq.includes(j)) hq.push(j) }; if (hq.length) { const i = hq.shift(), cost = HP.map((_, c) => hb[i].filter(j => hc[j] == c).length + (c == hc[i] ? .5 : 0) + Math.random() * .3); paint(i, cost.indexOf(min(...cost))) } else if (M.in) { let k = -1, bd = .12; for (let i = 5; i < HN; i++) { hx(i, HA); const d = hypot(HA[0] - M.x, HA[1] - M.y); if (d < bd) { bd = d; k = i } } if (k >= 0 && k != hub.last) paint(k, (hc[k] + 1 + floor(Math.random() * 4)) % 5); hub.last = k } else if (Math.random() < .05) paint(5 + floor(Math.random() * (HN - 5)), floor(Math.random() * 5)) } note = ''
  },
  at(i) {
    const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], lit = n => { const w = wave[n]; return w > 0 && w < 1.1 ? (1 - w / 1.1) ** 2 : 0 };
    if (i % 100 < 40) { const e = he[floor(b * he.length)], p = HX[e[0]], q = HX[e[1]], l = max(lit(e[0]), lit(e[1])) * (hl >= 0 ? 1 : 0), j = (d - .5) * .005, g = max(hg[e[0]], hg[e[1]]); const ex = mix(p[0], q[0], c) + j, ey = mix(p[1], q[1], c) + j; return put(ex, ey, mix(p[2], q[2], c), (.20 + .28 * g + .75 * l) * clear(ex, ey), .8, l > .02 ? HP[DC[hl]] : INK) }
    const big = i % 100 < 68, n = big ? i % 5 : 5 + floor(b * (HN - 5)), p = HX[n], th = a * TAU, u = c * 2 - 1, s = sqrt(1 - u * u), nx = cos(th) * s, ny = sin(th) * s, sw = big ? swell[n] : 0;
    if (big && d > .86) { const q = (tall() ? .165 : .108) + .035 * sw; return put(p[0] + cos(th) * q, p[1] + sin(th) * q, p[2], .30 + .7 * sw, .8, HP[hc[n]]) }
    const r = big ? (tall() ? .118 : .074) * (1 + .22 * sw) : .027 * (1 + hg[n] * .7 + (hl >= 0 ? lit(n) * .5 : 0)); put(p[0] + nx * r, p[1] + ny * r, p[2] + u * r, (big ? 1 : clear(p[0], p[1], .07)) * (.24 + .85 * max(0, -.5 * nx + .45 * ny + .7 * u)) * (big ? 1 + .3 * sw : .72 + .5 * hg[n]), .95, HP[hc[n]])
  }
};

/* work: something tangled going in, something clear coming out */
const TW = 16, tph = Array.from({ length: TW }, () => [rnd() * TAU, rnd() * TAU, rnd() * TAU, 2 + rnd() * 3, 4 + rnd() * 4]); let edge = 0;
const tangle = {
  view: () => [(M.in ? M.x * .12 : 0), 0, slim(), 0], tick(dt) { const w = M.in ? clamp(M.x / slim(), -1.15, 1.15) : sin(clock * .35) * .55; edge += (w - edge) * min(1, dt * 3.5); note = '' },
  at(i) { const k = i % TW, t = R[i * 4] * 2.9 - 1.45, q = tph[k], f = 1 - ease(clamp((t - edge + .42) / .84)), y0 = (k - (TW - 1) / 2) * .082, m = (sin(t * q[3] + q[0] + clock * .35) * .42 + sin(t * q[4] - q[1] + clock * .22) * .24), z = cos(t * q[3] + q[2] + clock * .3) * .5 * f, seam = exp(-(((t - edge) / .16) ** 2)), run = (t * .7 - clock * .28 + k * .37) % 1, pulse = (run < 0 ? run + 1 : run) > .955 ? 1 - f : 0, th = (R[i * 4 + 1] - .5) * .008; put(t, mix(y0, m, f) + th, z, (.26 + .30 * (1 - f) + .55 * seam + .8 * pulse) * (1 - (abs(t) / 1.5) ** 6), .85 + pulse * .5, seam > .25 || pulse ? tint.work : INK) }
};

/* ---- one shape for each piece of work ---- */
/* animation: people draw the key poses, the machine fills in between */
const arcAt = t => { const u = t * 3, k = min(2, floor(u)), v = u - k, hgt = [1.05, .72, .44][k]; return [-1.15 + t * 2.3, -.62 + hgt * 4 * v * (1 - v) * .95] }, KEY = [0, .167, .333, .5, .667, .833, 1];
const frames = { view: () => [(M.in ? M.x * .12 : 0), 0, slim(), 0], tick() { },
  at(i) { const a = R[i * 4], b = R[i * 4 + 1] * TAU, c = R[i * 4 + 2], d = R[i * 4 + 3], head = M.in ? clamp((M.x / slim() + 1.15) / 2.3) : (clock * .17) % 1.15; if (a < .10) { const x = d * 2.6 - 1.3; return put(x, -.76, (c - .5) * .3, .26, .8) } if (a < .20) { const p = arcAt(d); return put(p[0], p[1], 0, .22, .7) }
    if (a < .56) { const k = i % 7, p = arcAt(KEY[k]), u = c * 2 - 1, s = sqrt(1 - u * u), sq = p[1] < -.55 ? .72 : 1, r = .125; return put(p[0] + cos(b) * s * r / sq, p[1] + sin(b) * s * r * sq, u * r, .20 + .85 * max(0, -.5 * cos(b) * s + .5 * sin(b) * s + .7 * u), 1) }
    if (a < .90) { const n = i % 24, t = (n + .5) / 24, p = arcAt(t), on = clamp((head - t) * 14), r = .105; return put(p[0] + cos(b) * r, p[1] + sin(b) * r, (c - .5) * .02, on * .62, .75, tint.research) }
    const p = arcAt(min(1, head)), r = .11 * sqrt(c); put(p[0] + cos(b) * r, p[1] + sin(b) * r, .1, 1.1, 1.05, tint.research) } };

/* vehicles: a three-wheeler, found and boxed */
const PROF = [[-.86, -.30], [-.88, -.08], [-.74, .06], [-.56, .46], [-.44, .56], [.52, .58], [.70, .48], [.78, .10], [.80, -.30]], inPoly = (x, y) => { let r = false; for (let i = 0, j = PROF.length - 1; i < PROF.length; j = i++) if ((PROF[i][1] > y) != (PROF[j][1] > y) && x < (PROF[j][0] - PROF[i][0]) * (y - PROF[i][1]) / (PROF[j][1] - PROF[i][1]) + PROF[i][0]) r = !r; return r }, HOLE = (x, y) => (x > -.50 && x < -.02 && y > -.18 && y < .42) || (x > .08 && x < .60 && y > .06 && y < .42), panel = []; while (panel.length < 2600) { const x = rnd() * 1.7 - .88, y = rnd() * .9 - .3; if (inPoly(x, y) && !HOLE(x, y)) panel.push([x, y]) }
const HR = [[-.50, -.18, -.02, .42], [.08, .06, .60, .42]]; const cng = { view: () => [(M.in ? -M.x * .7 : sin(clock * .35) * .55) - .35, .16, .94 * slim(), 0], tick() { },
  at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], W = .34;
    if (a < .12) { const k = i % 8, sx = k & 1 ? 1 : -1, sy = k & 2 ? 1 : -1, sz = k & 4 ? 1 : -1, e = floor(b * 3), l = c * .24, q = 1.04 + .03 * sin(clock * 2); return put((e == 0 ? sx * (1.02 - l) : sx * 1.02) * q, (e == 1 ? sy * (.78 - l) : sy * .78) * q + .02, (e == 2 ? sz * (.50 - l) : sz * .50) * q, 1, 1, tint.research) }
    if (a < .34) { const k = floor(b * PROF.length), p = PROF[k], q = PROF[(k + 1) % PROF.length], z = d < .5 ? (c > .5 ? W : -W) : (c * 2 - 1) * W, t = R[(i * 4 + 5) % (N * 4)]; return put(mix(p[0], q[0], t), mix(p[1], q[1], t), z, d < .5 ? .95 : .26, .9) }
    if (a < .46) { const h = HR[i % 2], t = b, k = floor(c * 4), z = d < .5 ? W : -W; return put(k == 0 ? h[0] : k == 1 ? h[2] : mix(h[0], h[2], t), k == 2 ? h[1] : k == 3 ? h[3] : mix(h[1], h[3], t), z, .60, .85) }
    if (a < .70) { const w = [[-.62, 0], [.50, .30], [.50, -.30]][i % 3], th = b * TAU, r = c < .6 ? .185 : c < .8 ? .12 : .185 * sqrt(d); return put(w[0] + cos(th) * r, -.40 + sin(th) * r, w[1] + (d - .5) * .09, c < .6 ? .85 : .40, .9) }
    const p = panel[i % panel.length]; put(p[0], p[1], d < .5 ? W : -W, .20 + .10 * (p[1] + .3), .8) } };

/* air: a moving baseline, and only a real change gets through */
const air = t => .09 * sin(t * 2.1) + .06 * sin(t * 5.3 + 1) + .035 * sin(t * 13.7) + .02 * sin(t * 29), hit = t => { const u = t / 2.9, k = floor(u), v = (u - k) * 2.9; return .72 * exp(-(((v - 1.45) / .085) ** 2)) * (.75 + .25 * sin(k * 5)) }; const spike = { view: () => [(M.in ? M.x * .15 : 0), 0, slim(), 0], tick() { },
  at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], x = b * 2.6 - 1.3, t = x + clock * .30 + 20, s = air(t), f = 1 - (abs(x) / 1.32) ** 8, base = -.30 + .06 * sin(t * 1.1), y = -.30 + s + hit(t); if (a < .52) { const o = hit(t) > .16; return put(x, y + (c - .5) * .012, 0, (o ? 1.1 : .80) * f, o ? 1.1 : .9, o ? tint.apps : INK) } if (a < .66) return put(x, base + .19, 0, floor(x * 26 + 100) % 2 ? .55 * f : 0, .8, tint.research); if (a < .90) return put(x, mix(base - .19, base + .19, c), 0, .13 * f, .8, tint.research);
    const k = floor((clock * .30 + 20 + (d * 2.6 - 1.3)) / 2.9), px = k * 2.9 + 1.45 - clock * .30 - 20, th = c * TAU, pulse = (clock * .8 + (i % 2) * .5) % 1, r = .05 + pulse * .20; put(px + cos(th) * r, -.30 + air(px + clock * .30 + 20) + hit(px + clock * .30 + 20) + .02 + sin(th) * r, 0, abs(px) < 1.2 ? (1 - pulse) * .8 : 0, .8, tint.apps) } };

/* medicine: a capsule that opens */
let crack = 0; const capsule = { view: () => [clock * .25, .15 + sin(clock * .3) * .1, 1.0, 0], tick(dt) { crack += ((M.in ? near(0, 0, 1.1) : .5 + .5 * sin(clock * .7)) - crack) * min(1, dt * 3) }, at(i) { const a = R[i * 4], b = R[i * 4 + 1] * TAU, c = R[i * 4 + 2], d = R[i * 4 + 3], ti = .55, ct = cos(ti), st = sin(ti); let x, y, z, br, col = INK, sz = .95; if (a < .74) { const k = i % 2 ? 1 : -1, L = .46, r = .27 * (k > 0 ? 1.03 : 1), cap = c < .42; let nx = 0, q = r; if (cap) { const u = d; nx = u; q = r * sqrt(1 - u * u); x = k * (L + u * r) } else x = k * L * d; x += k * crack * .24; y = cos(b) * q; z = sin(b) * q; br = .10 + .80 * max(0, -.35 * k * nx + .45 * y / r + .65 * z / r) + (!cap && d < .035 ? .6 : 0); if (k > 0) col = tint.work } else { const u = c * 2 - 1, s = sqrt(1 - u * u), g = d ** .33 * .21, n = i % 37, j = n * 2.4; x = (sin(j) * .40 + cos(b) * s * .028) * (1 + .5 * crack); y = cos(j * 1.7) * .13 * (1 + 1.3 * crack) + sin(b) * s * .028 + sin(clock + n) * .02 * crack; z = sin(j * 2.3) * .13 * (1 + 1.3 * crack) + u * .028; br = .25 + .75 * crack; sz = .9 } put(x * ct - y * st, x * st + y * ct, z, br, sz, col) } };

/* surveys: a page that fills itself in */
const form = { view: () => [(M.in ? M.x * .35 : sin(clock * .4) * .35), (M.in ? -M.y * .15 : .05), .98, 0], tick() { }, at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], w = .62, h = .86; if (a < .16) { const e = floor(b * 4), t = c * 2 - 1; return put(e < 2 ? (e ? w : -w) : t * w, e < 2 ? t * h : (e == 2 ? h : -h), 0, .75, .9) } if (a < .24) return put((b - 1) * .62 + .12, .66 + (c - .5) * .035, 0, .85, 1); const r = i % 5, y = .40 - r * .27, run = (clock * .55 + 1.2) % 7, done = clamp((run - r) * 2.2) * clamp((6.8 - run) * 3); if (a < .44) { const e = floor(b * 4), t = (c * 2 - 1) * .065; return put(-.44 + (e < 2 ? (e ? .065 : -.065) : t), y + (e < 2 ? t : (e == 2 ? .065 : -.065)), 0, .65, .85) } if (a < .64) { const t = b * done, p = t < .35 ? [mix(-.055, -.012, t / .35), mix(.0, -.045, t / .35)] : [mix(-.012, .085, (t - .35) / .65), mix(-.045, .085, (t - .35) / .65)]; return put(-.44 + p[0] + (c - .5) * .012, y + p[1] + (d - .5) * .012, .05, done > .02 ? 1.15 : 0, 1.05, tint.work) } const two = c < .5, len = [.80, .62, .72, .55, .76][r] * (two ? 1 : .6); put(-.30 + b * len, y + (two ? .035 : -.04) + (d - .5) * .014, 0, .28 + .25 * done, .85) } };

/* ---- a small moving preview for each app, in the colours of its logo ---- */
const edge4 = (t, w, h) => { const k = floor(t * 4), u = (t * 4 - k) * 2 - 1; return k == 0 ? [u * w, h] : k == 1 ? [w, u * h] : k == 2 ? [u * w, -h] : [-w, u * h] }, loop = (n, off = 0) => { const t = clock / n + off; return t - floor(t) }, step1 = (t, a, b) => ease(clamp((t - a) / (b - a))), swing = (y = .3, x = 0) => () => [(M.in ? M.x * y : sin(clock * .4) * y), x + (M.in ? -M.y * .12 : 0), slim(), 0];

const CC = ['#fb8351', '#ffad64', '#add4d3', '#ffad64', '#fb8351'].map(hue);          // Capful: money coming in and going out
const cap = { view: () => [(M.in ? M.x * .3 : sin(clock * .4) * .3), .30, slim(), 0], tick() { }, at(i) { const a = R[i * 4], b = R[i * 4 + 1] * TAU, c = R[i * 4 + 2], d = R[i * 4 + 3], k = i % 5, h = 5 + 6 * (.5 + .5 * sin(clock * .55 + k * 1.7)), x = (k - 2) * .40; if (a < .10) { const t = loop(1.7, k * .23), y = mix(1.0, -.72 + floor(h) * .105, t * t), r = .155 * (c < .55 ? 1 : sqrt(d)); return put(x + cos(b) * r, y + (c < .55 ? (d - .5) * .05 : .025), sin(b) * r, (t < .97 ? 1 : 0) * (c < .55 ? 1 : .6), 1, CC[k]) } const n = floor(d * h), y = -.72 + n * .105, side = c < .62, r = .165 * (side ? 1 : sqrt(R[(i * 4 + 9) % (N * 4)])), l = max(0, -.45 * cos(b) + .8 * sin(b)); put(x + cos(b) * r, y + (side ? (R[(i * 4 + 6) % (N * 4)] - .5) * .062 : .036), sin(b) * r, side ? .22 + .85 * l : n == floor(h) - 1 ? .8 : .12, .95, CC[k]) } };

const PB = hue('#f2be4b'), PO = hue('#ff5b2e'), PG = hue('#8c86a8');                    // Phone Duel: the cylinder turns, then bang
const pho = { view: () => [(M.in ? M.x * .5 : -.35 + sin(clock * .5) * .15), (M.in ? -M.y * .3 : .12), slim(), 0], tick() { }, at(i) { const a = R[i * 4], b = R[i * 4 + 1] * TAU, c = R[i * 4 + 2], d = R[i * 4 + 3], t = loop(3.4), turn = -step1(t, .05, .55) * TAU / 6 * 4 - floor(clock / 3.4) * TAU / 6 * 4, bang = t > .62 ? exp(-(t - .62) * 13) : 0, kick = bang * .10; if (a < .22) { const f = c < .5 ? 1 : -1, w = .05 * cos((b - turn) * 6), r = .72 - max(0, w) * 2.0; return put(cos(b) * r, sin(b) * r, f * .24 - kick, f > 0 ? .95 : .4, 1, PG) } if (a < .36) { const w = .05 * cos((b - turn) * 6), r = .72 - max(0, w) * 2.0; return put(cos(b) * r, sin(b) * r, (d * 2 - 1) * .24 - kick, .22 + .4 * max(0, -.5 * cos(b) + .6 * sin(b)), .85, PG) } if (a < .80) { const k = i % 6, g = k / 6 * TAU + turn + TAU / 4, r = .165 * (c < .45 ? 1 : c < .62 ? .45 : sqrt(d)), hot = k == ((floor(clock / 3.4) * 4 + 4) % 6 + 6) % 6; return put(cos(g) * .43 + cos(b) * r, sin(g) * .43 + sin(b) * r, .25 - kick, c < .62 ? 1.05 : .55 + bang * (hot ? .6 : 0), 1, PB) } if (a < .86) { const r = .09 * sqrt(c); return put(cos(b) * r, sin(b) * r, .25 - kick, .6, .9, PG) } const g = floor(c * 11) / 11 * TAU, l = (.80 + d * .55) * (1 + (1 - bang) * .25); put(cos(g) * l + cos(b) * .02 * d, sin(g) * l + sin(b) * .02 * d, .3, bang * 1.3, 1.3, d < .4 ? PB : PO) } };

const TB = hue('#e3c9a8'), TO = hue('#f26a21'), TW2 = hue('#fff6e8');                   // TicTacToe Infinity: three pieces each, and they keep moving
const PLAY = [[[0, 4, 5], [2, 3, 7]], [[0, 4, 5], [2, 3, 8]], [[0, 4, 7], [2, 3, 8]], [[0, 4, 7], [2, 5, 3]], [[0, 4, 8], [2, 5, 3]]], cell = n => [(n % 3 - 1) * .56, (1 - floor(n / 3)) * .56];
const ttt = { view: swing(.35, .18), tick() { }, at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], T = (clock / 1.5) % 5.8, m = min(4, floor(T)), f = m < 4 ? step1(T - m, .35, .85) : 0, nx = min(4, m + 1), win = m == 4; if (a < .30) { const n = i % 9, p = cell(n), e = edge4(b, .245, .245), hit = win && (n == 0 || n == 4 || n == 8); return put(p[0] + e[0], p[1] + e[1], 0, hit ? 1.2 : .60, .95, hit ? TO : TB) } if (a < .40) { const p = cell(i % 9); return put(p[0] + (b - .5) * .48, p[1] + (c - .5) * .48, -.01, .16, .85, TB) } const side = i % 2, k = floor(b * 3), p = cell(PLAY[m][side][k]), q = cell(PLAY[nx][side][k]), mv = PLAY[m][side][k] != PLAY[nx][side][k] ? f : 0, x = mix(p[0], q[0], mv), y = mix(p[1], q[1], mv), z = .06 + sin(mv * Math.PI) * .32; if (side) { const th = c * TAU, r = .15 + (d - .5) * .055; return put(x + cos(th) * r, y + sin(th) * r, z, .95, 1, TW2) } const u = (c * 2 - 1) * .155, w = (d - .5) * .055, g = floor(b * 30) % 2 ? 1 : -1; put(x + u - g * w, y + g * u + w, z, 1.05, 1, TO) } };

const HG = hue('#2fc39e'), HW = hue('#ffffff'), beat = t => { const u = (t - floor(t)); return .55 * exp(-(((u - .42) / .022) ** 2)) - .22 * exp(-(((u - .47) / .02) ** 2)) + .12 * exp(-(((u - .68) / .05) ** 2)) + .07 * exp(-(((u - .28) / .04) ** 2)) };   // Health Export: a pulse that lands in a sheet
const hea = { view: swing(.3, .05), tick() { }, at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], cy = 4, row = floor(b * 6), col = floor(c * 4); if (a < .36) { const x = b * 1.25 - 1.3, y = .05 + beat(x * .95 - clock * .55 + 20) * 1.1, near1 = clamp((x + 1.3) * 4); return put(x, y + (c - .5) * .014, 0, 1.1 * near1, 1.05, HG) } if (a < .58) { const v = d < .5, n = v ? floor(b * 5) : floor(b * 7), t = c; return put(v ? .06 + n * .30 : .06 + t * 1.2, v ? -.62 + t * 1.26 : -.62 + n * .21, 0, n == 0 || (v ? n == 4 : n == 6) ? .75 : .34, .85, HW) } const o = (row * 4 + col) / 24, t = loop(6), on = clamp((t * 1.35 - o) * 12) * clamp((.97 - t) * 20), len = .10 + .13 * (((row * 7 + col * 5) % 10) / 10), top = row == 0; put(.095 + col * .30 + d * len, .53 - row * .21 + (R[(i * 4 + 6) % (N * 4)] - .5) * .055, .02, (top ? .95 : .8) * on, 1, top ? HG : HW) } };

const VB = hue('#4c9aff'), VL = hue('#dfeaff'), VG = hue('#9fb4d1');                     // Markdown Viewer: marks on the left, a finished page on the right
const LN = [[.62, .60, 2], [.50, .36, 1], [.43, .50, 1], [.36, .42, 1], [.18, .44, 2], [.06, .52, 1], [-.02, .46, 1], [-.10, .30, 1], [-.30, .56, 0], [-.42, .56, 0], [-.54, .56, 0]];
const vie = { view: swing(.25, .04), tick() { }, at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3]; if (a < .15) { const e = edge4(b, 1.12, .80); return put(e[0], e[1], 0, .62, .9, VG) } const cutx = M.in ? clamp(M.x / slim(), -1.05, 1.05) : sin(clock * .6) * .55; if (a < .19) return put(cutx, (b * 2 - 1) * .80, .06, 1.1, 1.1, VB); const l = LN[floor(b * LN.length)], x = -.95 + c * 1.75, raw = x < cutx, len = l[1] * 1.55; if (raw) { const g = floor((x + .95) / .034), mark = g < (l[2] == 2 ? 2 : 1); return put(-.95 + (g + .15 + d * .6) * .034, l[0] + (R[(i * 4 + 6) % (N * 4)] - .5) * .045, 0, (x + .95 < len && ((g * 7 + floor(b * 11) * 3) % 6 || mark)) ? (mark ? 1.1 : .62) : 0, .85, mark ? VB : VG) } if (l[2] == 0) { const v = d < .4; return put(v ? -.95 + floor(c * 4) * .56 : x * 1, v ? -.60 + R[(i * 4 + 6) % (N * 4)] * .36 : [-.24, -.36, -.48, -.60][floor(d * 40) % 4], 0, v && -.95 + floor(c * 4) * .56 < cutx ? 0 : (x < .74 ? .75 : 0), .85, VL) } const th = l[2] == 2 ? .085 : .030; put(x, l[0] + (d - .5) * th, 0, x + .95 < len ? (l[2] == 2 ? 1.05 : .72) : 0, l[2] == 2 ? 1 : .85, VL) } };

const KP = hue('#8f73ff'), KL = hue('#ded7ff'), KF = ['#4c9aff', '#3fbf74', '#ff8a4c'].map(hue);   // Markdown Converter: three kinds of file go in, one clean page comes out
const con = { view: swing(.35, .06), tick() { }, at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3]; if (a < .48) { const k = i % 3, t = loop(4.2, k / 3), g = step1(t, .30, .72), x0 = -.95, y0 = .56 - k * .56, sc = 1 - .88 * g, fade = t < .06 ? t / .06 : clamp((.74 - t) * 14), out2 = b < .5; let u, v, l; if (out2) { const e = edge4(b * 2, .21, .26); u = e[0]; v = e[1]; l = 1 } else { const n = floor(c * 5); u = -.15 + d * [.30, .22, .28, .18, .25][n]; v = .17 - n * .085; l = .6 } return put(mix(x0, .02, g) + u * sc, mix(y0, .0, g) + v * sc + sin(g * Math.PI) * (1 - k) * .10, .1 * g, l * fade, .95, KF[k]) } if (a < .56) { const th = b * TAU + clock * 1.4, q = .13 + .02 * sin(clock * 5); return put(.02 + cos(th) * q, sin(th) * q, .05, .95, 1, KP) } if (a < .72) { const e = edge4(b, .44, .66); return put(.86 + e[0], e[1], 0, .95, 1, KP) } const n = floor(b * 9), T = loop(4.2 / 3 * 9), on = clamp((T * 9.4 - n) * 3) * clamp((.985 - T) * 40), hd = n % 4 == 0, w = [.52, .62, .55, .40, .44, .60, .50, .58, .36][n]; put(.54 + c * w, .50 - n * .125 + (d - .5) * (hd ? .06 : .024), .02, on * (hd ? 1.05 : .65), .95, hd ? KP : KL) } };

const LG = hue('#73bd79'), LB = hue('#70aeff'), LR = hue('#ff6b5e'), LT = hue('#c3c7cd');  // Live File Explorer: a file tree that lights up as things change
const TREE = [[0, .30, 1], [1, .34, 1], [2, .46, 0], [2, .38, 0], [1, .26, 1], [2, .44, 0], [2, .30, 0], [0, .28, 1], [1, .50, 0], [1, .40, 0], [0, .36, 0]], EV = [[2, 0], [5, 1], [8, 0], [6, 2], [3, 1], [10, 1]];
const liv = { view: swing(.25, .03), tick() { }, at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], n = floor(b * 11), L = TREE[n], x = -.80 + L[0] * .24, y = .75 - n * .15, T = clock / 1.25, k = ((floor(T) % 6) + 6) % 6, since = j => { const s = ((k - j) % 6 + 6) % 6 + (T - floor(T)); return s }, ev = EV.findIndex(e => e[0] == n), age = ev < 0 ? 9 : since(ev), lit = ev < 0 ? 0 : exp(-age * .55), col = ev < 0 || lit < .06 ? LT : [LG, LB, LR][EV[ev][1]]; if (a < .14) { const e = edge4(c, .038, .038); return put(x + e[0], y + e[1], 0, L[2] ? .85 : .5, .85, L[2] ? LB : LT) } if (a < .26 && L[0]) { return d < .5 ? put(x - .12 + c * .07, y, 0, .3, .75, LT) : put(x - .12, y + c * .15, 0, .3, .75, LT) } if (a < .84) return put(x + .09 + c * L[1], y + (d - .5) * .042, lit * .10, (L[2] ? .62 : .46) + .75 * lit, .95 + .2 * lit, col); if (a < .92 && ev >= 0) { const th = c * TAU, r = .032 * sqrt(d); return put(.62 + cos(th) * r, y + sin(th) * r, 0, .15 + lit, 1.1, [LG, LB, LR][EV[ev][1]]) } const n2 = EV[k][0], p = T - floor(T), y2 = .75 - n2 * .15, q = edge4(c, .74 + p * .06, .066 + p * .03); put(-.10 + q[0], y2 + q[1], .05, (1 - p) * .8, .9, [LG, LB, LR][EV[k][1]]) } };

const SP = hue('#8a6dff'), SY = hue('#ffe06b'), SW = hue('#ffffff');                     // NeedSurveyResponses: answers go one way, credits come back
const sur = { view: swing(.3, .10), tick() { }, at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], th = b * TAU, side = i % 2 ? 1 : -1; if (a < .34) { const X = side * .92; if (c < .42) { const u = d * 2 - 1, q = sqrt(1 - u * u); return put(X + cos(th) * q * .15, .20 + sin(th) * q * .15, u * .15, .18 + .9 * max(0, -.45 * cos(th) * q + .5 * sin(th) * q + .7 * u), 1, SP) } const e = d, w = .27 * sqrt(max(0, 1 - e ** 3)); return put(X + cos(th) * w, -.42 + e * .42, sin(th) * w * .6, .14 + .8 * max(0, -.4 * cos(th) + .8 * sin(th)), 1, SP) } if (a < .74) { const k = i % 4, t = loop(5, k / 4), dir = 1, x = mix(-.70, .70, ease(t)), y = .42 + sin(t * Math.PI) * .26, f = clamp(t * 10) * clamp((1 - t) * 10); if (c < .4) { const e = edge4(d, .105, .135); return put(x + e[0], y + e[1], 0, f, 1, SW) } const n = floor(c * 5) % 4; return put(x - .07 + d * [.14, .10, .13, .08][n], y + .08 - n * .052, 0, .62 * f, .85, SW) } const k = i % 5, t = loop(5, k / 5), x = mix(.70, -.70, ease(t)), y = -.56 - sin(t * Math.PI) * .20, sp = clock * 2.2 + k, r = .085 * (c < .5 ? 1 : sqrt(d)), f = clamp(t * 10) * clamp((1 - t) * 10); put(x + cos(th) * r * cos(sp), y + sin(th) * r, cos(th) * r * sin(sp), (c < .5 ? 1.05 : .55) * f, 1, SY) } };

/* cv: one line of years, and the marker follows the page as you read */
export const read = { at: 0, n: 9 }; let mark = 0; const years = { view: () => [(M.in ? M.x * .12 : sin(clock * .3) * .10), 0, 1, 0], tick(dt) { mark += (read.at - mark) * min(1, dt * 5) }, at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2] * TAU, d = R[i * 4 + 3], H = .84, yy = k => H - k / (read.n - 1) * 2 * H, my = yy(mark); if (a < .26) { const y = H - b * 2 * H, past = y > my; return put((d - .5) * (past ? .014 : .008), y, 0, past ? .95 : .28, past ? 1 : .8) } if (a < .60) { const k = i % read.n, y = yy(k), g = clamp(1 - abs(mark - k)), r = .036 + .062 * g, u = b * 2 - 1, q = sqrt(1 - u * u), l = max(0, -.5 * cos(c) * q + .5 * sin(c) * q + .7 * u), done = k <= mark + .5; return put(cos(c) * q * r, y + sin(c) * q * r, u * r, (done ? .30 + .85 * l : .10 + .30 * l) + .25 * g, 1) } if (a < .70) { const k = floor(mark + .5), r = .16 + .02 * sin(clock * 2); return put(cos(c) * r, my + sin(c) * r, 0, .55, .85) } const k = i % read.n, g = clamp(1 - abs(mark - k)), n = floor(b * 3), w = [.50, .66, .38][n], sd = k % 2 ? -1 : 1; put(sd * (.20 + d * w), yy(k) + .045 - n * .045 + (R[(i * 4 + 6) % (N * 4)] - .5) * .012, 0, (k <= mark + .5 ? .22 : .10) + .62 * g, .85) } };

/* about: a name badge on a strap. It swings, and turns around while held */
const inked = (rows, W, H, n) => { const c = document.createElement('canvas'), S = 340; c.width = W * S; c.height = H * S; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; for (const [t, px, py, sz, w] of rows) { x.font = `${w || 400} ${sz * S}px DINish,Bahnschrift,sans-serif`; x.fillText(t, px * S, py * S) } const d = x.getImageData(0, 0, c.width, c.height).data, on = []; for (let v = 0; v < c.height; v++) for (let u = 0; u < c.width; u++) if (d[(v * c.width + u) * 4 + 3] > 120) on.push([u / S - W / 2, H / 2 - v / S]); const o = []; for (let i = 0; i < n; i++) o.push(on[floor(rnd() * on.length)]); return o };
let front = null, back = null; const sw = { a: .5, v: 0, r: 0, rv: 0 }; const badge = { view: () => [0, 0, slim(), 0], start() { if (!front) { front = inked([['Shamvi', .09, .40, .235, 600], ['Md Abdullah', .09, .565, .125, 400], ['Engineer', .09, .80, .072, 400], ['Researcher', .09, .89, .072, 400], ['Dhaka', .09, .98, .072, 400]], .92, 1.12, 6000); back = inked([['shamvi.me', .11, .60, .155, 600]], .92, 1.12, 3000) } sw.a = .55; sw.v = 0; sw.r = -1.2 }, tick(dt) { const f = M.in ? clamp(M.x * .55, -.5, .5) : sin(clock * .5) * .05; sw.v += (-9 * (sw.a - f) - 1.5 * sw.v) * dt; sw.a += sw.v * dt; const w = M.down ? Math.PI : sw.v * .9 + (M.in ? M.x * .25 : .22 * sin(clock * .7)); sw.rv += (26 * (w - sw.r) - 5.5 * sw.rv) * dt; sw.r += sw.rv * dt },
  at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], cr = cos(sw.r), sr = sin(sw.r), ca = cos(sw.a * .8), sa = sin(sw.a * .8), W = .46, H = .56, cy = -.40; let x, y, z = 0, l, s = .95, col = INK; const lit = cr > 0 ? 1 : -1; if (a < .13) { const t = b, e = c < .5 ? -1 : 1, k = d < .7 ? (d < .35 ? -.022 : .022) : (d - .85) * .14; x = e * mix(.05, .30, t) + k; y = cy + H + .13 + t * 1.15; l = d < .7 ? .85 : .30; col = tint.about; const X = x, Y = y - 1.35; return put(X * ca - Y * sa, X * sa + Y * ca + 1.35, 0, l * clamp((1.3 - t) * 3), .9, col) } if (a < .18) { const th = b * TAU, r = .055 + (c - .5) * .012; x = cos(th) * r; y = cy + H + .085 + sin(th) * r * 1.3; l = 1 } else if (a < .30) { const e = edge4(b, W, H), kx = W - abs(e[0]), ky = H - abs(e[1]), q = .07; x = e[0]; y = e[1]; if (kx < q && ky < q) { const g = Math.atan2(q - ky, q - kx); x = Math.sign(e[0]) * (W - q + cos(g) * q); y = Math.sign(e[1]) * (H - q + sin(g) * q) } y += cy; z = (c - .5) * .035; l = .95 } else if (a < .335) { x = (b * 2 - 1) * .09; y = cy + H - .075 + (c < .5 ? .014 : -.014); l = .8 } else if (a < .46) { x = (b * 2 - 1) * W * .97; y = cy + (c * 2 - 1) * H * .97; l = .13 } else if (a < .52) { if (lit < 0) return put(0, 0, 0, 0, 0); x = -W + .09 + b * .74; y = cy + H - .675 + (d - .5) * .010; l = .8; col = tint.about } else { const p = lit > 0 ? front[i % front.length] : back[i % back.length]; x = p[0] * lit; y = p[1] + cy; z = .004 * lit; l = 1.0; s = .9 } const X = x * cr + z * sr, Z = z * cr - x * sr, Y = y - 1.35; put(X * ca - Y * sa, X * sa + Y * ca + 1.35, Z, l * (.45 + .55 * abs(cr)), s, col) } };

/* ---- openings and lists that used to borrow a picture ---- */
/* work: blocks going up, layer by layer */
const blocks = { view: () => [.62 + (M.in ? M.x * .4 : sin(clock * .3) * .22), .42, .98 * slim(), .02], tick() { }, at(i) { const n = i % 14, L = n < 9 ? 0 : n < 13 ? 1 : 2, w = [3, 2, 1][L], k = n - [0, 9, 13][L], S = .27, t = (clock / 9) % 1.12, on = ease(clamp((t * 1.45 - n * .068) * 6)) * clamp((1.12 - t) * 14), cx = (k % w - (w - 1) / 2) * S * 2.1, cz = (floor(k / w) - (w - 1) / 2) * S * 2.1, cy = -.56 + L * S * 2.08 + (1 - on) * .55, a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], top = L == 2; let x, y, z, l; if (a < .52) { const e = floor(b * 12), u = c * 2 - 1, p = e & 1 ? 1 : -1, q = e & 2 ? 1 : -1; if (e < 4) { x = u; y = p; z = q } else if (e < 8) { x = p; y = u; z = q } else { x = p; y = q; z = u } l = .85 } else { const u = c * 2 - 1, v = d * 2 - 1; if (b < .40) { x = u; y = 1; z = v; l = .55 } else if (b < .7) { x = u; y = v; z = 1; l = .16 } else { x = 1; y = u; z = v; l = .28 } } put(cx + x * S, cy + y * S, cz + z * S, l * on, .92, top ? tint.work : INK) } };

/* treasurer: where the money goes */
const SLC = [[.36, tint.work], [.24, INK], [.18, hue('#c98a2b')], [.13, hue('#8d8a80')], [.09, hue('#ffe1a6')]]; const budget = { view: () => [(M.in ? M.x * .3 : sin(clock * .4) * .25), -.62, 1.0 * slim(), .02], tick() { }, at(i) { const a = R[i * 4]; let k = 0, s0 = 0; while (k < 4 && a > s0 + SLC[k][0]) s0 += SLC[k++][0]; const wv = .5 + .5 * sin(clock * .7 - k * 1.25), out2 = .03 + .11 * wv ** 3, mid = (s0 + SLC[k][0] / 2) * TAU, b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], u = (a - s0) / SLC[k][0], H = .13 + .16 * wv ** 3, r0 = .36, r1 = .86; let g = (s0 + mix(.012, SLC[k][0] - .012, u)) * TAU, r = mix(r0, r1, sqrt(c)), z = H, l = .42; if (b < .22) { r = r1; z = d * H; l = .30 } else if (b < .30) { r = r0; z = d * H; l = .22 } else if (b < .48) { r = c < .5 ? r0 : r1; l = 1 } else if (b < .58) { g = (s0 + (c < .5 ? .012 : SLC[k][0] - .012)) * TAU; r = mix(r0, r1, d); l = 1 } put(cos(g) * r + cos(mid) * out2, sin(g) * r + sin(mid) * out2, z, l, .92, SLC[k][1]) } };

/* tools: gears that really mesh */
const GR = [[-.44, .20, .50, 16, tint.work], [.38, -.06, .36, 11, INK], [-.10, -.62, .30, 9, hue('#c98a2b')]]; const gears = { view: () => [(M.in ? M.x * .3 : -.25 + sin(clock * .3) * .1), .12, slim(), .05], tick() { }, at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], k = a < .46 ? 0 : a < .76 ? 1 : 2, G = GR[k], r = G[2], th = b * TAU, base = clock * .35, rot = [base, -base * 16 / 11 + .12, -base * 16 / 9 + .2][k], tooth = clamp(cos((th - rot) * G[3]) * 2.6 + .5), R1 = r * (.88 + .17 * tooth), z = d < .5 ? .07 : -.07; if (c < .50) return put(G[0] + cos(th) * R1, G[1] + sin(th) * R1, (d * 2 - 1) * .07, .55 + .45 * (d > .8), .95, G[4]); if (c < .64) return put(G[0] + cos(th) * r * .70, G[1] + sin(th) * r * .70, z, .5, .85, G[4]); if (c < .76) return put(G[0] + cos(th) * r * .24, G[1] + sin(th) * r * .24, z, .95, .9, G[4]); if (c < .92) { const sp = floor(b * 5) / 5 * TAU + rot, e = R[(i * 4 + 6) % (N * 4)], w = ((b * 5) % 1 < .5 ? -1 : 1) * r * .055, l = mix(.24, .70, e) * r; return put(G[0] + cos(sp) * l - sin(sp) * w, G[1] + sin(sp) * l + cos(sp) * w, z, .55, .85, G[4]) } const q = r * mix(.70, .90, R[(i * 4 + 6) % (N * 4)]); put(G[0] + cos(th) * q, G[1] + sin(th) * q, z, .18, .85, G[4]) } };

/* research: a lens over a page, and the words under it come up clear */
const lensp = [0, 0]; const magnify = { view: () => [(M.in ? M.x * .12 : 0), 0, .98 * slim(), 0], tick(dt) { const x = M.in ? clamp(M.x / slim(), -.6, .7) : sin(clock * .55) * .46, y = M.in ? clamp(M.y / slim(), -.55, .7) : .10 + cos(clock * .37) * .42, k = min(1, dt * 5); lensp[0] += (x - lensp[0]) * k; lensp[1] += (y - lensp[1]) * k }, at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], rr = .34, [lx, ly] = lensp; if (a < .10) { const th = b * TAU, r = rr + (c - .5) * .035; return put(lx + cos(th) * r, ly + sin(th) * r, .14, 1.0, 1, tint.research) } if (a < .15) { const t = b, w = (c - .5) * .07; return put(lx + (rr + .02 + t * .42) * .72 + w * .7, ly - (rr + .02 + t * .42) * .70 + w * .7, .14, .9, 1, tint.research) } const n = floor(b * 15), y0 = .84 - n * .12, len = 1.5 * [1, .92, .97, .6, 1, .88, .95, .99, .45, 1, .9, .96, .83, .98, .5][n], x0 = -.75 + c * len, word = floor((c * len) / .062 + n * 3), gap = (word * 7 + n) % 5 == 0; if (gap) return put(0, 0, 0, 0, 0); const dx = x0 - lx, dy = y0 - ly, ds = hypot(dx, dy), inl = ds < rr * .62, m = 1.55; if (inl) { const h = (d - .5) * .055; return put(lx + dx * m, ly + dy * m + h * m, .10, 1.05, 1.05, (word * 5 + n) % 11 == 0 ? tint.research : INK) } put(x0, y0 + (d - .5) * .030, 0, ds < rr ? 0 : .30, .8) } };

/* talks: a screen, a chart and a room that is listening */
const talk = { view: () => [(M.in ? M.x * .2 : sin(clock * .3) * .12), -.04, .98 * slim(), 0], tick() { }, at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3]; if (a < .14) { const e = edge4(b, .80, .48); return put(e[0], .40 + e[1], -.25, .95, .95) } if (a < .20) { return put((b * 2 - 1) * .80, .40 + (c * 2 - 1) * .48, -.26, .10, .8) } if (a < .42) { const k = floor(b * 6), t = (clock / 5) % 1.1, up = ease(clamp((t - k * .09) * 5)) * clamp((1.1 - t) * 12), H = [.24, .38, .33, .52, .60, .74][k] * up, x = -.60 + k * .235, w = .07, side = d < .45; return put(x + (side ? (c < .5 ? -w : w) : (c * 2 - 1) * w), .03 + (side ? R[(i * 4 + 6) % (N * 4)] : d < .7 ? 1 : R[(i * 4 + 6) % (N * 4)]) * H, -.24, side || d < .7 ? .95 : .30, .9, k == 5 ? tint.research : INK) } const n = i % 17, row = n < 8 ? 0 : 1, k = row ? n - 8 : n, x = row ? (k - 4) * .225 : (k - 3.5) * .215, y = -.42 - row * .30 + .012 * sin(clock * 1.3 + n * 2), z = .10 + row * .25, S = row ? 1.12 : 1, th = b * TAU; if (c < .45) { const u = d * 2 - 1, q = sqrt(1 - u * u); return put(x + cos(th) * q * .062 * S, y + sin(th) * q * .072 * S, z + u * .06, .14 + .6 * max(0, .75 * sin(th) * q - .25 * u), .9) } const w = .10 * S * sqrt(max(0, 1 - d ** 3)); put(x + cos(th) * w, y - .20 * S + d * .125 * S, z + sin(th) * w * .5, .10 + .45 * d * d, .85) } };

/* apps: the shop front */
const AWN = ['#e66147', '#f4f1ea'].map(hue), GLOW = hue('#ffd98a'); const shopf = { view: () => [(M.in ? M.x * .4 : sin(clock * .35) * .32), .10, slim(), .0], tick() { }, at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3]; if (a < .34) { const k = floor(b * 9), u = (k + c) / 9 * 1.9 - .95, t = d, lip = t > .82; if (lip) { const v = (c * 2 - 1), drop = sqrt(max(0, 1 - v * v)) * .10; return put(u, .30 - drop * R[(i * 4 + 6) % (N * 4)] + .012 * sin(clock * 1.6 + k), .42, .95, .95, AWN[k % 2]) } const q = t / .82; return put(u * mix(.90, 1, q), mix(.62, .30, q) + .006 * sin(clock * 1.6 + k), mix(.02, .42, q), .55 + .35 * (c < .08 || c > .92), .95, AWN[k % 2]) } if (a < .46) { const e = edge4(b, .86, .69); return put(e[0], -.13 + e[1], c < .6 ? 0 : -.35, c < .6 ? .85 : .25, .9) } if (a < .58) { const s = c < .62, e = s ? edge4(b, .33, .32) : edge4(b, .19, .42); return put((s ? -.40 : .46) + e[0], (s ? -.28 : -.40) + e[1], .01, .95, .95, s ? GLOW : INK) } if (a < .80) { const n = i % 12, x = -.61 + (n % 4) * .14, y = -.10 - floor(n / 4) * .185, on = .55 + .45 * sin(clock * 1.1 + n * 1.7), q = .048; const e = c < .5 ? edge4(b, q, q) : [(b * 2 - 1) * q, (d * 2 - 1) * q]; return put(x + e[0], y + e[1], .02, (c < .5 ? .95 : .55) * on, .95, APPC[n % 9]) } if (a < .84) { const th = b * TAU, r = .018 * sqrt(c); return put(.58 + cos(th) * r, -.42 + sin(th) * r, .03, 1, 1, GLOW) } if (a < .92) { const e = edge4(b, .52, .105); return put(e[0], .80 + e[1], .05, .9, .9, GLOW) } if (a < .97) { const k = floor(b * 5); return put(-.36 + k * .18 + (c - .5) * .11, .80 + (d - .5) * .10, .05, .8, .9, GLOW) } put((b * 2 - 1) * 1.15, -.83, (c - .5) * .9, .22, .8) } };

/* graph colouring: a small piece lifts out of the network and is solved on its own */
const GP = [], GE = []; for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (abs(q + r) <= 2) GP.push([(q + r / 2) * .46 + .05 * sin(q * 5 + r * 3), r * .40 + .05 * cos(q * 4 - r * 7), (((q - r) % 3) + 3) % 3, q, r]);
GP.forEach((a, i) => GP.forEach((b, j) => { if (j > i && max(abs(a[3] - b[3]), abs(a[4] - b[4]), abs(a[3] + a[4] - b[3] - b[4])) == 1) GE.push([i, j]) }));
const GC = [tint.research, tint.work, tint.about], GM = [[0, 0], [1, -1], [-1, 1], [-1, 0], [1, 0]], lifted = new Float32Array(GP.length);
const colour = { view: () => [(M.in ? M.x * .5 : sin(clock * .35) * .38), .34 + (M.in ? -M.y * .15 : 0), .92 * slim(), .04], start() { lifted.fill(0) },
  tick(dt) { const u = clock / 5, c = GM[floor(u) % 5], on = u % 1 < .78; GP.forEach((p, k) => { const inn = max(abs(p[3] - c[0]), abs(p[4] - c[1]), abs(p[3] + p[4] - c[0] - c[1])) <= 1; lifted[k] += ((on && inn ? 1 : 0) - lifted[k]) * min(1, dt * 3.2) }) },
  at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3];
    if (a < .58) { const k = i % GP.length, p = GP[k], l = lifted[k], th = b * TAU, u = c * 2 - 1, q = sqrt(1 - u * u), r = .062 + .022 * l; return put(p[0] + cos(th) * q * r, p[1] + sin(th) * q * r, l * .42 + u * r, (.34 + .72 * l) * (.55 + .45 * (u * .6 + .4)), .9 + .15 * l, GC[p[2]]) }
    const e = GE[i % GE.length], A = GP[e[0]], B = GP[e[1]], la = lifted[e[0]], lb = lifted[e[1]], t = .16 + b * .68, l = min(la, lb), cut = abs(la - lb); put(mix(A[0], B[0], t) + (c - .5) * .008, mix(A[1], B[1], t) + (d - .5) * .008, mix(la, lb, t) * .42, (.24 + .55 * l) * (1 - .75 * cut), .8) } };

/* whole slide: a tile scans the tissue and the worst area lights up */
const GL = Array.from({ length: 17 }, (_, k) => { const g = k * 2.39996, r = .70 * sqrt((k + .5) / 17); return [cos(g) * r * .98, sin(g) * r * 1.02, .108 + .024 * sin(k * 7), 3 + k % 3, k * 1.7] }), SICK = k => clamp(1.25 - hypot(GL[k][0] - .30, GL[k][1] + .25) / .31);
const scanAt = t => { const n = 6, u = (t * .42) % n, r = floor(u), v = u - r; return [(r % 2 ? 1 - v * 2 : v * 2 - 1) * .58, .56 - r * .225] };
const slide = { view: () => [(M.in ? M.x * .35 : sin(clock * .35) * .28), (M.in ? -M.y * .12 : .06), .98 * slim(), 0], tick() { },
  at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], sc = M.in ? [clamp(M.x, -.58, .58), clamp(M.y, -.58, .56)] : scanAt(clock), sx = sc[0], sy = sc[1];
    if (a < .10) { const e = edge4(b, .80, .94); return put(e[0], e[1], 0, .62, .9) }
    if (a < .16) { const e = edge4(b, .135, .135); return put(sx + e[0], sy + e[1], .05, 1.1, 1, tint.research) }
    const k = i % 17, g = GL[k], th = b * TAU, ring = c < .62, w = 1 + .13 * sin(th * g[3] + g[4]) + SICK(k) * .16 * sin(th * 5 + g[4] * 3), r = g[2] * w * (ring ? 1 + (d - .5) * .22 : sqrt(d) * .42), x = g[0] + cos(th) * r, y = g[1] + sin(th) * r, inn = abs(x - sx) < .135 && abs(y - sy) < .135 ? 1 : 0, ill = SICK(k);
    if (a > .90) { const m = b * TAU, q = .78 * sqrt(c); return put(cos(m) * q, sin(m) * q * 1.06, 0, .12, .75) }
    put(x, y, 0, (ring ? .46 : .22) + inn * .55 + ill * (.34 + .16 * sin(clock * 2)), .88 + .1 * inn, ill > .35 ? tint.apps : INK) } };

/* dental: a wisdom tooth leans until its root touches the nerve */
const TO2 = [[-.50, .30], [-.47, .52], [-.28, .58], [0, .50], [.28, .58], [.47, .52], [.50, .30], [.42, .06], [.38, -.50], [.26, -.60], [.17, -.50], [.07, -.08], [-.07, -.08], [-.17, -.50], [-.26, -.60], [-.38, -.50], [-.42, .06]];
const TT = [[-.98, .20, .05, .40], [-.57, .15, .02, .44], [-.13, .12, -.02, .47], [.34, .13, -.05, .48], [.86, .10, .62, .46]], canal = x => -.50 + .05 * sin(x * 2.2) + .30 * clamp((x - .15) / 1.1) ** 2;
const teeth = { view: () => [(M.in ? M.x * .35 : sin(clock * .35) * .25), (M.in ? -M.y * .12 : .04), .96 * slim(), .05], tick() { },
  at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], lean = .5 + .5 * sin(clock * .8);
    if (a < .20) { const x = b * 2.5 - 1.25, e = c < .5 ? .032 : -.032, run = exp(-(((x + 1.25 - (clock * .5 % 1) * 2.5) / .10) ** 2)); return put(x, canal(x) + e + (d - .5) * .010, 0, .60 + .6 * run, .9, tint.work) }
    if (a < .30) { const p = (clock * .6 + (i % 3) / 3) % 1, th = b * TAU, q = .03 + p * .16; return put(.66 + cos(th) * q, canal(.66) + .05 + sin(th) * q, .03, (1 - p) * (.25 + .85 * lean), .95, tint.apps) }
    const k = i % 5, t = TT[k], n = TO2.length, u = b * n, j = floor(u), v = u - j, A = TO2[j], B = TO2[(j + 1) % n], line = c < .66, f = line ? 1 : sqrt(d), w = k == 4, ang = w ? t[2] - .10 + lean * .10 : t[2], S = t[3] * .92;
    let lx = mix(A[0], B[0], v) * f, ly = mix(A[1], B[1], v); ly = line ? ly : mix(.12, ly, f); const px = lx * S, py = ly * S * 1.05; put(t[0] + px * cos(ang) + py * sin(ang) - (w ? .03 : 0), t[1] - px * sin(ang) + py * cos(ang) + (w ? .03 - .03 * lean : 0), line ? (d - .5) * .05 : (c - .83) * .3, line ? (w ? 1.0 : .62) : (w ? .22 : .12), .9, w && ly < -.1 ? [1, mix(.91, .45, lean), mix(.87, .36, lean)] : INK) } };

/* unequal air: eight columns of dust, and only the part above the line is dangerous */
const TB2 = [.50, .95, .38, 1.25, .62, .80, .44, 1.05];
const towers = { view: () => [(M.in ? M.x * .5 : sin(clock * .3) * .35), .20, .94 * slim(), .0], tick() { },
  at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3];
    if (a < .10) { const e = b * 4, k = floor(e), u = (e - k) * 2 - 1, X = 1.20, Z = .34, p = k == 0 ? [u * X, Z] : k == 1 ? [X, u * Z] : k == 2 ? [u * X, -Z] : [-X, u * Z]; return put(p[0], -.05, p[1], floor((u + 1) * 14) % 2 ? .75 : 0, .9, tint.work) }
    const k = i % 8, x = (k - 3.5) * .31, z = k % 2 ? .15 : -.15, H = TB2[k] * (1 + .16 * sin(clock * .7 + k * 1.9)) * (M.in ? 1 + .25 * near(x, M.y, .5) : 1), th = b * TAU + clock * .25, edge = a < .22, y01 = edge ? (c < .5 ? 0 : 1) : (c + clock * (.05 + .05 * d)) % 1, r = .092 * (edge ? 1 : sqrt(d)), y = -.78 + y01 * H, hot = y > -.05;
    put(x + cos(th) * r, y, z + sin(th) * r, edge ? .7 : hot ? .95 : .30 + .15 * y01, hot ? 1 : .85, hot ? tint.apps : INK) } };

/* ---- the phone front page: five pictures of its own, ---- */
/* q runs 0 to 1 while a picture builds itself, roll is how far it is from the middle of the screen, yw and pt are the angles it is seen from */
let q = 1, o = 0, yw = 0, pt = 0, roll = 0; const turnBy = () => 0, touch = () => M.in ? clamp(M.x, -1.2, 1.2) * .5 : 0;
const SLAB = [tint.work, INK, hue('#ffd98a'), INK, hue('#c98a2b')];
const stack = { view: () => [.70 + turnBy() + touch() + sin(clock * .3) * .12, .52, .90, .02], tick() { }, at(i) {
    const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], gap = .36 + (1 - ease(q)) * .30 - ease(o) * .22, S = .66;
    if (a < .13) { const k = i % 9, x = (k % 3 - 1) * .40, z = (floor(k / 3) - 1) * .40, t = (c + clock * (.10 + .05 * (k % 4))) % 1, run = exp(-((((t * 3) % 1 - .5) / .12) ** 2)); return put(x, (t - .5) * gap * 4, z, .10 + .95 * run, .9 + .3 * run, tint.work) }
    const k = i % 5, y = (k - 2) * gap + .012 * sin(clock * 1.1 + k), sp = (1 - ease(clamp(q * 1.6 - k * .14))) * (k % 2 ? 1.1 : -1.1), cs = cos(sp), sn = sin(sp); let x, z, l, e;
    if (b < .36) { e = edge4(c, S, S); x = e[0]; z = e[1]; l = .95 } else if (b < .42) { e = edge4(c, S, S); x = e[0]; z = e[1]; const yy = y - .05; return put(x * cs - z * sn, yy, x * sn + z * cs, .45, .85, SLAB[k]) }
    else if (k % 2 == 0) { const n = floor(c * 36), u = (n % 6 - 2.5) * .205, v = (floor(n / 6) - 2.5) * .205, on = .5 + .5 * sin(clock * 1.3 + n * 2.4 + k); e = edge4(d, .065, .065); x = u + e[0]; z = v + e[1]; l = .22 + .60 * on ** 3 }
    else { const n = floor(c * 9), v = (n - 4) * .135, len = .42 + .16 * sin(n * 5 + k), t = d * 2 - 1, f = (t * .5 + .5 - clock * .22 + n * .37) % 1, g = f < 0 ? f + 1 : f; x = t * len; z = v; l = .26 + .75 * exp(-(((g - .5) / .07) ** 2)) }
    put(x * cs - z * sn, y, x * sn + z * cs, l, .92, SLAB[k]) } };

const hill = (x, z) => .20 * (x * x + z * z) + .17 * sin(x * 3.1 + .6) * cos(z * 2.7 - .4) + .09 * sin(x * 5.2 - z * 3.3) - .22, ROUTE = [[-.98, -.92]]; { let [x, z] = ROUTE[0], vx = 0, vz = 0; for (let k = 0; k < 150; k++) { const e = .01, gx = (hill(x + e, z) - hill(x - e, z)) / (2 * e), gz = (hill(x, z + e) - hill(x, z - e)) / (2 * e); vx = vx * .88 - gx * .012; vz = vz * .88 - gz * .012; x += vx; z += vz; ROUTE.push([x, z]) } }
const hills = { view: () => [-.55 + turnBy() * 1.3 + touch() + clock * .06, .60, .93, .04], tick() { }, at(i) {
    const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], up = ease(q), run = (q < 1 ? q * .8 : .8 + .2 * min(1, o * 2)) * 150, back = clock * 10 % 210, head = q < .98 ? run : min(150, back);
    if (a < .06) { const p = ROUTE[floor(clamp(head, 0, 150))], th = b * TAU, u = c * 2 - 1, w = sqrt(1 - u * u), rr = .062; return put(p[0] + cos(th) * w * rr, hill(p[0], p[1]) * up + .07 + u * rr, p[1] + sin(th) * w * rr, .5 + .6 * (u * .5 + .5), 1.15, [1, .86, .55]) }
    if (a < .20) { const t = b * head, k = floor(t), p = ROUTE[min(k, 150)], n = ROUTE[min(k + 1, 150)], f = t - k, x = mix(p[0], n[0], f), z = mix(p[1], n[1], f); return put(x, hill(x, z) * up + .022, z, .35 + .75 * (t / max(1, head)) ** 2, 1, tint.work) }
    const L = 21, line = (floor(b * L) / (L - 1) * 2 - 1) * 1.12, t = (c * 2 - 1) * 1.12, x = d < .5 ? line : t, z = d < .5 ? t : line, h = hill(x, z), edge = 1 - clamp((max(abs(x), abs(z)) - .98) / .16) * .7, low = clamp(1 - (h + .34) / .55);
    put(x, h * up + (1 - up) * .5 * sin(x * 9 + z * 7 + i), z, (.24 + .62 * low) * edge, .88, [mix(.80, .40, low), mix(.82, .90, low), mix(.80, .58, low)]) } };

const CF = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], CQ = ['#ff7040', '#e0578a', '#f4f1ea', '#f2be4b', '#73bd79', '#70aeff'].map(hue), ST = []; for (let f = 0; f < 6; f++) for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const n = CF[f], ax = floor(f / 2), t1 = [0, 0, 0], t2 = [0, 0, 0]; t1[(ax + 1) % 3] = 1; t2[(ax + 2) % 3] = 1; const cu = [0, 1, 2].map(k => n[k] + t1[k] * u + t2[k] * v); ST.push({ n, t1, t2, cu, f, P: [0, 0, 0], N: [0, 0, 0], A: [0, 0, 0], B: [0, 0, 0] }) }
const MOVES = [[0, 1, 1], [1, 1, -1], [2, 1, 1], [0, -1, 1], [1, -1, 1], [2, -1, -1], [1, 0, 1], [0, 1, -1]], spin3 = (v, ax, an) => { const i = (ax + 1) % 3, j = (ax + 2) % 3, c = cos(an), s = sin(an), x = v[i], y = v[j]; v[i] = x * c - y * s; v[j] = x * s + y * c };
const cube = { view: () => [.62 + turnBy() * 1.9 + touch() * 1.5 + clock * .22, .50 + .10 * sin(clock * .4), .93, 0],
  tick() { const u = (clock / 11) % 1, play = q > .98 ? 3 * ease(clamp((u - .25) / .25)) * (1 - ease(clamp((u - .62) / .25))) : 0, amt = (1 - q) * MOVES.length + play + o * 3; for (const t of ST) { for (let k = 0; k < 3; k++) { t.P[k] = t.cu[k]; t.N[k] = t.n[k]; t.A[k] = t.t1[k]; t.B[k] = t.t2[k] } for (let m = 0; m < MOVES.length && m < amt; m++) { const [ax, side, dir] = MOVES[m]; if (Math.round(t.P[ax]) != side) continue; const an = ease(min(1, amt - m)) * dir * TAU / 4; for (const v of [t.P, t.N, t.A, t.B]) spin3(v, ax, an) } } },
  at(i) { const t = ST[i % 54], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], U = .36, e = b < .44 ? edge4(c, U, U) : [(c * 2 - 1) * U, (d * 2 - 1) * U], sz = .385, Nn = t.N, face = (Nn[2] * cos(yw) - Nn[0] * sin(yw)) * cos(pt) + Nn[1] * sin(pt), l = clamp(face * 1.5 + .10, .035, 1); put((t.P[0] + Nn[0] * .5 + t.A[0] * e[0] + t.B[0] * e[1]) * sz, (t.P[1] + Nn[1] * .5 + t.A[1] * e[0] + t.B[1] * e[1]) * sz, (t.P[2] + Nn[2] * .5 + t.A[2] * e[0] + t.B[2] * e[1]) * sz, l * (b < .44 ? 1.05 : .62), .95, CQ[t.f]) } };

const SN = 30, stairs = { view: () => [turnBy() * 2.2 + touch() + clock * .16, .34, .98, 0], tick() { }, at(i) {
    const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3], top = q < .98 ? q * SN : (clock * 4.5) % (SN + 9), H = k => -1.0 + k / (SN - 1) * 1.95;
    if (a < .07) { const r = .035, th = b * TAU; return put(cos(th) * r, -1.06 + c * 2.12, sin(th) * r, .42, .85) }
    if (a < .12) { const k = clamp(top, 0, SN - 1), f = k * .44, th = b * TAU, u = c * 2 - 1, w = sqrt(1 - u * u), r = .05; return put(cos(f) * .42 + cos(th) * w * r, H(k) + .10 + u * r, sin(f) * .42 + sin(th) * w * r, .9, 1.15, [1, .80, .42]) }
    const k = i % SN, lit = clamp(1 - abs(top - k) / 5) , on = k <= top ? 1 : 0, f = k * .44, half = .20, y = H(k); let r, g;
    if (b < .30) { r = .06 + c * .62; g = f + (d < .5 ? half : -half) } else if (b < .52) { r = .68; g = f + (c * 2 - 1) * half } else if (b < .66) { r = .68; g = f + half; const u = (c); return put(cos(g) * r, y + u * .26, sin(g) * r, (.16 + .30 * on) , .8, INK) } else { r = .06 + sqrt(c) * .62; g = f + (d * 2 - 1) * half; return put(cos(g) * r, y, sin(g) * r, .07 + .16 * on + .55 * lit, .85, lit > .3 ? [1, .86, .58] : INK) }
    put(cos(g) * r, y, sin(g) * r, .22 + .45 * on + .45 * lit, .92, lit > .35 ? [1, .88, .64] : INK) } };

const PV = { n: [.62, .02, 0], l: [-.50, .13, .46], r: [-.50, .13, -.46], k: [-.50, -.20, 0], t: [-.44, .07, 0] }, PTRI = [[PV.n, PV.l, PV.t, 1], [PV.n, PV.r, PV.t, .8], [PV.n, PV.t, PV.k, .5]], PE = [[PV.n, PV.l], [PV.n, PV.r], [PV.l, PV.t], [PV.r, PV.t], [PV.n, PV.t], [PV.n, PV.k], [PV.k, PV.t]];
const fly = (t, O) => { const u = t * TAU; O[0] = .84 * sin(u); O[1] = .34 * sin(u * 2 + .5); O[2] = .58 * cos(u); return O }, FA = [0, 0, 0], FB = [0, 0, 0], FX = [1, 0, 0], FY = [0, 1, 0], FZ = [0, 0, 1];
const plane = { view: () => [.15 + turnBy() * .8 + touch() * .6, .26, .98, .02], t: 0,
  tick(dt) { this.t = clock * .075 - (1 - q) * .55 + o * .4; fly(this.t, FA); fly(this.t + .012, FB); let l = 0; for (let k = 0; k < 3; k++) { FX[k] = FB[k] - FA[k]; l += FX[k] ** 2 } l = sqrt(l); for (let k = 0; k < 3; k++) FX[k] /= l; const bank = .55 * sin(this.t * TAU * 2), h = hypot(FX[0], FX[2]); FZ[0] = -FX[2] / h; FZ[1] = 0; FZ[2] = FX[0] / h; for (let k = 0; k < 3; k++) { const a = (k + 1) % 3, b = (k + 2) % 3; FY[k] = FZ[a] * FX[b] - FZ[b] * FX[a] } const cb = cos(bank), sb = sin(bank); for (let k = 0; k < 3; k++) { const y = FY[k], z = FZ[k]; FY[k] = y * cb + z * sb; FZ[k] = z * cb - y * sb } },
  at(i) { const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3];
    if (a < .36) { const t = b * b * .86, O = fly(this.t - .035 - t, HA), on = floor(b * b * 74) % 2; return put(O[0] + (c - .5) * .010, O[1] + (d - .5) * .010, O[2], on ? (1 - t / .86) ** 1.4 * .95 : 0, .95, tint.about) }
    let x, y, z, l; if (a < .68) { const E = PE[i % 7], f = b; x = mix(E[0][0], E[1][0], f); y = mix(E[0][1], E[1][1], f); z = mix(E[0][2], E[1][2], f); l = 1.05 } else { const T = PTRI[i % 3]; let u = b, v = c; if (u + v > 1) { u = 1 - u; v = 1 - v } x = T[0][0] + u * (T[1][0] - T[0][0]) + v * (T[2][0] - T[0][0]); y = T[0][1] + u * (T[1][1] - T[0][1]) + v * (T[2][1] - T[0][1]); z = T[0][2] + u * (T[1][2] - T[0][2]) + v * (T[2][2] - T[0][2]); l = .42 * T[3] }
    const S = .74; put(FA[0] + (FX[0] * x + FY[0] * y + FZ[0] * z) * S, FA[1] + (FX[1] * x + FY[1] * y + FZ[1] * z) * S, FA[2] + (FX[2] * x + FY[2] * y + FZ[2] * z) * S, l, .95) } };

/* quiet states for pages that are for reading */
const dust = { view: () => [clock * .03, .1, 1, 0], tick() { note = '' }, at(i) { const a = R[i * 4] * TAU, y = R[i * 4 + 1] * 2.6 - 1.3, r = .15 + 1.5 * R[i * 4 + 2]; let x = cos(a) * r, z = sin(a) * r; const f = near(x, y, .5); put(x + (x - M.x) * f * .7, y + (y - M.y) * f * .7 + sin(clock * .3 + a) * .02, z, .06 + .34 * R[i * 4 + 3] ** 5, .9) } };
export const scenes = { teeth, towers, colour, slide, blocks, budget, gears, magnify, talk, shopf, badge, frames, cng, spike, capsule, form, years, cap, pho, ttt, hea, vie, con, liv, sur, hub, tangle, oshud: say(['\u0994\u09B7\u09A7', 'oshud', 'medicine'], ['Bangla', 'Banglish', 'English']), hand, pitch, vote, grid, man, blood, bridge, dust };

/* ---------- the engine ---------- */
const VS_ = 'attribute vec3 a;attribute vec3 c;attribute float s;uniform vec4 v;uniform float z;varying vec3 k;void main(){float w=1./(1.-a.z*.30);gl_Position=vec4(v.xy+a.xy*v.zw*w,0.,1.);gl_PointSize=max(1.,s*z*w);k=c;}', FS_ = 'precision mediump float;varying vec3 k;void main(){vec2 q=gl_PointCoord-.5;float d=dot(q,q);if(d>.25)discard;gl_FragColor=vec4(k*smoothstep(.25,.10,d),1.);}';
export const stats = { n: 0 };
const FF = false;                // test only: skip to the settled picture
let fresh = 0, step = 1, ffn = 0, clock = 0, cur = dust, name = 'dust', t0 = -9, place = [.66, .5, .4], want = [.66, .5, .4]; const LAST = 1.5;
const pos = new Float32Array(N * 7), from = new Float32Array(N * 7), V = [0, 0, 1, 0];
// the 3D body is most of the download, so it is fetched only when its page is opened
let bodyJob = null; export const warm = () => bodyJob ||= fetch('body.bin').then(r => { if (!r.ok) throw Error('body'); return r.arrayBuffer() }).then(b => { const f = FULL * 6; body = { m: new Int16Array(b, 0, FULL * 3), b: new Int16Array(b, f, FULL * 3), mn: new Int8Array(b, f * 2, FULL * 3), bn: new Int8Array(b, f * 2 + FULL * 3, FULL * 3), u: new Uint8Array(b, f * 2 + FULL * 6, FULL) } }).catch(() => { bodyJob = null });
export async function show(k, where) {
  if (where) want = where; if (name == 'dust') place = want.slice(); if (k == name) return; name = k; let s = scenes[k] || dust; if (k == 'man' && !body) { await warm(); if (name != k) return; if (!body) s = dust }
  from.set(pos); cur = s; s.start && s.start(); t0 = performance.now() / 1000; fresh = 1;
}
export const load = async () => { if (document.fonts) await Promise.race([Promise.all(['300', '400', '600'].map(w => document.fonts.load(w + ' 40px DINish'))), new Promise(r => setTimeout(r, 1500))]).catch(() => 0); data ||= await fetch('data.json').then(r => r.json()) };
export const wide = { on: true };
export async function boot(cv, onNote, onDoors) {
  if (document.fonts) await Promise.race([Promise.all(['300', '400', '600'].map(w => document.fonts.load(w + ' 40px DINish'))), new Promise(r => setTimeout(r, 1500))]).catch(() => 0);
  data ||= await fetch('data.json').then(r => r.json());
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return false;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, VS_));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS_));
  gl.linkProgram(p); gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.clearColor(.047, .047, .043, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pos.byteLength, gl.DYNAMIC_DRAW);
  for (const [n, k, o] of [['a', 3, 0], ['c', 3, 12], ['s', 1, 24]]) { const l = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 28, o) }
  const uv = gl.getUniformLocation(p, 'v'), uz = gl.getUniformLocation(p, 'z'); let W = 1, H = 1, dpr = 1, slow = 0;
  const size = () => { dpr = min(slow > 40 ? 1 : 2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height) }; size(); addEventListener('resize', size);
  const track = e => { const s = place[2] * H; M.x = (e.clientX - place[0] * W) / s; M.y = (place[1] * H - e.clientY) / s; M.in = hypot(M.x, M.y) < 1.75; M.t = clock };
  addEventListener('pointermove', track, { passive: true }); addEventListener('pointerdown', e => { track(e); M.down = M.in && !e.target.closest('a,button') }); const up = e => { M.down = false; if (e.pointerType != 'mouse') M.in = false }; addEventListener('pointerup', up); addEventListener('pointercancel', up); document.addEventListener('pointerleave', () => M.in = false);
  let last = 0, said = '';
  const frame = ms => {
    requestAnimationFrame(frame); if (!wide.on || document.hidden || ms - last < 11) return;          // 120 Hz screens gain nothing but heat
    const gap = (ms - last) / 1000 || .016, dt = min(.05, gap); last = ms; clock += dt; if (M.in && clock - M.t > 7 && !M.down) M.in = false;
    for (let k = 0; k < 3; k++) place[k] += (want[k] - place[k]) * (calm || (false) ? 1 : min(1, dt * 3.2)); if (FF && name != 'dust' && ffn++ < 6) { place = want.slice(); for (let q = 0; q < 16; q++) { clock += .05; cur.tick(.05) } } cur.tick(dt); const v = cur.view(); if (FF) V.splice(0, 4, ...v); for (let k = 0; k < 4; k++) V[k] = fresh && k == 0 ? v[0] : V[k] + (v[k] - V[k]) * min(1, dt * 6); fresh = 0; if (cur == man) V[0] = v[0];
    const ca = cos(V[0]), sa = sin(V[0]), cb = cos(V[1]), sb = sin(V[1]), sc = V[2], oy = V[3], T = calm || FF ? 9 : ms / 1000 - t0;
    for (let i = 0, o = 0; i < N; i += step, o = i * 7) {
      cur.at(i); let x = out[0], y = out[1], z = out[2]; const x1 = x * ca + z * sa, z1 = z * ca - x * sa, y1 = y * cb - z1 * sb, z2 = y * sb + z1 * cb; x = x1 * sc; y = y1 * sc + oy; z = z2 * sc;
      const e = clamp((T - R[i * 4 + 3] * .75) / LAST);
      if (e < 1) { const k = ease(e), arc = sin(k * Math.PI), an = R[i * 4] * TAU + clock * .4; pos[o] = mix(from[o], x, k) + cos(an) * arc * .17; pos[o + 1] = mix(from[o + 1], y, k) + sin(an) * arc * .17; pos[o + 2] = mix(from[o + 2], z, k) + arc * (R[i * 4 + 1] - .5) * .8; for (let q = 3; q < 7; q++) pos[o + q] = mix(from[o + q], out[q], k) }
      else { pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; pos[o + 3] = out[3]; pos[o + 4] = out[4]; pos[o + 5] = out[5]; pos[o + 6] = out[6] }
      if (name == 'hub') { const w = 1 / (1 - pos[o + 2] * .30), k = clear(pos[o] * w, pos[o + 1] * w); if (k < 1) { pos[o + 3] *= k; pos[o + 4] *= k; pos[o + 5] *= k } }
    }
    const s = place[2]; gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos); gl.uniform4f(uv, place[0] * 2 - 1, 1 - place[1] * 2, s * 2 * H / W, s * 2); gl.uniform1f(uz, max(1.5, s * H * .0059 * sqrt(sqrt(FULL / N))) * dpr); gl.drawArrays(gl.POINTS, 0, N); stats.n++;
    if (name == 'hub') { const pts = []; for (let i = 0; i < 5; i++) { hx(i, HA); const x1 = HA[0] * ca + HA[2] * sa, z1 = HA[2] * ca - HA[0] * sa, y1 = HA[1] * cb - z1 * sb, z2 = HA[1] * sb + z1 * cb, w = 1 / (1 - z2 * .30); pts.push([place[0] * W + x1 * w * s * H, place[1] * H - y1 * w * s * H]); if (labels[i]) { const u = s * H, [x0, lw, lh] = labels[i], m = 10 / u, X = x1 * w, Y = y1 * w; LBOX[i][0] = X + x0 / u - m; LBOX[i][1] = X + (x0 + lw) / u + m; LBOX[i][2] = Y - lh / 2 / u - m; LBOX[i][3] = Y + lh / 2 / u + m } } onDoors(pts, hub.near) }
    if (note != said) { said = note; onNote(note) } if (gap < .025) slow = max(0, slow - .25); else if (gap > .034 && gap < .16 && clock > 3) { slow++; if (slow >= 41 && step == 1) { size(); step = 2; for (let i = 1; i < N; i += 2) pos[i * 7 + 6] = 0, pos.fill(9, i * 7, i * 7 + 2) } }
  }; requestAnimationFrame(frame); return true;
}
/* ---- phones ---- */
/* The laptop looks at the graph from outside. The phone dives into it: touch a dot and you fall through it to its page.
   Scrolling is the quiet part. Only the words move. Pictures hold still, dissolve where they stand, and the next one settles in by
   itself, so wherever the finger stops there is one whole picture and nothing in motion but its own breathing. */
const DEEP = 13000, HOMEK = { stack, hills, cube, stairs, plane };
export const world = { words: [], tilt: [0, 0], cut: null, now: 0 };
export function fall(host, onDoors) {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null; cv.className = 'pic'; host.prepend(cv);
  let P = null, uv, uz, W = 0, HC = 0, D = 2; const set = () => { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o }; const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS_)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS_)); gl.linkProgram(p); gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.clearColor(.047, .047, .043, 1); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, DEEP * 28, gl.DYNAMIC_DRAW);
    for (const [n, k, o] of [['a', 3, 0], ['c', 3, 12], ['s', 1, 24]]) { const l = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 28, o) } uv = gl.getUniformLocation(p, 'v'); uz = gl.getUniformLocation(p, 'z'); P = p; W = 0 };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); P = null }); cv.addEventListener('webglcontextrestored', () => set());
  const buf = new Float32Array(DEEP * 7); let list = [], on = false, last = 0, base = 0, count = (navigator.hardwareConcurrency || 8) <= 4 ? 8000 : DEEP, slow = 0, fresh = true, tx = 0, ty = 0, near0 = [], lastTop = 0, speed = 0, pinned = null, reach = 0; const veil = new Float32Array(DEEP).fill(1);
  const fit = () => { const w = innerWidth, doc = host.offsetHeight, pin = list[0] && list[0].k == 'hub', h = pin ? innerHeight : Math.round(min(innerHeight * 2.1, doc)); if (w == W && h == HC && pin == pinned) return; pinned = pin; cv.style.position = pin ? 'fixed' : 'absolute'; if (pin) cv.style.transform = 'none'; fresh = true; W = w; HC = h; D = min(2, devicePixelRatio || 1); cv.width = W * D; cv.height = HC * D; cv.style.height = HC + 'px'; gl.viewport(0, 0, cv.width, cv.height) };
  const M9 = 9, cutNow = t => { const c = world.cut; if (!c) return [1, 1, 0]; const u = t - c.t; if (c.out) { const k = clamp(u / .40); return [c.dir > 0 ? 1 + 8 * k ** 2.4 : 1 / (1 + 5 * k * k), 1 - k * k, k] } const k = clamp(u / .95), e = 1 - (1 - k) ** 3; if (k >= 1) world.cut = null; return [c.dir > 0 ? mix(.16, 1, e) : mix(3.4, 1, e), clamp(k * 1.7), 0] };
  const loop = ms => {
    if (!on) return; requestAnimationFrame(loop); if (!P || document.hidden || ms - last < 11 || !list.length) return; const gap = (ms - last) / 1000, dt = min(.05, gap || .016); last = ms; clock += dt; fit();
    const H = innerHeight, top = max(0, scrollY), mid = top + H * .5, doc = host.offsetHeight; if (pinned) base = top; else if (top < base + H * .12 && base > 0 || top + H > base + HC - H * .12 && base + HC < doc || fresh || base + HC > doc) { base = clamp(top - (HC - H) * .5, 0, max(0, doc - HC)); cv.style.transform = `translate3d(0,${base}px,0)` } fresh = false;
    tx += (world.tilt[0] - tx) * min(1, dt * 4); ty += (world.tilt[1] - ty) * min(1, dt * 4); const soft = calm || FF;
    // which picture belongs here. It changes at one place, and only once the page has slowed down
    speed = mix(speed, abs(top - lastTop) / dt / H, .25); lastTop = top; let a = 0; while (a < list.length - 1 && mid >= mix(list[a].c, list[a + 1].c, list[a].k == 'hub' ? .36 : .52)) a++;
    const A = list[a], calmNow = speed < 1.5, _ = reach = pinned ? min(70, speed * H * .04) : 0, here = s => home1 ? s == A : (() => { const y = s.c - top; return y > H * .02 && y < H * .93 })(), home1 = list[0].k == 'hub'; let others = 0; for (const s of list) { s.show ??= 0; if (s != A) others = max(others, s.show) }
    const act = []; for (const s of list) { const on = here(s), go = on && calmNow && (!home1 || others < .12 || s.show > .12); s.show = soft ? +on : clamp(s.show + (go ? dt / (world.cut && !world.cut.out ? .45 : 1.15) : on ? 0 : -dt / .55)); if (s.show > 0 || on) act.push(s); else s.age = -1 }
    const [zoom, glow, diving] = cutNow(ms / 1000), home = A.k == 'hub' || !!HOMEK[A.k]; near0 = world.words.filter(g => g.b > top - 60 && g.t < top + H + 60); chart(top, H);
    const dustN = Math.round(count * .11); let wr = 0;
    const pair = act.slice(0, 2); for (let k = 0; k < pair.length; k++) { const s = pair[k], e = 0, c = scenes[s.k] == man && !body ? dust : scenes[s.k] || HOMEK[s.k] || dust, hubby = s.k == 'hub', flat = hubby || c == years || c == badge;
      if (s.age < 0) { s.age = 0; s.ang = null; c.start && c.start() } s.age += dt;
      q = soft ? 1 : clamp(s.age / 2.2); o = 0; roll = 0; M.in = false; M.x = M.y = 9; place = [.5, .5, s.r / H]; c.tick(dt); const w = c.view(); if (!s.ang || c == man) s.ang = w; else for (let n = 0; n < 4; n++) s.ang[n] += (w[n] - s.ang[n]) * min(1, dt * 6);
      if (!s.held) { s.sv *= exp(-dt * 1.6); s.spin += s.sv * dt; const back = Math.round(s.spin / TAU) * TAU; s.spin += (back - s.spin) * min(1, dt * 1.1) * (1 - min(1, abs(s.sv) * .6)) }
      const a0 = s.ang[0] + s.spin + tx * .5 , a1 = s.ang[1] + ty * .35, ca = cos(a0), sa = sin(a0), cb = cos(a1), sb = sin(a1), sc = s.ang[2], oy = s.ang[3];
      const gone = 0, size = s.r * zoom, form = soft ? 1 : s.show, dim = glow, cx = W * .5 + tx * 14, cy = (home1 ? top + H * s.at : s.c) + ty * 10, gain = (hubby ? 2.1 : home ? 1.7 : 1.5) * dim, psz = clamp(size * .0088, 1.3, 7) * D * (count < 7000 ? 1.25 : 1); yw = a0; pt = a1;
      const nx = world.cut && world.cut.node >= 0 && hubby && world.cut.dir > 0 && world.cut.out ? world.cut.node : -1; let fx = 0, fy = 0; if (nx >= 0) { hx(nx, HA); fx = HA[0] * diving; fy = HA[1] * diving }
      for (let i = k & 1; i < count - dustN; i += 2) { const j = wr++ * 7, v = (i >> 1) % N; c.at(v); let x = out[0], y = out[1], z = out[2]; const r1 = R[i * 4 + 1], r3 = R[i * 4 + 3];
        const x1 = x * ca + z * sa, z1 = z * ca - x * sa; x = x1 * sc; z = (y * sb + z1 * cb) * sc; y = (y * cb - z1 * sb) * sc + oy; let g = gain;
        if (form < 1) { const m = ease(clamp(form * 1.9 - r3 * .9)), n = R[i * 4] * TAU, t = (1 - m) * (.05 + .09 * r1); if (m <= 0) { buf[j + 6] = 0; buf[j] = -99; buf[j + 3] = buf[j + 4] = buf[j + 5] = 0; continue } g *= m; x += cos(n) * t; y += sin(n) * t; z += sin(n * 2) * t }
        let pw = 1 / max(.22, 1 - z * .34); x = (x - fx) * pw; y = (y - fy) * pw; if (hubby && zoom == 1) g *= clear(x, y); put2(j, i, cx + x * size, cy - y * size, g, psz * (1 + (pw - 1) * 1.3), top, H) }
      if (hubby) { const pts = []; for (let i = 0; i < 5; i++) { hx(i, HA); const x1 = HA[0] * ca + HA[2] * sa, z1 = HA[2] * ca - HA[0] * sa, y1 = HA[1] * cb - z1 * sb, z2 = HA[1] * sb + z1 * cb, w1 = 1 / (1 - z2 * .34), Q = (x1 - fx) * w1, V = (y1 - fy) * w1; pts.push([cx + Q * size, cy - V * size]); if (labels[i]) { const [x0, lw, lh] = labels[i], r = size, m = 10 / r; LBOX[i][0] = Q + x0 / r - m; LBOX[i][1] = Q + (x0 + lw) / r + m; LBOX[i][2] = V - lh / 2 / r - m; LBOX[i][3] = V + lh / 2 / r + m } } onDoors(pts, clamp(1 - top / (H * .10)) * (zoom == 1 ? 1 : glow * glow * glow)) } }
    // a few still stars behind everything; they only rush past during a dive
    for (let i = 0; i < dustN; i++) { const r0 = R[i * 4], r1 = R[i * 4 + 1], r2 = R[i * 4 + 2], r3 = R[i * 4 + 3], w1 = mix(1, zoom, .25 + .5 * r2), tw = .7 + .3 * sin(clock * (.3 + r2) + i); out[3] = out[4] = out[5] = .9; out[6] = 1; let Y = (r1 * 1.3 - top / H * (.015 + .05 * r2)) % 1.3; if (Y < 0) Y += 1.3; put2(wr++ * 7, i + 7, W * .5 + (r0 - .5) * W * 1.1 * w1 + tx * 22 * r2, top + H * .5 + (Y - .65) * H * w1 + ty * 18 * r2, (.06 + .44 * r3 ** 5) * tw * glow, (1 + r3 * 1.1) * D, top, H) }
    gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf); gl.uniform4f(uv, -1, 1, 2 / W, -2 / HC); gl.uniform1f(uz, 1); gl.drawArrays(gl.POINTS, 0, wr); stats.n++;
    if (stats.n > 60 && gap > .036 && gap < .2) { if (++slow > 24 && count > 7600) { count = max(7600, Math.round(count * .8)); slow = 0 } } else slow = max(0, slow - .25)
  };
  // writes one dot. Words are never covered: dots go out as a line of text comes near and come back slowly once it has passed
  const CELL = 5; let map = new Float32Array(1), cols = 1, rows = 1, map0 = 0; const chart = (top, H) => {
    cols = Math.ceil(W / CELL) + 1; rows = Math.ceil((H + 60) / CELL) + 1; map0 = top - 30; if (map.length != cols * rows) map = new Float32Array(cols * rows); map.fill(1);
    for (const G of near0) for (const l of G.l) { const a = max(0, floor((l[1] - reach - 32 - map0) / CELL)), b = min(rows - 1, Math.ceil((l[3] + reach + 32 - map0) / CELL)), c0 = max(0, floor((l[0] - 32) / CELL)), c1 = min(cols - 1, Math.ceil((l[2] + 32) / CELL));
      for (let v = a; v <= b; v++) { const y = map0 + v * CELL, dy = max(l[1] - reach - y, y - l[3] - reach, 0); for (let u = c0; u <= c1; u++) { const x = u * CELL, dx = max(l[0] - x, x - l[2], 0), k = clamp((sqrt(dx * dx + dy * dy) - 9) / 20), n = v * cols + u; if (k < map[n]) map[n] = k } } } };
  const put2 = (j, i, x, y, g, size, top, H) => {
    if (g < .012 || y < top - 20 || y > top + H + 20 || x < -12 || x > W + 12) { buf[j] = -99; buf[j + 6] = 0; buf[j + 3] = buf[j + 4] = buf[j + 5] = 0; veil[i] = 1; return }
    const u = Math.round(x / CELL), v = Math.round((y - map0) / CELL), clearing = u < 0 || v < 0 || u >= cols || v >= rows ? 1 : map[v * cols + u];
    veil[i] = clearing < veil[i] ? clearing : veil[i] + (clearing - veil[i]) * .07; g *= veil[i] * veil[i];
    buf[j] = x; buf[j + 1] = y - base; buf[j + 2] = 0; buf[j + 3] = out[3] * g; buf[j + 4] = out[4] * g; buf[j + 5] = out[5] * g; buf[j + 6] = out[6] * size };
  set(); return { run(slots) { if (slots != list) { list = slots; for (const s of list) { s.age = -1; s.ang = null; s.spin = s.sv = s.show = 0 } lastTop = scrollY; speed = 0; fresh = true } if (!on) { on = true; last = performance.now(); requestAnimationFrame(loop) } }, stop() { on = false }, get count() { return count } }
}

export const debug = { M, N, get step() { return step } };
