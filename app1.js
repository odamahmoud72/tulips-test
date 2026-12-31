
var LILYART = (function () {

// Pink lilies, baby's breath and kraft paper, drawn bead by bead in canvas 2D.
// Everything is a pure function of time, so any moment can be rendered exactly.

const ART_W = 1;
const ART_H = 1.12;
const BEAD = 0.0078;
const GROW_BASE = 5.4; // the original draw, in "design" seconds
const TIME_SCALE = 4.05; // stretch it out: the bouquet takes about 22 seconds
const GROW_END = GROW_BASE * TIME_SCALE;
const BEAD_POP = 0.52; // seconds for one bead to bloom once its turn comes
const PETAL_START = 9;

const TAU = Math.PI * 2;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
const css = (c) =>
  `rgb(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))})`;

// ------------------------------------------------------------------- palette

const PINK_DEEP = [186, 56, 106];
const PINK_MID = [226, 106, 150];
const PINK_LIGHT = [243, 160, 190];
const EDGE_CREAM = [252, 238, 238];
const THROAT_GREEN = [216, 232, 190];
const THROAT_WHITE = [246, 250, 238];
const ANTHER = [222, 96, 40];
const ANTHER_LIGHT = [246, 154, 70];
const FILAMENT = [212, 228, 186];
const KRAFT_DARK = [52, 36, 24];
const KRAFT_MID = [140, 102, 68];
const KRAFT_LIGHT = [206, 170, 126];
const LEAF_DARK = [30, 60, 36];
const LEAF_MID = [72, 122, 66];
const LEAF_LIGHT = [148, 188, 118];
const BB_WHITE = [251, 251, 245];
const BB_SHADE = [206, 210, 194];
const BB_STEM = [98, 136, 92];

let KIND = 'lily';
let GID = 0;
function push(out, x, y, col, delay, sz) {
  out.push({
    x,
    y,
    c: css(col),
    hot: css(mix(col, [255, 246, 250], 0.45)),
    cn: col,
    kind: KIND,
    gid: GID,
    delay,
    sz: sz === undefined ? 1 : sz,
  });
}

const BLUE_DEEP = [18, 48, 118];
const BLUE_MID = [42, 98, 205];
const BLUE_LIGHT = [124, 176, 246];
const BLUE_PALE = [212, 234, 255];

const MAUVE_C = [148, 112, 138];
function wiltCss(b, wt) {
  const k = Math.round(wt * 20) / 20;
  if (b._k === k) return b._wc;
  const base = b.kind === 'wrap' ? k * 0.34 : b.kind === 'leaf' ? k * 0.62 : b.kind === 'ribbon' ? k * 0.5 : k * 0.8;
  const lum = (b.cn[0] * 0.3 + b.cn[1] * 0.59 + b.cn[2] * 0.11) / 255;
  const amt = base * (1.25 - lum * 0.5);
  b._k = k;
  b._wc = css(mix(b.cn, MAUVE_C, clamp(amt, 0, 1)));
  return b._wc;
}

// ---------------------------------------------------------------- the wrap

const CX = 0.5;
const RIM = 0.5;
const TIP = 0.96;
const HALF_TOP = 0.33;

function wrapRimY(x) {
  const q = clamp((x - CX) / HALF_TOP, -1, 1);
  return 0.5 + 0.075 * (1 - q * q) + 0.006 * Math.sin(q * 9);
}

function wrapHalf(t) {
  return HALF_TOP * Math.pow(1 - t, 0.9) + 0.004;
}

function wrap(out, rnd, delay0, delaySpan) {
  KIND = 'wrap'; GID = 0;
  for (let x = CX - HALF_TOP - 0.01; x <= CX + HALF_TOP + 0.01; x += BEAD) {
    const top = wrapRimY(x);
    for (let y = top; y <= TIP; y += BEAD) {
      const t = (y - RIM) / (TIP - RIM);
      if (t < 0) continue;
      if (Math.abs(x - CX) > wrapHalf(t)) continue;
      const q = (x - CX) / HALF_TOP;
      const pleat = Math.pow(Math.abs(Math.sin(q * 11 + 0.35)), 0.55);
      const grain = 0.5 + (rnd() - 0.5) * 0.5;
      const rim = 1 - smooth(0, 0.03, y - top);
      let b = 0.1 + 0.5 * pleat + 0.16 * grain + 0.4 * rim;
      b *= 0.66 + 0.34 * (1 - t);
      const col = mix(KRAFT_DARK, KRAFT_MID, clamp(b * 1.5, 0, 1));
      const col2 = mix(col, KRAFT_LIGHT, smooth(0.55, 1, b) * 0.9);
      push(out, x, y, col2, delay0 + delaySpan * (t * 0.78 + 0.22 * rnd()));
    }
  }
}

// ---------------------------------------------------------------- the leaves

function leaf(out, rnd, x, y, ang, len, width, delay0, delaySpan, dim) {
  KIND = 'leaf'; GID = 1;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const rows = Math.max(6, Math.round(len / (BEAD * 0.85)));
  for (let r = 0; r <= rows; r++) {
    const s = r / rows;
    const prof = Math.sin(Math.PI * Math.pow(s, 0.62));
    const hw = width * prof;
    const nlat = Math.max(0, Math.round(hw / BEAD));
    for (let li = -nlat; li <= nlat; li++) {
      const u = nlat === 0 ? 0 : li / nlat;
      const px = x + ca * len * s - sa * u * hw;
      const py = y + sa * len * s + ca * u * hw;
      const au = Math.abs(u);
      let col = mix(LEAF_DARK, LEAF_MID, 0.35 + 0.65 * smooth(0.0, 0.75, s));
      col = mix(col, LEAF_LIGHT, Math.pow(au, 1.6) * 0.75);
      col = mix(col, LEAF_DARK, smooth(0.8, 1.0, s) * 0.45);
      col = mix(col, LEAF_LIGHT, (1 - au) * 0.18 * smooth(0.15, 0.7, s));
      const k = (0.9 + 0.2 * rnd()) * dim;
      push(out, px, py, [col[0] * k, col[1] * k, col[2] * k], delay0 + delaySpan * (0.2 * rnd() + 0.8 * s));
    }
  }
}

// ------------------------------------------------------------- lily petals

function lilyPetal(cells, rnd, cx, cy, ang, R, halfW, delay0, delaySpan, dim) {
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const rows = Math.max(6, Math.round(R / (BEAD * 0.8)));
  for (let r = 1; r <= rows; r++) {
    const s = r / rows;
    const prof = Math.pow(Math.sin(Math.PI * Math.pow(s, 0.72)), 0.55);
    const hw = halfW * prof;
    const rad = R * s;
    const nlat = Math.max(0, Math.round(hw / BEAD));
    for (let li = -nlat; li <= nlat; li++) {
      const u = nlat === 0 ? 0 : li / nlat;
      const au = Math.abs(u);
      const px = cx + ca * rad - sa * u * hw;
      const py = cy + sa * rad + ca * u * hw;

      const edge = smooth(0.88, 1.0, au);
      const tip = smooth(0.68, 1.0, s);
      const throat = smooth(0.42, 0.02, s);

      let col = mix(PINK_MID, PINK_DEEP, tip * 0.8);
      col = mix(col, PINK_LIGHT, (1 - tip) * 0.3);
      col = mix(col, EDGE_CREAM, edge * 0.9);
      col = mix(col, THROAT_GREEN, throat * 0.55);
      col = mix(col, THROAT_WHITE, smooth(0.16, 0.0, s) * 0.85);
      col = mix(col, PINK_DEEP, Math.pow(1 - au, 2) * 0.16 * smooth(0.12, 0.62, s));
      col = mix(col, PINK_DEEP, smooth(0.94, 1.0, s) * 0.45);
      const k = (0.965 + 0.07 * rnd()) * dim;
      col = [col[0] * k, col[1] * k, col[2] * k];

      const gx = Math.round(px / BEAD);
      const gy = Math.round(py / BEAD);
      const key = gx * 16384 + gy;
      const prev = cells.get(key);
      if (prev) {
        prev.col = col;
        prev.n++;
      } else {
        cells.set(key, { x: gx * BEAD, y: gy * BEAD, col, s, n: 1, delay: delay0 + delaySpan * (0.22 * rnd() + 0.78 * s) });
      }
    }
  }
}

function stamens(out, rnd, cx, cy, R, dim, delay0, delaySpan) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.36 + (rnd() - 0.5) * 0.12;
    const len = R * (0.55 + 0.16 * rnd());
    const bend = 0.3 + 0.2 * rnd();
    const steps = Math.max(4, Math.round(len / (BEAD * 0.55)));
    let tx = cx;
    let ty = cy;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const aa = a + bend * u * u;
      tx = cx + Math.cos(aa) * len * u;
      ty = cy + Math.sin(aa) * len * u;
      const col = mix(FILAMENT, THROAT_WHITE, u * 0.5);
      const k = 0.94 * dim;
      push(out, tx, ty, [col[0] * k, col[1] * k, col[2] * k], delay0 + delaySpan * u, 0.62);
    }
    for (let k = 0; k < 4; k++) {
      const ox = (rnd() - 0.5) * BEAD * 2.2;
      const oy = (rnd() - 0.5) * BEAD * 2.2;
      const col = mix(ANTHER, ANTHER_LIGHT, rnd() * 0.6);
      push(out, tx + ox, ty + oy, [col[0] * dim, col[1] * dim, col[2] * dim], delay0 + delaySpan * (0.86 + 0.14 * rnd()), 1.7);
    }
  }
}

function lily(out, rnd, cx, cy, R, rot, dim, delay0, delaySpan) {
  KIND = 'lily'; GID = 10 + Math.round(cx * 100);
  const cells = new Map();
  for (let i = 0; i < 6; i++) {
    const ang = rot + (i * TAU) / 6 + (rnd() - 0.5) * 0.08;
    const rr = R * (0.92 + 0.14 * rnd());
    const petalTint = dim * (0.93 + 0.14 * rnd());
    lilyPetal(cells, rnd, cx, cy, ang, rr, rr * 0.34, delay0, delaySpan, petalTint);
  }
  for (const c of cells.values()) push(out, c.x, c.y, c.col, c.delay);
  const disc = R * 0.3;
  const dn = Math.ceil(disc / BEAD);
  for (let gy = -dn; gy <= dn; gy++) {
    for (let gx = -dn; gx <= dn; gx++) {
      const dx = gx * BEAD;
      const dy = gy * BEAD;
      const d = Math.hypot(dx, dy) / disc;
      if (d > 1) continue;
      const col = mix(THROAT_WHITE, THROAT_GREEN, smooth(0.25, 1, d) * 0.8);
      const k = (0.97 + 0.06 * rnd()) * dim;
      push(out, cx + dx, cy + dy, [col[0] * k, col[1] * k, col[2] * k], delay0 + delaySpan * 0.55 * rnd(), 1);
    }
  }
  stamens(out, rnd, cx, cy, R, dim, delay0 + delaySpan * 0.75, delaySpan * 0.45);
}

// ------------------------------------------------------------ baby's breath

function babysBreath(out, rnd, x, y, size, delay0, delaySpan, dim) {
  KIND = 'bb'; GID = 50 + Math.round(x * 100);
  const stems = 4 + Math.round(rnd() * 3);
  for (let i = 0; i < stems; i++) {
    const a = -Math.PI / 2 + (rnd() - 0.5) * 1.5;
    const len = size * (0.4 + 0.35 * rnd());
    const steps = Math.max(3, Math.round(len / (BEAD * 0.7)));
    let px = x;
    let py = y;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      px = x + Math.cos(a) * len * u + Math.sin(u * 4 + i) * size * 0.1 * u;
      py = y + Math.sin(a) * len * u;
      const k = 0.9 * dim;
      push(out, px, py, [BB_STEM[0] * k, BB_STEM[1] * k, BB_STEM[2] * k], delay0 + delaySpan * 0.7 * u, 0.42);
    }
    const n = 5 + Math.round(rnd() * 4);
    for (let k = 0; k < n; k++) {
      const fx = px + (rnd() - 0.5) * size * 0.45;
      const fy = py + (rnd() - 0.5) * size * 0.45;
      const col = mix(BB_WHITE, BB_SHADE, rnd() * 0.3);
      for (let b = 0; b < 2; b++) {
        const c = mix(col, BB_WHITE, 0.4);
        const kk = dim;
        push(
          out,
          fx + (rnd() - 0.5) * BEAD * 1.3,
          fy + (rnd() - 0.5) * BEAD * 1.3,
          [c[0] * kk, c[1] * kk, c[2] * kk],
          delay0 + delaySpan * (0.82 + 0.18 * rnd()),
          0.85
        );
      }
    }
  }
}

// ------------------------------------------------------- hand-drawn leaves
// A notebook page of leaves, each one its own colour and its own pattern,
// sitting behind the bouquet. They are drawn from the stem out, in their own
// time, so the page fills in while the bouquet is still growing.

const BACK_LEAF_COLOURS = [
  { base: [230, 150, 80], tint: [255, 214, 166] }, // orange
  { base: [140, 178, 228], tint: [212, 232, 255] }, // blue
  { base: [238, 158, 186], tint: [255, 214, 230] }, // pink
  { base: [162, 200, 120], tint: [222, 244, 182] }, // green
  { base: [188, 164, 230], tint: [236, 222, 255] }, // purple
  { base: [118, 202, 192], tint: [196, 242, 236] }, // teal
  { base: [238, 204, 112], tint: [255, 240, 182] }, // yellow
  { base: [222, 168, 152], tint: [255, 216, 202] }, // clay
];

const BACK_LEAF_PATTERNS = [
  'stripes',
  'waves',
  'chevron',
  'lattice',
  'dots',
  'scales',
  'swirl',
  'blobs',
  'hearts',
  'ribs',
  'plain',
];

function makeBackLeaves(rnd) {
  const out = [];
  const cols = 6;
  const rows = 8;
  const cellW = 1 / cols;
  const cellH = ART_H / rows;

  // deal colours and patterns from shuffled decks, so the page never clumps
  const deckC = [];
  while (deckC.length < cols * rows) {
    const bag = BACK_LEAF_COLOURS.slice();
    for (let i = bag.length - 1; i > 0; i--) {
      const k = Math.floor(rnd() * (i + 1));
      const t = bag[i];
      bag[i] = bag[k];
      bag[k] = t;
    }
    for (let i = 0; i < bag.length; i++) deckC.push(bag[i]);
  }
  const deckP = [];
  while (deckP.length < cols * rows) {
    const bag = BACK_LEAF_PATTERNS.slice();
    for (let i = bag.length - 1; i > 0; i--) {
      const k = Math.floor(rnd() * (i + 1));
      const t = bag[i];
      bag[i] = bag[k];
      bag[k] = t;
    }
    for (let i = 0; i < bag.length; i++) deckP.push(bag[i]);
  }

  let n = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ci = n++;
      if (rnd() < 0.12) continue;
      let x = (c + 0.5) * cellW + (rnd() - 0.5) * cellW * 0.66;
      let y = (r + 0.5) * cellH + (rnd() - 0.5) * cellH * 0.6;
      const edgeRow = r === 0 || r === rows - 1;
      const dx0 = (x - 0.5) / 0.5;
      const dy0 = (y - ART_H * 0.5) / (ART_H * 0.5);
      const far = Math.min(1, Math.hypot(dx0, dy0));
      const base0 = (edgeRow ? 0.07 : 0.082) + Math.pow(rnd(), 1.4) * (edgeRow ? 0.035 : 0.075);
      const len = base0 * (0.76 + 0.34 * far);
      const wid = len * (0.24 + rnd() * 0.06);
      // alternate the lean row by row, like leaves ruled onto a page
      const lean = (c % 2 ? 1 : -1) * (0.28 + rnd() * 0.42);
      const ang = -Math.PI / 2 + lean;

      // keep every leaf whole: nothing cut off at the edge of the page
      const tipX = x + Math.cos(ang) * len;
      const tipY = y + Math.sin(ang) * len;
      if (Math.min(x, tipX) - wid < 0.02) x += 0.02 - (Math.min(x, tipX) - wid);
      if (Math.max(x, tipX) + wid > 0.98) x -= Math.max(x, tipX) + wid - 0.98;
      if (Math.min(y, tipY) - wid < 0.02) y += 0.02 - (Math.min(y, tipY) - wid);
      if (Math.max(y, tipY) + wid > ART_H - 0.02) y -= Math.max(y, tipY) + wid - (ART_H - 0.02);

      const dx = (x - 0.5) / 0.5;
      const dy = (y - ART_H * 0.5) / (ART_H * 0.5);
      const rad = Math.hypot(dx, dy);
      const vis = 0.44 + 0.5 * smooth(0.05, 0.9, rad);

      const col = deckC[ci % deckC.length];
      const pat = deckP[ci % deckP.length];
      const j = [(rnd() - 0.5) * 2, (rnd() - 0.5) * 2, (rnd() - 0.5) * 2, (rnd() - 0.5) * 2];
      out.push({
        x,
        y,
        len,
        wid,
        ang,
        j,
        base: col.base,
        tint: col.tint,
        pat,
        alpha: vis,
        seed: Math.floor(rnd() * 1e6),
        a0: 0,
        ad: 1.0 + rnd() * 0.9,
      });
    }
  }
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(rnd() * (i + 1));
    const tmp = out[i];
    out[i] = out[k];
    out[k] = tmp;
  }
  const span = 13.5;
  for (let i = 0; i < out.length; i++) {
    out[i].a0 = 0.6 + (span * i) / Math.max(1, out.length - 1) + rnd() * 0.4;
  }
  return out;
}

function leafOutline(ctx, len, wid, j) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.2, -wid * (1.0 + 0.06 * j[0]), len * 0.66, -wid * (0.98 + 0.06 * j[1]), len, 0);
  ctx.bezierCurveTo(len * 0.66, wid * (0.98 + 0.06 * j[2]), len * 0.2, wid * (1.0 + 0.06 * j[3]), 0, 0);
  ctx.closePath();
}

function leafPattern(ctx, kind, len, wid, rnd, tint) {
  const ink = `rgba(${tint[0]},${tint[1]},${tint[2]},0.9)`;
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = len * 0.016;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'stripes') {
    for (let i = 0; i < 6; i++) {
      const x = len * (0.12 + 0.76 * (i / 5));
      ctx.beginPath();
      ctx.moveTo(x - len * 0.05, -wid * 1.5);
      ctx.lineTo(x + len * 0.05, wid * 1.5);
      ctx.stroke();
    }
  } else if (kind === 'waves') {
    for (let r = 0; r < 3; r++) {
      const y0 = -wid * 0.6 + (wid * 1.2 * r) / 2;
      ctx.beginPath();
      for (let s = 0; s <= 48; s++) {
        const u = s / 48;
        const x = len * (0.05 + 0.9 * u);
        const y = y0 + Math.sin(u * Math.PI * 5 + r * 1.3) * wid * 0.22;
        if (s) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  } else if (kind === 'chevron') {
    for (let i = 0; i < 5; i++) {
      const x = len * (0.16 + 0.68 * (i / 4));
      ctx.beginPath();
      ctx.moveTo(x, -wid * 1.4);
      ctx.lineTo(x + len * 0.055, 0);
      ctx.lineTo(x, wid * 1.4);
      ctx.stroke();
    }
  } else if (kind === 'lattice') {
    for (let i = -7; i <= 11; i++) {
      const x = len * (i / 11);
      ctx.beginPath();
      ctx.moveTo(x, -wid * 1.5);
      ctx.lineTo(x + len * 0.55, wid * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, wid * 1.5);
      ctx.lineTo(x + len * 0.55, -wid * 1.5);
      ctx.stroke();
    }
  } else if (kind === 'dots') {
    for (let r = 0; r < 3; r++) {
      const y = -wid * 0.55 + (wid * 1.1 * r) / 2;
      for (let i = 0; i < 6; i++) {
        const x = len * (0.16 + 0.68 * (i / 5)) + (r % 2 ? len * 0.035 : 0);
        ctx.beginPath();
        ctx.arc(x, y, len * 0.016 * (0.7 + rnd() * 0.7), 0, TAU);
        ctx.fill();
      }
    }
  } else if (kind === 'scales') {
    const step = len * 0.15;
    let row = 0;
    for (let y = -wid * 1.1; y <= wid * 1.1; y += step * 0.62) {
      for (let x = (row % 2 ? step * 0.5 : 0) - step; x < len; x += step) {
        ctx.beginPath();
        ctx.arc(x + step * 0.5, y, step * 0.52, 0, Math.PI);
        ctx.stroke();
      }
      row++;
    }
  } else if (kind === 'swirl') {
    for (let i = 0; i < 3; i++) {
      const cx = len * (0.3 + 0.2 * i);
      const cy = -wid * 0.3 + (i % 2) * wid * 0.62;
      ctx.beginPath();
      for (let s = 0; s <= 30; s++) {
        const a = (s / 30) * Math.PI * 2.6;
        const rr = len * 0.055 * (s / 30);
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (s) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  } else if (kind === 'blobs') {
    for (let i = 0; i < 7; i++) {
      const x = len * (0.14 + rnd() * 0.72);
      const y = -wid * 0.85 + rnd() * wid * 1.7;
      ctx.beginPath();
      ctx.arc(x, y, len * (0.018 + rnd() * 0.042), 0, TAU);
      ctx.stroke();
    }
  } else if (kind === 'hearts') {
    const cx = len * 0.52;
    const cy = 0;
    const s = len * 0.11;
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.75);
    ctx.bezierCurveTo(cx - s * 1.3, cy - s * 0.2, cx - s * 0.55, cy - s * 1.15, cx, cy - s * 0.42);
    ctx.bezierCurveTo(cx + s * 0.55, cy - s * 1.15, cx + s * 1.3, cy - s * 0.2, cx, cy + s * 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(len * 0.2, -wid * 0.75);
    ctx.lineTo(len * 0.85, -wid * 0.75);
    ctx.stroke();
  } else if (kind === 'ribs') {
    for (let i = 1; i <= 5; i++) {
      const x = len * (0.14 + 0.7 * (i / 6));
      const spread = wid * (0.9 - 0.06 * i);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + len * 0.16, -spread);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + len * 0.16, spread);
      ctx.stroke();
    }
  }
}

function backLeafArt(ctx, lf, rnd, a) {
  const len = lf.len;
  const wid = lf.wid;

  ctx.globalAlpha = a * 0.62;
  ctx.strokeStyle = css(mix(lf.base, [0, 0, 0], 0.2));
  ctx.lineWidth = len * 0.013;
  ctx.beginPath();
  ctx.moveTo(-len * 0.17, 0);
  ctx.lineTo(0, 0);
  ctx.stroke();

  leafOutline(ctx, len, wid, lf.j);
  const g = ctx.createLinearGradient(0, -wid, 0, wid);
  g.addColorStop(0, css(mix(lf.base, [255, 255, 255], 0.18)));
  g.addColorStop(0.55, css(lf.base));
  g.addColorStop(1, css(mix(lf.base, [0, 0, 0], 0.24)));
  ctx.fillStyle = g;
  ctx.fill();

  ctx.globalAlpha = a * 0.96;
  ctx.save();
  leafOutline(ctx, len, wid, lf.j);
  ctx.clip();
  leafPattern(ctx, lf.pat, len, wid, rnd, lf.tint);
  ctx.restore();

  ctx.strokeStyle = css(mix(lf.tint, [0, 0, 0], 0.1));
  ctx.lineWidth = len * 0.012;
  leafOutline(ctx, len, wid, lf.j);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len * 0.03, 0);
  ctx.lineTo(len * 0.93, 0);
  ctx.stroke();
}

function drawBackdrop(ctx, W, H, model, t, v) {
  const back = model.back;
  if (!back || !back.length) return;
  for (let i = 0; i < back.length; i++) {
    const lf = back[i];
    const p = smooth(lf.a0, lf.a0 + lf.ad, t);
    if (p <= 0.002) continue;
    ctx.save();
    ctx.translate(v.ox + lf.x * v.scale, v.oy + lf.y * v.scale);
    ctx.rotate(lf.ang);
    ctx.scale(v.scale, v.scale);
    ctx.beginPath();
    ctx.rect(-lf.len * 0.32, -lf.wid * 2.6, lf.len * (0.32 + 1.12 * p), lf.wid * 5.2);
    ctx.clip();
    backLeafArt(ctx, lf, mulberry32(lf.seed), lf.alpha * smooth(0, 0.4, p));
    ctx.restore();
  }

  // keep the middle quiet so the bouquet stays the thing you look at
  const gx = v.ox + 0.5 * v.scale;
  const gy = v.oy + 0.5 * v.scale;
  const vg = ctx.createRadialGradient(gx, gy, Math.min(W, H) * 0.05, gx, gy, Math.max(W, H) * 0.62);
  vg.addColorStop(0, 'rgba(5,5,10,0.58)');
  vg.addColorStop(0.5, 'rgba(5,5,10,0.34)');
  vg.addColorStop(1, 'rgba(5,5,10,0)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

// --------------------------------------------------------------------- build

function buildBouquet(seed = 7) {
  const rnd = mulberry32(seed);
  const beads = [];

  wrap(beads, rnd, 0.05, 1.3);

  leaf(beads, rnd, CX - 0.2, 0.66, -0.95, 0.26, 0.028, 0.9, 0.6, 1.1);
  leaf(beads, rnd, CX + 0.21, 0.66, -2.2, 0.26, 0.028, 0.95, 0.6, 1.1);
  leaf(beads, rnd, CX - 0.13, 0.72, -1.3, 0.22, 0.026, 1.0, 0.6, 1.0);
  leaf(beads, rnd, CX + 0.14, 0.72, -1.85, 0.22, 0.026, 1.0, 0.6, 1.0);

  lily(beads, rnd, 0.27, 0.36, 0.19, -0.35, 0.88, 1.2, 1.1);
  lily(beads, rnd, 0.73, 0.38, 0.18, 0.5, 0.88, 1.5, 1.1);
  lily(beads, rnd, 0.5, 0.29, 0.11, 0.15, 0.76, 1.8, 0.9);
  lily(beads, rnd, 0.5, 0.52, 0.235, 0.2, 1.02, 2.6, 1.3);

  babysBreath(beads, rnd, 0.5, 0.22, 0.12, 3.5, 1.0, 1);
  babysBreath(beads, rnd, 0.22, 0.26, 0.11, 3.7, 1.0, 0.95);
  babysBreath(beads, rnd, 0.79, 0.27, 0.11, 3.8, 1.0, 0.95);
  babysBreath(beads, rnd, 0.13, 0.4, 0.1, 4.0, 1.0, 0.92);
  babysBreath(beads, rnd, 0.88, 0.41, 0.1, 4.1, 1.0, 0.92);
  babysBreath(beads, rnd, 0.34, 0.21, 0.09, 4.2, 0.9, 0.9);
  babysBreath(beads, rnd, 0.66, 0.21, 0.09, 4.3, 0.9, 0.9);

  const groups = {};
  for (const b of beads) {
    const g = groups[b.gid] || (groups[b.gid] = { cx: 0, cy: 0, n: 0, kind: b.kind });
    g.cx += b.x; g.cy += b.y; g.n++;
  }
  for (const k in groups) {
    const g = groups[k];
    g.cx /= g.n; g.cy /= g.n;
    const s = ((Number(k) * 2654435761) % 997) / 997;
    const dir = g.cx < 0.5 ? -1 : 1;
    g.ang = (0.55 + s * 0.55) * dir;
    g.sag = 0.02 + s * 0.05;
    g.shrink = 1 - (0.08 + s * 0.06);
  }

  beads.sort((a, b) => a.delay - b.delay);
  for (const b of beads) b.delay *= TIME_SCALE;

  return {
    beads,
    groups,
    petals: makePetals(mulberry32(seed + 31), 18),
    back: makeBackLeaves(mulberry32(seed + 91)),
  };
}

// --------------------------------------------------------------------- petals

function makePetals(rnd, n) {
  const petals = [];
  for (let i = 0; i < n; i++) {
    petals.push({
      x: 0.12 + rnd() * 0.76,
      y: 0.08 + rnd() * 0.26,
      travel: 0.62 + rnd() * 0.36,
      period: 7 + rnd() * 6,
      phase: rnd(),
      sway: 0.02 + rnd() * 0.04,
      size: 0.7 + rnd() * 0.9,
      spin: (rnd() - 0.5) * 1.5,
      warm: rnd(),
    });
  }
  return petals;
}

// --------------------------------------------------------------------- render

function view(W, H) {
  const scale = Math.min(W / ART_W, H / ART_H);
  return { scale, ox: (W - ART_W * scale) / 2, oy: (H - ART_H * scale) / 2 };
}

function drawPetals(ctx, model, t, v) {
  if (t < PETAL_START) return;
  for (const p of model.petals) {
    const age = t - PETAL_START;
    const progress = (age / p.period + p.phase) % 1;
    const alpha = smooth(0, 0.1, progress) * (1 - smooth(0.7, 1, progress));
    if (alpha <= 0.01) continue;
    const x = p.x + p.sway * Math.sin(progress * 7.5 + p.phase * 12);
    const y = p.y + p.travel * progress;
    const rot = p.spin * progress * 4 + p.phase * 6;
    const rx = 0.007 * p.size * v.scale;
    const ry = 0.0125 * p.size * v.scale;
    ctx.save();
    ctx.translate(v.ox + x * v.scale, v.oy + y * v.scale);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = css(mix(PINK_DEEP, PINK_MID, 0.4 + 0.3 * p.warm));
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.75;
    ctx.fillStyle = css(mix(PINK_MID, PINK_LIGHT, 0.5 + 0.4 * p.warm));
    ctx.beginPath();
    ctx.ellipse(0, -ry * 0.12, rx * 0.48, ry * 0.62, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function cutoff(beads, t) {
  let lo = 0;
  let hi = beads.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (beads[mid].delay <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function drawFrame(ctx, W, H, model, t, dpr, wilt, bare) {
  dpr = dpr || 1;
  const v = view(W, H);
  const r = BEAD * v.scale * 0.63;

  if (!bare) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#05050a';
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.42, Math.max(W, H) * 0.6);
    glow.addColorStop(0, 'rgba(80,26,44,0.34)');
    glow.addColorStop(0.55, 'rgba(32,12,22,0.16)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    drawBackdrop(ctx, W, H, model, t, v);
  }

  const beads = model.beads;
  const n = cutoff(beads, t);
  const d = 1 / dpr;
  const wt = wilt || 0;
  for (let i = 0; i < n; i++) {
    const b = beads[i];
    let bx = v.ox + b.x * v.scale;
    let by = v.oy + b.y * v.scale;
    let fill = b.c, hotFill = b.hot;
    if (wt > 0.001) {
      const g = model.groups && model.groups[b.gid];
      if (g) {
        const moving = g.kind === 'lily' || g.kind === 'bb';
        const a = moving ? g.ang * wt : 0;
        const sc = 1 - (1 - g.shrink) * wt;
        const dx = (b.x - g.cx) * sc, dy = (b.y - g.cy) * sc;
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = g.cx + dx * ca - dy * sa;
        const ny = g.cy + dx * sa + dy * ca + (moving ? wt * g.sag : 0);
        bx = v.ox + nx * v.scale;
        by = v.oy + ny * v.scale;
      }
      fill = wiltCss(b, wt);
      hotFill = css(mix(b.cn, [255, 246, 250], 0.3 + 0.25 * (1 - wt)));
    }
    const rr0 = r * b.sz;
    const p = (t - b.delay) / BEAD_POP;
    if (p >= 1) {
      const x0 = Math.round((bx - rr0) * dpr) * d;
      const y0 = Math.round((by - rr0) * dpr) * d;
      const w = Math.max(1, Math.round(rr0 * 2 * dpr)) * d;
      ctx.fillStyle = fill;
      ctx.fillRect(x0, y0, w, w);
    } else {
      const e = 1 - Math.pow(1 - p, 3);
      const rr = rr0 * (0.35 + 0.65 * e);
      ctx.globalAlpha = e;
      ctx.fillStyle = p < 0.4 ? hotFill : fill;
      ctx.fillRect(bx - rr, by - rr, rr * 2, rr * 2);
      if (p < 0.28) {
        ctx.globalAlpha = (0.28 - p) * 1.4;
        ctx.fillStyle = 'rgba(255,238,246,0.85)';
        const gr = rr * 2;
        ctx.fillRect(bx - gr, by - gr, gr * 2, gr * 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  drawPetals(ctx, model, t, v);
}

// After the bouquet has grown: blit the finished art, then keep the petals falling.
function drawSettled(ctx, W, H, model, settled, t, dpr = 1) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W * dpr, H * dpr);
  ctx.drawImage(settled, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawPetals(ctx, model, t, view(W, H));
}

// The settled bouquet, bloomed once, so later frames are a single blit.
function renderSettled(model, W, H, dpr = 1) {
  const art = document.createElement('canvas');
  art.width = Math.max(1, Math.round(W * dpr));
  art.height = Math.max(1, Math.round(H * dpr));
  const actx = art.getContext('2d');
  drawFrame(actx, W, H, model, GROW_END + 1, dpr);

  const out = document.createElement('canvas');
  out.width = art.width;
  out.height = art.height;
  const octx = out.getContext('2d');
  octx.drawImage(art, 0, 0);
  try {
    octx.globalCompositeOperation = 'lighter';
    octx.globalAlpha = 0.14;
    octx.filter = `blur(${Math.max(2, Math.round(W * 0.011))}px)`;
    octx.drawImage(art, 0, 0);
  } catch (err) {
    /* blur unsupported: keep the crisp art */
  }
  octx.filter = 'none';
  octx.globalAlpha = 1;
  octx.globalCompositeOperation = 'source-over';
  return out;
}

return { build: buildBouquet, draw: drawFrame, GROW_END: GROW_END, PETAL_START: PETAL_START };
})();




