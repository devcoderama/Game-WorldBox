"use strict";
// ============================================================
//  WorldBox Mini — modul: src/render/ambient.ts
//  VISUAL ZOOM TAHAP 6 — LAPISAN 6 ATMOSFER.
//  Bayangan awan lembut bergerak (satu tekstur di-bake, digeser &
//  di-tile), siklus terang–gelap lembut (bisa dimatikan) yang
//  dicampur rona musim & era — cukup SATU fillRect transparan per
//  frame — vignette di-bake sekali per ukuran canvas, hujan/salju
//  dari pool partikel tetap, burung melintas, kupu-kupu di padang
//  dan kunang-kunang saat gelap (pool tetap, koordinat dunia).
//  Semua murni visual: jam dinding (performance.now), BUKAN RNG
//  simulasi; Math.random hanya untuk partikel (diizinkan).
//  Tanpa gradient di jalur per-frame (gradient hanya saat bake,
//  itupun diganti busur konsentris & pita bertingkat), tanpa
//  createElement/getImageData/shadowBlur/filter per frame.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
/* ---------- Siklus terang–gelap (jam dinding, 2 menit/siklus) ---------- */
let dayNightOn = true;
const DAY_CYCLE_MS = 120000;
function dayDarknessAt(nowMs) {
    if (!dayNightOn)
        return 0;
    var ph = (nowMs % DAY_CYCLE_MS) / DAY_CYCLE_MS; // 0 = siang, 0,5 = tengah malam
    var d = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2);
    d = d * d * (3 - 2 * d); // smoothstep: senja lembut
    var dk = d * 0.85;
    if (eraNow === 'gelap')
        dk = Math.min(1, dk + 0.18); // era Gelap: lebih pekat
    else if (eraNow === 'matahari')
        dk = Math.max(0, dk - 0.15); // era Matahari: lebih terang
    return dk;
}
/* Rona musim & era dicampur ke warna malam menjadi SATU fillRect. */
function ambTintRGBA(nowMs) {
    var dark = dayDarknessAt(nowMs);
    var r = 14, g = 20, b = 52, a = dark * 0.46, wsum = dark;
    var s = currentSeason();
    var tw = 0, tr = 0, tg = 0, tb = 0;
    if (s === 'gugur') {
        tr = 255;
        tg = 148;
        tb = 58;
        tw = 0.10;
    }
    else if (s === 'dingin') {
        tr = 138;
        tg = 178;
        tb = 255;
        tw = 0.09;
    }
    else if (s === 'semi') {
        tr = 255;
        tg = 242;
        tb = 175;
        tw = 0.05;
    }
    else {
        tr = 255;
        tg = 224;
        tb = 140;
        tw = 0.06;
    } // panas
    if (eraNow === 'abu') {
        tr = 96;
        tg = 94;
        tb = 98;
        tw = 0.13;
    }
    else if (eraNow === 'es') {
        tr = 170;
        tg = 205;
        tb = 255;
        tw = 0.10;
    }
    if (tw > 0) {
        r = (r * wsum + tr * tw) / (wsum + tw);
        g = (g * wsum + tg * tw) / (wsum + tw);
        b = (b * wsum + tb * tw) / (wsum + tw);
        a += tw * 0.55;
    }
    if (a > 0.62)
        a = 0.62;
    return 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + a.toFixed(3) + ')';
}
/* ---------- Bayangan awan: tekstur 512×512 di-bake sekali ---------- */
const CLOUD_SIZE = 512;
const cloudCanvas = document.createElement('canvas');
cloudCanvas.width = CLOUD_SIZE;
cloudCanvas.height = CLOUD_SIZE;
(function bakeCloudTexture() {
    var g = cloudCanvas.getContext('2d');
    if (!g)
        return;
    // gumpalan lembut: busur konsentris alpha kecil menumpuk di tengah.
    for (var i = 0; i < 26; i++) {
        var cx = hash2(i * 31 + 7, 101) * CLOUD_SIZE;
        var cy = hash2(55, i * 17 + 3) * CLOUD_SIZE;
        var r = 42 + hash2(i * 13 + 1, 77) * 78;
        for (var ox = -1; ox <= 1; ox++)
            for (var oy = -1; oy <= 1; oy++) {
                // salinan wrap hanya bila gumpalan menyentuh tepi tekstur
                if (ox !== 0 && cx + ox * CLOUD_SIZE + r < 0 && cx + ox * CLOUD_SIZE - r < 0)
                    continue;
                if (oy !== 0 && cy + oy * CLOUD_SIZE + r < 0 && cy + oy * CLOUD_SIZE - r < 0)
                    continue;
                for (var k = 5; k >= 1; k--) {
                    g.fillStyle = 'rgba(30,42,58,0.05)';
                    g.beginPath();
                    g.arc(cx + ox * CLOUD_SIZE, cy + oy * CLOUD_SIZE, r * k / 5, 0, Math.PI * 2);
                    g.fill();
                }
            }
    }
})();
/* ---------- Vignette: di-bake sekali per ukuran canvas ---------- */
let vigCanvas = null;
let vigW = 0, vigH = 0;
function ensureVignette(w, h) {
    if (vigCanvas && vigW === w && vigH === h)
        return;
    vigW = w;
    vigH = h;
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var g = c.getContext('2d');
    if (!g) {
        vigCanvas = null;
        return;
    }
    var band = Math.min(w, h) * 0.17, steps = 14, step = band / steps;
    g.fillStyle = 'rgb(6,8,16)';
    for (var i = 0; i < steps; i++) {
        var d = i * step, th = step + 1;
        var t = 1 - d / band;
        g.globalAlpha = 0.30 * t * t;
        g.fillRect(0, d, w, th);
        g.fillRect(0, h - d - th, w, th);
        g.fillRect(d, d, th, h - 2 * d);
        g.fillRect(w - d - th, d, th, h - 2 * d);
    }
    g.globalAlpha = 1;
    vigCanvas = c;
}
const WX_MAX = 140;
const wxPool = [];
for (var wxi2 = 0; wxi2 < WX_MAX; wxi2++)
    wxPool.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, seed: 0 });
let wxActive = 0;
let wxLastMs = 0;
/* 0 cerah, 1 hujan, 2 badai, 3 salju (musim dingin + cuaca basah). */
function weatherKindNow() {
    if (weatherNow === 'cerah')
        return 0;
    if (currentSeason() === 'dingin')
        return 3;
    return weatherNow === 'badai' ? 2 : 1;
}
function drawWeather(g, nowMs, w, h) {
    var kind = weatherKindNow();
    var scale = qParticleScale() * (REDUCED_MOTION ? 0.5 : 1);
    var target = kind === 2 ? 120 : kind === 1 ? 70 : kind === 3 ? 90 : 0;
    target = Math.round(target * scale);
    var dt = wxLastMs ? Math.min(0.05, (nowMs - wxLastMs) / 1000) : 0.016;
    wxLastMs = nowMs;
    if (target > 0 && wxActive < target) {
        var spawnN = Math.min(target - wxActive, 4);
        for (var s2 = 0; s2 < WX_MAX && spawnN > 0; s2++) {
            var sp = wxPool[s2];
            if (sp.active)
                continue;
            sp.active = true;
            wxActive++;
            spawnN--;
            sp.x = Math.random() * (w + 60) - 30;
            sp.y = -6 - Math.random() * 30;
            sp.seed = Math.random() * 10;
            if (kind === 3) {
                sp.vx = 6 + Math.random() * 10;
                sp.vy = 55 + Math.random() * 55;
            }
            else if (kind === 2) {
                sp.vx = -250 - Math.random() * 60;
                sp.vy = 880 + Math.random() * 160;
            }
            else {
                sp.vx = -120 - Math.random() * 40;
                sp.vy = 820 + Math.random() * 140;
            }
        }
    }
    if (wxActive <= 0)
        return;
    var i, p;
    if (kind === 3) {
        g.fillStyle = 'rgba(245,250,255,.85)';
        for (i = 0; i < WX_MAX; i++) {
            p = wxPool[i];
            if (!p.active)
                continue;
            p.x += (p.vx + Math.sin(nowMs / 480 + p.seed) * 14) * dt;
            p.y += p.vy * dt;
            if (p.y > h + 4 || p.x > w + 34) {
                p.active = false;
                wxActive--;
                continue;
            }
            g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
        }
    }
    else {
        g.strokeStyle = kind === 2 ? 'rgba(185,212,255,.55)' : 'rgba(190,215,255,.45)';
        g.lineWidth = 1;
        g.beginPath();
        for (i = 0; i < WX_MAX; i++) {
            p = wxPool[i];
            if (!p.active)
                continue;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.y > h + 8 || p.x < -40) {
                p.active = false;
                wxActive--;
                continue;
            }
            g.moveTo(p.x, p.y);
            g.lineTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02);
        }
        g.stroke();
    }
}
/* ---------- Burung melintas (layar, sesekali saat terang) ---------- */
const BIRD_OFF = [0, 0, 26, 10, 52, -6, 78, 12, 104, 2];
let birdActive = false;
let birdX = 0, birdY = 0, birdVX = 0, birdNext = 0;
function drawBirds(g, nowMs, w, h) {
    if (!birdActive) {
        if (birdNext === 0)
            birdNext = nowMs + 5000 + Math.random() * 8000;
        if (nowMs >= birdNext && dayDarknessAt(nowMs) < 0.3 && qLevelNow >= 1) {
            birdActive = true;
            birdVX = (Math.random() < 0.5 ? 1 : -1) * (26 + Math.random() * 14);
            birdX = birdVX > 0 ? -130 : w + 130;
            birdY = 24 + Math.random() * Math.max(30, h * 0.3);
        }
        return;
    }
    var dtB = wxLastMs ? 0.016 : 0.016; // langkah tetap kecil; posisi dari jam
    birdX += birdVX * dtB;
    if (birdX < -160 || birdX > w + 160) {
        birdActive = false;
        birdNext = nowMs + 9000 + Math.random() * 14000;
        return;
    }
    g.strokeStyle = 'rgba(28,34,44,.78)';
    g.lineWidth = 1.4;
    g.beginPath();
    for (var bi = 0; bi < 5; bi++) {
        var bx2 = birdX + BIRD_OFF[bi * 2] * (birdVX > 0 ? 1 : -1);
        var by2 = birdY + BIRD_OFF[bi * 2 + 1];
        var flap = Math.sin(nowMs / 130 + bi * 1.7) * 3.2;
        g.moveTo(bx2 - 5, by2 + flap);
        g.lineTo(bx2, by2);
        g.lineTo(bx2 + 5, by2 + flap);
    }
    g.stroke();
}
const CRIT_MAX = 20;
const critPool = [];
for (var cri = 0; cri < CRIT_MAX; cri++)
    critPool.push({ active: false, kind: 0, ax: 0, ay: 0, x: 0, y: 0, t: 0, max: 1, seed: 0 });
let critActive = 0;
let critNextSpawn = 0, critLastMs = 0;
/* Dipanggil renderer di LOD dinamis (≥3,5) setelah gelembung status:
   kupu-kupu beterbangan di padang saat terang, kunang-kunang
   berkelip saat gelap. Daun beterbangan sudah ditangani pool
   suasana objects.ts (Tahap 4). */
function drawAmbientCritters(g, nowMs, vr) {
    var dt = critLastMs ? Math.min(0.1, (nowMs - critLastMs) / 1000) : 0.016;
    critLastMs = nowMs;
    var dark = dayDarknessAt(nowMs);
    var scale = qParticleScale();
    if (scale > 0 && nowMs >= critNextSpawn) {
        critNextSpawn = nowMs + 650 + Math.random() * 700;
        var wantKind = dark > 0.3 ? 1 : dark < 0.22 ? 0 : -1;
        if (wantKind >= 0 && critActive < CRIT_MAX) {
            for (var s3 = 0; s3 < CRIT_MAX; s3++) {
                var cp = critPool[s3];
                if (cp.active)
                    continue;
                var tx = vr.x0 + ((Math.random() * (vr.x1 - vr.x0 + 1)) | 0);
                var ty = vr.y0 + ((Math.random() * (vr.y1 - vr.y0 + 1)) | 0);
                if (!inB(tx, ty))
                    break;
                var tt = tiles[idx(tx, ty)];
                if (tt === WATER || tt === DEEP)
                    break;
                if (wantKind === 0 && tt !== GRASS && tt !== FOREST)
                    break;
                cp.active = true;
                cp.kind = wantKind;
                cp.ax = tx * CELL + 4;
                cp.ay = ty * CELL + 4;
                cp.x = cp.ax;
                cp.y = cp.ay;
                cp.t = 0;
                cp.max = 6 + Math.random() * 6;
                cp.seed = Math.random() * 10;
                critActive++;
                break;
            }
        }
    }
    for (var i = 0; i < CRIT_MAX; i++) {
        var p = critPool[i];
        if (!p.active)
            continue;
        p.t += dt;
        if (p.t >= p.max) {
            p.active = false;
            critActive--;
            continue;
        }
        var fadeIO = Math.min(1, Math.min(p.t, p.max - p.t) / 1.2);
        if (p.kind === 0) {
            // kupu-kupu: melayang berputar kecil di atas padang, sayap mengepak
            p.x = p.ax + Math.sin(p.t * 0.9 + p.seed) * 11;
            p.y = p.ay - 3 + Math.sin(p.t * 2.1 + p.seed * 2) * 3.5;
            var flap2 = Math.abs(Math.sin(nowMs / 70 + p.seed * 9));
            var ww = 1 + Math.round(flap2 * 2);
            g.globalAlpha = 0.92 * fadeIO;
            g.fillStyle = p.seed > 6 ? '#f2f0e6' : p.seed > 3 ? '#e8913a' : '#d96f9e';
            g.fillRect(Math.round(p.x) - ww - 1, Math.round(p.y) - 1, ww, 2);
            g.fillRect(Math.round(p.x) + 1, Math.round(p.y) - 1, ww, 2);
            g.fillStyle = '#2c2620';
            g.fillRect(Math.round(p.x), Math.round(p.y) - 1, 1, 3);
        }
        else {
            // kunang-kunang: hanyut pelan, cahaya berdenyut
            p.x = p.ax + Math.sin(p.t * 0.5 + p.seed) * 8;
            p.y = p.ay - 2 + Math.cos(p.t * 0.7 + p.seed * 1.3) * 4;
            var pulse = 0.3 + 0.7 * Math.abs(Math.sin(nowMs / 340 + p.seed * 7));
            g.globalAlpha = 0.16 * pulse * fadeIO;
            g.fillStyle = 'rgb(196,255,150)';
            g.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 5, 5);
            g.globalAlpha = 0.95 * pulse * fadeIO;
            g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
        }
    }
    g.globalAlpha = 1;
}
/* ---------- Lapisan atmosfer layar (dipanggil renderer SETELAH restore) ----------
   Urutan: bayangan awan → satu fillRect rona terang-gelap/musim/era →
   vignette → cuaca → burung. Semua koordinat piksel canvas. */
function drawAtmosphere(g, nowMs) {
    var w = canvas.width, h = canvas.height;
    if (qLevelNow >= 2) { // bayangan awan: hanya kualitas Tinggi
        var offx = -((nowMs * 0.008) % CLOUD_SIZE);
        var offy = -((nowMs * 0.0031) % CLOUD_SIZE);
        g.globalAlpha = 0.20;
        for (var cx2 = offx; cx2 < w; cx2 += CLOUD_SIZE) {
            for (var cy2 = offy; cy2 < h; cy2 += CLOUD_SIZE) {
                g.drawImage(cloudCanvas, Math.round(cx2), Math.round(cy2));
            }
        }
        g.globalAlpha = 1;
    }
    g.fillStyle = ambTintRGBA(nowMs);
    g.fillRect(0, 0, w, h);
    ensureVignette(w, h);
    if (vigCanvas)
        g.drawImage(vigCanvas, 0, 0);
    drawWeather(g, nowMs, w, h);
    drawBirds(g, nowMs, w, h);
}
/* Tombol saklar siklus siang–malam di bar kontrol (index.html). */
const btnDayNight = document.getElementById('btnDayNight');
if (btnDayNight) {
    btnDayNight.addEventListener('click', function () {
        dayNightOn = !dayNightOn;
        btnDayNight.classList.toggle('active', dayNightOn);
        btnDayNight.textContent = dayNightOn ? '🌗 Siang–Malam' : '☀️ Selalu Siang';
    });
}
