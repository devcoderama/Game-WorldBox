"use strict";
// ============================================================
//  WorldBox Mini — modul: src/core/spatial.ts  (FASE 0 — Aturan Dunia)
//  Spatial hash: entity dimasukkan ke bucket sel 8×8 tile, jadi
//  pencarian tetangga (mangsa, pasangan kawin, pendirian desa,
//  kerusakan api) hanya memindai sel di sekitar titik — bukan lagi
//  seluruh entity O(n²). Grid dibangun ulang malas (lazy) saat kotor:
//  spawn, kematian, dan gerak entity menandainya kotor.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const SPATIAL_CELL = 4; // tile per sisi sel (4×4: bucket tidak terlalu padat di desa ramai)
const SPATIAL_W = Math.ceil(TW / SPATIAL_CELL); // 36
const SPATIAL_H = Math.ceil(TH / SPATIAL_CELL); // 24
const spatialGrid = [];
let spatialDirty = true;
function markSpatialDirty() { spatialDirty = true; }
function rebuildSpatial() {
    // bucket dipakai ulang (kosongkan, jangan alokasi ulang) — fungsi ini panas
    if (spatialGrid.length === 0)
        for (var i = 0; i < SPATIAL_W * SPATIAL_H; i++)
            spatialGrid.push([]);
    for (var b = 0; b < spatialGrid.length; b++)
        spatialGrid[b].length = 0;
    for (var j = 0; j < entities.length; j++) {
        var e = entities[j];
        if (e.dead)
            continue;
        var cx = clamp(Math.floor(e.x / SPATIAL_CELL), 0, SPATIAL_W - 1);
        var cy = clamp(Math.floor(e.y / SPATIAL_CELL), 0, SPATIAL_H - 1);
        spatialGrid[cy * SPATIAL_W + cx].push(e);
    }
    spatialDirty = false;
}
/**
 * Panggil fn untuk tiap entity hidup dalam radius r dari (x, y).
 * fn boleh mengembalikan true untuk berhenti lebih awal.
 * Margin 1 sel ekstra menutup drift posisi < 1 langkah gerak,
 * karena grid dibangun dari posisi awal step.
 */
function forEachNear(x, y, r, fn) {
    if (spatialDirty)
        rebuildSpatial();
    var r2 = r * r;
    // margin 0,5 tile cukup: gerak per step maks ±0,25 tile dari posisi saat grid dibangun
    var cx0 = clamp(Math.floor((x - r - 0.5) / SPATIAL_CELL), 0, SPATIAL_W - 1);
    var cx1 = clamp(Math.floor((x + r + 0.5) / SPATIAL_CELL), 0, SPATIAL_W - 1);
    var cy0 = clamp(Math.floor((y - r - 0.5) / SPATIAL_CELL), 0, SPATIAL_H - 1);
    var cy1 = clamp(Math.floor((y + r + 0.5) / SPATIAL_CELL), 0, SPATIAL_H - 1);
    for (var cy = cy0; cy <= cy1; cy++) {
        for (var cx = cx0; cx <= cx1; cx++) {
            var bucket = spatialGrid[cy * SPATIAL_W + cx];
            for (var i = 0; i < bucket.length; i++) {
                var e = bucket[i];
                if (e.dead)
                    continue;
                if (dist2(e.x, e.y, x, y) <= r2) {
                    if (fn(e) === true)
                        return;
                }
            }
        }
    }
}
/** Cache populasi per desa: dibangun 1× lewat (O(n)), dipakai semua desa. */
const villagePopCache = new Map();
let villagePopDirty = true;
function markVillagePopDirty() { villagePopDirty = true; }
function refreshVillagePopCache() {
    villagePopCache.clear();
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (!e.dead && e.village >= 0)
            villagePopCache.set(e.village, (villagePopCache.get(e.village) || 0) + 1);
    }
    villagePopDirty = false;
}
