"use strict";
// ============================================================
//  WorldBox Mini — modul: src/render/firefx.ts
//  VISUAL ZOOM TAHAP 5 — api, bekas bakar & partikel Lapisan 5.
//  • Api: sprite nyala 8×12 px, 4 frame animasi, dibuat dari array
//    piksel + palet lalu di-bake ke atlas offscreen `fireAtlas`
//    (bersama tunggul hangus, sprite pendar jingga radial, dan
//    gumpalan asap lembut — pendar & asap dilukis dari lingkaran
//    alpha berlapis, hanya SEKALI saat bake). Tanpa file eksternal:
//    file:// & "Simpan Gambar" tetap aman.
//  • Bara beterbangan & asap naik dari tile terbakar; debu langkah
//    makhluk di pasir (dari creatures.ts) memakai POOL PARTIKEL
//    TETAP yang sama: maks 200 slot dipakai ulang, tanpa alokasi
//    per frame. Math.random hanya untuk partikel (diizinkan).
//  • Bekas bakar (Lapisan 3, overlay dinamis): renderer melacak
//    tile yang apinya baru padam → tanah hangus + tunggul pohon
//    digambar memudar selama ±20 detik (jam dinding; murni visual,
//    tidak menyentuh ashLayer/fitur simulasi apa pun).
//  Lapisan 5 digambar renderer SETELAH objek & makhluk, hanya untuk
//  tile di visibleRange() (culling sama seperti lapisan lain).
//  prefers-reduced-motion: bara/asap/debu jauh lebih jarang.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
/* ---------------- Atlas api ---------------- */
const fireAtlas = document.createElement('canvas');
fireAtlas.width = 128;
fireAtlas.height = 64;
const FIRE_FLAME_RECTS = []; // 4 frame 8×12 di baris y=0
let FIRE_STUMP = { x: 0, y: 0 }; // tunggul 8×6
let FIRE_GLOW = { x: 0, y: 0 }; // pendar radial 32×32
let FIRE_PUFF = { x: 0, y: 0 }; // asap lembut 16×16
const FLAME_DEFS = [
    ['....w...', '....y...', '...oy...', '...oy...', '..ooy...', '..oyoy..', '.ooyoy..', '.oyyyo..', '.oywyo..', 'ooywyyo.', 'ooyyyyo.', '.oooooo.'],
    ['...w....', '...y....', '...oy...', '..oyoy..', '..oyoy..', '.ooyoy..', '.oyoyoo.', '.oyyyo..', 'ooywyo..', 'ooyyyyo.', '.oyyyyo.', '.oooooo.'],
    ['.....w..', '.....y..', '....oy..', '....oy..', '...oyoy.', '..ooyoy.', '..oyoyo.', '.ooyyyo.', '.oywyyo.', '.oyyyoo.', 'ooyyyyyo', '.oooooo.'],
    ['..w.....', '..y.....', '..oy....', '..oyo...', '.ooyoy..', '.oyoyoy.', '.oyoyoo.', '.oyyyo..', 'ooywyo..', 'ooyyyyo.', '.oyyyyo.', '.oooooo.']
];
const FLAME_PAL = { o: '#e86a1e', y: '#ffb03a', w: '#ffe98a' };
const STUMP_ROWS = ['........', '..kkkk..', '..kKKk..', '..kKKk..', '.kkkkkk.', '.k.k..k.'];
const STUMP_PAL = { k: '#38302c', K: '#57493d' };
function bakeFireAtlas() {
    var g = fireAtlas.getContext('2d');
    g.imageSmoothingEnabled = false;
    for (var f = 0; f < 4; f++) {
        var ox = f * 10;
        FIRE_FLAME_RECTS.push({ x: ox, y: 0 });
        var rows = FLAME_DEFS[f];
        for (var y = 0; y < rows.length; y++)
            for (var x = 0; x < rows[y].length; x++) {
                var ch = rows[y].charAt(x);
                if (ch === '.')
                    continue;
                var c = FLAME_PAL[ch];
                if (!c)
                    continue;
                g.fillStyle = c;
                g.fillRect(ox + x, y, 1, 1);
            }
    }
    FIRE_STUMP = { x: 42, y: 0 };
    for (var sy = 0; sy < STUMP_ROWS.length; sy++)
        for (var sx = 0; sx < STUMP_ROWS[sy].length; sx++) {
            var ch2 = STUMP_ROWS[sy].charAt(sx);
            if (ch2 === '.')
                continue;
            var c2 = STUMP_PAL[ch2];
            if (!c2)
                continue;
            g.fillStyle = c2;
            g.fillRect(FIRE_STUMP.x + sx, FIRE_STUMP.y + sy, 1, 1);
        }
    // pendar jingga radial — dilukis berlapis-lapis lingkaran alpha
    // menumpuk SEKALI di sini (bake), tanpa gradient sama sekali
    FIRE_GLOW = { x: 52, y: 0 };
    for (var gr = 16; gr >= 2; gr -= 2) {
        g.fillStyle = 'rgba(255,138,42,.075)';
        g.beginPath();
        g.arc(FIRE_GLOW.x + 16, 16, gr, 0, Math.PI * 2);
        g.fill();
    }
    g.fillStyle = 'rgba(255,190,80,.20)';
    g.beginPath();
    g.arc(FIRE_GLOW.x + 16, 16, 5, 0, Math.PI * 2);
    g.fill();
    // gumpalan asap lembut untuk partikel asap (lapisan alpha juga)
    FIRE_PUFF = { x: 88, y: 0 };
    for (var pr = 8; pr >= 1; pr -= 1) {
        g.fillStyle = 'rgba(206,211,216,.055)';
        g.beginPath();
        g.arc(FIRE_PUFF.x + 8, 8, pr, 0, Math.PI * 2);
        g.fill();
    }
}
bakeFireAtlas();
const FX_MAX = 200;
const fxPool = [];
for (var fxi = 0; fxi < FX_MAX; fxi++)
    fxPool.push({ active: false, kind: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, max: 1, seed: 0 });
let fxActiveCount = 0;
let fxLastMs = 0;
function spawnFx(kind, wx, wy) {
    for (var i = 0; i < FX_MAX; i++) {
        var p = fxPool[i];
        if (p.active)
            continue;
        p.active = true;
        p.kind = kind;
        p.x = wx;
        p.y = wy;
        p.t = 0;
        p.seed = Math.random() * 10;
        if (kind === 0) {
            p.max = 0.7 + Math.random() * 0.9;
            p.vx = (Math.random() - 0.5) * 2.4;
            p.vy = -6 - Math.random() * 5;
        } // bara
        else if (kind === 1) {
            p.max = 1.8 + Math.random() * 1.6;
            p.vx = 0.8 + Math.random() * 1.4;
            p.vy = -3.6 - Math.random() * 1.8;
        } // asap
        else {
            p.max = 0.45 + Math.random() * 0.4;
            p.vx = (Math.random() - 0.5) * 2;
            p.vy = -0.6 - Math.random() * 0.8;
        } // debu
        fxActiveCount++;
        return;
    }
}
function spawnFxDust(wx, wy) { spawnFx(2, wx, wy); }
/* Gambar & majukan semua partikel fx (koordinat dunia/piksel). */
function drawFxParticles(g, nowMs) {
    var dt = fxLastMs ? Math.min(0.1, (nowMs - fxLastMs) / 1000) : 0.016;
    fxLastMs = nowMs;
    for (var i = 0; i < FX_MAX; i++) {
        var p = fxPool[i];
        if (!p.active)
            continue;
        p.t += dt;
        if (p.t >= p.max) {
            p.active = false;
            fxActiveCount--;
            continue;
        }
        var k = p.t / p.max;
        if (p.kind === 0) { // bara: naik berbelok, berkelip jingga/kuning
            p.x += (p.vx + Math.sin(p.t * 9 + p.seed) * 1.6) * dt;
            p.y += p.vy * dt;
            g.globalAlpha = 1 - k * k;
            g.fillStyle = (Math.floor(p.seed * 7 + p.t * 14) & 1) ? '#ffb03a' : '#ff7a26';
            g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
        }
        else if (p.kind === 1) { // asap: naik membesar memudar (sprite pendar lembut)
            p.x += (p.vx + Math.sin(p.t * 2.2 + p.seed) * 0.7) * dt;
            p.y += p.vy * dt;
            var r = 3 + k * 6;
            g.globalAlpha = 0.42 * (1 - k);
            g.drawImage(fireAtlas, FIRE_PUFF.x, FIRE_PUFF.y, 16, 16, Math.round(p.x - r), Math.round(p.y - r), r * 2, r * 2);
        }
        else { // debu langkah: rendah, cepat memudar
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            g.globalAlpha = 0.5 * (1 - k);
            g.fillStyle = '#d8c49a';
            g.fillRect(Math.round(p.x), Math.round(p.y), 2, 1);
        }
    }
    g.globalAlpha = 1;
}
/* ---------------- Bekas bakar (Lapisan 3 dinamis) ---------------- */
const scorchT0 = new Float64Array(TW * TH); // ms jam dinding saat api padam (0 = tidak ada)
const scorchStump = new Uint8Array(TW * TH); // 1 = tile ini hutan saat terbakar → tunggul
const burnWatch = new Uint8Array(TW * TH); // 1 = sedang terbakar pada pantauan terakhir
const SCORCH_FADE_MS = 20000;
let scorchDrawn = 0;
let fireTilesDrawn = 0;
let fxLastYearF = -1;
/* Reset bekas bakar & partikel bila waktu berjalan mundur
   (dunia baru / muat simpanan) — pola yang sama seperti creatures. */
function fireFxHousekeeping() {
    if (fxLastYearF >= 0 && yearFloat < fxLastYearF - 0.001) {
        scorchT0.fill(0);
        scorchStump.fill(0);
        burnWatch.fill(0);
        for (var i = 0; i < FX_MAX; i++)
            fxPool[i].active = false;
        fxActiveCount = 0;
    }
    fxLastYearF = yearFloat;
}
/* Lapisan 3: gambar tanah hangus + tunggul yang memudar, sekaligus
   memantau transisi terbakar → padam pada tile terlihat. Hanya
   berjalan pada LOD ≥ 1 (di peta jauh, abu ter-bake yang tampil). */
function drawScorchLayer(g, vr, nowMs) {
    scorchDrawn = 0;
    if (lodLevel === 0)
        return;
    for (var y = vr.y0; y <= vr.y1; y++)
        for (var x = vr.x0; x <= vr.x1; x++) {
            var id = idx(x, y);
            if (fireT[id] > 0) {
                burnWatch[id] = 1;
                scorchStump[id] = tiles[id] === FOREST ? 1 : 0;
                scorchT0[id] = 0;
                continue;
            }
            if (burnWatch[id]) {
                burnWatch[id] = 0;
                scorchT0[id] = nowMs;
            }
            var t0 = scorchT0[id];
            if (!t0)
                continue;
            var age = nowMs - t0;
            if (age >= SCORCH_FADE_MS) {
                scorchT0[id] = 0;
                scorchStump[id] = 0;
                continue;
            }
            var fade = 1 - age / SCORCH_FADE_MS;
            var px = x * CELL, py = y * CELL;
            g.fillStyle = 'rgba(26,20,16,' + (0.52 * fade).toFixed(3) + ')';
            g.fillRect(px, py, CELL, CELL);
            // bintik arang deterministik (hash, bukan acak per frame)
            g.fillStyle = 'rgba(10,8,6,' + (0.5 * fade).toFixed(3) + ')';
            var h1 = hash2(x * 7 + 3, y * 7 + 9), h2 = hash2(x * 13 + 5, y * 3 + 1);
            g.fillRect(px + (h1 * 5 | 0), py + (h2 * 5 | 0), 2, 2);
            g.fillRect(px + (h2 * 6 | 0), py + (h1 * 6 | 0), 1, 1);
            if (scorchStump[id]) {
                g.globalAlpha = fade;
                g.drawImage(fireAtlas, FIRE_STUMP.x, FIRE_STUMP.y, 8, 6, px, py + 2, 8, 6);
                g.globalAlpha = 1;
            }
            scorchDrawn++;
        }
}
/* ---------------- Lapisan 5: api + partikel ---------------- */
let fireFrameNow = 0;
function updateFireFrame(nowMs) {
    var period = paused ? 300 : 125; // ±8 fps jalan; jeda lebih pelan (seperti air)
    fireFrameNow = Math.floor(nowMs / period) & 3;
}
/* Gambar pendar + nyala untuk semua tile terbakar yang terlihat,
   memicu bara & asap, lalu menggambar pool partikel fx. */
function drawFireLayer(g, vr, nowMs) {
    fireTilesDrawn = 0;
    updateFireFrame(nowMs);
    var detail = lodLevel >= 1;
    var rm = REDUCED_MOTION ? 0.25 : 1;
    if (detail) { // pendar jingga aditif di atas tanah gelap
        g.globalCompositeOperation = 'lighter';
        for (var gy = vr.y0; gy <= vr.y1; gy++)
            for (var gx = vr.x0; gx <= vr.x1; gx++) {
                if (fireT[idx(gx, gy)] <= 0)
                    continue;
                var flick = 0.75 + hash2(gx * 31 + fireFrameNow * 7, gy * 37) * 0.45;
                g.globalAlpha = 0.5 * flick;
                g.drawImage(fireAtlas, FIRE_GLOW.x, FIRE_GLOW.y, 32, 32, gx * CELL + 4 - 13, gy * CELL + 4 - 15, 26, 26);
            }
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
    }
    for (var y = vr.y0; y <= vr.y1; y++)
        for (var x = vr.x0; x <= vr.x1; x++) {
            var id = idx(x, y);
            if (fireT[id] <= 0)
                continue;
            fireTilesDrawn++;
            var phase = (hash2(x * 17 + 29, y * 19 + 43) * 4) | 0;
            var fr = FIRE_FLAME_RECTS[(fireFrameNow + phase) & 3];
            var fx = x * CELL, fy = y * CELL;
            if (detail) {
                g.drawImage(fireAtlas, fr.x, fr.y, 8, 12, fx, fy - 5, 8, 12);
            }
            else { // peta jauh: titik nyala kecil berkedip (perilaku lama, lebih halus)
                g.fillStyle = (fireFrameNow + phase) & 1 ? 'rgba(255,140,40,.95)' : 'rgba(255,190,70,.95)';
                g.fillRect(fx + 3, fy + 2, 2, 3);
            }
            if (detail && fxActiveCount < 190) {
                if (Math.random() < 0.055 * rm)
                    spawnFx(0, fx + 4 + (Math.random() * 4 - 2), fy + 1); // bara
                if (Math.random() < 0.038 * rm)
                    spawnFx(1, fx + 4 + (Math.random() * 2 - 1), fy - 4); // asap
            }
        }
    drawFxParticles(g, nowMs);
}
