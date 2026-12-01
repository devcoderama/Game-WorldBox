"use strict";
// ============================================================
//  WorldBox Mini — modul: src/render/water.ts
//  VISUAL ZOOM TAHAP 3 — air & pantai animasi.
//  Air digambar ke LAPISAN 2: 4 canvas seukuran dunia (satu per frame
//  ombak), di-bake per chunk lewat sistem chunk kotor Tahap 1 — jadi
//  saat pemain melukis darat/laut dengan alat dewa, kedalaman, buih,
//  dan frame air di sekitarnya ikut ter-bake ulang (bakeChunk memanggil
//  bakeWaterChunk). Di jalur per-frame renderer HANYA menempel satu
//  drawImage frame aktif dengan source rect area terlihat — tidak ada
//  gambar ulang per tile, gradient baru, atau alokasi.
//  Kedalaman: 5 nada PAL_WATER dari jarak tile ke daratan terdekat
//  (maks 4 tile, pencarian cincin Chebyshev saat bake); batas antar
//  nada di-dithering seperti transisi medan Tahap 2. Frame ombak
//  4 fps: garis ombak bergeser 1 px/frame, kilau berkelip, fase tiap
//  tile berbeda dari hash2. Buih putih di garis pantai maju-mundur
//  mengikuti siklus frame + fase tile. Riak & ikan melompat adalah
//  partikel visual murni (pool tetap, maks 6, Math.random hanya di
//  sini) yang tetap bergerak pelan saat game dijeda — begitu juga
//  frame air (periode diperlambat saat jeda).
//  Memori: 4 × 1152×768×4 B ≈ 14,2 MB (batas tambahan ≤ 40 MB ✓).
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
const WATER_FRAMES = 4;
const WATER_FRAME_MS = 250; // 4 fps saat jalan
const WATER_FRAME_MS_PAUSED = 650; // jeda: air tetap bergerak, lebih pelan
const WATER_MAX_DEPTH = 4;
const waterCanvases = [];
const waterCtxs = [];
for (var wfi = 0; wfi < WATER_FRAMES; wfi++) {
    var wc = document.createElement('canvas');
    wc.width = TW * CELL;
    wc.height = TH * CELL;
    waterCanvases.push(wc);
    waterCtxs.push(wc.getContext('2d'));
}
let waterFrameNow = 0;
/* Arah sisi tile: 0=utara, 1=selatan, 2=barat, 3=timur (sama seperti
   parameter dir di edgeDitherPx, ground.ts). */
const WATER_DIR_DX = [0, 0, -1, 1];
const WATER_DIR_DY = [-1, 1, 0, 0];
/* Jarak Chebyshev tile air ke daratan terdekat (1..4, atau 5 bila tidak
   ada darat dalam radius 4). Dihitung saat bake saja. Luar peta dianggap
   laut terbuka (tidak memendekkan jarak). */
function waterDistToLand(x, y) {
    for (var r = 1; r <= WATER_MAX_DEPTH; r++) {
        for (var dy = -r; dy <= r; dy++)
            for (var dx = -r; dx <= r; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== r)
                    continue;
                var nx = x + dx, ny = y + dy;
                if (inB(nx, ny) && isLandT(tiles[idx(nx, ny)]))
                    return r;
            }
    }
    return WATER_MAX_DEPTH + 1;
}
/* Nada kedalaman 0 (paling gelap) .. 4 (paling terang di tepi pantai).
   Tile DEEP tidak pernah lebih terang dari nada 1. */
function waterToneAt(x, y) {
    var tone = 5 - waterDistToLand(x, y);
    if (tone < 0)
        tone = 0;
    else if (tone > 4)
        tone = 4;
    if (tiles[idx(x, y)] === DEEP && tone > 1)
        tone = 1;
    return tone;
}
/* Gambar SATU tile air untuk SATU frame ke konteks layer air (bake).
   Semua variasi dari hash2 — deterministik, tanpa Math.random. */
function drawWaterTile(g, x, y, frame) {
    var px = x * CELL, py = y * CELL;
    var tone = waterToneAt(x, y);
    g.fillStyle = PAL_WATER[tone];
    g.fillRect(px, py, CELL, CELL);
    var h1 = hash2(x * 7 + 3, y * 7 + 9), h2 = hash2(x * 13 + 5, y * 3 + 1);
    var phase = (h1 * 4) | 0; // fase ombak per tile: 0..3
    var f = (frame + phase) & 3; // langkah animasi tile ini
    // Dithering di batas nada: taburkan nada tetangga di sisi bersama.
    // Arah d mengikuti edgeDitherPx: 0=utara, 1=selatan, 2=barat, 3=timur.
    for (var d = 0; d < 4; d++) {
        var nx = x + WATER_DIR_DX[d], ny = y + WATER_DIR_DY[d];
        if (!inB(nx, ny))
            continue;
        var nt = tiles[idx(nx, ny)];
        if (!isWaterT(nt))
            continue;
        var ntone = waterToneAt(nx, ny);
        if (ntone !== tone)
            edgeDitherPx(g, x, y, d, PAL_WATER[ntone]);
    }
    // Garis ombak: segmen terang yang bergeser 1 px tiap frame.
    g.fillStyle = PAL_WATER[Math.min(4, tone + 1)];
    var wy = ((h2 * 4) | 0) + f;
    if (wy > CELL - 2)
        wy -= 4;
    g.fillRect(px + 1 + ((h1 * 3) | 0), py + wy, 3, 1);
    if (h1 > 0.45) {
        var wy2 = wy + 3;
        if (wy2 > CELL - 1)
            wy2 -= CELL;
        g.fillRect(px + 4, py + wy2, 2, 1);
    }
    // Kilau berkelip: muncul hanya pada satu langkah siklus per tile.
    if (f === 0) {
        g.fillStyle = 'rgba(255,255,255,.45)';
        g.fillRect(px + ((h2 * 6) | 0), py + ((h1 * 6) | 0), 2, 1);
    }
    // Buih pantai: di sisi yang menyentuh darat. Siklus c: 0 = maju
    // (buih tebal + merayap 1 px ke darat), 2 = mundur (jarang, di tepi).
    var c = f;
    var density = c === 0 ? 0.9 : (c === 2 ? 0.35 : 0.6);
    var foamDrawn = false;
    for (var d2 = 0; d2 < 4; d2++) {
        var lx = x + WATER_DIR_DX[d2], ly = y + WATER_DIR_DY[d2];
        if (!inB(lx, ly) || !isLandT(tiles[idx(lx, ly)]))
            continue;
        if (!foamDrawn) {
            g.fillStyle = 'rgba(255,255,255,.88)';
            foamDrawn = true;
        }
        for (var i = 0; i < CELL; i++) {
            var hh = hash2(x * 31 + i * 7 + d2 * 101, y * 37 + frame * 13);
            if (hh >= density)
                continue;
            if (d2 === 0) {
                g.fillRect(px + i, py, 1, 1);
                if (c === 0 && hh < 0.4)
                    g.fillRect(px + i, py + 1, 1, 1);
            }
            else if (d2 === 1) {
                g.fillRect(px + i, py + CELL - 1, 1, 1);
                if (c === 0 && hh < 0.4)
                    g.fillRect(px + i, py + CELL - 2, 1, 1);
            }
            else if (d2 === 2) {
                g.fillRect(px, py + i, 1, 1);
                if (c === 0 && hh < 0.4)
                    g.fillRect(px + 1, py + i, 1, 1);
            }
            else {
                g.fillRect(px + CELL - 1, py + i, 1, 1);
                if (c === 0 && hh < 0.4)
                    g.fillRect(px + CELL - 2, py + i, 1, 1);
            }
        }
    }
    if (fireT[idx(x, y)] > 0) {
        g.fillStyle = 'rgba(30,18,8,.45)';
        g.fillRect(px, py, CELL, CELL);
    }
}
/* Bake ulang wilayah satu chunk ke KEEMPAT frame air. Tile bukan air
   dibersihkan (dulu air → sekarang darat tidak boleh menyisakan ombak). */
function bakeWaterChunk(cx, cy) {
    var x0 = cx * CHUNK_TILES, y0 = cy * CHUNK_TILES;
    var x1 = Math.min(TW - 1, x0 + CHUNK_TILES - 1), y1 = Math.min(TH - 1, y0 + CHUNK_TILES - 1);
    for (var f = 0; f < WATER_FRAMES; f++) {
        var g = waterCtxs[f];
        for (var y = y0; y <= y1; y++)
            for (var x = x0; x <= x1; x++) {
                if (isWaterT(tiles[idx(x, y)]))
                    drawWaterTile(g, x, y, f);
                else
                    g.clearRect(x * CELL, y * CELL, CELL, CELL);
            }
    }
}
function bakeWaterAll() {
    for (var cy = 0; cy < CHUNKS_Y; cy++)
        for (var cx = 0; cx < CHUNKS_X; cx++)
            bakeWaterChunk(cx, cy);
}
/* Frame aktif dari jam dinding: 4 fps; saat dijeda melambat tapi tidak
   berhenti (makhluk diam, air tetap hidup). */
function updateWaterFrame(now) {
    var period = paused ? WATER_FRAME_MS_PAUSED : WATER_FRAME_MS;
    /* TAHAP 6: kualitas Rendah → air hanya 2 frame (hemat gambar ulang). */
    var frames = qLevelNow <= 0 ? 2 : WATER_FRAMES;
    waterFrameNow = Math.floor(now / period) % frames;
}
const WATER_FX_MAX = 6;
const waterFxPool = [];
for (var wxi = 0; wxi < WATER_FX_MAX; wxi++)
    waterFxPool.push({ active: false, kind: 0, x: 0, y: 0, t0: 0, dur: 1 });
let waterFxNextSpawn = 0;
let waterFxActive = 0;
function drawWaterFx(g, now) {
    if (now >= waterFxNextSpawn) {
        waterFxNextSpawn = now + 1200 + Math.random() * 2400;
        var slot = null;
        for (var s = 0; s < WATER_FX_MAX; s++)
            if (!waterFxPool[s].active) {
                slot = waterFxPool[s];
                break;
            }
        if (slot) {
            var vr = visibleRange();
            for (var tries = 0; tries < 8 && !slot.active; tries++) {
                var tx = vr.x0 + ((Math.random() * (vr.x1 - vr.x0 + 1)) | 0);
                var ty = vr.y0 + ((Math.random() * (vr.y1 - vr.y0 + 1)) | 0);
                if (inB(tx, ty) && isWaterT(tiles[idx(tx, ty)])) {
                    slot.active = true;
                    slot.kind = Math.random() < 0.62 ? 0 : 1; // 0 = riak, 1 = ikan melompat
                    slot.x = tx;
                    slot.y = ty;
                    slot.t0 = now;
                    slot.dur = slot.kind === 0 ? 1500 : 950;
                    waterFxActive++;
                }
            }
        }
    }
    for (var i = 0; i < WATER_FX_MAX; i++) {
        var fx = waterFxPool[i];
        if (!fx.active)
            continue;
        var p = (now - fx.t0) / fx.dur;
        if (p >= 1) {
            fx.active = false;
            waterFxActive--;
            continue;
        }
        var cx = fx.x * CELL + 4, cy = fx.y * CELL + 4;
        if (fx.kind === 0) {
            // riak: dua cincin mengembang, memudar
            g.strokeStyle = 'rgba(235,248,255,' + (0.65 * (1 - p)).toFixed(3) + ')';
            g.lineWidth = 1;
            g.beginPath();
            g.arc(cx, cy, 1.5 + p * 8, 0, Math.PI * 2);
            g.stroke();
            if (p > 0.25) {
                g.strokeStyle = 'rgba(235,248,255,' + (0.45 * (1 - p)).toFixed(3) + ')';
                g.beginPath();
                g.arc(cx, cy, 1 + (p - 0.25) * 8, 0, Math.PI * 2);
                g.stroke();
            }
        }
        else {
            // ikan melompat: busur parabola kecil + percikan di awal/akhir
            var fy = cy - Math.sin(p * Math.PI) * 7;
            g.fillStyle = '#f0a13c';
            g.fillRect(Math.round(cx - 2), Math.round(fy - 1), 4, 2);
            g.fillRect(Math.round(cx - 3), Math.round(fy - 1), 1, 1);
            g.fillStyle = 'rgba(255,255,255,.85)';
            if (p < 0.22 || p > 0.78) {
                g.fillRect(cx - 3, cy + 2, 1, 1);
                g.fillRect(cx + 2, cy + 2, 1, 1);
                g.fillRect(cx, cy + 3, 1, 1);
            }
        }
    }
}
