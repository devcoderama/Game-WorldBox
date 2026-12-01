"use strict";
// ============================================================
//  WorldBox Mini — modul: src/render/ground.ts
//  VISUAL ZOOM TAHAP 1 — sistem chunk kotor (dirty chunk) untuk layer tanah.
//  Peta dibagi chunk 16×16 tile (9×6 = 54 chunk). refreshTile() sekarang
//  HANYA menandai chunk kotor (termasuk chunk dalam radius 4 tile, untuk
//  transisi & overflow objek tahap berikutnya); bake ulang berjalan
//  bertahap di awal render(): maks 3 chunk atau 4 ms per frame, chunk
//  yang terlihat didahulukan. Isi gambar per tile tetap digambar oleh
//  drawTile()/drawBlockTile() yang lama — tampilan tidak berubah.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
const CHUNK_TILES = 16;
const CHUNKS_X = 9; // ceil(144/16)
const CHUNKS_Y = 6; // ceil(96/16)
const DIRTY_MARGIN_TILES = 4;
const BAKE_MAX_CHUNKS = 3;
const BAKE_BUDGET_MS = 4;
const dirtyChunks = new Uint8Array(CHUNKS_X * CHUNKS_Y);
let dirtyPending = 0;
let chunksBakedLastFrame = 0;
let chunksBakedTotal = 0;
function chunkIdx(cx, cy) { return cy * CHUNKS_X + cx; }
function markChunkDirty(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= CHUNKS_X || cy >= CHUNKS_Y)
        return;
    var i = chunkIdx(cx, cy);
    if (!dirtyChunks[i]) {
        dirtyChunks[i] = 1;
        dirtyPending++;
    }
}
/* Tandai semua chunk yang tersentuh kotak tile ± margin di sekitar (x, y). */
function markTileDirty(x, y) {
    var cx0 = Math.floor((x - DIRTY_MARGIN_TILES) / CHUNK_TILES), cx1 = Math.floor((x + DIRTY_MARGIN_TILES) / CHUNK_TILES);
    var cy0 = Math.floor((y - DIRTY_MARGIN_TILES) / CHUNK_TILES), cy1 = Math.floor((y + DIRTY_MARGIN_TILES) / CHUNK_TILES);
    for (var cy = cy0; cy <= cy1; cy++)
        for (var cx = cx0; cx <= cx1; cx++)
            markChunkDirty(cx, cy);
}
function dirtyChunkCount() { return dirtyPending; }
function clearAllDirty() { dirtyChunks.fill(0); dirtyPending = 0; }
/* Bake ulang satu chunk ke SEMUA layer (peta jauh + tanah detail + dekorasi).
   TAHAP 2: sebelum bake, layer tanah (bercak/jalur dari posisi rumah)
   disegarkan; tile yang berubah ikut ditandai kotor supaya tidak ada
   sambungan antar chunk — gambar tiap tile hanya bergantung pada data
   tile & tetangganya, bukan pada urutan bake. */
function bakeChunk(cx, cy) {
    ensureDirtLayer();
    var x0 = cx * CHUNK_TILES, y0 = cy * CHUNK_TILES;
    var x1 = Math.min(TW - 1, x0 + CHUNK_TILES - 1), y1 = Math.min(TH - 1, y0 + CHUNK_TILES - 1);
    for (var y = y0; y <= y1; y++)
        for (var x = x0; x <= x1; x++) {
            drawTile(tctx, x, y);
            refreshDetailTile(x, y);
            refreshDecorTile(x, y);
        }
    /* TAHAP 3: layer air (4 frame) ikut di-bake per chunk — perubahan
       medan dari alat dewa (margin 4 tile menutup radius kedalaman)
       membuat kedalaman/buih/ombak di sekitarnya ikut segar. */
    if (typeof bakeWaterChunk === 'function')
        bakeWaterChunk(cx, cy);
    /* TAHAP 4: layer objek statis (pohon/batu/rumah LOD 1) ikut di-bake
       per chunk dengan margin clip yang sama. */
    if (typeof bakeObjectsChunk === 'function')
        bakeObjectsChunk(cx, cy);
    var i = chunkIdx(cx, cy);
    if (dirtyChunks[i]) {
        dirtyChunks[i] = 0;
        dirtyPending--;
    }
    chunksBakedTotal++;
}
/* ================================================================
   TAHAP 2 — LAYER TANAH (visual saja, diturunkan dari posisi rumah)
   dirtLayer: 0 = alami, 1 = bercak tanah / tanah terinjak sekitar rumah,
   2 = jalur antar rumah dalam satu desa. Bercak di padang terbuka
   diturunkan dari value-noise (berkelompok, bukan acak merata).
   Layer dihitung ulang HANYA saat jumlah rumah berubah; tile yang
   nilainya berubah ditandai kotor lewat markTileDirty().
   ================================================================ */
const dirtLayer = new Uint8Array(TW * TH);
const dirtPrev = new Uint8Array(TW * TH);
let dirtHouseCount = -1;
function countHouses() {
    var n = 0;
    for (var i = 0; i < villages.length; i++)
        n += villages[i].houses.length;
    return n;
}
/* Garis jalur antar dua rumah (Bresenham, langkah tile). */
function dirtPath(x0, y0, x1, y1) {
    var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    var sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    var err = dx - dy, guard = 0;
    while (guard++ < 512) {
        if (inB(x0, y0) && tiles[idx(x0, y0)] === GRASS)
            dirtLayer[idx(x0, y0)] = 2;
        if (x0 === x1 && y0 === y1)
            break;
        var e2 = 2 * err;
        if (e2 > -dy) {
            err -= dy;
            x0 += sx;
        }
        if (e2 < dx) {
            err += dx;
            y0 += sy;
        }
    }
}
function ensureDirtLayer() {
    var hc = countHouses();
    if (hc === dirtHouseCount)
        return;
    dirtPrev.set(dirtLayer);
    dirtLayer.fill(0);
    // Bercak tanah alami di padang (noise berkelompok).
    for (var y = 0; y < TH; y++)
        for (var x = 0; x < TW; x++) {
            if (tiles[idx(x, y)] === GRASS && vnoise(x * 0.07 + 31, y * 0.07 + 7) > 0.78)
                dirtLayer[idx(x, y)] = 1;
        }
    // Sekitar rumah (radius 1) + jalur antar rumah se-desa.
    for (var vi = 0; vi < villages.length; vi++) {
        var hs = villages[vi].houses;
        for (var hi = 0; hi < hs.length; hi++) {
            for (var oy = -1; oy <= 1; oy++)
                for (var ox = -1; ox <= 1; ox++) {
                    var nx = hs[hi].x + ox, ny = hs[hi].y + oy;
                    if (inB(nx, ny) && tiles[idx(nx, ny)] === GRASS && dirtLayer[idx(nx, ny)] === 0)
                        dirtLayer[idx(nx, ny)] = 1;
                }
            if (hi > 0)
                dirtPath(hs[hi - 1].x, hs[hi - 1].y, hs[hi].x, hs[hi].y);
        }
    }
    // Tile berubah → chunk-nya harus di-bake ulang (margin menutup transisi).
    for (var i = 0; i < dirtLayer.length; i++) {
        if (dirtLayer[i] !== dirtPrev[i])
            markTileDirty(i % TW, Math.floor(i / TW));
    }
    dirtHouseCount = hc;
}
/* Dithering tepi: taburkan piksel `color` di sisi tile yang berbatasan
   dengan medan lain, berpola papan catur + hash — tepi jadi bergerigi,
   bukan garis lurus. dir: 0=utara, 1=selatan, 2=barat, 3=timur. */
function edgeDitherPx(g, x, y, dir, color) {
    var px = x * CELL, py = y * CELL;
    g.fillStyle = color;
    for (var i = 0; i < CELL; i++) {
        if (((i + x + y) & 1) === 0 && hash2(x * 17 + i * 3, y * 23 + dir * 7) < 0.45)
            continue;
        if (dir === 0)
            g.fillRect(px + i, py, 1, 1);
        else if (dir === 1)
            g.fillRect(px + i, py + CELL - 1, 1, 1);
        else if (dir === 2)
            g.fillRect(px, py + i, 1, 1);
        else
            g.fillRect(px + CELL - 1, py + i, 1, 1);
    }
}
/* ================================================================
   TAHAP 2 — DEKORASI PIPIH TANAH (di-bake ke decorCanvas per tile).
   Semua pilihan variasi dari hash2/vnoise (deterministik), TIDAK
   memakai Math.random. Bunga berkelompok mengikuti ladang noise;
   jamur hanya di rumput yang menempel ke hutan.
   ================================================================ */
function drawGroundDecor(g, x, y) {
    var id = idx(x, y), t = tiles[id];
    var px = x * CELL, py = y * CELL;
    var h = hash2(x * 3 + 11, y * 5 + 7);
    if (t === GRASS) {
        if (dirtLayer[id] > 0)
            return; // tanah terinjak/jalur: tanpa dekorasi
        var nearForest = typeAtSafe(x, y - 1) === FOREST || typeAtSafe(x, y + 1) === FOREST ||
            typeAtSafe(x - 1, y) === FOREST || typeAtSafe(x + 1, y) === FOREST;
        if (nearForest && h < 0.09) {
            drawSprite(g, 'mushroom', px, py);
            return;
        }
        if (vnoise(x * 0.16 + 3, y * 0.16 + 9) > 0.60 && h < 0.30) {
            drawSprite(g, 'flower' + ((h * 40) | 0) % 4, px, py);
            return;
        }
        if (h < 0.16) {
            drawSprite(g, 'tuft' + ((h * 997) | 0) % 6, px, py);
            return;
        }
        if (h > 0.90) {
            drawSprite(g, 'clover', px, py);
            return;
        }
        if (h > 0.84) {
            drawSprite(g, 'pebble', px, py);
            return;
        }
    }
    else if (t === FOREST) {
        if (h < 0.08) {
            drawSprite(g, 'mushroom', px, py);
            return;
        }
        if (h > 0.92) {
            drawSprite(g, 'pebble', px, py);
            return;
        }
    }
    else if (t === SAND) {
        if (h < 0.05) {
            drawSprite(g, 'shell', px, py);
            return;
        }
        if (h < 0.10) {
            drawSprite(g, 'twig', px, py);
            return;
        }
        if (h < 0.16) {
            drawSprite(g, 'sandrock', px, py);
            return;
        }
        if (h > 0.93) {
            drawSprite(g, 'drygrass', px, py);
            return;
        }
    }
}
/* ================================================================
   TAHAP 2 — LEVEL OF DETAIL (LOD) tanah + crossfade.
   LOD 0: zoom < 2 → peta jauh (tileCanvas) seperti sebelumnya.
   LOD 1: zoom 2–<3,5 → tanah detail (detailCanvas); pohon/batu/rumah
          statis ter-bake di layernya masing-masing.
   LOD 2: zoom ≥ 3,5 → tanah detail + layer dekorasi pipih (decorCanvas).
   Histeresis di batas atas: naik pada 3,5, turun pada 3,3 — kamera
   yang bergetar di sekitar batas tidak membuat level berdenyut.
   Peralihan antar level di-crossfade ±150 ms oleh renderer.
   ================================================================ */
let lodLevel = 0;
let lodPrevLevel = 0;
let lodFadeT0 = 0;
const LOD_FADE_MS = 150;
function updateLOD() {
    var target = lodLevel;
    if (camZoom < 2)
        target = 0;
    else if (lodLevel === 0)
        target = 1;
    else if (lodLevel === 1 && camZoom >= 3.5)
        target = 2;
    else if (lodLevel === 2 && camZoom < 3.3)
        target = 1;
    if (target !== lodLevel) {
        lodPrevLevel = lodLevel;
        lodLevel = target;
        lodFadeT0 = performance.now();
    }
}
/* Kemajuan crossfade 0..1 (1 = selesai, penanda waktu direset). */
function lodFadeProgress() {
    if (!lodFadeT0)
        return 1;
    var p = (performance.now() - lodFadeT0) / LOD_FADE_MS;
    if (p >= 1) {
        lodFadeT0 = 0;
        return 1;
    }
    return p;
}
/* Dipanggil di awal render(): bake bertahap, chunk terlihat lebih dulu. */
function processDirtyChunks() {
    chunksBakedLastFrame = 0;
    if (dirtyPending <= 0)
        return;
    var t0 = performance.now();
    var vr = visibleRange();
    var vx0 = clamp(Math.floor(vr.x0 / CHUNK_TILES), 0, CHUNKS_X - 1), vx1 = clamp(Math.floor(vr.x1 / CHUNK_TILES), 0, CHUNKS_X - 1);
    var vy0 = clamp(Math.floor(vr.y0 / CHUNK_TILES), 0, CHUNKS_Y - 1), vy1 = clamp(Math.floor(vr.y1 / CHUNK_TILES), 0, CHUNKS_Y - 1);
    for (var pass = 0; pass < 2; pass++) {
        for (var cy = 0; cy < CHUNKS_Y; cy++)
            for (var cx = 0; cx < CHUNKS_X; cx++) {
                if (!dirtyChunks[chunkIdx(cx, cy)])
                    continue;
                var vis = cx >= vx0 && cx <= vx1 && cy >= vy0 && cy <= vy1;
                if ((pass === 0) !== vis)
                    continue;
                bakeChunk(cx, cy);
                chunksBakedLastFrame++;
                if (chunksBakedLastFrame >= BAKE_MAX_CHUNKS || performance.now() - t0 >= BAKE_BUDGET_MS)
                    return;
            }
    }
}
