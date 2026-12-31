
(function () {
'use strict';

// ---------------------------------------------------------------- constants
var TARGET = Date.parse('2027-01-01T00:00:00+02:00'); // 1 January, midnight, Cairo: the zero lands on the new year
var params = new URLSearchParams(location.search);
var FORCE_WILT = params.has('wilt');
var PIX = 2;            // css pixels per art pixel
var DW = 100, DH = 128; // design box the bouquet is drawn in

var cv = document.getElementById('art');
var ctx = cv.getContext('2d');
var W = 0, H = 0;       // art-pixel size of the stage
var K = 1, OX = 0, OY = 0;

// ------------------------------------------------------------------ helpers
function mulberry32(a) {
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        var t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function lerp(a, b, t) { return a + (b - a) * t; }
function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function mixc(c1, c2, t) { return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]; }
function rgb(c, a) {
    return 'rgba(' + Math.round(clamp(c[0], 0, 255)) + ',' + Math.round(clamp(c[1], 0, 255)) + ',' +
        Math.round(clamp(c[2], 0, 255)) + ',' + (a === undefined ? 1 : a) + ')';
}

// ------------------------------------------------------------------ palette
var PLUM = hex('#3c2547'), PLUM_D = hex('#2a1832'), PLUM_L = hex('#523260');
var RIM = hex('#f1dbe4'), RIM_D = hex('#c7a8b8');
var KRAFT = hex('#a06c37'), KRAFT_D = hex('#6f4620'), KRAFT_L = hex('#c79a5f'), KRAFT_X = hex('#40260f');
var CREAM = hex('#ffe9d4'), THROAT = hex('#d6e6b0'), STAMEN = hex('#f6dca8'), ANTHER = hex('#ff8a2b');
var PINK = hex('#ff3f86'), PINK_D = hex('#d12363'), PINK_L = hex('#ff7aa8');
var STEM = hex('#3d9c58'), STEM_D = hex('#2b7a43'), STEM_L = hex('#54b86e');
var BLADE = hex('#2f9a4c'), BLADE_L = hex('#48b864'), BLADE_D = hex('#22773a');
var MAUVE = hex('#a97c9d'), MAUVE_D = hex('#7f5a76'), MAUVE_L = hex('#c49cb6');
var DUST = hex('#7c8a6a');

var PINKS = ['#ff8fbb', '#f76aa4', '#ffa9c9', '#ef4f8c', '#ff7fa8', '#e8508b', '#ff9cc0', '#f45f9a', '#ffb1cd'];

// -------------------------------------------------------------- background
// One tile of hand-drawn leaves: rows of pointed ovals, each with its own
// colour and its own little pattern, tiled evenly over the whole page.
var TILE_W = 66, TILE_H = 78;
var LEAF_INKS = ['#a6d68f', '#e2a3c2', '#9dc4dc', '#e0b378', '#b9a2e0', '#d9c06a', '#a9d6b4', '#dd9a9a', '#c8b0d8', '#8fc9c0'];
var PATTERNS = ['lines', 'zigzag', 'scales', 'dots', 'chevron', 'waves', 'lattice', 'eye', 'lines', 'dots'];

function leafPath(c, len, wid) {
    c.beginPath();
    c.moveTo(0, -len / 2);
    c.bezierCurveTo(wid * 0.92, -len * 0.22, wid * 0.66, len * 0.34, 0, len / 2);
    c.bezierCurveTo(-wid * 0.66, len * 0.34, -wid * 0.92, -len * 0.22, 0, -len / 2);
    c.closePath();
}

function drawLeafArt(c, ink, pat, len, wid, rnd) {
    var base = hex(ink);
    var dark = mixc(base, [0, 0, 0], 0.45);
    var light = mixc(base, [255, 255, 255], 0.22);
    leafPath(c, len, wid);
    c.fillStyle = rgb(mixc(base, [10, 8, 14], 0.3));
    c.fill();
    c.save();
    c.clip();
    c.lineWidth = 1.0;
    c.strokeStyle = rgb(mixc(light, [10, 8, 14], 0.12));
    var i, j, n, y, x, s = Math.max(len, wid);
    if (pat === 'lines') {
        for (i = -len; i < len; i += 3.1) {
            c.beginPath(); c.moveTo(-wid, i); c.lineTo(wid, i + wid * 1.5); c.stroke();
        }
    } else if (pat === 'zigzag') {
        c.beginPath();
        for (i = 0; i <= 6; i++) {
            y = -len / 2 + (len * i) / 6;
            x = (i % 2 ? 1 : -1) * wid * 0.42;
            if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
    } else if (pat === 'scales') {
        for (j = -len / 2; j < len / 2; j += 3.2) {
            for (i = -wid; i < wid; i += 4.2) {
                c.beginPath();
                c.arc(i + ((j / 3.2) % 2 ? 2.1 : 0), j, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
                c.stroke();
            }
        }
    } else if (pat === 'dots') {
        c.fillStyle = rgb(mixc(light, [10, 8, 14], 0.35));
        for (j = -len / 2; j < len / 2; j += 3.4) {
            for (i = -wid; i < wid; i += 3.4) {
                c.beginPath(); c.arc(i + ((j / 3.4) % 2 ? 1.7 : 0), j, 0.85, 0, 6.3); c.fill();
            }
        }
    } else if (pat === 'chevron') {
        for (j = -len / 2; j < len / 2; j += 4.6) {
            c.beginPath();
            c.moveTo(-wid, j + 2.4); c.lineTo(0, j - 1.4); c.lineTo(wid, j + 2.4);
            c.stroke();
        }
    } else if (pat === 'waves') {
        for (j = -len / 2; j < len / 2; j += 3.6) {
            c.beginPath();
            for (i = -wid; i <= wid; i += 1) {
                y = j + Math.sin((i / wid) * Math.PI * 2.2) * 1.05;
                if (i === -wid) c.moveTo(i, y); else c.lineTo(i, y);
            }
            c.stroke();
        }
    } else if (pat === 'lattice') {
        for (i = -len; i < len; i += 3.6) {
            c.beginPath(); c.moveTo(-wid, i); c.lineTo(wid, i + wid * 2); c.stroke();
            c.beginPath(); c.moveTo(-wid, i); c.lineTo(wid, i - wid * 2); c.stroke();
        }
    } else { // eye
        for (n = 0; n < 3; n++) {
            c.beginPath();
            c.ellipse(0, 0, wid * (0.62 - n * 0.19), len * (0.36 - n * 0.11), 0, 0, 6.3);
            c.stroke();
        }
        c.beginPath(); c.ellipse(0, 0, wid * 0.1, len * 0.06, 0, 0, 6.3); c.fillStyle = rgb(light); c.fill();
    }
    c.restore();
    leafPath(c, len, wid);
    c.lineWidth = 0.7;
    c.strokeStyle = rgb(mixc(dark, [10, 8, 14], 0.16));
    c.stroke();
}

function buildTile() {
    var t = document.createElement('canvas');
    t.width = TILE_W; t.height = TILE_H;
    var c = t.getContext('2d');
    var rnd = mulberry32(20260101);
    var cols = 2, rows = 2;
    for (var r = 0; r < rows; r++) {
        for (var i = 0; i < cols; i++) {
            var x = (TILE_W / cols) * i + (r % 2 ? TILE_W / cols / 2 : 0) + (rnd() - 0.5) * 4;
            var y = (TILE_H / rows) * r + TILE_H / rows / 2 + (rnd() - 0.5) * 5;
            var ang = -0.62 + (rnd() - 0.5) * 0.34;
            var len = 25 + rnd() * 5;
            var wid = len * 0.46;
            var ink = LEAF_INKS[Math.floor(rnd() * LEAF_INKS.length)];
            var pat = PATTERNS[Math.floor(rnd() * PATTERNS.length)];
            var seed = rnd();
            for (var dx = -1; dx <= 1; dx++) {
                for (var dy = -1; dy <= 1; dy++) {
                    var px = x + dx * TILE_W, py = y + dy * TILE_H;
                    if (px < -len || px > TILE_W + len || py < -len || py > TILE_H + len) continue;
                    c.save();
                    c.translate(px, py);
                    c.rotate(ang);
                    drawLeafArt(c, ink, pat, len, wid, mulberry32(Math.floor(seed * 1e6)));
                    c.restore();
                }
            }
        }
    }
    return t;
}

// ------------------------------------------------------------------ bouquet
var RIM_Y = 90.0, TIP_Y = 127.0, HALF = 21.0;
var N = 13;
var FLOWERS = [];
var BLADES = [];
var BABY = [];

function buildScene() {
    var rnd = mulberry32(4147);
    FLOWERS.length = 0;
    var order = [];
    var i;
    for (i = 0; i < N; i++) order.push(i);
    for (i = 0; i < N; i++) {
        var u = (i + 0.5) / N;
        var ux = u * 2 - 1;
        var jx = (rnd() - 0.5) * 3.4;
        var jy = (rnd() - 0.5) * 6.5;
        var hy = 26 + 13 * Math.pow(Math.abs(ux), 1.3) + jy;
        var hx = 50 + ux * 33 + jx;
        FLOWERS.push({
            bx: 50 + ux * 6.4 + (rnd() - 0.5) * 2.4,
            by: 91 + rnd() * 2.2,
            hx: hx,
            hy: hy,
            r: 8.2 + rnd() * 1.2,
            ink: hex(PINKS[i % PINKS.length]),
            tilt: ux * 0.16 + (rnd() - 0.5) * 0.12,
            bend: (rnd() - 0.5) * 0.5 + ux * 0.32,
            seed: rnd(),
            ph: rnd() * 6.28
        });
    }
    BLADES.length = 0;
    var nb = 9;
    for (i = 0; i < nb; i++) {
        var b = (i / (nb - 1)) * 2 - 1;
        BLADES.push({
            x: 50 + b * 3.4 + (rnd() - 0.5) * 2,
            y: 94 + rnd() * 1.4,
            ang: b * 1.15 + (rnd() - 0.5) * 0.16,
            len: 14 + rnd() * 9 - Math.abs(b) * 1.6,
            wid: 1.7 + rnd() * 0.8,
            ink: b < 0 ? BLADE : (rnd() > 0.5 ? BLADE_L : BLADE_D),
            d: rnd() * 0.25
        });
    }
    BABY.length = 0;
    for (i = 0; i < 64; i++) {
        var bxp = 20 + rnd() * 60;
        var byp = 20 + rnd() * 30;
        BABY.push({
            x: bxp,
            y: byp,
            s: 0.5 + rnd() * 0.7,
            a: 0.6 + rnd() * 0.4,
            d: rnd() * 0.55,
            front: rnd() < 0.42
        });
    }
}

function rimY(x) {
    var u = (x - (50 - HALF)) / (HALF * 2);
    return RIM_Y + 1.7 * (1 - Math.abs(u * 2 - 1));
}
function wrapHalf(y) {
    var t = clamp((y - RIM_Y) / (TIP_Y - RIM_Y), 0, 1);
    return HALF * Math.pow(1 - t, 0.8);
}

function drawWrap(c, p, wilt) {
    if (p <= 0.001) return;
    var sc = lerp(0.62, 1, smooth(0, 1, p));
    c.save();
    c.globalAlpha = smooth(0, 0.45, p);
    c.translate(50, TIP_Y);
    c.scale(sc, sc);
    c.translate(-50, -TIP_Y);

    var kraft = mixc(KRAFT, MAUVE_D, wilt * 0.35);
    var kraftD = mixc(KRAFT_D, MAUVE_D, wilt * 0.3);
    var kraftL = mixc(KRAFT_L, MAUVE, wilt * 0.28);

    c.beginPath();
    c.moveTo(50 - HALF, rimY(50 - HALF));
    for (var x = 50 - HALF; x <= 50 + HALF; x += 1) c.lineTo(x, rimY(x));
    c.quadraticCurveTo(50 + HALF * 0.88, RIM_Y + 22, 50, TIP_Y);
    c.quadraticCurveTo(50 - HALF * 0.88, RIM_Y + 22, 50 - HALF, rimY(50 - HALF));
    c.closePath();
    c.fillStyle = rgb(kraft);
    c.fill();

    c.save();
    c.clip();
    var creases = [-0.62, -0.2, 0.24, 0.66];
    for (var i = 0; i < creases.length; i++) {
        var cx = 50 + creases[i] * HALF;
        c.beginPath();
        c.moveTo(cx, rimY(cx));
        c.lineTo(50 + creases[i] * HALF * 0.08, TIP_Y);
        c.lineWidth = 1.5;
        c.strokeStyle = rgb(kraftD, 0.3);
        c.stroke();
        c.beginPath();
        c.moveTo(cx + 1.0, rimY(cx));
        c.lineTo(50 + creases[i] * HALF * 0.08 + 0.6, TIP_Y);
        c.lineWidth = 1.0;
        c.strokeStyle = rgb(kraftL, 0.32);
        c.stroke();
    }
    var side = c.createLinearGradient(50 - HALF, 0, 50 + HALF, 0);
    side.addColorStop(0, rgb(kraftD, 0.6));
    side.addColorStop(0.24, rgb(kraftD, 0.06));
    side.addColorStop(0.52, rgb(kraftL, 0.16));
    side.addColorStop(0.78, rgb(kraftD, 0.12));
    side.addColorStop(1, rgb(kraftD, 0.62));
    c.fillStyle = side;
    c.fillRect(50 - HALF - 1, RIM_Y - 3, HALF * 2 + 2, TIP_Y - RIM_Y + 4);
    var top = c.createLinearGradient(0, RIM_Y - 1, 0, RIM_Y + 7);
    top.addColorStop(0, rgb(KRAFT_X, 0.5));
    top.addColorStop(1, rgb(KRAFT_X, 0));
    c.fillStyle = top;
    c.fillRect(50 - HALF - 1, RIM_Y - 2, HALF * 2 + 2, 9);
    c.restore();

    c.beginPath();
    c.moveTo(50 - HALF, rimY(50 - HALF));
    for (var x2 = 50 - HALF; x2 <= 50 + HALF; x2 += 0.5) c.lineTo(x2, rimY(x2));
    c.lineWidth = 0.9;
    c.lineCap = 'round';
    c.strokeStyle = rgb(mixc(kraftL, [255, 250, 240], 0.1));
    c.stroke();
    c.beginPath();
    c.moveTo(50 - HALF, rimY(50 - HALF));
    c.quadraticCurveTo(50 - HALF * 0.88, RIM_Y + 22, 50, TIP_Y);
    c.quadraticCurveTo(50 + HALF * 0.88, RIM_Y + 22, 50 + HALF, rimY(50 + HALF));
    c.lineWidth = 0.5;
    c.strokeStyle = rgb(kraftD, 0.8);
    c.stroke();
    c.restore();
}

function drawRibbon(c, p, wilt) {
    if (p <= 0.001) return;
    var band = smooth(0, 0.5, p);
    var bow = smooth(0.3, 1, p);
    var pink = mixc(PINK, MAUVE, wilt * 0.62);
    var pinkD = mixc(PINK_D, MAUVE_D, wilt * 0.62);
    var pinkL = mixc(PINK_L, MAUVE_L, wilt * 0.55);
    var y0 = 99.4, y1 = 102.8;
    var h0 = wrapHalf(y0) * band * 0.95, h1 = wrapHalf(y1) * band * 0.95;

    c.save();
    c.beginPath();
    c.moveTo(50 - h0, y0);
    c.lineTo(50 + h0, y0);
    c.lineTo(50 + h1, y1);
    c.lineTo(50 - h1, y1);
    c.closePath();
    c.fillStyle = rgb(pink);
    c.fill();
    c.beginPath();
    c.moveTo(50 - h0, y0);
    c.lineTo(50 + h0, y0);
    c.lineWidth = 0.8;
    c.strokeStyle = rgb(pinkL, 0.9);
    c.stroke();
    c.beginPath();
    c.moveTo(50 - h1, y1);
    c.lineTo(50 + h1, y1);
    c.lineWidth = 0.7;
    c.strokeStyle = rgb(pinkD);
    c.stroke();

    if (bow > 0.05) {
        c.globalAlpha = bow;
        var sgn, i;
        for (i = 0; i < 2; i++) {
            sgn = i ? 1 : -1;
            c.beginPath();
            c.moveTo(50 + sgn * 0.9, 102.2);
            c.quadraticCurveTo(50 + sgn * 3.6, 107.4, 50 + sgn * 5.4, 114.4);
            c.lineTo(50 + sgn * 3.4, 113.9);
            c.quadraticCurveTo(50 + sgn * 2.0, 107.0, 50 + sgn * 0.4, 102.6);
            c.closePath();
            c.fillStyle = rgb(pinkD);
            c.fill();
        }
        c.translate(50, 101.1);
        for (i = -1; i <= 1; i += 2) {
            c.save();
            c.scale(i, 1);
            c.beginPath();
            c.moveTo(0, 0);
            c.bezierCurveTo(2.9, -4.2, 8.4, -3.6, 8.2, -0.4);
            c.bezierCurveTo(8, 2.4, 3.1, 2.4, 0, 0.8);
            c.closePath();
            c.fillStyle = rgb(pink);
            c.fill();
            c.beginPath();
            c.moveTo(1.6, -0.6);
            c.bezierCurveTo(3.6, -2.9, 6.4, -2.7, 6.6, -0.6);
            c.lineWidth = 0.65;
            c.strokeStyle = rgb(pinkD, 0.75);
            c.stroke();
            c.restore();
        }
        c.beginPath();
        c.ellipse(0, 0.3, 2.3, 1.9, 0, 0, 6.3);
        c.fillStyle = rgb(pinkL);
        c.fill();
        c.beginPath();
        c.ellipse(0, 0.3, 2.3, 1.9, 0, 0, 6.3);
        c.lineWidth = 0.6;
        c.strokeStyle = rgb(pinkD, 0.85);
        c.stroke();
    }
    c.restore();
}

function petalPath(c, len, w) {
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-w * 1.0, -len * 0.24, -w * 1.0, -len * 0.7, -w * 0.42, -len * 0.93);
    c.quadraticCurveTo(-w * 0.22, -len * 1.02, -w * 0.06, -len * 0.84);
    c.lineTo(w * 0.06, -len * 0.84);
    c.quadraticCurveTo(w * 0.22, -len * 1.02, w * 0.42, -len * 0.93);
    c.bezierCurveTo(w * 1.0, -len * 0.7, w * 1.0, -len * 0.24, 0, 0);
    c.closePath();
}

function cupPath(c, r) {
    c.beginPath();
    c.moveTo(0, r * 1.02);
    c.bezierCurveTo(-r * 0.92, r * 0.5, -r * 0.98, -r * 0.5, -r * 0.66, -r * 0.92);
    c.quadraticCurveTo(-r * 0.46, -r * 1.06, -r * 0.3, -r * 0.72);
    c.quadraticCurveTo(-r * 0.16, -r * 0.96, 0, -r * 1.02);
    c.quadraticCurveTo(r * 0.16, -r * 0.96, r * 0.3, -r * 0.72);
    c.quadraticCurveTo(r * 0.46, -r * 1.06, r * 0.66, -r * 0.92);
    c.bezierCurveTo(r * 0.98, -r * 0.5, r * 0.92, r * 0.5, 0, r * 1.02);
    c.closePath();
}

function lilyPetal(c, len, w, ink, inkD, inkL) {
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-w * 1.05, -len * 0.26, -w * 0.82, -len * 0.74, -w * 0.2, -len * 0.97);
    c.quadraticCurveTo(0, -len * 1.06, w * 0.2, -len * 0.97);
    c.bezierCurveTo(w * 0.82, -len * 0.74, w * 1.05, -len * 0.26, 0, 0);
    c.closePath();
    var g = c.createLinearGradient(0, 0, 0, -len);
    g.addColorStop(0, rgb(inkD));
    g.addColorStop(0.5, rgb(ink));
    g.addColorStop(1, rgb(inkL));
    c.fillStyle = g;
    c.fill();
    c.lineWidth = 0.3;
    c.strokeStyle = rgb(inkD, 0.5);
    c.stroke();
    c.beginPath();
    c.moveTo(0, -len * 0.1);
    c.lineTo(0, -len * 0.8);
    c.lineWidth = 0.26;
    c.strokeStyle = rgb(inkL, 0.65);
    c.stroke();
}

function drawLily(c, f, bloom, wilt, sway) {
    if (bloom <= 0.01) return;
    var ink = mixc(f.ink, MAUVE, wilt * 0.9);
    var inkD = mixc(ink, [92, 26, 56], 0.45);
    var inkL = mixc(ink, [255, 244, 250], 0.48);
    var sc = lerp(0.2, 1, bloom);
    var droop = wilt * (0.55 + f.seed * 0.28);
    var tilt = f.tilt + droop * (f.tilt >= 0 ? 1 : -1) + sway;

    c.save();
    c.translate(f.hx, f.hy);
    c.rotate(tilt);
    c.scale(sc, sc);

    var r = f.r, i, a;
    for (i = 0; i < 3; i++) {
        a = i * 2.0944 + 1.0472;
        c.save();
        c.rotate(a);
        lilyPetal(c, r * 1.2, r * 0.42, mixc(ink, inkD, 0.4), inkD, mixc(ink, inkL, 0.35));
        c.restore();
    }
    for (i = 0; i < 3; i++) {
        a = i * 2.0944;
        c.save();
        c.rotate(a);
        lilyPetal(c, r * 1.14, r * 0.45, ink, inkD, inkL);
        c.restore();
    }

    c.beginPath();
    c.ellipse(0, 0, r * 0.19, r * 0.17, 0, 0, 6.3);
    c.fillStyle = rgb(mixc(mixc(CREAM, ink, 0.35), MAUVE_L, wilt * 0.5));
    c.fill();
    c.beginPath();
    c.ellipse(0, r * 0.03, r * 0.1, r * 0.09, 0, 0, 6.3);
    c.fillStyle = rgb(mixc(THROAT, MAUVE_L, wilt * 0.5), 0.85);
    c.fill();

    var stC = mixc(STAMEN, MAUVE_L, wilt * 0.45);
    var anC = mixc(ANTHER, MAUVE, wilt * 0.8);
    for (i = 0; i < 5; i++) {
        var ang = -1.5708 + (i - 2) * 0.2;
        var len = r * (0.52 + (i % 2) * 0.12);
        var ex = Math.cos(ang) * len, ey = Math.sin(ang) * len;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(ex * 0.4, ey * 0.8, ex, ey);
        c.lineWidth = 0.3;
        c.strokeStyle = rgb(stC, 0.9);
        c.stroke();
        c.beginPath();
        c.arc(ex, ey, Math.max(0.3, r * 0.075), 0, 6.3);
        c.fillStyle = rgb(anC);
        c.fill();
    }
    c.restore();
}

function headPos(f, wilt) {
    if (wilt <= 0.001) return [f.hx, f.hy];
    var out = wilt * ((f.hx - 50) * 0.1 + (f.hx < 50 ? -1 : 1) * (1.0 + f.seed * 1.2));
    var drop = wilt * (12 + f.seed * 12);
    var nx = clamp(f.hx + out, 11, 89);
    return [nx, f.hy + drop];
}

function drawStem(c, f, p, wilt, sway) {
    if (p <= 0.01) return;
    var hp = headPos(f, wilt);
    var hx = hp[0] + Math.sin(sway + f.ph) * wilt * 0.8;
    var hy = hp[1];
    var mx = (f.bx + hx) / 2, my = (f.by + hy) / 2;
    var bend = f.bend + wilt * (f.hx < 50 ? -1 : 1) * 0.75;
    var cxp = mx + bend * (hy - f.by) * 0.42;
    var cyp = my + bend * (hx - f.bx) * 0.42 - wilt * 7;
    var steps = 16, i, t, x, y, px = 0, py = 0;
    var col = mixc(STEM, DUST, wilt * 0.7);
    c.beginPath();
    for (i = 0; i <= steps; i++) {
        t = (i / steps) * p;
        x = (1 - t) * (1 - t) * f.bx + 2 * (1 - t) * t * cxp + t * t * hx;
        y = (1 - t) * (1 - t) * f.by + 2 * (1 - t) * t * cyp + t * t * hy;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
        px = x; py = y;
    }
    c.lineWidth = 1.15;
    c.lineCap = 'round';
    c.strokeStyle = rgb(col);
    c.stroke();
    c.lineWidth = 0.55;
    c.strokeStyle = rgb(mixc(col, [255, 255, 255], 0.28), 0.5);
    c.stroke();
    return [px, py];
}

function drawBlade(c, b, p, wilt) {
    if (p <= 0.01) return;
    var ang = b.ang * (1 + wilt * 0.55) + (b.x < 50 ? -1 : 1) * wilt * 0.25;
    var len = b.len * lerp(0.1, 1, p) * (1 - wilt * 0.14);
    var col = mixc(b.ink, DUST, wilt * 0.75);
    c.save();
    c.translate(b.x, b.y);
    c.rotate(ang);
    c.beginPath();
    c.moveTo(-b.wid / 2, 0);
    c.quadraticCurveTo(-b.wid * 0.95, -len * 0.55, 0, -len);
    c.quadraticCurveTo(b.wid * 0.95, -len * 0.55, b.wid / 2, 0);
    c.closePath();
    c.fillStyle = rgb(col);
    c.fill();
    c.beginPath();
    c.moveTo(-b.wid * 0.12, -2);
    c.quadraticCurveTo(-b.wid * 0.3, -len * 0.55, 0, -len * 0.96);
    c.lineWidth = 0.5;
    c.strokeStyle = rgb(mixc(col, [255, 255, 255], 0.3), 0.4);
    c.stroke();
    c.restore();
}

// ---------------------------------------------------------- baby's breath
function drawBaby(c, p, wilt, front) {
    if (p <= 0.001) return;
    var col = mixc([255, 250, 245], MAUVE_L, wilt * 0.5);
    for (var i = 0; i < BABY.length; i++) {
        var b = BABY[i];
        if (!!b.front !== !!front) continue;
        var pp = clamp((p - b.d) / 0.45, 0, 1);
        if (pp <= 0.01) continue;
        c.globalAlpha = pp * b.a * 0.55;
        c.beginPath();
        c.moveTo(b.x + b.s * 0.3, b.y + b.s * 3.2);
        c.lineTo(b.x, b.y);
        c.lineWidth = 0.22;
        c.strokeStyle = rgb(mixc([210, 232, 200], MAUVE_L, wilt * 0.5), 0.8);
        c.stroke();
        c.globalAlpha = pp * b.a;
        c.beginPath();
        c.arc(b.x, b.y, b.s, 0, 6.3);
        c.fillStyle = rgb(col, 0.95);
        c.fill();
        if (b.s > 0.85) {
            c.beginPath();
            c.arc(b.x + b.s * 0.75, b.y - b.s * 0.6, b.s * 0.55, 0, 6.3);
            c.fill();
            c.beginPath();
            c.arc(b.x - b.s * 0.7, b.y - b.s * 0.35, b.s * 0.45, 0, 6.3);
            c.fill();
        }
    }
    c.globalAlpha = 1;
}

// ------------------------------------------------------------- falling petals
var PETALS = [];
var petalsOn = 0;

function spawnPetal(fromWilt) {
    var x = 22 + Math.random() * 56;
    var y = 26 + Math.random() * 22;
    var col = fromWilt ? mixc(MAUVE_L, MAUVE, Math.random() * 0.7) : hex(PINKS[Math.floor(Math.random() * PINKS.length)]);
    PETALS.push({
        x: x,
        y: y,
        vy: 2.2 + Math.random() * 2.6,
        vx: (Math.random() - 0.5) * 2.4,
        rot: Math.random() * 6.3,
        vr: (Math.random() - 0.5) * 2.2,
        s: 1.2 + Math.random() * 1.1,
        col: col,
        ph: Math.random() * 6.3,
        life: 0
    });
}

function drawPetals(c, dt, wilt) {
    for (var i = PETALS.length - 1; i >= 0; i--) {
        var p = PETALS[i];
        p.life += dt;
        p.y += p.vy * dt * 0.6;
        p.x += Math.sin(p.ph + p.life * 2.2) * 0.5 + p.vx * dt * 0.4;
        p.rot += p.vr * dt;
        if (p.y > DH + 6) { PETALS.splice(i, 1); continue; }
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.beginPath();
        c.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, 6.3);
        c.fillStyle = rgb(p.col, clamp(1.4 - p.life * 0.12, 0.25, 1) * 0.85);
        c.fill();
        c.restore();
    }
}

// ---------------------------------------------------------------- the state
var S = {
    wrap: 0, baby: 0, leaves: 0, bloom: 0, wilt: 0, fall: 0, grow: 0,
    stems: new Array(N).fill(0),
    blades: new Array(9).fill(0)
};

var bgPat = null;

function layout() {
    var st = cv.parentNode.getBoundingClientRect();
    var w = Math.max(1, Math.round(st.width / PIX));
    var h = Math.max(1, Math.round(st.height / PIX));
    if (w !== W || h !== H) {
        W = w; H = h;
        cv.width = W; cv.height = H;
        ctx.imageSmoothingEnabled = false;
    }
    // one vertical order that holds: bouquet, dedication, code panel, characters, countdown
    var SH = stageH();
    var panelEl2 = document.getElementById('panel');
    var dedTopCss;
    if (mobileCol()) {
        dedTopCss = Math.round(SH * 0.50);
        if (panelEl2) {
            panelEl2.style.top = Math.round(SH * 0.53) + 'px';
            panelEl2.style.bottom = 'auto';
            panelEl2.style.height = Math.round(SH * 0.11) + 'px';
        }
        if (dedEl) {
            var pTop = panelEl2 ? Math.round(panelEl2.offsetTop) : Math.round(SH * 0.53);
            dedEl.style.top = 'auto';
            dedEl.style.bottom = Math.round(SH - pTop + 10) + 'px';
        }
    } else {
        var panelPx = panelEl2 ? panelEl2.offsetHeight + 39 : 0;
        if (dedEl) dedEl.style.bottom = Math.round(SH - bandBottom() + 172) + 'px';
        dedTopCss = SH - (panelPx + 16) - 34;
    }
    var free = mobileCol() ? Math.max(24, Math.round(dedTopCss / PIX) - 6)
                           : (H - (panelEl2 ? (panelEl2.offsetHeight + 39) : 0) / PIX);
    if (!mobileCol() && free < H * 0.45) free = H;
    K = Math.min(W / DW, free / DH) * (mobileCol() ? 0.99 : 0.97);
    OX = (W - DW * K) / 2;
    OY = mobileCol() ? Math.max(2, (free - DH * K) / 2) : (free - DH * K) / 2 + H * 0.012;
    if (!bgPat) {
        var tile = buildTile();
        bgPat = ctx.createPattern(tile, 'repeat');
    }
}


// ---------------------------------------------------------------- backdrop
var BG_CACHE = null, BG_W = 0, BG_H = 0;
function bgHex(h) { return [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)]; }
function bgMix(a, b, t) { return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t]; }
function bgRgb(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function bgGlow(c, W, H, cols) {
    var gx = OX + 50 * K, gy = OY + 60 * K;
    var g = c.createRadialGradient(gx, gy, 2, gx, gy, 56 * K);
    g.addColorStop(0, cols[0]); g.addColorStop(0.55, cols[1]); g.addColorStop(1, cols[2]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
}

function paintBg(c, W, H) {
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#04081c'); g.addColorStop(0.35, '#081132'); g.addColorStop(0.70, '#0b1330'); g.addColorStop(1, '#04060f');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    var rnd = mulberry32(20260101);
    for (var y = 1; y < H; y += 3) {
        for (var x = 1; x < W; x += 3) {
            if (rnd() < 0.58) continue;
            var px = x + ((rnd() * 3) | 0), py = y + ((rnd() * 3) | 0);
            var t = rnd(), a = 0.20 + rnd() * 0.72;
            if (t > 0.978) {
                c.fillStyle = 'rgba(226,236,255,' + (a * 0.92).toFixed(3) + ')';
                c.fillRect(px - 1, py, 3, 1); c.fillRect(px, py - 1, 1, 3);
            } else {
                c.fillStyle = (t > 0.86 ? 'rgba(196,214,255,' : 'rgba(255,255,255,') + a.toFixed(3) + ')';
                c.fillRect(px, py, 1, 1);
            }
        }
    }
    var v = c.createRadialGradient(W/2, H*0.44, Math.min(W,H)*0.10, W/2, H*0.52, Math.max(W,H)*0.82);
    v.addColorStop(0, 'rgba(4,7,20,0.02)'); v.addColorStop(1, 'rgba(3,5,15,0.86)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    bgGlow(c, W, H, ['rgba(120,150,255,0.28)', 'rgba(72,92,205,0.11)', 'rgba(4,7,20,0)']);
}

function drawBackdropOpt(ctx, W, H) {
    if (!BG_CACHE || BG_W !== W || BG_H !== H) {
        BG_CACHE = document.createElement('canvas');
        BG_CACHE.width = W; BG_CACHE.height = H; BG_W = W; BG_H = H;
        paintBg(BG_CACHE.getContext('2d'), W, H);
    }
    ctx.drawImage(BG_CACHE, 0, 0);
}

function render(dt) {
    var t = S.clock || 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawBackdropOpt(ctx, W, H);

    ctx.setTransform(K, 0, 0, K, OX, OY);
    var bfOn = S.grow > 0.5;
    if (bfOn) drawButterfly(ctx, S.clock || 0, S.wilt, true);
    ctx.save();
    ctx.translate(S.bqX || 0, S.bqY || 0);
    ctx.translate(50, 128); ctx.rotate(S.bqR || 0); var _bs = (S.bqS || 1) * 0.80; ctx.scale(_bs, _bs); ctx.translate(-50, -128);
    if (!S.gone && (S.art || 0) < 1.5) {
        if ((S.art || 0) > 0.5) { drawBouquet(ctx, S.grow, S.wilt); }
        else { LILYART.draw(ctx, DW, DH, LILYM, S.grow * LILYART.GROW_END, 1, S.wilt, true); }
    }
    ctx.restore();
    if ((S.deadOn || 0) > 0.5) {
        if ((S.basketOn || 0) > 0.5) { drawBinBack(ctx, 2, S.bx, S.by, S.bs); }
        ctx.save();
        ctx.translate(S.deadX, S.deadY);
        ctx.translate(50, 128); ctx.rotate(S.deadR); ctx.scale(S.deadS, S.deadS); ctx.translate(-50, -128);
        LILYART.draw(ctx, DW, DH, LILYM, LILYART.GROW_END, 1, 1, true);
        ctx.restore();
    }
    if ((S.basketOn || 0) > 0.5) {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath(); ctx.ellipse(S.bx, S.by + 1, 26 * S.bs, 5.5 * S.bs, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.20)';
        ctx.beginPath(); ctx.ellipse(S.bx, S.by + 1, 40 * S.bs, 9 * S.bs, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        drawBinFront(ctx, 2, S.bx, S.by, S.bs);
    }
    if (bfOn) drawButterfly(ctx, S.clock || 0, S.wilt, false);
    if ((S.art || 0) < 0.5) { drawPetals(ctx, dt, S.wilt); } else { PETALS.length = 0; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
}


// ---------------------------------------------------------- the blue butterfly
var BF_BEAD = 0.72;
var BF_DEEP = [16, 44, 116];
var BF_MID = [44, 104, 216];
var BF_LIGHT = [138, 190, 250];
var BF_PALE = [222, 240, 255];

function bfBlob(ctx, cx, cy, rx, ry, rot, wilt, shade) {
    if (rx < BF_BEAD * 0.6 || ry < BF_BEAD * 0.6) return;
    var ca = Math.cos(rot), sa = Math.sin(rot);
    var n = Math.ceil(Math.max(rx, ry) / BF_BEAD) + 1;
    for (var i = -n; i <= n; i++) {
        for (var j = -n; j <= n; j++) {
            var u = i * BF_BEAD / rx, v = j * BF_BEAD / ry;
            var d = u * u + v * v;
            if (d > 1) continue;
            var lx = i * BF_BEAD, ly = j * BF_BEAD;
            var px = cx + lx * ca - ly * sa;
            var py = cy + lx * sa + ly * ca;
            var t = 0.66 - 0.5 * (v * 0.7 + u * 0.45 * (shade || 1));
            var col = [0, 0, 0];
            var c1 = mixc(BF_MID, BF_LIGHT, Math.max(0, Math.min(1, t)));
            col = c1;
            if (d > 0.62) col = mixc(col, BF_DEEP, (d - 0.62) * 1.9);
            if (wilt > 0.01) col = mixc(col, [148, 112, 138], wilt * 0.45);
            ctx.fillStyle = rgb(col);
            ctx.fillRect(Math.round(px), Math.round(py), Math.ceil(BF_BEAD), Math.ceil(BF_BEAD));
        }
    }
}

function drawOneButterfly(ctx, cx, cy, s, flap, wilt) {
    var dir, side;
    for (side = 0; side < 2; side++) {
        dir = side ? 1 : -1;
        bfBlob(ctx, cx + dir * 6.6 * s, cy - 3.4 * s, 7.2 * s * flap, 5.6 * s, dir * 0.34, wilt, dir);
        bfBlob(ctx, cx + dir * 5.2 * s, cy + 3.6 * s, 5.0 * s * flap, 4.2 * s, dir * 0.14, wilt, dir);
    }
    var half = Math.max(2, Math.round(5.2 * s / BF_BEAD));
    var k;
    for (k = -half; k <= half; k++) {
        var bw = (k === -half || k === half) ? 1 : 2;
        for (var q = 0; q < bw; q++) {
            var col = mixc(BF_DEEP, BF_LIGHT, 0.35 - 0.25 * Math.abs(k) / half);
            if (wilt > 0.01) col = mixc(col, [148, 112, 138], wilt * 0.45);
            ctx.fillStyle = rgb(col);
            ctx.fillRect(Math.round(cx + (q - 0.5) * BF_BEAD), Math.round(cy + k * BF_BEAD), Math.ceil(BF_BEAD), Math.ceil(BF_BEAD));
        }
    }
    for (side = 0; side < 2; side++) {
        dir = side ? 1 : -1;
        ctx.fillStyle = rgb(mixc(BF_DEEP, BF_LIGHT, 0.5));
        ctx.fillRect(Math.round(cx + dir * 1.5 * s), Math.round(cy - 6.2 * s), Math.ceil(BF_BEAD), Math.ceil(BF_BEAD));
        ctx.fillRect(Math.round(cx + dir * 2.6 * s), Math.round(cy - 7.6 * s), Math.ceil(BF_BEAD), Math.ceil(BF_BEAD));
    }
}

// A few small butterflies, each on its own slow loop round the bouquet.
var BF_FLOCK = [
    { r: 69, ry: 37, cy: 50, sp: 0.55, ph: 0.6, s: 0.30, fl: 7.0 },
    { r: 61, ry: 29, cy: 60, sp: -0.72, ph: 2.5, s: 0.25, fl: 8.6 },
    { r: 77, ry: 43, cy: 44, sp: 0.43, ph: 4.2, s: 0.33, fl: 6.2 },
    { r: 65, ry: 33, cy: 66, sp: -0.38, ph: 5.4, s: 0.24, fl: 9.4 }
];

function drawButterfly(ctx, t, wilt, back) {
    for (var i = 0; i < BF_FLOCK.length; i++) {
        var f = BF_FLOCK[i];
        var ang = t * f.sp + f.ph;
        var depth = Math.sin(ang);
        if ((depth < 0) !== !!back) continue;
        var s = f.s * (0.88 + 0.2 * (depth * 0.5 + 0.5));
        var flap = 0.30 + 0.70 * Math.abs(Math.sin(t * f.fl + f.ph));
        var bx = 50 + Math.cos(ang) * f.r, by = f.cy + depth * f.ry;
        // never over the flowers: in front, they only show while they are round the outside
        if (!back && Math.abs(bx - 50) < 45 && by > 17 && by < 82) continue;
        drawOneButterfly(ctx, bx, by, s, flap, wilt);
    }
}

S.bloomArr = new Array(N).fill(0);
var LILYM = LILYART.build(7);
LILYM.petals = [];

// ------------------------------------------------------------------ tweens
var TWEENS = [];
function tween(o, k, to, dur, delay) {
    TWEENS.push({ o: o, k: k, from: o[k], to: to, dur: dur, delay: delay || 0, t: 0 });
}
function updateTweens(dt) {
    for (var i = TWEENS.length - 1; i >= 0; i--) {
        var w = TWEENS[i];
        if (w.delay > 0) { w.delay -= dt; continue; }
        w.t += dt;
        var k = smooth(0, 1, w.t / w.dur);
        w.o[w.k] = lerp(w.from, w.to, k);
        if (w.t >= w.dur) TWEENS.splice(i, 1);
    }
}

// ------------------------------------------------------------- the code lines
var KEYWORDS = { 'const': 1, 'let': 1, 'for': 1, 'of': 1, 'new': 1, 'return': 1, 'if': 1 };
var TOK_RE = /\/\/.*$|"(?:[^"\\]|\\.)*"|\b(?:const|let|for|of|new|if|return)\b|\b\d+\b|[A-Za-z_$][\w$]*(?=\s*\()|[A-Za-z_$][\w$]*|[{}()[\];,.:=<>+\-*\/!]+|\s+|./g;

function tokenize(s) {
    var out = [], m;
    TOK_RE.lastIndex = 0;
    while ((m = TOK_RE.exec(s))) {
        var v = m[0];
        var cls = '';
        if (v.slice(0, 2) === '//') cls = 'c';
        else if (v.charAt(0) === '"') cls = 's';
        else if (KEYWORDS[v]) cls = 'k';
        else if (/^\d+$/.test(v)) cls = 'n';
        else if (/^[A-Za-z_$]/.test(v) && /^\s*\(/.test(s.slice(m.index + v.length))) cls = 'f';
        else if (/^[{}()[\];,.:=<>+\-*\/!]+$/.test(v)) cls = 'p';
        out.push([cls, v]);
        if (v === '') TOK_RE.lastIndex++;
    }
    return out;
}

function L(text, act) { return { toks: tokenize(text), act: act }; }

var LINES = [
    L('// I couldn\'t hand you flowers today,'),
    L('// so I grew you some.'),
    L(''),
    L('const bouquet = new Bouquet();'),
    L(''),
    L('// wrap it up'),
    L('bouquet.wrap("kraft");', function () { tween(S, 'grow', 0.30, 2.4); }),
    L(''),
    L('// plant the stems'),
    L('for (let i = 0; i < 13; i++) {'),
    L('  bouquet.stem(i, { bend: 0.12 });', function () { tween(S, 'grow', 0.34, 1.0); }),
    L('}'),
    L(''),
    L('// let the leaves out'),
    L('bouquet.leaves("green");', function () { tween(S, 'grow', 0.58, 2.4); }),
    L(''),
    L('// now the lilies'),
    L('for (const l of bouquet.lilies) {'),
    L('  l.color = "pink";', function () { tween(S, 'grow', 0.74, 1.8); }),
    L('  l.bloom();', function () { tween(S, 'grow', 0.90, 1.6); }),
    L('}'),
    L(''),
    L('bouquet.babys_breath();', function () {
        tween(S, 'grow', 1.0, 1.8);
        at(function () { AUD.voice('him'); sayRight('All of this grew for you.'); }, 0);
        at(function () { AUD.voice('her'); say('no way. seriously?'); }, 60);
        at(function () { AUD.voice('him'); sayRight('every single one.'); }, 60);
        at(function () { AUD.voice('him'); sayRight('Take your time.'); }, 60);
    }),
    L('bouquet.petals.fall();', function () { petalsOn = true; }),
    L('')
];

function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function htmlUpTo(toks, n) {
    var out = '', left = n, i;
    for (i = 0; i < toks.length && left > 0; i++) {
        var v = toks[i][1].slice(0, left);
        left -= toks[i][1].length;
        if (v) out += toks[i][0] ? '<span class="tok-' + toks[i][0] + '">' + esc(v) + '</span>' : esc(v);
    }
    return out;
}

// ------------------------------------------------------------------- the DOM
var codeEl = document.getElementById('code');
var panelEl = document.getElementById('panel');
// the characters are re-seated whenever the panel opens, closes, collapses or the page resizes
if (panelEl && window.MutationObserver) {
    new MutationObserver(function () {
        // the panel slides and folds, so its resting box is only known a few frames later:
        // re-seat on each of these, not once at the class change
        [0, 60, 140, 260, 420, 700].forEach(function (d) {
            setTimeout(function () { layout(); reclampChars(); }, d);
        });
    }).observe(panelEl, { attributes: true, attributeFilter: ['class', 'style'] });
}
if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function () { setTimeout(function () { layout(); reclampChars(); }, 0); });
}
var introEl = document.getElementById('intro');
var wordsEl = document.getElementById('words');
var dedEl = document.getElementById('ded');
var countEl = document.getElementById('count');
var clockEl = document.getElementById('clock');
var skipEl = document.getElementById('skip');
var startEl = document.getElementById('start');

var gen = 0;
var mode = 'intro';     // intro | typing | done
var wiltStarted = false;
var wiltPetals = false;

function makeRow(i) {
    var row = document.createElement('div');
    row.className = 'row';
    var ln = document.createElement('span');
    ln.className = 'ln';
    ln.textContent = String(i + 1);
    var tx = document.createElement('span');
    tx.className = 'tx';
    row.appendChild(ln);
    row.appendChild(tx);
    codeEl.appendChild(row);
    return tx;
}

function typeLine(i, myGen) {
    if (myGen !== gen) return;
    if (i >= LINES.length) { finish(); return; }
    var line = LINES[i];
    var tx = makeRow(i);
    var text = line.toks.map(function (t) { return t[1]; }).join('');
    var n = 0;
    function paint() {
        tx.innerHTML = htmlUpTo(line.toks, n) + '<span class="caret"></span>';
        codeEl.scrollTop = codeEl.scrollHeight;
    }
    paint();
    function step() {
        if (myGen !== gen) return;
        if (n >= text.length) {
            var old = tx.querySelector('.caret');
            if (old) old.remove();
            if (line.act) line.act();
            // a finished line stays on screen long enough to actually read it
            var hold = text.length ? Math.max(1000, 520 + text.length * 32) : 520;
            setTimeout(function () { typeLine(i + 1, myGen); }, hold);
            return;
        }
        n++;
        paint();
        var ch = text.charAt(n - 1);
        setTimeout(step, ch === ' ' ? 22 : 14 + Math.random() * 12);
    }
    setTimeout(step, 55);
}

function finish() {
    if (mode === 'done') return;
    mode = 'done';
    skipEl.textContent = 'Replay';
    var caret = codeEl.querySelector('.caret');
    if (caret) caret.remove();
    if (pastMoment()) setTimeout(startWilt, 900);
}

function startSequence() {
    gen++;
    mode = 'typing';
    codeEl.innerHTML = '';
    typeLine(0, gen);
}

function resetAll() {
    seqReset();
    storyClearTimers();
    var i;
    S.wrap = 0; S.baby = 0; S.leaves = 0; S.bloom = 0; S.wilt = 0; S.grow = 0;
    for (i = 0; i < S.stems.length; i++) S.stems[i] = 0;
    for (i = 0; i < S.blades.length; i++) S.blades[i] = 0;
    for (i = 0; i < S.bloomArr.length; i++) S.bloomArr[i] = 0;
    TWEENS.length = 0;
    PETALS.length = 0;
    petalsOn = false;
    wiltPetals = false;
    wiltStarted = false;
    mode = 'intro';
    wordsEl.classList.remove('is-in');
    dedEl.classList.remove('is-in');
    countEl.classList.remove('is-gone');
    var wl0 = document.getElementById('wiltline');
    if (wl0) { wl0.classList.remove('is-in'); wl0.innerHTML = ''; }
    panelEl.classList.remove('is-in');
    panelEl.setAttribute('aria-hidden', 'true');
    introEl.classList.remove('is-gone');
    skipEl.textContent = 'Skip';
    codeEl.innerHTML = '';
    gen++;
}

function jumpToEnd() {
    gen++;
    var i;
    codeEl.innerHTML = '';
    for (i = 0; i < LINES.length; i++) {
        var tx = makeRow(i);
        tx.innerHTML = htmlUpTo(LINES[i].toks, 1e9);
    }
    codeEl.scrollTop = codeEl.scrollHeight;
    S.wrap = 1; S.baby = 1; S.leaves = 1; S.grow = 1;
    for (i = 0; i < S.stems.length; i++) S.stems[i] = 1;
    for (i = 0; i < S.blades.length; i++) S.blades[i] = 1;
    for (i = 0; i < S.bloomArr.length; i++) S.bloomArr[i] = 1;
    TWEENS.length = 0;
    petalsOn = true;
    mode = 'done';
    skipEl.textContent = 'Replay';
    if (pastMoment()) startWilt();
}

function startWilt() {
    if (wiltStarted) return;
    wiltStarted = true;
    tween(S, 'wilt', 1, 3.0);
    petalsOn = true;
    wiltPetals = true;
    // first line shows the real local time the moment the act begins
    var w1 = document.getElementById('w1');
    if (w1) {
        var now = new Date();
        var hh = now.getHours() % 12; if (hh === 0) hh = 12;
        var mm = now.getMinutes(); if (mm < 10) mm = '0' + mm;
        w1.textContent = "It's " + hh + ':' + mm + '. New year, same thing on my mind.';
    }
    countEl.classList.add('is-gone');
    countEl.style.display = 'none';
    hush();
    var wl1 = document.getElementById('wiltline');
    if (wl1) wl1.classList.remove('is-in');
    // clear the old layer before the new one draws: the dedication and the code panel leave
    // at once and quickly, so nothing is left in the band the wilt text is about to take
    dedEl.style.transition = 'opacity .18s ease';
    dedEl.classList.remove('is-in');
    panelEl.style.transition = 'opacity .2s ease, transform .2s ease';
    panelEl.classList.remove('is-in');
    panelEl.setAttribute('aria-hidden', 'true');
    // then the wilt line comes in, in its own band below where the dedication sat
    var wl = document.getElementById('wiltline');
    if (wl) {
        wl.innerHTML = "Tulips don't die when they droop. They just go deeper.<br>This isn't an ending. It's the deeper part.";
        at(function () { wl.classList.add('is-in'); }, 420);
    }
}

function pastMoment() {
    return FORCE_WILT || params.has('full') || Date.now() >= TARGET;
}

// ------------------------------------------------------------------ countdown
function pad(n) { return n < 10 ? '0' + n : String(n); }
function tickClock() {
    var d = TARGET - Date.now();
    if (d <= 0) {
        countEl.classList.add('is-gone');
        if (!wiltStarted && mode === 'done') startWilt();
        return;
    }
    var s = Math.floor(d / 1000);
    var days = Math.floor(s / 86400);
    var h = Math.floor((s % 86400) / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = s % 60;
    clockEl.textContent = (days > 0 ? days + 'd ' : '') + pad(h) + ':' + pad(m) + ':' + pad(sec);
}

// --------------------------------------------------------------------- boot
function boot() {
    layout();
    buildScene();
    var last = performance.now();
    function frame(now) {
        var dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        S.clock = (S.clock || 0) + dt;
        updateTweens(dt);
        if (petalsOn && Math.random() < dt * 2.1) spawnPetal(wiltPetals);
        render(dt);
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    tickClock();
    setInterval(tickClock, 500);

    startEl.addEventListener('click', function () {
        seqReset();
        introEl.classList.add('is-gone');
        panelEl.classList.add('is-in');
        panelEl.setAttribute('aria-hidden', 'false');
        setTimeout(function () { dedEl.classList.add('is-in'); }, 900);
        setTimeout(function () { if (mode === 'intro') startSequence(); }, 420);
    });

    skipEl.addEventListener('click', function () {
        seqReset();
        if (mode === 'typing') { jumpToEnd(); return; }
        resetAll();
        setTimeout(function () {
            introEl.classList.add('is-gone');
            panelEl.classList.add('is-in');
            panelEl.setAttribute('aria-hidden', 'false');
            dedEl.classList.add('is-in');
            startSequence();
        }, 60);
    });

    window.addEventListener('resize', function () { layout(); reclampChars(); });
    window.addEventListener('orientationchange', function () { setTimeout(function () { layout(); reclampChars(); }, 120); });
}

// ------------------------------------------- the moment she first opened it
function two(n) { return (n < 10 ? '0' : '') + n; }
function stampOf(ms) { var d = new Date(ms); return two(d.getHours()) + ':' + two(d.getMinutes()); }
function firstOpenMoment() {
    var key = 'bouquet.open.v1';
    var now = Date.now(), saved = 0;
    try { saved = parseInt(localStorage.getItem(key), 10) || 0; } catch (e) { saved = 0; }
    if (!saved) {
        saved = now;
        try { localStorage.setItem(key, String(saved)); } catch (e) {}
    }
    // if she peeked before midnight, the line carries the moment the page flipped over
    return Math.max(saved, TARGET);
}
(function () {
    var w1 = document.getElementById('w1');
    if (w1) w1.textContent = "It's " + stampOf(firstOpenMoment()) + ". New year, same thing on my mind.";
})();

/* Procedural pixel bouquet: peonies, small roses, baby's breath, eucalyptus,
   lavender tissue wrap, satin bow. Drawn on an art-pixel grid so it stays crisp.
   drawBouquet(ctx, grow, wilt)  - caller sets the transform so 1 unit = 1 art px. */
(function (global) {
    var DW = 100, DH = 128;

    function mix(a, b, t) {
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
    function rgb(c) {
        return 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
    }
    function lighter(css, f) {
        var m = /rgb\((\d+),(\d+),(\d+)\)/.exec(css);
        if (!m) return css;
        return 'rgb(' + Math.min(255, Math.round(m[1] * f)) + ',' + Math.min(255, Math.round(m[2] * f)) + ',' + Math.min(255, Math.round(m[3] * f)) + ')';
    }
    function darker(css, f) {
        var m = /rgb\((\d+),(\d+),(\d+)\)/.exec(css);
        if (!m) return css;
        return 'rgb(' + Math.round(m[1] * f) + ',' + Math.round(m[2] * f) + ',' + Math.round(m[3] * f) + ')';
    }
    function smooth(v, a, b) {
        if (a === undefined) { a = 0; b = 1; }
        var t = (v - a) / (b - a);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        return t * t * (3 - 2 * t);
    }
    function mulberry(seed) {
        var a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) >>> 0;
            var t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    /* palette: [fresh, wilted] */
    var PAL = {
        paper0: [[242, 236, 251], [208, 202, 218]],
        paper1: [[222, 210, 240], [186, 178, 202]],
        paper2: [[193, 177, 222], [162, 154, 182]],
        paper3: [[166, 148, 200], [136, 128, 160]],
        paper4: [[140, 124, 176], [112, 104, 136]],
        bow0:   [[250, 214, 224], [200, 176, 190]],
        bow1:   [[236, 176, 194], [176, 138, 154]],
        bow2:   [[208, 136, 158], [146, 108, 126]],
        bow3:   [[170, 100, 124], [112, 80, 98]],
        stem0:  [[124, 154, 112], [118, 130, 112]],
        stem1:  [[88, 118, 84], [92, 100, 88]],
        leaf0:  [[158, 182, 148], [152, 160, 138]],
        leaf1:  [[118, 148, 116], [120, 130, 116]],
        euc0:   [[186, 206, 188], [168, 176, 168]],
        euc1:   [[150, 176, 156], [140, 148, 142]],
        euc2:   [[112, 140, 120], [112, 120, 114]],
        pnyHi:  [[255, 236, 243], [212, 192, 208]],
        pny0:   [[252, 205, 222], [198, 164, 184]],
        pny1:   [[246, 180, 204], [186, 148, 172]],
        pny2:   [[238, 154, 184], [172, 132, 158]],
        pny3:   [[222, 118, 154], [150, 110, 138]],
        pny4:   [[196, 84, 124], [124, 88, 118]],
        pny5:   [[164, 58, 96], [98, 66, 98]],
        thr0:   [[178, 72, 100], [104, 62, 90]],
        thr1:   [[146, 48, 76], [78, 44, 68]],
        warm0:  [[246, 200, 118], [196, 164, 112]],
        warm1:  [[224, 160, 68], [166, 128, 82]],
        rose0:  [[252, 214, 226], [200, 172, 190]],
        rose1:  [[244, 172, 194], [186, 146, 168]],
        rose2:  [[228, 130, 158], [162, 118, 142]],
        rose3:  [[198, 84, 116], [128, 88, 114]],
        rose4:  [[160, 54, 86], [100, 64, 92]],
        bb0:    [[255, 255, 255], [226, 218, 232]],
        bb1:    [[226, 218, 238], [186, 178, 200]],
        bb2:    [[232, 192, 96], [182, 152, 96]]
    };
    /* wilt tone variants: 0 = original, 1 = deeper plum, 2 = deepest plum.
       Only the blooms shift to plum; paper and greenery keep their own dead tones. */
    var VARIANT = 0;
    var ANCHOR = [[0, 0, 0], [152, 86, 154], [108, 50, 118]];
    var AMT = [0, 0.70, 0.86];
    /* TONE: continuous colour shift of the fresh petals, 0 = pink, 1 = the blue-mauve.
       Same geometry at every value; only the colour moves. */
    var TONE = 0;
    var SCATTER = 1;   // 0 = the wilt never drops petals: colour only
    function fresh(n) {
        var c = PAL[n][0];
        if (TONE > 0 && /^(pny|rose|thr|warm)/.test(n)) c = mix(c, ANCHOR[2], AMT[2] * TONE);
        return c;
    }
    function wilted(n) {
        var base = PAL[n][1];
        if (VARIANT === 0 || !/^(pny|rose|thr|warm)/.test(n)) return base;
        return mix(fresh(n), ANCHOR[VARIANT], AMT[VARIANT]);
    }
    function col(n, w) { return rgb(mix(fresh(n), wilted(n), w)); }
    global.setBouquetWiltTone = function (v) { VARIANT = v | 0; };
    global.setBouquetScatter = function (v) { SCATTER = v ? 1 : 0; };
    global.setBouquetTone = function (f) { TONE = f < 0 ? 0 : f > 1 ? 1 : f; };
    global.getBouquetTone = function () { return TONE; };
    global.setBouquetSeparation = function (v) { SEP = v ? 1 : 0; };
    global.getBouquetWiltTone = function () { return VARIANT; };

    /* ---------- primitives ---------- */
    function px(c, x, y, s) {
        c.fillStyle = s;
        c.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    function ell(c, cx, cy, rx, ry, s) {
        c.fillStyle = s;
        var y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
        for (var y = y0; y <= y1; y++) {
            var dy = (y + 0.5 - cy) / ry;
            if (dy < -1 || dy > 1) continue;
            var hw = rx * Math.sqrt(1 - dy * dy);
            c.fillRect(Math.round(cx - hw), y, Math.max(1, Math.round(hw * 2)), 1);
        }
    }
    function poly(c, pts, s) {
        c.fillStyle = s;
        var minY = 1e9, maxY = -1e9, i;
        for (i = 0; i < pts.length; i++) { if (pts[i][1] < minY) minY = pts[i][1]; if (pts[i][1] > maxY) maxY = pts[i][1]; }
        for (var y = Math.round(minY); y <= Math.round(maxY); y++) {
            var xs = [];
            for (i = 0; i < pts.length; i++) {
                var p1 = pts[i], p2 = pts[(i + 1) % pts.length];
                if ((p1[1] <= y && p2[1] > y) || (p2[1] <= y && p1[1] > y)) {
                    xs.push(p1[0] + (y - p1[1]) * (p2[0] - p1[0]) / (p2[1] - p1[1]));
                }
            }
            xs.sort(function (a, b) { return a - b; });
            for (var k = 0; k + 1 < xs.length; k += 2) {
                var xa = Math.round(xs[k]), xb = Math.round(xs[k + 1]);
                for (var x = xa; x <= xb; x++) c.fillRect(x, y, 1, 1);
            }
        }
    }
    function curve(c, x0, y0, x1, y1, x2, y2, s, wid) {
        c.fillStyle = s;
        var steps = Math.max(4, Math.round(Math.abs(y2 - y0) + Math.abs(x2 - x0)) * 2);
        for (var i = 0; i <= steps; i++) {
            var t = i / steps, u = 1 - t;
            var x = u * u * x0 + 2 * u * t * x1 + t * t * x2;
            var y = u * u * y0 + 2 * u * t * y1 + t * t * y2;
            c.fillRect(Math.round(x), Math.round(y), wid || 1, 1);
        }
    }
    function line(c, x0, y0, x1, y1, s, wid) {
        c.fillStyle = s;
        var steps = Math.max(2, Math.round(Math.abs(x1 - x0) + Math.abs(y1 - y0)) * 2);
        for (var i = 0; i <= steps; i++) {
            var t = i / steps;
            c.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), wid || 1, 1);
        }
    }

    /* one petal: base at (bx,by), growing along ang for len, half-width wid */
    function petal(c, bx, by, ang, len, wid, tone, hi, lo) {
        var ca = Math.cos(ang), sa = Math.sin(ang);
        var steps = Math.max(3, Math.round(len * 1.6));
        for (var i = 0; i <= steps; i++) {
            var t = i / steps;
            var d = t * len;
            var hw = wid * Math.pow(Math.sin(Math.PI * (0.16 + 0.84 * t)), 0.55) * (1 - 0.1 * t);
            var cx = bx + ca * d, cy = by + sa * d;
            var n = Math.max(1, Math.round(hw * 2));
            for (var j = 0; j <= n; j++) {
                var u = (j / n) * 2 - 1;
                var edge = (j === n);
                c.fillStyle = (i === 0 || edge) ? lo : (i === steps ? hi : tone);
                c.fillRect(Math.round(cx - sa * u * hw), Math.round(cy + ca * u * hw), 1, 1);
            }
        }
    }

    /* a scalloped ring of petals: fills the annulus rIn..rOut with lobes */
    function band(c, cx, cy, rIn, rOut, lobes, phase, tone, hi, lo, amp, squash) {
        var steps = Math.max(40, Math.round(rOut * 14));
        var sq = squash === undefined ? 0.94 : squash;
        for (var i = 0; i <= steps; i++) {
            var th = i / steps * Math.PI * 2;
            var lob = Math.floor((lobes * th + phase) / (Math.PI * 2));
            var jit = 0.10 * Math.sin(lob * 12.9898 + 4.1414);
            var rr = rOut * (1 + amp * Math.sin(lobes * th + phase)) * (1 + jit);
            rr *= 1 + 0.035 * Math.sin(lobes * 3 * th + 1.3);
            var rin = Math.min(rIn * (1 + jit * 0.8), rr - 0.6);
            for (var r = rin; r <= rr; r += 0.45) {
                var x = cx + Math.cos(th) * r;
                var y = cy + Math.sin(th) * r * sq;
                var cc = tone;
                var upLeft = Math.cos(th) < 0.55 && Math.sin(th) < 0.55;
                if (r > rr - 0.8) cc = upLeft ? hi : tone;
                else if (r < rin + 0.9) cc = lo;
                px(c, x, y, cc);
            }
        }
    }

    /* a single petal with light/mid/dark shading across its width */
    function lobe(c, bx, by, ang, len, wid, cLight, cMid, cDark) {
        var ca = Math.cos(ang), sa = Math.sin(ang);
        var steps = Math.max(4, Math.round(len * 1.8));
        for (var i = 0; i <= steps; i++) {
            var t = i / steps;
            var d = t * len;
            var hw = wid * Math.pow(Math.sin(Math.PI * (0.14 + 0.86 * t)), 0.5) * (1 - 0.12 * t);
            var cx = bx + ca * d, cy = by + sa * d;
            var n = Math.max(2, Math.round(hw * 2));
            for (var j = 0; j <= n; j++) {
                var u = (j / n) * 2 - 1;
                var cc = cMid;
                if (u < -0.3) cc = cLight;
                else if (u > 0.5) cc = cDark;
                if (t > 0.86) cc = cLight;
                if (i === 0) cc = cDark;
                c.fillStyle = cc;
                c.fillRect(Math.round(cx - sa * u * hw), Math.round(cy + ca * u * hw), 1, 1);
            }
        }
    }

    /* ---------- flowers ---------- */
    /* a round petal tile: dark bottom edge, mid body, light upper-left */
    var SEP = 0;   // 1 = hard edges: every petal gets its own dark rim and stepped tones
    function tile(c, px2, py2, rx, ry, cL2, cL1, cMid, cD1, cD2) {
        if (!SEP) {
            ell(c, px2, py2 + 1.3, rx, ry, cD2);
            ell(c, px2, py2 + 0.6, rx, ry, cD1);
            ell(c, px2, py2, rx, ry, cMid);
            ell(c, px2 - rx * 0.10, py2 - ry * 0.16, rx * 0.88, ry * 0.84, cL1);
            ell(c, px2 - rx * 0.20, py2 - ry * 0.30, rx * 0.62, ry * 0.54, cL2);
            return;
        }
        // hard separation: a dark rim of its own, flat body, one light patch, one shadow patch
        var rim = darker(cD2, 0.50);
        ell(c, px2, py2 + 0.4, rx + 0.7, ry + 0.7, rim);        // hard dark outline
        ell(c, px2, py2, rx, ry, lighter(cMid, 1.46));          // flat, slightly lifted body
        ell(c, px2 + rx * 0.18, py2 + ry * 0.34, rx * 0.62, ry * 0.40, darker(cD1, 0.80));
        ell(c, px2 - rx * 0.16, py2 - ry * 0.24, rx * 0.58, ry * 0.52, lighter(cL1, 1.18));
    }

    function peony(c, cx, cy, r, w, open, seed) {
        var rnd = mulberry(seed);
        cy += w * r * 0.2;
        var sq = 0.95 - w * 0.15;
        var rings = [
            { n: 8, d: 0.60, rx: 0.42, ry: 0.34, l2: 'pny1', l1: 'pny2', mid: 'pny3', d1: 'pny4', d2: 'pny5', off: 0.20, at: 0.00 },
            { n: 6, d: 0.34, rx: 0.34, ry: 0.28, l2: 'pny0', l1: 'pny1', mid: 'pny2', d1: 'pny3', d2: 'pny4', off: 0.20 + Math.PI / 6, at: 0.16 },
            { n: 4, d: 0.16, rx: 0.24, ry: 0.20, l2: 'pnyHi', l1: 'pny0', mid: 'pny1', d1: 'pny3', d2: 'pny4', off: 0.9, at: 0.34 }
        ];
        ell(c, cx, cy, r * 0.88, r * 0.88 * sq, col('pny4', w));
        for (var i = 0; i < rings.length; i++) {
            var R = rings[i];
            var rev = smooth(open, R.at, R.at + 0.34);
            if (rev <= 0.02) continue;
            for (var k = 0; k < R.n; k++) {
                var a = R.off + k / R.n * Math.PI * 2 + (rnd() - 0.5) * 0.16;
                var dd = r * R.d * (0.72 + 0.28 * rev);
                var px2 = cx + Math.cos(a) * dd;
                var py2 = cy + Math.sin(a) * dd * sq + w * Math.sin(a) * r * 0.10;
                tile(c, px2, py2, r * R.rx * rev, r * R.ry * rev,
                    col(R.l2, w), col(R.l1, w), col(R.mid, w), col(R.d1, w), col(R.d2, w));
            }
        }
        if (open > 0.5) {
            var tr = smooth(open, 0.5, 0.9);
            ell(c, cx, cy, r * 0.20 * tr, r * 0.18 * tr * sq, col('thr0', w));
            ell(c, cx, cy + r * 0.02, r * 0.13 * tr, r * 0.11 * tr * sq, col('thr1', w));
            if (tr > 0.4) {
                var wn = 7;
                for (var z = 0; z < wn; z++) {
                    var za = z / wn * Math.PI * 2;
                    px(c, cx + Math.cos(za) * r * 0.07, cy + r * 0.01 + Math.sin(za) * r * 0.065 * sq, col('warm1', w));
                }
                px(c, cx - 0.6, cy - 0.4, col('warm0', w));
                px(c, cx + 0.8, cy + 0.2, col('warm0', w));
                px(c, cx, cy - 1, col('warm0', w));
            }
        }
    }

    function rose(c, cx, cy, r, w, open, seed) {
        cy += w * r * 0.25;
        var sq = 0.94 - w * 0.14;
        ell(c, cx, cy, r * 0.98, r * 0.98 * sq, col('rose3', w));
        var b1 = smooth(open, 0, 0.4);
        if (b1 > 0.02) {
            band(c, cx, cy, r * 0.52, r * (0.78 + 0.22 * b1), 5, 0.6,
                col('rose1', w), col('rose0', w), col('rose2', w), 0.13, sq);
        }
        var b2 = smooth(open, 0.22, 0.7);
        if (b2 > 0.02) {
            band(c, cx, cy, r * 0.20, r * (0.36 + 0.26 * b2), 4, 2.4,
                col('rose1', w), col('rose0', w), col('rose2', w), 0.12, sq);
        }
        if (open > 0.45) {
            var turns = 2.3, steps = Math.round(r * 10);
            for (var i = 0; i <= steps; i++) {
                var t = i / steps;
                var ang = t * turns * Math.PI * 2 + 0.4;
                var rad = r * (0.62 - 0.44 * t);
                px(c, cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * sq, col('rose2', w));
                px(c, cx + Math.cos(ang + Math.PI) * (rad + 1.0), cy + Math.sin(ang + Math.PI) * (rad + 1.0) * sq, col('rose0', w));
            }
            ell(c, cx, cy, r * 0.13, r * 0.12 * sq, col('rose3', w));
        }
    }

    function bb(c, cx, cy, sc, w, seed) {
        var rnd = mulberry(seed);
        curve(c, cx + (rnd() - 0.5) * 2, cy + 5 * sc, cx + (rnd() - 0.5) * 3, cy + 2.5 * sc, cx, cy, col('stem1', w), 1);
        var nb = 3 + Math.floor(rnd() * 2);
        for (var b = 0; b < nb; b++) {
            var bx = cx + (rnd() - 0.5) * 8 * sc;
            var by = cy - rnd() * 6 * sc;
            curve(c, cx, cy, cx + (bx - cx) * 0.5, by + 2 * sc, bx, by, col('stem1', w), 1);
            var nf = 3;
            for (var f = 0; f < nf; f++) {
                var fx = Math.round(bx + (f - 1) * 1.6 + (rnd() - 0.5) * 1.2);
                var fy = Math.round(by - 0.5 + Math.abs(f - 1) * -1.2 + (rnd() - 0.5) * 1.2);
                px(c, fx, fy + 2, col('bb1', w));
                c.fillStyle = col('bb0', w);
                c.fillRect(fx, fy, 2, 2);
                if (f === 1) px(c, fx + 0.5, fy + 0.5, col('bb2', w));
            }
        }
    }

    function euc(c, bx, by, ang, len, sc, w, seed) {
        var rnd = mulberry(seed);
        var ca = Math.cos(ang), sa = Math.sin(ang);
        for (var t = 0; t <= len; t += 0.6) px(c, bx + ca * t, by + sa * t, col('stem1', w));
        var nl = 5;
        for (var i = 1; i <= nl; i++) {
            var d = len * (i / (nl + 0.6));
            var side = i % 2 ? 1 : -1;
            var lx = bx + ca * d - sa * side * sc * 3.0;
            var ly = by + sa * d + ca * side * sc * 3.0;
            ell(c, lx, ly, sc * 2.3, sc * 2.9, col('euc0', w));
            ell(c, lx + 0.4, ly + sc * 0.9, sc * 1.7, sc * 1.5, col('euc1', w));
            px(c, lx - sc, ly - sc, col('euc2', w));
        }
    }

    /* ---------- paper ---------- */
    function wrap(c, w, g) {
        var grow = smooth(g, 0.02, 0.55);
        if (grow <= 0.01) return;
        var waistY = 94;
        var top = 56 + (1 - grow) * 26;
        var halfTop = 40 * grow;
        var halfMid = 40 * grow;
        var waistHalf = 12 * grow;
        // silhouette: wide at the top, in to the waist
        var outline = [
            [50 - halfTop, top + 2],
            [50 - halfTop * 0.55, top + 8],
            [50 + halfTop * 0.55, top + 8],
            [50 + halfTop, top + 2],
            [50 + halfMid, top + 22],
            [50 + waistHalf + 4, waistY - 4],
            [50 + waistHalf, waistY],
            [50 - waistHalf, waistY],
            [50 - waistHalf - 4, waistY - 4],
            [50 - halfMid, top + 22]
        ];
        var W = [50, waistY];
        var topPts = [
            [50 - halfTop, top + 2],
            [50 - halfTop * 0.55, top + 8],
            [50, top + 10],
            [50 + halfTop * 0.55, top + 8],
            [50 + halfTop, top + 2]
        ];
        var tones = ['paper3', 'paper1', 'paper2', 'paper1', 'paper3'];
        // base fill
        poly(c, outline, col('paper2', w));
        // panel shading by angle from the waist
        var y0 = Math.round(top), y1 = waistY;
        for (var y = y0; y <= y1; y++) {
            var xs = [];
            for (var i = 0; i < outline.length; i++) {
                var p1 = outline[i], p2 = outline[(i + 1) % outline.length];
                if ((p1[1] <= y && p2[1] > y) || (p2[1] <= y && p1[1] > y)) {
                    xs.push(p1[0] + (y - p1[1]) * (p2[0] - p1[0]) / (p2[1] - p1[1]));
                }
            }
            if (xs.length < 2) continue;
            xs.sort(function (q1, q2) { return q1 - q2; });
            for (var x = Math.round(xs[0]); x <= Math.round(xs[xs.length - 1]); x++) {
                var ang = Math.atan2(x - 50, Math.max(1, waistY - y));
                var ai = Math.round((ang + Math.PI / 2) / Math.PI * 4);
                ai = Math.max(0, Math.min(4, ai));
                var tone = tones[ai];
                if (Math.abs(ang - (-0.80)) < 0.06 || Math.abs(ang - (-0.40)) < 0.05 || Math.abs(ang) < 0.03 ||
                    Math.abs(ang - 0.40) < 0.05 || Math.abs(ang - 0.80) < 0.06) tone = 'paper4';
                if (y - top < 3) tone = 'paper0';
                px(c, x, y, col(tone, w));
            }
        }
        // creases
        for (var m = 1; m < topPts.length - 1; m++) {
            line(c, W[0], W[1] - 2, topPts[m][0], topPts[m][1], col('paper4', w), 1);
        }
        line(c, W[0], W[1] - 2, 50 - halfMid, top + 22, col('paper4', w), 1);
        line(c, W[0], W[1] - 2, 50 + halfMid, top + 22, col('paper4', w), 1);
        // rim highlight along the top edge
        for (var n = 0; n + 1 < topPts.length; n++) {
            line(c, topPts[n][0], topPts[n][1], topPts[n + 1][0], topPts[n + 1][1], col('paper0', w), 1);
        }
        // shadow under the flowers
        for (var sh2 = 0; sh2 < 4; sh2++) {
            var ysh = top + 3 + sh2 * 2;
            var halfSh = halfTop * (0.98 - 0.06 * sh2);
            line(c, 50 - halfSh, ysh, 50 + halfSh, ysh, col('paper4', w), 1);
        }
        // skirt below the waist
        var botY = 122;
        poly(c, [[50 - 15, waistY], [50 + 15, waistY], [50 + 13, botY], [50 - 13, botY]], col('paper2', w));
        poly(c, [[50 - 15, waistY], [50 - 5, waistY], [50 - 5, botY], [50 - 13, botY]], col('paper1', w));
        poly(c, [[50 + 5, waistY], [50 + 15, waistY], [50 + 13, botY], [50 + 5, botY]], col('paper3', w));
        line(c, 50 - 5, waistY + 1, 50 - 6, botY, col('paper4', w), 1);
        line(c, 50 + 5, waistY + 1, 50 + 6, botY, col('paper4', w), 1);
        line(c, 50 - 15, waistY, 50 + 15, waistY, col('paper4', w), 1);
    }

    function bow(c, w, g) {
        var gr = smooth(g, 0.35, 0.9);
        if (gr <= 0.02) return;
        var cy = 93;
        var k = 0.55 + 0.45 * gr;
        var lw = 18 * k, lh = 9.4 * k;
        // tails
        poly(c, [[50 - 4, cy + 2], [50 - 1, cy + 2], [50 - 4, 125], [50 - 12, 125]], col('bow1', w));
        poly(c, [[50 + 1, cy + 2], [50 + 4, cy + 2], [50 + 12, 125], [50 + 4, 125]], col('bow2', w));
        for (var t = 0; t < 2; t++) {
            var sg = t ? 1 : -1;
            for (var y = cy + 4; y < 125; y++) {
                var f = (y - cy) / (125 - cy);
                px(c, 50 + sg * (2.6 + f * 5.5), y, col('bow0', w));
            }
        }
        // loops: folded quads
        poly(c, [[50 - 2, cy - 2], [50 - lw * 0.55, cy - lh * 0.75], [50 - lw, cy - lh * 0.1], [50 - lw * 0.7, cy + lh * 0.75], [50 - 2, cy + 2]], col('bow1', w));
        poly(c, [[50 + 2, cy - 2], [50 + lw * 0.55, cy - lh * 0.75], [50 + lw, cy - lh * 0.1], [50 + lw * 0.7, cy + lh * 0.75], [50 + 2, cy + 2]], col('bow1', w));
        poly(c, [[50 - 2.5, cy - 2], [50 - lw * 0.5, cy - lh * 0.7], [50 - lw * 0.62, cy - lh * 0.25], [50 - 2.5, cy + 0.5]], col('bow0', w));
        poly(c, [[50 + 2.5, cy - 2], [50 + lw * 0.5, cy - lh * 0.7], [50 + lw * 0.58, cy - lh * 0.22], [50 + 2.5, cy + 0.5]], col('bow0', w));
        poly(c, [[50 - lw * 0.9, cy + lh * 0.15], [50 - lw * 0.6, cy + lh * 0.7], [50 - 3, cy + 2]], col('bow2', w));
        poly(c, [[50 + lw * 0.9, cy + lh * 0.15], [50 + lw * 0.6, cy + lh * 0.7], [50 + 3, cy + 2]], col('bow3', w));
        // knot
        poly(c, [[50 - 3.4, cy - 3], [50 + 3.4, cy - 3], [50 + 3, cy + 3], [50 - 3, cy + 3]], col('bow2', w));
        poly(c, [[50 - 2.4, cy - 2.4], [50 + 0.6, cy - 2.4], [50 - 0.4, cy + 1], [50 - 2.2, cy + 1]], col('bow0', w));
        px(c, 50 + 1.6, cy + 1.6, col('bow3', w));
    }

    /* ---------- composition ---------- */
    var cacheCv = null, cacheCtx = null, cacheG = -9, cacheW = -9, cacheV = -9, cacheS = -9, cacheT = -9, cacheX = -9;
    function draw(c, grow, wilt) {
        var g = Math.max(0, Math.min(1, grow));
        var w = Math.max(0, Math.min(1, wilt));
        if (!cacheCv && typeof document !== 'undefined') {
            cacheCv = document.createElement('canvas');
            cacheCv.width = DW; cacheCv.height = DH;
            cacheCtx = cacheCv.getContext('2d');
        }
        if (cacheCv) {
            var tq = Math.round(TONE * 32);
            if (Math.abs(g - cacheG) > 0.003 || Math.abs(w - cacheW) > 0.003 || cacheV !== VARIANT || cacheS !== SEP || cacheT !== tq || cacheX !== SCATTER) {
                cacheCtx.clearRect(0, 0, DW, DH);
                cacheCtx.imageSmoothingEnabled = false;
                paint(cacheCtx, g, w);
                cacheG = g; cacheW = w; cacheV = VARIANT; cacheS = SEP; cacheT = tq; cacheX = SCATTER;
            }
            c.save();
            c.imageSmoothingEnabled = false;
            c.drawImage(cacheCv, 0, 0, DW, DH);
            c.restore();
            return;
        }
        paint(c, g, w);
    }

    function paint(c, g, w) {
        c.save();
        c.imageSmoothingEnabled = false;

        var peonies = [
            [50, 22, 13.0, 0.22, 71],
            [25, 46, 18.5, 0.30, 11],
            [75, 44, 18.5, 0.38, 23],
            [50, 60, 17.5, 0.46, 37]
        ];
        var roses = [
            [12, 64, 8.6, 0.56, 5],
            [88, 60, 8.6, 0.60, 9],
            [28, 81, 7.0, 0.64, 13],
            [72, 79, 7.0, 0.68, 17],
            [64, 20, 6.0, 0.54, 31],
            [36, 18, 5.8, 0.58, 33],
            [86, 34, 5.6, 0.62, 35],
            [16, 36, 5.6, 0.66, 39]
        ];

        // stems (hidden behind the paper below the wrap edge)
        for (var s = 0; s < peonies.length + roses.length; s++) {
            var f = s < peonies.length ? peonies[s] : roses[s - peonies.length];
            var open = smooth(g, f[3], f[3] + 0.3);
            if (open <= 0.02) continue;
            curve(c, 50 + (f[0] - 50) * 0.12, 108, 50 + (f[0] - 50) * 0.2, 102, 50 + (f[0] - 50) * 0.1, 97, col('stem1', w), 2);
        }

        // greenery
        var gg = smooth(g, 0.12, 0.45);
        if (gg > 0.02) {
            euc(c, 6, 60, -1.95, 28 * gg, 1.35, w, 3);
            euc(c, 94, 58, -1.2, 28 * gg, 1.35, w, 7);
            euc(c, 24, 30, -2.35, 22 * gg, 1.1, w, 19);
            euc(c, 78, 26, -0.85, 22 * gg, 1.1, w, 29);
            ell(c, 20, 62, 5, 7, col('leaf0', w));
            ell(c, 81, 59, 5, 7, col('leaf1', w));

        }

        // green mass behind the blooms so no gaps show through
        var lm = smooth(g, 0.25, 0.6);
        if (lm > 0.02) {
            var lr = mulberry(101);
            ell(c, 50, 50, 43 * lm, 29 * lm, col('stem1', w));
            for (var li2 = 0; li2 < 320; li2++) {
                var la2 = lr() * Math.PI * 2, lrad = Math.sqrt(lr()) * 42 * lm;
                var lx2 = 50 + Math.cos(la2) * lrad;
                var ly2 = 50 + Math.sin(la2) * lrad * 0.68;
                var lt = lr() > 0.5 ? col('leaf0', w) : col('leaf1', w);
                ell(c, lx2, ly2, 1.6 + lr() * 1.5, 2.2 + lr() * 1.8, lt);
            }
        }

        // a few leaves poking between the lower flowers
        if (lm > 0.02) {
            var lr2 = mulberry(211);
            for (var lf = 0; lf < 26; lf++) {
                var aa2 = -0.4 + lr2() * 3.9;
                var rr2 = 26 + lr2() * 14;
                var lx3 = 50 + Math.cos(aa2) * rr2;
                var ly3 = 66 + Math.sin(aa2) * rr2 * 0.45;
                ell(c, lx3, ly3, 2.2, 3.2, col(lr2() > 0.5 ? 'leaf0' : 'leaf1', w));
            }
        }

        // paper, bow
        wrap(c, w, g);
        bow(c, w, g);

        // blooms
        for (var i = 0; i < peonies.length; i++) {
            var p = peonies[i];
            var op = smooth(g, p[3], p[3] + 0.34);
            if (op <= 0.02) continue;
            peony(c, p[0], p[1], p[2], w, op, p[4]);
        }
        for (var j = 0; j < roses.length; j++) {
            var q = roses[j];
            var op2 = smooth(g, q[3], q[3] + 0.3);
            if (op2 <= 0.02) continue;
            rose(c, q[0], q[1], q[2], w, op2, q[4]);
        }

        // baby's breath
        var bg = smooth(g, 0.5, 0.95);
        if (bg > 0.02) {
            bb(c, 10, 40, 1.1, w, 41);
            bb(c, 30, 14, 1.0, w, 43);
            bb(c, 90, 34, 1.1, w, 47);
            bb(c, 18, 52, 1.0, w, 53);
            bb(c, 82, 50, 1.0, w, 59);
            bb(c, 46, 10, 0.95, w, 61);
            bb(c, 58, 14, 0.9, w, 65);
            bb(c, 68, 30, 0.9, w, 63);
            bb(c, 40, 70, 0.9, w, 67);
            bb(c, 60, 72, 0.9, w, 69);
            bb(c, 20, 30, 0.9, w, 71);
            bb(c, 80, 28, 0.9, w, 73);
            bb(c, 32, 84, 0.85, w, 75);
            bb(c, 68, 84, 0.85, w, 77);
        }

        // falling petals
        if (SCATTER && w > 0.2) {
            var rnd = mulberry(77);
            for (var k = 0; k < 7; k++) {
                var fx = 18 + rnd() * 64;
                var fy = 60 + rnd() * 44;
                var sz = 1.2 + rnd() * 1.1;
                ell(c, fx, fy, sz, sz * 0.8, col(k % 2 ? 'pny2' : 'pny3', w));
            }
        }
        c.restore();
    }

    global.drawBouquet = draw;
    global.BOUQUET_DW = DW;
    global.BOUQUET_DH = DH;
})(window);

/* Four ordinary bins for the dead tulip bouquet - not florist baskets.
   drawBinBack(ctx, which, x, y, s)   // behind the flowers: interior, far rim, handle if any
   drawBinFront(ctx, which, x, y, s)  // in front: the body below the mouth, near rim
   x,y = bottom-centre in art px, 1 unit = 1 art px */
(function (global) {
    var SH = {
        1: { topR: 20, botR: 15, h: 26, rim: 2.6, kind: 'plastic' },
        2: { topR: 22, botR: 17, h: 26, rim: 2.8, kind: 'wire' },
        3: { topR: 22, botR: 18, h: 24, rim: 2.8, kind: 'wicker' },
        4: { topR: 21, botR: 19, h: 25, rim: 2.4, kind: 'card' }
    };
    var C = {
        pl1: [74, 82, 92], pl2: [58, 65, 74], pl3: [96, 106, 118], plDark: [38, 43, 50],
        w1: [222, 224, 228], w2: [186, 190, 196], wDark: [44, 46, 50], wShade: [96, 100, 106],
        k1: [172, 136, 92], k2: [148, 114, 74], k3: [192, 158, 114], kDark: [96, 70, 44],
        cd1: [188, 154, 108], cd2: [160, 128, 84], cd3: [206, 174, 128], cdDark: [104, 78, 50],
        inner: [26, 24, 22]
    };
    function rect(c, x, y, w, h, col) {
        c.fillStyle = 'rgb(' + col[0] + ',' + col[1] + ',' + col[2] + ')';
        c.fillRect(Math.round(x), Math.round(y), Math.round(w), h);
    }
    function px(c, x, y, col) { rect(c, x, y, 1, 1, col); }
    function hwAt(sh, i) {
        var t = i / sh.h;
        return sh.topR - (sh.topR - sh.botR) * t;
    }
    function span(cx, rx, ry, row) {
        var t = 1 - (row * row) / (ry * ry);
        if (t < 0) return null;
        var hw = Math.round(rx * Math.sqrt(t));
        return [cx - hw, cx + hw];
    }
    function shadow(c, r) {
        for (var y = -3; y <= 3; y++) {
            var t = 1 - (y * y) / 9;
            if (t < 0) continue;
            var hw = Math.round(r * Math.sqrt(t));
            c.fillStyle = 'rgba(0,0,0,0.30)';
            c.fillRect(-hw, y, hw * 2 + 1, 1);
        }
    }
    function bodyRow(c, sh, i) {
        var hw = Math.round(hwAt(sh, i)), y = -sh.h + i, k = sh.kind;
        if (k === 'plastic') {
            var band = (i % 6 < 3) ? C.pl1 : C.pl2;
            rect(c, -hw, y, hw * 2 + 1, 1, band);
            px(c, -hw, y, C.plDark); px(c, hw, y, C.plDark);
            for (var s = -hw + 3; s <= hw - 3; s += 4) px(c, s, y, C.pl2);
            if (i % 6 === 1) { rect(c, -hw + 1, y, 2, 1, C.pl3); }
        } else if (k === 'wire') {
            // open mesh: bright wires with a dark line under each, so they read against the night
            for (var x = -hw; x <= hw; x += 4) {
                px(c, x, y, C.w1);
                px(c, x + 1, y, C.wShade);
            }
            if (i % 4 === 0) {
                rect(c, -hw, y + 1, hw * 2 + 1, 1, C.wDark);
                rect(c, -hw, y, hw * 2 + 1, 1, C.w2);
            }
            px(c, -hw, y, C.w1); px(c, hw, y, C.w1);
            px(c, -hw - 1, y, C.wDark); px(c, hw + 1, y, C.wDark);
        } else if (k === 'wicker') {
            var band2 = (i % 4 < 2) ? C.k2 : C.k1;
            rect(c, -hw, y, hw * 2 + 1, 1, band2);
            px(c, -hw, y, C.kDark); px(c, hw, y, C.kDark);
            for (var s2 = -hw + 2; s2 <= hw - 2; s2 += 5) px(c, s2, y, C.kDark);
            if (i % 4 === 1) { for (var a = -hw + 2; a < 0; a += 5) { px(c, a, y, C.k3); px(c, a + 1, y, C.k3); } }
        } else {
            var band3 = (i % 8 < 4) ? C.cd1 : C.cd2;
            rect(c, -hw, y, hw * 2 + 1, 1, band3);
            px(c, -hw, y, C.cdDark); px(c, hw, y, C.cdDark);
            if (i === 0) rect(c, -hw, y, hw * 2 + 1, 1, C.cd3);
            if (i % 8 === 4) rect(c, -hw, y, hw * 2 + 1, 1, C.cd3);
        }
    }
    function back(c, which, x, y, s) {
        var sh = SH[which]; if (!sh) return;
        s = s || 1;
        c.save(); c.translate(x, y); c.scale(s, s);
        shadow(c, sh.botR * 0.85);
        var cy = -sh.h;
        for (var row = -Math.ceil(sh.rim); row <= Math.ceil(sh.rim); row++) {
            var sp = span(0, sh.topR, sh.rim, row);
            if (!sp) continue;
            rect(c, sp[0], cy + row, sp[1] - sp[0] + 1, 1, C.inner);
        }
        for (var r2 = -Math.ceil(sh.rim); r2 <= -1; r2++) {
            var sp2 = span(0, sh.topR, sh.rim, r2);
            if (!sp2) continue;
            var col = sh.kind === 'plastic' ? C.pl2 : sh.kind === 'wire' ? C.w2 : sh.kind === 'wicker' ? C.k1 : C.cd2;
            rect(c, sp2[0], cy + r2, sp2[1] - sp2[0] + 1, 1, col);
        }
        c.restore();
    }
    function front(c, which, x, y, s) {
        var sh = SH[which]; if (!sh) return;
        s = s || 1;
        c.save(); c.translate(x, y); c.scale(s, s);
        var cy = -sh.h, rimN = Math.ceil(sh.rim);
        for (var i = 0; i <= sh.h; i++) bodyRow(c, sh, i);
        var lipCol = sh.kind === 'plastic' ? C.pl3 : sh.kind === 'wire' ? C.w1 : sh.kind === 'wicker' ? C.k3 : C.cd3;
        var darkCol = sh.kind === 'plastic' ? C.plDark : sh.kind === 'wire' ? C.wDark : sh.kind === 'wicker' ? C.kDark : C.cdDark;
        for (var r = 0; r <= rimN; r++) {
            var sp = span(0, sh.topR, sh.rim, r);
            if (!sp) continue;
            if (r >= rimN - 1) {
                rect(c, sp[0], cy + r, sp[1] - sp[0] + 1, 1, lipCol);
                px(c, sp[0], cy + r, darkCol); px(c, sp[1], cy + r, darkCol);
            } else {
                rect(c, sp[0], cy + r, 2, 1, lipCol);
                rect(c, sp[1] - 1, cy + r, 2, 1, lipCol);
            }
        }
        var lip = span(0, sh.topR, sh.rim, rimN);
        if (lip) rect(c, lip[0] + 1, cy + rimN + 1, lip[1] - lip[0] - 1, 1, darkCol);
        c.restore();
    }
    global.drawBinBack = back;
    global.drawBinFront = front;
    global.BIN_SHAPES = SH;
})(window);

/* Procedural pixel wicker basket, drawn on the page's art grid.
   drawBasket(ctx, x, y, s, lit) - x,y is the bottom-centre in art px, s is scale (1 = 40x34 units). */
(function (global) {
    var W = 40, H = 34;
    var C = {
        dark:  [64, 40, 24],
        mid:   [110, 72, 42],
        warm:  [140, 94, 56],
        lite:  [172, 122, 76],
        hi:    [198, 148, 100],
        inner: [40, 24, 14],
        sh:    [0, 0, 0]
    };
    function px(c, x, y, col, a) {
        c.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + (a === undefined ? 1 : a) + ')';
        c.fillRect(x, y, 1, 1);
    }
    function rect(c, x, y, w, h, col) {
        c.fillStyle = 'rgb(' + col[0] + ',' + col[1] + ',' + col[2] + ')';
        c.fillRect(x, y, w, h);
    }
    function ell(c, cx, cy, rx, ry, col) {
        for (var y = -ry; y <= ry; y++) {
            var t = 1 - (y * y) / (ry * ry);
            if (t < 0) continue;
            var hw = Math.round(rx * Math.sqrt(t));
            c.fillStyle = 'rgb(' + col[0] + ',' + col[1] + ',' + col[2] + ')';
            c.fillRect(cx - hw, cy + y, hw * 2 + 1, 1);
        }
    }
    function draw(c, x, y, s) {
        s = s || 1;
        c.save();
        c.translate(x, y);
        c.scale(s, s);
        // ground shadow
        c.globalAlpha = 0.34;
        ell(c, 0, 0, 14, 3, C.sh);
        c.globalAlpha = 1;
        // body: trapezoid, top width 32, bottom width 20, 17 tall
        var topW = 26, botW = 17, hgt = 20, top = -hgt - 1;
        for (var row = 0; row < hgt; row++) {
            var t = row / (hgt - 1);
            var hw = Math.round((topW / 2) * (1 - t) + (botW / 2) * t);
            var yy = top + row;
            // base tone banding = weave rows
            var band = (row % 4 < 2) ? C.mid : C.warm;
            rect(c, -hw, yy, hw * 2 + 1, 1, band);
            // outer edge shade
            px(c, -hw, yy, C.dark);
            px(c, hw, yy, C.dark);
            // vertical stakes
            for (var sx = -hw + 3; sx < hw - 1; sx += 5) {
                px(c, sx, yy, C.dark);
            }
            // left-lit weave highlights
            if (row % 4 === 1) {
                for (var hx = -hw + 2; hx < -1; hx += 5) { px(c, hx, yy, C.lite); }
            }
            if (row % 4 === 3) {
                for (var hx2 = 0; hx2 < hw - 2; hx2 += 5) { px(c, hx2, yy, C.lite); }
            }
        }
        // inside of the basket (dark mouth)
        rect(c, -topW / 2 + 1, top, topW - 1, 2, C.inner);
        // rim
        rect(c, -topW / 2 - 1, top - 2, topW + 2, 2, C.warm);
        rect(c, -topW / 2 - 1, top - 2, topW + 2, 1, C.hi);
        px(c, -topW / 2 - 1, top - 1, C.dark);
        px(c, topW / 2, top - 1, C.dark);
        // handle: arc from left rim to right rim
        var hcx = 0, hcy = top - 2, hr = 12, hh = 15;
        for (var a = 0; a <= 180; a += 2) {
            var rad = a * Math.PI / 180;
            var ax = Math.round(hcx + Math.cos(rad) * hr);
            var ay = Math.round(hcy - Math.sin(rad) * hh);
            px(c, ax, ay, C.mid);
            px(c, ax, ay - 1, C.lite);
        }
        c.restore();
    }
    global.drawBasket = draw;
    global.BASKET_W = W;
    global.BASKET_H = H;
})(window);


// ------------------------------------------------------------------ the two of them
function drawSprite(cv, rows, pal, scale) {
    cv.width = rows[0].length * scale;
    cv.height = rows.length * scale;
    var c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    for (var y = 0; y < rows.length; y++) {
        for (var x = 0; x < rows[y].length; x++) {
            var ch = rows[y].charAt(x);
            if (ch === '.' || !pal[ch]) continue;
            c.fillStyle = pal[ch];
            c.fillRect(x * scale, y * scale, scale, scale);
        }
    }
}
document.getElementById('guideart').src = 'her-open5.png';
document.getElementById('palart').src = 'him-open3.png';
var HER_NORMAL = document.getElementById('guideart').src;
// her eyes stay closed and smiling for the whole story: no state swaps her face
var HER_MAD = 'her-mad-open4.png';    // her annoyed face, eyes closed
var HER_CRY = 'her-face-cry.png';     // tears
var HER_LAUGH = 'her-face-laugh.png'; // open laughing mouth
(function () { [HER_MAD, HER_CRY, HER_LAUGH].forEach(function (src) { var i = new Image(); i.src = src; }); })();
var HIM_NORMAL = document.getElementById('palart').src;
var HIM_LAUGH = 'him-laugh3.png';

var flyCv = document.getElementById('flyart');
flyCv.width = 64; flyCv.height = 46;
var fctx = flyCv.getContext('2d');
var flyImg = new Image();
var flyReady = false;
flyImg.onload = function () { flyReady = true; };
flyImg.src = 'butterfly.png';
function drawFly(c, flap) {
    if (!flyReady) return;
    var w = 64, h = 46, cx = 32, hw = 32, body = 5;
    c.imageSmoothingEnabled = false;
    // left wing folds toward the body
    c.drawImage(flyImg, 0, 0, hw, h, cx - hw * flap, 0, hw * flap, h);
    // right wing, mirrored, folds the same way
    c.save();
    c.translate(cx, 0); c.scale(-1, 1);
    c.drawImage(flyImg, hw, 0, hw, h, 0, 0, hw * flap, h);
    c.restore();
    // body stays put
    c.drawImage(flyImg, cx - body / 2, 0, body, h, cx - body / 2, 0, body, h);
}
(function flyLoop() {
    fctx.clearRect(0, 0, 64, 46);
    var t = performance.now() / 1000;
    var flap = 0.28 + 0.72 * Math.abs(Math.sin(t * 6.4));
    drawFly(fctx, flap);
    requestAnimationFrame(flyLoop);
})();

var GW = 52.0, GH = 108, PW = 48.7, PH = 116;
var stageEl = document.querySelector('.stage');
var guideEl = document.getElementById('guide');
var guideArt = document.getElementById('guideart');
var palEl = document.getElementById('pal');
var palArt = document.getElementById('palart');
var flyEl = document.getElementById('fly');
var bubbleEl = document.getElementById('bubble');
/* ---------------------------------------------------------------- anchored bubbles
   one bubble style: centred on the speaker's head, tail pointing at the head, fade only.
   Injected from app2.js so it does not fight the page stylesheet. */
(function () {
    var st = document.createElement('style');
    st.id = 'bubble-anchor';
    st.textContent =
        '.bubble.anch{max-width:160px !important;display:block !important;overflow:visible !important;' +
        '-webkit-line-clamp:unset !important;transition:opacity .35s ease !important;will-change:transform;}' +
        '.bubble.anch::after{display:none !important;}' +
        '.bubble.anch .anch-tail{position:absolute;width:9px;height:9px;bottom:-5px;' +
        'background:rgba(17,9,26,0.94);border-right:1px solid rgba(255,190,215,0.24);' +
        'border-bottom:1px solid rgba(255,190,215,0.24);transform:rotate(45deg);pointer-events:none;}';
    document.head.appendChild(st);
})();

var startBtn = document.querySelector('.start');

/* --- tiny sound engine: Web Audio only, no files, silent until a tap --- */
var AUD = (function () {
    var ctx = null, master = null, noiseBuf = null, unlocked = false, muted = false;
    function init() {
        if (ctx) return ctx;
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.45;
        master.connect(ctx.destination);
        var n = Math.floor(ctx.sampleRate * 0.4);
        noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        return ctx;
    }
    function tick() {
        if (!ctx) return;
        var t = ctx.currentTime;
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(760, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.028, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.09);
    }
    function unlock() {
        if (!init()) return;
        unlocked = true;
        muted = false;
        var p = null;
        try { p = ctx.resume(); } catch (e) {}
        if (p && p.then) { p.then(function () { try { tick(); } catch (e) {} }); }
        else { try { tick(); } catch (e) {} }
    }
    function isOn() { return unlocked && !muted; }
    function toggle() {
        if (!unlocked) { unlock(); return isOn(); }
        muted = !muted;
        if (!muted) { try { ctx.resume(); } catch (e) {} tick(); }
        return isOn();
    }
    function on() { return isOn() && ctx && ctx.state === 'running'; }
    function tone(freq, dur, type, vol, bend) {
        if (!on()) return;
        var t = ctx.currentTime;
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(freq, t);
        o.frequency.exponentialRampToValueAtTime(freq * (bend || 0.9), t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol || 0.05, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(master);
        o.start(t); o.stop(t + dur + 0.03);
    }
    function puff(dur, vol, f0, f1, type) {
        if (!on()) return;
        var t = ctx.currentTime;
        var s = ctx.createBufferSource(); s.buffer = noiseBuf;
        var f = ctx.createBiquadFilter(); f.type = type || 'bandpass';
        f.frequency.setValueAtTime(f0, t);
        f.frequency.exponentialRampToValueAtTime(f1, t + dur);
        f.Q.value = 1.1;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        s.connect(f); f.connect(g); g.connect(master);
        s.start(t); s.stop(t + dur + 0.05);
    }
    function step() {
        puff(0.07, 0.05, 1100, 700, 'bandpass');
        tone(150, 0.07, 'sine', 0.028, 0.8);
    }
    function huff() { puff(0.26, 0.075, 900, 380, 'lowpass'); }
    /* a short, quiet "hmph" for the moment she gets annoyed - two falling notes, 0.2s total */
    function hmph() {
        tone(330, 0.09, 'triangle', 0.05, 0.74);
        setTimeout(function () { tone(238, 0.11, 'triangle', 0.042, 0.82); }, 105);
    }
    function pop() { tone(520, 0.11, 'sine', 0.05, 1.5); }
    function click() { tone(880, 0.07, 'triangle', 0.045, 0.7); }
    function voice(who) {
        var base = who === 'him' ? 285 : 590;
        var st = [1, 1.12, 0.96];
        for (var i = 0; i < st.length; i++) {
            (function (i) {
                setTimeout(function () {
                    tone(base * st[i], 0.075, who === 'him' ? 'sine' : 'triangle', 0.042, 0.9);
                }, i * 105);
            })(i);
        }
    }
    var timer = null;
    var walkGuard = null;
    function walk(go) {
        if (go) {
            if (timer) return;
            timer = setInterval(step, 240);
            if (walkGuard) clearTimeout(walkGuard);
            walkGuard = setTimeout(function () { if (timer) { clearInterval(timer); timer = null; } }, 4000);
        } else if (timer) {
            clearInterval(timer); timer = null;
            if (walkGuard) { clearTimeout(walkGuard); walkGuard = null; }
        }
    }
    return { unlock: unlock, walk: walk, step: step, huff: huff, hmph: hmph, pop: pop, click: click, voice: voice, toggle: toggle, isOn: isOn };
})();
document.addEventListener('keydown', function () { AUD.unlock(); }, { once: true });
var sndBtn = document.getElementById('snd');
function paintSnd() { if (sndBtn) sndBtn.classList.toggle('playing', AUD.isOn()); }
if (sndBtn) {
    sndBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        AUD.toggle();
        paintSnd();
    });
    sndBtn.addEventListener('touchend', function (e) {
        e.preventDefault(); e.stopPropagation();
        AUD.toggle();
        paintSnd();
    });
}
paintSnd();


function stageH() { return stageEl.getBoundingClientRect().height || window.innerHeight; }
/* the band a character can actually stand in: everything above the code panel when it is
   up, and above the countdown when it is not. Characters are 132px tall, so a placement
   percentage maps the character's TOP inside (band - 162), which keeps feet on the band. */
function mobileCol() { return window.innerWidth <= 700; }
function bandBottom() {
    if (mobileCol()) return stageH() - 39;
    var H = stageH();
    var p = document.getElementById('panel');
    if (p && p.classList.contains('is-in') && !p.classList.contains('is-collapsed')) {
        var r = p.getBoundingClientRect();
        var t = stageEl.getBoundingClientRect().top;
        return Math.max(220, r.top - t);
    }
    return H - 39;
}
function cssPx(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name);
    var n = parseFloat(v);
    return isFinite(n) && n > 0 ? n : fallback;
}
function charH(el) {
    // the size the page actually renders, whatever the stylesheet calls it, then the
    // custom properties the CSS agent owns, then the last known literals
    var art = (el === palEl) ? palArt : guideArt;
    if (art) { var r = art.getBoundingClientRect(); if (r.height > 20) return r.height; }
    return el === palEl ? cssPx('--him-h', cssPx('--pal-h', 142)) : cssPx('--her-h', cssPx('--char-h', 132));
}
/* THE FLOOR: the lowest a character's top may sit. While the code panel is up they stand
   above it, never behind it; with no panel they stand on the ground line. One function,
   used by yPx, clampCharY, reclampChars and place. */
function floorFor(el) {
    var h = charH(el), ground = stageH() - 39 - h, band = panelRectY();
    if (band && band.bottom - band.top > 8) {
        var above = band.top - h - CHAR_ANIM_MARGIN;
        if (above >= 4) return Math.min(ground, above);
    }
    return ground;
}
function yPx(pct) {
    if (!mobileCol()) {
        var h0 = charH(guideEl), b0 = Math.max(80, bandBottom() - h0);
        return b0 * pct / 80;
    }
    return Math.max(0, floorFor(guideEl) - (80 - pct) * 2.2);
}
var CHAR_ANIM_MARGIN = 16;   // the bounce dips 15px above the sprite box
var CHAR_LAST = {};
function panelRectY() {
    var p = document.getElementById('panel');
    if (!p || !p.classList.contains('is-in')) return null;
    var r = p.getBoundingClientRect(), t = stageEl.getBoundingClientRect().top;
    return { top: r.top - t, bottom: r.bottom - t };
}
function clampCharY(y, el) {
    return Math.min(Math.max(0, y), floorFor(el));
}
function reclampChars() {
    var k, el, p;
    for (k in CHAR_LAST) {
        if (!CHAR_LAST.hasOwnProperty(k)) continue;
        el = k === 'guide' ? guideEl : palEl;
        p = CHAR_LAST[k];
        if (el && p) place(el, p.x, p.y, 0, 'linear');
    }
}
function place(el, x, y, dur, ease) {
    var ty = y;
    if (el && (el === guideEl || el === palEl)) {
        ty = clampCharY(y, el);
        // the requested seat is kept, never the clamped one, so a later re-seat is honest
        CHAR_LAST[el === guideEl ? 'guide' : 'pal'] = { x: x, y: y };
    }
    el.style.transitionDuration = (dur / 1000) + 's, .7s';
    el.style.transitionTimingFunction = (ease || 'cubic-bezier(.4,0,.25,1)') + ', ease';
    el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(ty) + 'px)';
}
function settle(el, dur) {
    var m = /translate\((-?[0-9.]+)px,\s*(-?[0-9.]+)px\)/.exec(el.style.transform || '');
    if (!m) return;
    var x = parseFloat(m[1]), y = parseFloat(m[2]);
    el.style.transitionDuration = '0.07s, .7s';
    el.style.transitionTimingFunction = 'cubic-bezier(.3,1.6,.5,1), ease';
    el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y + 2) + 'px)';
    setTimeout(function () { place(el, x, y, 90, 'ease-out'); }, 80);
}
function boxOf(el) {
    var r = el.getBoundingClientRect(), s = stageEl.getBoundingClientRect();
    return { l: r.left - s.left, t: r.top - s.top, w: r.width, h: r.height };
}
function bubbleFits(x, y, w, h, other) {
    return !(x < other.l + other.w && x + w > other.l && y < other.t + other.h && y + h > other.t);
}
// ---------------------------------------------------------------- the sequence clock
// Every story step goes through at(). Nothing moves on while a line is still being read.
var SEQ = { gen: 0, q: [], timer: null, speechUntil: 0, waitStarted: 0 };
var STORY_TIMERS = [];
function storyLater(a, b) {
    var ms = (typeof a === 'number') ? a : b;
    var fn = (typeof a === 'function') ? a : b;
    if (typeof fn !== 'function') return 0;
    var t = setTimeout(fn, Math.max(0, ms || 0));
    STORY_TIMERS.push(t);
    return t;
}
function storyClearTimers() {
    for (var i = 0; i < STORY_TIMERS.length; i++) clearTimeout(STORY_TIMERS[i]);
    STORY_TIMERS.length = 0;
}
function seqReset() {
    SEQ.gen++;
    SEQ.q.length = 0;
    SEQ.speechUntil = 0;
    SEQ.waitStarted = 0;
    if (SEQ.timer) { clearTimeout(SEQ.timer); SEQ.timer = null; }
}
function pump() {
    if (SEQ.timer) { clearTimeout(SEQ.timer); SEQ.timer = null; }
    if (!SEQ.q.length) { SEQ.waitStarted = 0; return; }
    SEQ.q.sort(function (a, b) { return a.due - b.due || a.n - b.n; });
    var next = SEQ.q[0];
    var wait = Math.max(0, Math.max(next.due, SEQ.speechUntil) - Date.now());
    SEQ.timer = setTimeout(function () {
        SEQ.timer = null;
        var now0 = Date.now();
        if (now0 < SEQ.speechUntil) { pump(); return; }
        if (SEQ.waitStarted) {
            var held = now0 - SEQ.waitStarted;
            SEQ.waitStarted = 0;
            if (held > 0) { for (var i = 0; i < SEQ.q.length; i++) { if (SEQ.q[i].born <= now0 - held) SEQ.q[i].due += held; } }
        }
        var item = SEQ.q.shift();
        if (!item) { pump(); return; }
        if (item.gen !== SEQ.gen) { pump(); return; }
        try { item.fn(); } catch (e) {}
        pump();
    }, wait);
}
function at(a, b) {
    var delay = (typeof a === 'number') ? a : b;
    var fn = (typeof a === 'function') ? a : b;
    if (typeof fn !== 'function') return;
    SEQ.q.push({ due: Date.now() + Math.max(0, delay || 0), fn: fn, gen: SEQ.gen, n: SEQ.q.length, born: Date.now() });
    pump();
}
function sayHold(text) { return Math.max(2200, 90 * (text ? text.length : 0)); }
function holdFor(text) {
    var h = sayHold(text), gen = SEQ.gen;
    SEQ.speechUntil = Date.now() + h;
    if (!SEQ.waitStarted) SEQ.waitStarted = Date.now();
    pump();
    return new Promise(function (res) {
        setTimeout(function () { if (gen === SEQ.gen) res(true); }, h);
    });
}
var HEAD_RATIO = {}, BUB_RAF = 0, BUB_TAIL = null, BUB_GEN = 0;
/* the sprites have transparent padding above the hair, so a bubble placed off the image box
   floats in the air. Measure the first opaque row once per image and use that as the head. */
function primeHead(art) {
    var src = art && (art.currentSrc || art.src);
    if (!src || HEAD_RATIO[src] !== undefined) return;
    HEAD_RATIO[src] = null;
    var im = new Image();
    im.onload = function () {
        try {
            var cv = document.createElement('canvas');
            cv.width = im.naturalWidth; cv.height = im.naturalHeight;
            var cx = cv.getContext('2d');
            cx.drawImage(im, 0, 0);
            var d = cx.getImageData(0, 0, cv.width, cv.height).data, row = 0, y, x, any;
            for (y = 0; y < cv.height; y++) {
                any = false;
                for (x = 0; x < cv.width; x++) { if (d[(y * cv.width + x) * 4 + 3] > 12) { any = true; break; } }
                if (any) { row = y; break; }
            }
            HEAD_RATIO[src] = cv.height ? row / cv.height : 0;
        } catch (e) { HEAD_RATIO[src] = 0; }
    };
    im.onerror = function () { HEAD_RATIO[src] = 0; };
    im.src = src;
}
function headOf(el) {
    var art = (el === palEl) ? palArt : guideArt;
    if (!art) return null;
    primeHead(art);
    var r = art.getBoundingClientRect(), s = stageEl.getBoundingClientRect();
    var src = art.currentSrc || art.src;
    var ratio = HEAD_RATIO[src];
    if (ratio === null || ratio === undefined) ratio = 0.05;
    return {
        top: (r.top - s.top) + r.height * ratio,
        cx: (r.left - s.left) + r.width / 2,
        left: r.left - s.left,
        right: r.right - s.left
    };
}
function bubbleSeat(el) {
    var h = headOf(el);
    if (!h) return null;
    var sw = stageEl.getBoundingClientRect().width;
    var bw = bubbleEl.offsetWidth || 140, bh = bubbleEl.offsetHeight || 40;
    // keep the bubble centred on the head, but never pressed against a screen edge:
    // it slides inwards and the tail keeps pointing at the head
    var edge = 14;
    var x = Math.round(h.cx - bw / 2);
    x = Math.max(edge, Math.min(x, Math.round(sw - bw - edge)));
    var y = Math.round(h.top - bh - 6);
    y = Math.max(6, y);
    var tail = Math.round(h.cx - x - 4.5);
    tail = Math.max(10, Math.min(tail, Math.round(bw - 18)));
    return { x: x, y: y, tail: tail, w: bw, h: bh };
}
function stopBubbleFollow() { if (BUB_RAF) { cancelAnimationFrame(BUB_RAF); BUB_RAF = 0; } }
function followHead(el, gen) {
    stopBubbleFollow();
    var tick = function () {
        if (gen !== BUB_GEN) return;
        // if the speaker is not on screen, their bubble must not hang there alone
        var op = parseFloat(getComputedStyle(el).opacity);
        if (!(op > 0.05)) { bubbleEl.style.opacity = '0'; BUB_RAF = requestAnimationFrame(tick); return; }
        bubbleEl.style.opacity = '1';
        var seat = bubbleSeat(el);
        if (seat) {
            bubbleEl.style.transform = 'translate(' + seat.x + 'px,' + seat.y + 'px)';
            if (BUB_TAIL) BUB_TAIL.style.left = seat.tail + 'px';
        }
        BUB_RAF = requestAnimationFrame(tick);
    };
    tick();
}
/* the one way the story speaks: who is 'her' or 'him' */
function showBubble(who, text) {
    var el = (who === 'him') ? palEl : guideEl;
    if (!speakerOn(el)) {
        // nobody to speak it: the line still holds the clock, but no bubble hangs in the air
        BUB_GEN++;
        stopBubbleFollow();
        bubbleEl.style.opacity = '0';
        return holdFor(text);
    }
    BUB_GEN++;
    var gen = BUB_GEN;
    bubbleEl.classList.add('anch');
    bubbleEl.classList.remove('below', 'rtail', 'tail-down');
    if (!BUB_TAIL) { BUB_TAIL = document.createElement('i'); BUB_TAIL.className = 'anch-tail'; }
    if (BUB_TAIL.parentNode !== bubbleEl) bubbleEl.appendChild(BUB_TAIL);
    bubbleEl.textContent = text;
    if (BUB_TAIL.parentNode !== bubbleEl) bubbleEl.appendChild(BUB_TAIL);
    bubbleEl.style.opacity = '0';
    var seat = bubbleSeat(el);
    if (seat) {
        bubbleEl.style.transform = 'translate(' + seat.x + 'px,' + seat.y + 'px)';
        BUB_TAIL.style.left = seat.tail + 'px';
    }
    bubbleEl.style.opacity = '1';
    followHead(el, gen);
    return holdFor(text);
}
function speakerOn(el) {
    var op = parseFloat(getComputedStyle(el).opacity);
    var r = el.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    return op > 0.05 && r.width > 4 && r.height > 4 &&
        r.right > 0 && r.left < vw && r.bottom > 0 && r.top < vh;
}
function sayRight(text) { return showBubble('him', text); }
function say(text) { return showBubble('her', text); }
function sayBelow(text) { return showBubble('him', text); }
function sayAtHead(el, text) { return showBubble(el === palEl ? 'him' : 'her', text); }
function hush() { BUB_GEN++; stopBubbleFollow(); bubbleEl.style.opacity = '0'; }
function btnBox() {
    var b = startBtn ? startBtn.getBoundingClientRect() : null;
    if (b && b.width) return b;
    return { top: yPx(56), bottom: yPx(60), left: 128, width: 134 };
}

var story = [];
function later(ms, fn) { at(ms, fn); }
var storyOver = false;

place(guideEl, 26, yPx(80), 0);
// he is on screen from the first frame, not arriving later: both of them are always there
palEl.style.opacity = '1';
place(palEl, 165, yPx(62), 0);
place(flyEl, -30, yPx(59), 0);
guideEl.style.opacity = '1';
flyEl.style.opacity = '1';

// 1. after the butterfly
later(80, function () {
    guideArt.classList.add('run');
    place(guideEl, 58, yPx(80), 2000, 'ease-out');
    place(flyEl, 176, yPx(56), 2000, 'ease-out');
    AUD.walk(true);
});
later(2000, function () { flyEl.style.opacity = '0'; });

// 2. she stops once
later(2350, function () {
    guideArt.classList.remove('run');
    guideArt.classList.add('look');
    AUD.walk(false);
    say('wait, you look just like me', 96, yPx(34), 0);
    AUD.voice('her');
});

// 3. to the START button
later(3200, function () {
    hush();
    guideArt.classList.remove('look');
    guideArt.classList.add('run');
    // she runs to the ground beside the button, clear of it so he can always press it,
    // then really hops: up off the ground and back down, feet leading
    guideEl.classList.remove('on-btn');
    introEl.classList.remove('make-room');
    var bb2 = startBtn ? boxOf(startBtn) : null;
    var gx2 = bb2 ? Math.max(8, Math.round(bb2.l - 78)) : 24;
    place(guideEl, gx2, yPx(80), 900, 'ease-in-out');
    AUD.walk(true);
    later(920, function () {
        guideArt.classList.remove('run');
        AUD.walk(false);
        hopGuide(2);
    });
});

/* a real hop: the sprite rises about 30px off the ground line and comes back down,
   twice, pivoting on its feet. The wrapper never moves, so the ground line holds. */
function hopGuide(times) {
    var art = guideArt;
    art.style.transformOrigin = '50% 100%';
    art.style.transition = 'transform .3s cubic-bezier(.3,.8,.4,1)';
    var k = 0;
    (function step() {
        if (k >= times * 2) { art.style.transform = 'translateY(0)'; return; }
        k++;
        art.style.transform = k % 2 ? 'translateY(-30px)' : 'translateY(0)';
        if (k === 1) AUD.pop();
        setTimeout(step, k % 2 ? 300 : 240);
    })();
}

// 4. he comes in quietly, and SHE is the one fidgeting nervously before he speaks
later(5900, function () {
    place(palEl, 165, yPx(62), 600, 'ease-out');
    // she is the one who trembles: a fast sideways jitter of the sprite itself, a dozen
    // beats, before he says a word. He does not move at all.
    guideArt.classList.add('mad');
    guideArt.classList.add('tremble');
    setTimeout(function () { guideArt.classList.remove('mad'); }, 1600);
    setTimeout(function () { guideArt.classList.remove('tremble'); }, 1720);
});
later(7120, function () {
    place(palEl, 165, yPx(62), 440, 'ease-out');
});
later(7700, function () {
    sayAtHead(palEl, 'hey ADHD queen, chill for a second');
    AUD.voice('him');
});

// 5. she gets annoyed (a quick flush), then chases him off
later(8700, function () {
    hush();
    guideArt.classList.remove('bounce');
    guideArt.classList.add('mad');
    // the flush moves her too, not just her cheeks: the same sideways tremble
    guideArt.classList.add('tremble');
    guideArt.src = HER_MAD;
    guideEl.classList.add('flush');
    AUD.huff();
    setTimeout(function () { guideEl.classList.remove('flush'); }, 1500);
    setTimeout(function () { guideArt.classList.remove('tremble'); }, 1250);
});
later(9500, function () {
    guideEl.classList.remove('on-btn');
    introEl.classList.remove('make-room');
    guideArt.classList.remove('mad');
    guideArt.src = HER_NORMAL;
    guideArt.classList.add('run');
    palArt.classList.add('run');
    AUD.walk(true);
    // the chase leaves the frame: he bolts off the right edge and she follows him out
    place(palEl, 420, yPx(64), 1000, 'ease-in');
    // through the queue, not a raw timer, so a later step can never be overrun by this one
    at(function () { place(guideEl, 470, yPx(66), 1050, 'ease-in'); }, 190);
});

// 6. settle: the button waits for him, and both of them stay on the stage
later(10800, function () {
    palArt.classList.remove('run');
    guideArt.classList.remove('run');
    if (startBtn) startBtn.classList.add('pulse');
    AUD.walk(false);
    palEl.style.opacity = '1';
    guideEl.style.opacity = '1';
    place(guideEl, 84, yPx(80), 700, 'ease-out');
    place(palEl, 246, yPx(80), 700, 'ease-out');
    // her run off the frame is queued just before this step; re-seat her once more so the
    // waiting state can never be left with her outside the frame
    setTimeout(function () {
        if (guideEl.style.opacity === '1') place(guideEl, 84, yPx(80), 400, 'ease-out');
    }, 900);
});

startEl.addEventListener('click', function () {
    seqReset();
    storyClearTimers();
    storyOver = true;
    AUD.unlock();
    AUD.click();
    for (var i = 0; i < story.length; i++) clearTimeout(story[i]);
    if (startBtn) startBtn.classList.remove('pulse');
    guideArt.classList.remove('bounce', 'run', 'mad');
    palArt.classList.remove('run');
    palEl.style.opacity = '0';
    flyEl.style.opacity = '0';
    hush();
    guideEl.style.opacity = '0';
    guideEl.classList.remove('flush');
    storyHold = true;

    // he walks back in and says the bouquet line, kept clear of the flowers
    storyLater(function () {
        palEl.style.opacity = '1';
        place(palEl, 400, yPx(73), 320, 'ease-out');
        palArt.classList.add('run');
        AUD.walk(true);
        storyLater(function () { place(palEl, 252, yPx(73), 1250, 'ease-out'); }, 60);
        storyLater(function () { palArt.classList.remove('run'); AUD.walk(false); }, 1330);
    }, 900);

    // she comes out from the other side and answers
    storyLater(function () {
        guideEl.style.opacity = '1';
        place(guideEl, 26, yPx(73), 320, 'ease-out');
        guideArt.classList.add('run');
        AUD.walk(true);
        storyLater(function () { place(guideEl, 24, yPx(73), 1250, 'ease-out'); }, 60);
        storyLater(function () { guideArt.classList.remove('run'); AUD.walk(false); }, 1330);
    }, 2600);

    storyLater(function () { storyHold = false; if (wiltPending) doWilt(); }, 37800);
});

var _startWilt = startWilt;
var storyHold = false, wiltPending = false;
function doWilt() {
    if (wiltStarted) return;
    wiltPending = false;
    _startWilt();
    at(function () { startAct(); }, 3400);
    at(function () {
        guideEl.style.opacity = '1';
        place(guideEl, 26, yPx(81.5), 320, 'ease-out');
        guideArt.classList.add('run');
        AUD.walk(true);
        at(function () { place(guideEl, 14, yPx(81.5), 1250, 'ease-out'); }, 60);
        at(function () { guideArt.classList.remove('run'); AUD.walk(false); }, 1330);
    }, 2400);
    at(function () { hush(); }, 16000);
}
startWilt = function () {
    if (wiltStarted || wiltPending) return;
    if (storyHold) { wiltPending = true; return; }
    doWilt();
};

boot();
/* the approved bouquet: hard petal edges, and the wilt lands on the blue-mauve */
window.setBouquetSeparation(1);
window.setBouquetWiltTone(2);
window.setBouquetScatter(0);
/* ---------- act two: the dead bouquet, the basket, the question ----------
   Runs after the old bouquet has wilted. He takes it, kicks it into the
   basket, asks if she deserves it, she taps yes, the new bouquet arrives. */

S.bqX = 0; S.bqY = 0; S.bqR = 0; S.bqS = 1;
S.basketOn = 0; S.bx = 0; S.by = 0; S.bs = 1; S.art = 0;

var askEl = document.getElementById('ask');
var askQ = document.getElementById('askq');
var askY = document.getElementById('asky');
var askTimer = 0;
var askN = document.getElementById('askn');
var askNote = document.getElementById('asknote');
var askRow = document.querySelector('#ask .row');

/* everything drawn on the canvas is in art units, the same grid the bouquet uses */
var basketX = 95, basketY = 205, basketS = 0.78;
function layoutBasket() {
    basketS = 0.78;
    basketX = 95;
    basketY = 205;
}

/* three trailing copies of him, so the fast run has real motion blur */
var ghosts = [];
(function () {
    var host = palEl.parentNode;
    for (var i = 0; i < 3; i++) {
        var g = document.createElement('div');
        g.className = 'pal ghost';
        var im = document.createElement('img');
        im.src = palArt.src;
        im.className = 'run';
        g.appendChild(im);
        g.style.opacity = '0';
        host.appendChild(g);
        ghosts.push(g);
    }
})();
function ghostsOn(on) {
    for (var i = 0; i < ghosts.length; i++) {
        ghosts[i].style.opacity = on ? String(0.34 - i * 0.09) : '0';
    }
    palArt.style.filter = on ? 'blur(1.1px)' : '';
}

var actOn = false, taps = 0, actDone = false;
var saidQuestion = false, saidYes = false, noTaps = 0;

function startAct() {
    if (actOn) return;
    actOn = true;
    // act two runs on a clean stage: no intro, no code panel, no countdown
    introEl.classList.add('is-gone');
    panelEl.classList.remove('is-in');
    panelEl.setAttribute('aria-hidden', 'true');
    dedEl.classList.remove('is-in');
    wordsEl.classList.remove('is-in');
    countEl.classList.add('is-gone');
    countEl.style.display = 'none';
    hush();
    layoutBasket();
    place(guideEl, 42, yPx(80), 700, 'cubic-bezier(.15,.75,.2,1)');
    place(palEl, 256, yPx(80), 700, 'cubic-bezier(.15,.75,.2,1)');
    at(function () { settle(guideEl); settle(palEl); }, 700);
    S.basketOn = 0; S.bx = basketX; S.by = basketY; S.bs = basketS;

    // he walks in and stops by the dead bouquet
    palEl.style.opacity = '1';
    place(palEl, 296, yPx(80), 420, 'ease-in');
    palArt.classList.add('run');
    AUD.walk(true);
    at(function () { place(palEl, 214, yPx(80), 1400, 'ease-out'); }, 60);
    at(function () { palArt.classList.remove('run'); AUD.walk(false); }, 1500);

    at(function () {
        guideArt.src = HER_CRY;
        sayAtHead(palEl, "you don't deserve this bouquet");
        AUD.voice('him');
        at(function () { hush(); }, 1200);
        at(function () { guideEl.classList.remove('flush'); }, 1400);
    }, 1200);

    // he lifts it off the stand
    at(function () {
        tween(S, 'bqY', -9, 0.45);
        tween(S, 'bqR', -0.06, 0.45);
        AUD.huff();
    }, 2300);

    // he runs in fast, cuts the bouquet, carries it off and dumps it in the wire bin
    at(function () { guideArt.src = HER_NORMAL; }, 700);
    at(function () {
        hush();
        palArt.classList.add('run');
        AUD.walk(true);
        place(palEl, 148, yPx(80), 240, 'linear');
    }, 3000);

    // the cut
    at(function () {
        AUD.huff(); AUD.huff();
        tween(S, 'bqR', -0.09, 0.12);
        at(function () { tween(S, 'bqR', 0.02, 0.16); }, 130);
        guideEl.classList.add('flush');
    }, 3300);

    // he lifts it
    at(function () {
        AUD.walk(false);
        palArt.classList.remove('run');
        tween(S, 'bqY', -18, 0.30);
        tween(S, 'bqS', 0.94, 0.30);
    }, 3700);

    // and carries it to the bin
    at(function () {
        palArt.classList.add('run');
        AUD.walk(true);
        place(palEl, 108, yPx(80), 420, 'linear');
        S.basketOn = 1;
        S.by = basketY + 24;
        tween(S, 'by', basketY, 0.26);
        tween(S, 'bqX', 21, 0.42);
        tween(S, 'bqY', 100, 0.42);
        tween(S, 'bqR', 0.10, 0.42);
        tween(S, 'bqS', 0.36, 0.42);
    }, 4100);

    // it goes in the bin, and the stand is left empty
    at(function () {
        AUD.pop();
        palArt.classList.remove('run');
        AUD.walk(false);
        S.deadOn = 1;
        S.deadX = S.bx; S.deadY = S.by - 96;   // the dead bouquet lands in the bin, not behind him
        S.deadR = 0.10; S.deadS = 0.36;
        S.gone = 1;
        guideEl.classList.remove('flush');
        var wl2 = document.getElementById('wiltline');
        if (wl2) wl2.classList.remove('is-in');
    }, 4560);

    // he steps back out of the way
    at(function () {
        place(palEl, 214, yPx(58), 520, 'ease-out');
    }, 4760);

    // the sequence: she cries, he asks, she answers, he laughs, she is annoyed, then he asks
    at(function () { bringNewBouquet(); }, 4700);
}

function shrinkYes() {
    if (saidYes) return;
    if (!askEl.classList.contains('on')) return;
    saidYes = true;
    askY.style.transform = 'scale(1.12)';
    at(function () { askY.style.transform = 'scale(1)'; }, 220);
    AUD.pop();
    at(function () { askEl.classList.remove('on'); }, 260);
    at(function () { growSecondBouquet(); }, 900);
}

function tapNo() {
    if (saidYes) return;
    if (!askEl.classList.contains('on')) return;
    noTaps++;
    AUD.click();
    var s = 1 - noTaps * 0.2;
    if (s <= 0.15) {
        askN.style.transform = 'scale(0)';
        askN.style.opacity = '0';
        askN.style.pointerEvents = 'none';
        askN.classList.add('gone');
        // NO is gone: slide the row so YES sits centred under the question
        var rb = askRow.getBoundingClientRect(), yb = askY.getBoundingClientRect();
        var shift = (rb.left + rb.width / 2) - (yb.left + yb.width / 2);
        askRow.style.transform = 'translateX(' + (shift > 0 ? shift : 0).toFixed(1) + 'px)';
        return;
    }
    askN.style.transform = 'scale(' + s.toFixed(2) + ')';
}

askY.addEventListener('click', function (e) { e.stopPropagation(); if (askTimer) { clearTimeout(askTimer); askTimer = 0; } shrinkYes(); });
askN.addEventListener('click', function (e) { e.stopPropagation(); if (askTimer) { clearTimeout(askTimer); askTimer = 0; } tapNo(); });

function bringNewBouquet() {
    if (actDone) return;
    actDone = true;
    hush();

    // she cries
    at(function () {
        guideArt.src = HER_CRY;
        guideEl.classList.add('flush');
        AUD.voice('her');
    }, 400);

    // he startles and asks
    at(function () {
        sayRight("what's wrong?", 196, yPx(54), 0);
        AUD.voice('him');
    }, 1500);

    // she brushes it off
    at(function () {
        hush();
        at(function () {
            say("nothing, my eye just hurts", 54, yPx(54), 0);
            AUD.voice('her');
        }, 220);
    }, 3200);

    // he laughs at her answer
    at(function () {
        hush();
        palArt.src = HIM_LAUGH;
        palArt.classList.add('bounce');
        AUD.pop(); AUD.voice('him');
        at(function () { AUD.pop(); }, 260);
        at(function () { palArt.classList.remove('bounce'); }, 700);
        at(function () { palArt.src = HIM_NORMAL; }, 1900);
    }, 5200);

    // the chase: she runs after him all over the page
    at(function () { guideArt.src = HER_NORMAL; }, 700);
    at(function () {
        hush();
        palArt.classList.add('run');
        guideArt.classList.add('run');
        guideArt.src = HER_MAD;
        guideEl.classList.add('flush');
        AUD.hmph();
        AUD.walk(true);
        place(palEl, 306, yPx(78), 850, 'linear');
        place(guideEl, 150, yPx(78), 900, 'linear');
    }, 6600);

    at(function () {
        place(palEl, 300, yPx(78), 800, 'ease-in-out');
        place(guideEl, 158, yPx(78), 850, 'ease-in-out');
    }, 7500);

    at(function () {
        place(palEl, 34, yPx(78), 900, 'ease-in-out');
        place(guideEl, 176, yPx(78), 950, 'ease-in-out');
    }, 8400);

    at(function () {
        place(palEl, 306, yPx(78), 950, 'ease-in-out');
        place(guideEl, 168, yPx(78), 1000, 'ease-in-out');
    }, 9400);

    // he stops her
    at(function () {
        place(palEl, 214, yPx(58), 700, 'ease-out');
        place(guideEl, 90, yPx(58), 700, 'ease-out');
        at(function () {
            palArt.classList.remove('run');
            guideArt.classList.remove('run');
            AUD.walk(false);
        }, 700);
    }, 10900);

    // he stops her and says the line that turns it around
    at(function () {
        sayRight('you deserve this', 196, yPx(54), 0);
        AUD.voice('him');
        at(function () { hush(); }, 2500);
    }, 11500);

    // he asks, and the answer decides the ending
    at(function () {
        guideArt.src = HER_NORMAL;
        askQ.innerHTML = 'want new ones?';
        askY.style.transform = 'scale(1)';
        askN.classList.remove('gone');
        askN.style.transform = 'scale(1)';
        askN.style.opacity = '1';
        askN.style.pointerEvents = 'auto';
        askRow.style.transform = 'translateX(0px)';
        noTaps = 0;
        askNote.classList.remove('on');
        askEl.classList.add('on');
        AUD.voice('him');
        // she opens the link and never taps: if nobody answers in ten seconds the question
        // answers itself as YES, the same path a tap takes. A tap always wins and cancels it.
        if (!params.has('full') && !params.has('act')) {
            if (askTimer) clearTimeout(askTimer);
            askTimer = setTimeout(function () {
                askTimer = 0;
                if (saidYes) return;
                if (!askEl.classList.contains('on')) return;
                shrinkYes();
            }, 10000);
        }
    }, 14800);

}

/* WHERE THE CLOSING LINES SIT, in the same coordinates place() uses. The words block is
   laid out once and its offsetTop does not move while it fades in, so this is the honest
   top of the text band. Everything that flies or walks during the closing reads it. */
function wordsTopY() {
    // stage-relative, the same coordinates place() writes: offsetTop is page-relative and
    // shifts when the page's own layout shifts under the folded panel
    var wr = wordsEl.getBoundingClientRect(), st = stageEl.getBoundingClientRect();
    var t = Math.round(wr.top - st.top);
    return (wr.height > 8 && t > 8) ? t : 0;
}
function clearFlyY() {
    var top = wordsTopY();
    if (!top) return yPx(71);
    // measure the fly, never assume it: a taller sprite would dip a wing into a line
    var fh = flyEl.getBoundingClientRect().height || 81;
    return Math.max(6, Math.round(top - fh - 10));
}
function clearCharY(el) {
    var top = wordsTopY();
    if (!top) return yPx(80);
    return Math.max(4, Math.round(top - charH(el) - 6));
}

function growSecondBouquet() {
    // keep both characters in the band above the panel while it types
    place(guideEl, 90, yPx(58), 320, 'ease-out');
    place(palEl, 214, yPx(58), 320, 'ease-out');
    sayRight("these are yours.", 196, yPx(54), 0);
    AUD.voice('him');
    // the second bouquet is grown by code in front of him, fast - same mechanism, compressed
    at(function () {
        S.gone = 0;
        S.basketOn = 0; S.deadOn = 0;              // the bin and the old flowers leave with the new bouquet
        S.bqX = 0; S.bqY = mobileCol() ? (window.innerHeight <= 700 ? -10 : 16) : 16; S.bqR = 0; S.bqS = 0.72;
        S.art = 1;
        S.grow = 0;
        S.wilt = 0;
        window.setBouquetScatter(0);
        window.setBouquetTone(1);
        codeEl.innerHTML = '';
        panelEl.classList.add('is-in');
        panelEl.setAttribute('aria-hidden', 'false');
        var rows = [
            ['// okay. one more.', null],
            ['const again = new Bouquet();', function () { tween(S, 'grow', 0.30, 0.8); }],
            ['again.wrap("kraft");', function () { tween(S, 'grow', 0.36, 0.8); }],
            ['again.stems(13);', function () { tween(S, 'grow', 0.60, 0.9); }],
            ['again.lilies.bloom();', function () { tween(S, 'grow', 0.90, 0.9); }],
            ['again.babys_breath();', function () { tween(S, 'grow', 1.0, 0.9); }]
        ];
        var ri = 0;
        function nextLine() {
            if (ri >= rows.length) {
                at(function () {
                    panelEl.classList.remove('is-in');
                    panelEl.setAttribute('aria-hidden', 'true');
                    panelEl.style.display = 'none';
                }, 220);
                var t0 = performance.now(), dur = 1100;
                (function st(now) {
                    var t = (now - t0) / dur;
                    if (t > 1) t = 1;
                    var e = t * t * (3 - 2 * t);
                    window.setBouquetTone(1 - e);
                    if (t < 1) requestAnimationFrame(st);
                })(t0);
                return;
            }
            var r = rows[ri++];
            var tx = makeRow(ri - 1);
            var text = r[0], n = 0;
            function paint() { tx.textContent = text.slice(0, n); codeEl.scrollTop = codeEl.scrollHeight; }
            paint();
            function step() {
                if (n >= text.length) { if (r[1]) r[1](); at(nextLine, 620); return; }
                n++; paint(); at(step, 12);
            }
            step();
        }
        nextLine();
    }, 600);

    // then the three lines: the panel folds down to a thin bar so the bouquet owns the stage
    at(function () {
        hush();
        // one band, one text: the wilt line leaves as the closing lines arrive, never both
        var wlw = document.getElementById('wiltline');
        if (wlw) { wlw.classList.remove('is-in'); }
        wordsEl.classList.add('is-in');
        panelEl.classList.add('is-collapsed');
        // and the closing text stays whole: they stand above it, one each side,
        // instead of in front of the words
        // keep re-seating while the panel folds and the text settles, so the last seat is
        // the one that matches where the words actually end up
        (function seat(n) {
            var st = stageEl.getBoundingClientRect();
            var wr = wordsEl.getBoundingClientRect();
            if (wr.height >= 8) {
                // offsetTop is the text's laid-out position: it does not move while the
                // block is still animating, so the seat does not chase a moving box
                var laid = wordsEl.offsetTop;
                var feet = (laid > 0 ? laid : (wr.top - st.top)) - 8;
                var pw = palEl.getBoundingClientRect().width;
                place(guideEl, 10, Math.round(feet - charH(guideEl)), 220, 'ease-out');
                place(palEl, Math.round(st.width - pw - 10), Math.round(feet - charH(palEl)), 220, 'ease-out');
            }
            if (n < 18) setTimeout(function () { seat(n + 1); }, 150);
        })(0);
    }, 14400);
    // the ending beat: once the lines are read she bolts, shy and still shaking, and he
    // runs after her - both of them leave the frame past the right edge
    at(function () {
        guideArt.classList.add('mad');
        guideArt.classList.add('run');
        AUD.walk(true);
        // her way out: she keeps to the right-hand edge and slips behind the glyphs, so
        // the closing lines stay readable the whole way down, then she is gone off the edge
        guideEl.classList.add('under');
        // she keeps to the right-hand edge, slips behind the glyphs so the lines stay
        // readable, then is gone off the edge with him behind her
        place(guideEl, 320, clearCharY(guideEl), 380, 'ease-in');
        at(function () { place(guideEl, 340, yPx(70), 560, 'ease-in'); }, 400);
        at(function () { place(guideEl, 500, yPx(70), 620, 'ease-in'); }, 1020);
        setTimeout(function () {
            palArt.classList.add('run');
            palEl.classList.add('under');
            place(palEl, 530, yPx(70), 950, 'ease-in');
        }, 420);
        setTimeout(function () { AUD.walk(false); }, 1600);
    }, 21400);

    // after the lines: a butterfly drifts in and she runs after it
    at(function () {
        // the butterfly keeps out of the closing text band for its whole flight
        flyEl.style.opacity = '1';
        place(flyEl, -40, clearFlyY(), 0);
        place(flyEl, 150, clearFlyY(), 1600, 'ease-out');
        guideArt.classList.add('look');
    }, 15800);
    at(function () {
        guideArt.classList.remove('look');
        guideArt.classList.add('run');
        AUD.walk(true);
        place(flyEl, 300, clearFlyY(), 2000, 'ease-in-out');
        place(guideEl, 214, clearCharY(guideEl), 2000, 'ease-in-out');
    }, 17400);
    at(function () {
        place(flyEl, 410, clearFlyY() - 6, 900, 'ease-out');
        guideArt.classList.remove('run');
        AUD.walk(false);
        place(guideEl, 200, clearCharY(guideEl), 500, 'ease-out');
    }, 19500);
    at(function () { flyEl.style.opacity = '0'; }, 20300);
    // and she comes back to her own slot, side by side with him, for the last frame
    at(function () {
        guideArt.classList.remove('run', 'look');
        AUD.walk(false);
        place(guideEl, 90, yPx(58), 700, 'ease-out');
        place(palEl, 214, yPx(58), 700, 'ease-out');
    }, 20400);
}

/* ---- dev hooks: ?act=1 runs the act straight away, ?act=2 also taps yes ---- */
(function () {
    try {
        var q = new URLSearchParams(location.search);
        if (!q.has('act')) return;
        var which = q.get('act');
        setTimeout(function () {
            S.grow = 1; S.wilt = 1;
            // go in the way a real visitor does: press start, then jump to the wilt
            var st = document.getElementById('start');
            if (st) st.click();
            setTimeout(function () {
                if (typeof doWilt === 'function') { doWilt(); } else { startAct(); }
            }, 600);
            if (which === '2') {
                // tap YES the moment the question is actually on screen, however long the
                // story has grown. A fixed delay goes stale every time the timeline moves.
                (function waitAsk() {
                    var a = document.getElementById('ask');
                    if (a && a.classList.contains('on')) {
                        var y = document.getElementById('asky');
                        if (y) y.click();
                        return;
                    }
                    setTimeout(waitAsk, 250);
                })();
            }
        }, 5200);
    } catch (e) {}
})();

/* ---- dev hook: ?wilt=1 is a playable preview, not a jump ----
   It lands on the countdown-zero moment and then runs the same story a visitor gets, at
   the same pace. It does NOT answer the question for him: YES and NO are his to tap, so
   both endings can be tested. The plain URL is untouched and waits for the real countdown. */
/* ---- dev hook: ?sheet=bins renders the four bins with the old bouquet inside ---- */
(function () {
    try {
        var q = new URLSearchParams(location.search);
        if (q.get('sheet') !== 'bins') return;
        window.addEventListener('load', function () {
            setTimeout(function () {
                document.documentElement.style.background = '#fff';
                document.body.style.background = '#fff';
                document.body.innerHTML = '';
                var names = { 1: '1 - plastic bin', 2: '2 - wire bin', 3: '3 - plain wicker basket', 4: '4 - cardboard box' };
                var wrap = document.createElement('div');
                wrap.style.cssText = 'display:flex;gap:2px;justify-content:center;padding:8px 6px 2px;background:#fff;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif';
                [1, 2, 3, 4].forEach(function (which) {
                    var cell = document.createElement('div');
                    cell.style.cssText = 'display:flex;flex-direction:column;align-items:center;width:408px';
                    var cv = document.createElement('canvas');
                    cv.width = 400; cv.height = 430;
                    cv.style.cssText = 'display:block;image-rendering:pixelated';
                    var c = cv.getContext('2d');
                    c.imageSmoothingEnabled = false;
                    var S2 = 2.5, BX = 200, BY = 380, SINK = 31;
                    var sh = BIN_SHAPES[which];
                    c.save(); c.translate(BX, BY); c.scale(S2, S2);
                    drawBinBack(c, which, 0, 0, 1);
                    c.save(); c.translate(-50, -sh.h + SINK - 128);
                    LILYART.draw(c, 100, 128, LILYM, LILYART.GROW_END, 1, 1, true);
                    c.restore();
                    drawBinFront(c, which, 0, 0, 1);
                    c.restore();
                    var l = document.createElement('div');
                    l.style.cssText = 'margin-top:2px;font:500 15px/1.3 system-ui;color:#555;text-align:center';
                    l.textContent = names[which];
                    cell.appendChild(cv); cell.appendChild(l); wrap.appendChild(cell);
                });
                document.body.appendChild(wrap);
            }, 300);
        });
    } catch (e) {}
})();

})();

/* ---- character motion the stylesheet does not own: her sideways tremble, and the
   moment she slips behind the closing words so they stay readable ---- */
(function () {
    var st = document.createElement('style');
    st.id = 'char-motion';
    st.textContent =
        '@keyframes tremble{0%{transform:translateX(-4px)}25%{transform:translateX(4px)}50%{transform:translateX(-3px)}75%{transform:translateX(3px)}100%{transform:translateX(0)}}' +
        '#guide img.tremble{animation:tremble .13s steps(1,end) 11 !important;}' +
        '#guide.under,#pal.under{z-index:0 !important;}';
    document.head.appendChild(st);
})();


/* ---- no tap at all: the invitation holds for a few seconds so it can be read, then it
   presses START itself. A real tap cancels that. Dev previews press START themselves. */
(function () {
    try {
        var q = new URLSearchParams(location.search);
        if (q.has('act') || q.has('wilt') || q.has('full')) return;
        var autoStart = setTimeout(function () {
            if (mode !== 'intro') return;
            var b = document.getElementById('start');
            if (b) b.click();
        }, 11500);
        var st = document.getElementById('start');
        if (st) st.addEventListener('click', function () { clearTimeout(autoStart); }, true);
    } catch (e) {}
})();

/* ---- no tap at all: the invitation holds for eleven and a half seconds so it can be
   read, then the page presses START itself. A real tap cancels that. Dev previews press
   START on their own, so they are left alone. Opened after midnight, it starts at once. */
(function () {
    try {
        var q = new URLSearchParams(location.search);
        if (q.has('act') || q.has('wilt') || q.has('full')) return;
        var fired = false;
        function go() {
            if (fired) return;
            var b = document.getElementById('start');
            var intro = document.getElementById('intro');
            if (!b) return;
            if (intro && intro.classList.contains('is-gone')) { fired = true; return; }
            fired = true;
            b.click();
        }
        var T0 = Date.parse('2027-01-01T00:00:00+02:00');
        var t = setTimeout(go, (Date.now() >= T0) ? 600 : 11500);
        var b0 = document.getElementById('start');
        if (b0) b0.addEventListener('click', function () { clearTimeout(t); fired = true; }, true);
    } catch (e) {}
})();
