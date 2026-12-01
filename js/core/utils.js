"use strict";
// ============================================================
//  WorldBox Mini — modul: js/core/utils.js  (HASIL COMPILE — jangan edit langsung)
//  Konstanta dunia (grid, tile), state tile, helper matematika & value-noise (fbm).
//  Edit file TypeScript-nya di src/core/utils.ts lalu compile ulang:
//  tsc -p tsconfig.json   (dari folder root project ini)
//  Classic script: semua modul berbagi scope global, dimuat berurutan.
// ============================================================
// ============================================================
//  WorldBox Mini — modul: src/core/utils.ts
//  Konstanta dunia (grid, tile), state tile, helper matematika & value-noise (fbm).
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
const TW = 144, TH = 96, CELL = 8;
const DEEP = Tile.Deep, WATER = Tile.Water, SAND = Tile.Sand, GRASS = Tile.Grass, FOREST = Tile.Forest, MOUNT = Tile.Mountain, SNOW = Tile.Snow;
const TILE_NAME = ['Laut Dalam', 'Laut', 'Pasir', 'Padang Rumput', 'Hutan', 'Gunung', 'Salju'];
const tiles = new Uint8Array(TW * TH);
const shade = new Float32Array(TW * TH);
const fireT = new Float32Array(TW * TH);
let seed = (Math.random() * 1e9) | 0;
function idx(x, y) { return y * TW + x; }
function inB(x, y) { return x >= 0 && y >= 0 && x < TW && y < TH; }
function tileAt(x, y) { return inB(x, y) ? tiles[idx(x, y)] : WATER; }
function isWaterT(t) { return t === DEEP || t === WATER; }
function isLandT(t) { return t >= SAND; }
function flammable(t) { return t === FOREST || t === GRASS; }
function rand(a, b) { return a + Math.random() * (b - a); }
function irand(a, b) { return Math.floor(rand(a, b + 1)); }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
/* value noise */
function hash2(x, y) {
    var n = (x * 374761393 + y * 668265263 + seed * 974634211) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, oct) {
    var s = 0, amp = 0.5, f = 1, tot = 0;
    for (var i = 0; i < oct; i++) {
        s += vnoise(x * f, y * f) * amp;
        tot += amp;
        amp *= 0.5;
        f *= 2.1;
    }
    return s / tot;
}
