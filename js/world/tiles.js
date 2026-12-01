"use strict";
// ============================================================
//  WorldBox Mini — modul: src/world/tiles.ts
//  Layer tile offscreen: warna tiap medan + gambar pohon, gunung, ombak, bekas api.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');
const tileCanvas = document.createElement('canvas');
tileCanvas.width = TW * CELL;
tileCanvas.height = TH * CELL;
const tctx = tileCanvas.getContext('2d');
// ---- Kamera zoom (peta bisa di-zoom sampai blok ala Minecraft) ----
// camCX/camCY = titik tengah dunia (pixel dunia) yang sedang dilihat; camZoom 1 = seluruh peta.
let camZoom = 1, camCX = TW * CELL / 2, camCY = TH * CELL / 2;
function clampCam() {
    var hw = canvas.width / 2 / camZoom, hh = canvas.height / 2 / camZoom;
    var mx = Math.min(90, Math.max(0, TW * CELL / 2 - hw)), my = Math.min(70, Math.max(0, TH * CELL / 2 - hh));
    if (hw >= TW * CELL / 2)
        camCX = TW * CELL / 2;
    else
        camCX = clamp(camCX, hw - mx, TW * CELL - hw + mx);
    if (hh >= TH * CELL / 2)
        camCY = TH * CELL / 2;
    else
        camCY = clamp(camCY, hh - my, TH * CELL - hh + my);
}
function isDetailZoom() { return camZoom >= 2; }
function visibleRange() {
    var hw = canvas.width / 2 / camZoom + CELL * 2, hh = canvas.height / 2 / camZoom + CELL * 2;
    return {
        x0: clamp(Math.floor((camCX - hw) / CELL), 0, TW - 1), x1: clamp(Math.ceil((camCX + hw) / CELL), 0, TW - 1),
        y0: clamp(Math.floor((camCY - hh) / CELL), 0, TH - 1), y1: clamp(Math.ceil((camCY + hh) / CELL), 0, TH - 1)
    };
}
const TILE_COLORS = {};
TILE_COLORS[DEEP] = ['#1d4e89', '#1a467c', '#20548f'];
TILE_COLORS[WATER] = ['#2f7fc4', '#2b76b8', '#3587cf'];
TILE_COLORS[SAND] = ['#e6cf8f', '#dfc584', '#ecd59b'];
TILE_COLORS[GRASS] = ['#63b455', '#5cab4e', '#6dbc5d'];
TILE_COLORS[FOREST] = ['#3d8a44', '#37803f', '#43934b'];
TILE_COLORS[MOUNT] = ['#8d8d94', '#83838a', '#97979e'];
TILE_COLORS[SNOW] = ['#eef3f6', '#e6edf2', '#f6fafc'];
function drawTile(g, x, y) {
    var t = tiles[idx(x, y)], s = shade[idx(x, y)];
    var cols = TILE_COLORS[t];
    g.fillStyle = cols[Math.min(2, (s * 3) | 0)];
    g.fillRect(x * CELL, y * CELL, CELL, CELL);
    var px = x * CELL, py = y * CELL;
    if (t === FOREST) {
        g.fillStyle = 'rgba(16,66,26,.85)';
        var ox = (s * 4) | 0, oy = ((s * 7) % 3) | 0;
        g.beginPath();
        g.moveTo(px + 4 + ox - 1, py + 1 + oy);
        g.lineTo(px + 7, py + 7);
        g.lineTo(px + 1, py + 7);
        g.closePath();
        g.fill();
    }
    else if (t === MOUNT) {
        g.fillStyle = 'rgba(240,240,245,.9)';
        g.beginPath();
        g.moveTo(px + 4, py + 1);
        g.lineTo(px + 6, py + 4);
        g.lineTo(px + 2, py + 4);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(70,70,78,.35)';
        g.fillRect(px + 4, py + 4, 3, 3);
    }
    else if (t === WATER) {
        if (s > 0.72) {
            g.fillStyle = 'rgba(255,255,255,.28)';
            g.fillRect(px + 1, py + 3, 3, 1);
        }
    }
    else if (t === GRASS) {
        if (s > 0.8) {
            g.fillStyle = 'rgba(30,90,35,.35)';
            g.fillRect(px + 5, py + 2, 1, 3);
            g.fillRect(px + 2, py + 5, 1, 2);
        }
    }
    else if (t === SNOW) {
        if (s > 0.75) {
            g.fillStyle = 'rgba(160,190,215,.5)';
            g.fillRect(px + 2, py + 5, 3, 1);
        }
    }
    if (fireT[idx(x, y)] > 0) {
        g.fillStyle = 'rgba(30,18,8,.45)';
        g.fillRect(px, py, CELL, CELL);
    }
    drawOverlays(g, x, y);
}
/* Layer overlay (Fase 1–6): jalan, ladang, abu, salju musiman, banjir. */
function drawOverlays(g, x, y) {
    var id = idx(x, y), px = x * CELL, py = y * CELL;
    var t = tiles[id];
    if (floodLayer[id] > 0 && isLandT(t)) {
        g.fillStyle = 'rgba(47,127,196,.72)';
        g.fillRect(px, py, CELL, CELL);
        return;
    }
    if (ashLayer[id] > 0 && isLandT(t)) {
        g.fillStyle = 'rgba(90,88,84,.35)';
        g.fillRect(px, py, CELL, CELL);
    }
    if (farmLayer[id] > 0 && t === GRASS) {
        var st = farmLayer[id];
        g.fillStyle = st >= 5 ? '#c9a227' : '#7d9b3a';
        g.fillRect(px + 1, py + 2, 6, 1);
        g.fillRect(px + 1, py + 5, 6, 1);
    }
    if (roadLayer[id] === 1 && isLandT(t)) {
        g.fillStyle = 'rgba(146,110,62,.85)';
        g.fillRect(px, py + 3, CELL, 2);
    }
    if (snowLayer[id] === 1 && isLandT(t) && t !== SNOW) {
        g.fillStyle = 'rgba(238,243,246,.55)';
        g.fillRect(px, py, CELL, CELL);
    }
}
// Layer blok ala Minecraft: di-bake sekali dari drawBlockTile (modul render),
// dipakai saat zoom dekat supaya render tetap ringan (tinggal blit, bukan gambar ulang per frame).
const detailCanvas = document.createElement('canvas');
detailCanvas.width = TW * CELL;
detailCanvas.height = TH * CELL;
const dctx = detailCanvas.getContext('2d');
function refreshDetailTile(x, y) {
    if (typeof drawBlockTile === 'function') {
        drawBlockTile(dctx, x, y);
        drawOverlays(dctx, x, y);
    }
}
// Layer dekorasi pipih (VISUAL ZOOM TAHAP 2): sprite atlas transparan
// (rumpun, bunga, jamur, kerang, …) di-bake per tile oleh drawGroundDecor
// di render/ground.ts; tampil penuh pada LOD 2 (zoom ≥ 3,5).
const decorCanvas = document.createElement('canvas');
decorCanvas.width = TW * CELL;
decorCanvas.height = TH * CELL;
const decorCtx = decorCanvas.getContext('2d');
function refreshDecorTile(x, y) {
    decorCtx.clearRect(x * CELL, y * CELL, CELL, CELL);
    if (typeof drawGroundDecor === 'function') {
        drawGroundDecor(decorCtx, x, y);
    }
}
function redrawTiles() {
    if (typeof ensureDirtLayer === 'function')
        ensureDirtLayer();
    for (var y = 0; y < TH; y++)
        for (var x = 0; x < TW; x++) {
            drawTile(tctx, x, y);
            refreshDetailTile(x, y);
            refreshDecorTile(x, y);
        }
    if (typeof bakeWaterAll === 'function')
        bakeWaterAll(); // TAHAP 3: 4 frame air se-dunia
    if (typeof bakeObjectsAll === 'function')
        bakeObjectsAll(); // TAHAP 4: layer objek statis se-dunia
    clearAllDirty();
}
/* VISUAL ZOOM TAHAP 1: refreshTile tidak lagi menggambar langsung —
   cukup menandai chunk kotor (render/ground.ts); bake ulang berjalan
   bertahap di awal render(), maks 3 chunk / 4 ms per frame. */
function refreshTile(x, y) { if (inB(x, y)) {
    markTileDirty(x, y);
} }
