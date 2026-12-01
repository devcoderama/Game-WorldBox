"use strict";
// ============================================================
//  WorldBox Mini — modul: src/render/renderer.ts
//  Render canvas utama: kamera zoom/pan, tile, mode blok ala Minecraft saat zoom dekat,
//  wilayah desa, rumah, api, makhluk, efek & partikel.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
let shakeT = 0;
// ---------- Mode blok ala Minecraft (aktif saat zoom >= 2x) ----------
// Tiap tile digambar ulang jadi "blok": ada garis kotak, tekstur piksel,
// blok rumput pakai lapisan tanah, pohon balok, gunung batu berundak.
function drawBlockTile(g, x, y) {
    // VISUAL ZOOM TAHAP 2 — tanah detail ter-bake: warna dasar dua nada halus,
    // tekstur bintik hash, transisi dithering antar medan, undakan (dinding
    // tanah di sisi selatan + bayangan di tile bawahnya), pita pasir basah,
    // dan bercak/jalur tanah dari layer rumah. Dekorasi pipih (rumpun,
    // bunga, kerang, …) tinggal di decorCanvas — lihat ground.ts.
    // Semua variasi dari hash2 (deterministik); cahaya dari kiri atas:
    // sorotan kekuningan di kiri-atas, bayangan kebiruan di kanan-bawah.
    var id = idx(x, y), t = tiles[id], s = shade[id];
    var px = x * CELL, py = y * CELL;
    var h1 = hash2(x * 7 + 3, y * 7 + 9), h2 = hash2(x * 13 + 5, y * 3 + 1);
    var elev = tileElevation(t);
    if (t === DEEP || t === WATER) {
        // Air statis tahap ini (animasi ombak & buih pantai = Tahap 3).
        g.fillStyle = t === DEEP ? PAL_WATER[0] : PAL_WATER[2];
        g.fillRect(px, py, CELL, CELL);
        g.fillStyle = t === DEEP ? PAL_WATER[1] : PAL_WATER[3];
        g.fillRect(px + (h1 * 5 | 0), py + (h2 * 6 | 0), 2, 1);
        g.fillRect(px + (h2 * 6 | 0), py + (h1 * 5 | 0), 1, 1);
        g.fillStyle = 'rgba(255,255,255,.30)';
        var wy = py + 2 + (h1 * 4 | 0);
        g.fillRect(px + 1 + (h2 * 3 | 0), wy, 3, 1);
        if (h2 > 0.55)
            g.fillRect(px + 4, py + 6, 2, 1);
    }
    else if (t === SAND) {
        var wet = typeAtSafe(x, y - 1) === WATER || typeAtSafe(x, y + 1) === WATER ||
            typeAtSafe(x - 1, y) === WATER || typeAtSafe(x + 1, y) === WATER ||
            typeAtSafe(x, y - 1) === DEEP || typeAtSafe(x, y + 1) === DEEP ||
            typeAtSafe(x - 1, y) === DEEP || typeAtSafe(x + 1, y) === DEEP;
        g.fillStyle = wet ? PAL_SAND_WET : PAL_SAND[1];
        g.fillRect(px, py, CELL, CELL);
        if (wet) { // pita basah digelapkan lagi persis di sisi yang menyentuh air
            g.fillStyle = 'rgba(94,65,40,.35)';
            if (typeAtSafe(x, y - 1) === WATER || typeAtSafe(x, y - 1) === DEEP)
                g.fillRect(px, py, CELL, 2);
            if (typeAtSafe(x, y + 1) === WATER || typeAtSafe(x, y + 1) === DEEP)
                g.fillRect(px, py + CELL - 2, CELL, 2);
            if (typeAtSafe(x - 1, y) === WATER || typeAtSafe(x - 1, y) === DEEP)
                g.fillRect(px, py, 2, CELL);
            if (typeAtSafe(x + 1, y) === WATER || typeAtSafe(x + 1, y) === DEEP)
                g.fillRect(px + CELL - 2, py, 2, CELL);
        }
        // riak halus + bintik kerikil pasir
        g.fillStyle = PAL_SAND[3];
        g.fillRect(px + 1 + (h1 * 3 | 0), py + 2 + (h2 * 2 | 0), 3, 1);
        if (h1 > 0.4)
            g.fillRect(px + 2 + (h2 * 3 | 0), py + 5, 3, 1);
        g.fillStyle = PAL_SAND[0];
        g.fillRect(px + (h2 * 6 | 0), py + (h1 * 6 | 0), 1, 1);
        // transisi bergerigi ke rumput/tanah di keempat sisi
        if (typeAtSafe(x, y - 1) === GRASS || typeAtSafe(x, y - 1) === FOREST)
            edgeDitherPx(g, x, y, 0, PAL_GRASS[0]);
        if (typeAtSafe(x, y + 1) === GRASS || typeAtSafe(x, y + 1) === FOREST)
            edgeDitherPx(g, x, y, 1, PAL_GRASS[0]);
        if (typeAtSafe(x - 1, y) === GRASS || typeAtSafe(x - 1, y) === FOREST)
            edgeDitherPx(g, x, y, 2, PAL_GRASS[0]);
        if (typeAtSafe(x + 1, y) === GRASS || typeAtSafe(x + 1, y) === FOREST)
            edgeDitherPx(g, x, y, 3, PAL_GRASS[0]);
    }
    else if (t === GRASS || t === FOREST) {
        var dirt = dirtLayer[id];
        if (dirt === 2) { // jalur antar rumah: tengah lebih terang
            g.fillStyle = PAL_DIRT[1];
            g.fillRect(px, py, CELL, CELL);
            g.fillStyle = PAL_DIRT[2];
            g.fillRect(px, py + 3, CELL, 2);
            g.fillStyle = PAL_DIRT[0];
            g.fillRect(px + (h1 * 6 | 0), py + (h2 * 2 | 0), 1, 1);
            g.fillRect(px + (h2 * 6 | 0), py + 6, 1, 1);
        }
        else if (dirt === 1) { // bercak tanah / tanah terinjak sekitar rumah
            g.fillStyle = PAL_DIRT[1];
            g.fillRect(px, py, CELL, CELL);
            g.fillStyle = PAL_DIRT[0];
            g.fillRect(px + (h1 * 6 | 0), py + (h2 * 6 | 0), 2, 1);
            g.fillRect(px + (h2 * 5 | 0), py + (h1 * 5 | 0), 1, 1);
            g.fillStyle = PAL_DIRT[2];
            g.fillRect(px + (h1 * 4 | 0) + 2, py + (h2 * 4 | 0) + 1, 2, 1);
        }
        else {
            // dasar rumput: dua nada berselisih tipis per sub-kotak 4×4 (dari hash)
            g.fillStyle = PAL_GRASS[1];
            g.fillRect(px, py, CELL, CELL);
            g.globalAlpha = 0.38;
            g.fillStyle = PAL_GRASS[2];
            if (h1 > 0.25)
                g.fillRect(px, py, 4, 4);
            if (h2 > 0.35)
                g.fillRect(px + 4, py, 4, 4);
            if (h1 < 0.75)
                g.fillRect(px, py + 4, 4, 4);
            if (h2 < 0.65)
                g.fillRect(px + 4, py + 4, 4, 4);
            g.globalAlpha = 1;
            // bintik tekstur: gelap kebiruan samar + sorot kekuningan
            g.fillStyle = PAL_GRASS[0];
            g.fillRect(px + (h1 * 6 | 0), py + (h2 * 6 | 0), 1, 1);
            g.fillRect(px + (h2 * 5 | 0) + 1, py + (h1 * 5 | 0) + 1, 1, 1);
            g.fillStyle = PAL_GRASS[3];
            g.fillRect(px + (h2 * 6 | 0), py + (h1 * 4 | 0), 1, 1);
            if (t === FOREST) {
                // lantai hutan lebih gelap + serasah daun. Pohonnya sendiri
                // sejak TAHAP 4 digambar layer objek (objects.ts): statis
                // ter-bake di LOD 1, sprite y-sort dinamis di LOD 2.
                g.fillStyle = 'rgba(47,107,52,.45)';
                g.fillRect(px, py, CELL, CELL);
                g.fillStyle = PAL_LEAF_ORANGE[1];
                g.fillRect(px + (h1 * 6 | 0), py + (h2 * 6 | 0), 1, 1);
                g.fillStyle = PAL_LEAF[2];
                g.fillRect(px + (h2 * 5 | 0) + 1, py + (h1 * 5 | 0) + 3, 1, 1);
            }
        }
        // transisi bergerigi ke pasir (dan tepi jalur tanah ke rumput alami)
        if (typeAtSafe(x, y - 1) === SAND)
            edgeDitherPx(g, x, y, 0, PAL_SAND[0]);
        if (typeAtSafe(x, y + 1) === SAND)
            edgeDitherPx(g, x, y, 1, PAL_SAND[0]);
        if (typeAtSafe(x - 1, y) === SAND)
            edgeDitherPx(g, x, y, 2, PAL_SAND[0]);
        if (typeAtSafe(x + 1, y) === SAND)
            edgeDitherPx(g, x, y, 3, PAL_SAND[0]);
    }
    else if (t === MOUNT) {
        g.fillStyle = PAL_ROCK[1];
        g.fillRect(px, py, CELL, CELL);
        g.fillStyle = PAL_ROCK[0];
        g.fillRect(px + 1, py + 5, 3, 1);
        g.fillRect(px + 5, py + 2, 1, 3);
        g.fillRect(px + (h2 * 6 | 0), py + (h1 * 6 | 0), 1, 1);
        g.fillStyle = PAL_ROCK[2];
        g.fillRect(px + (h1 * 5 | 0), py + (h2 * 4 | 0), 2, 1);
        g.fillStyle = PAL_ROCK[3];
        g.fillRect(px + 1, py + 1, 1, 1);
        if (s > 0.45) { // tudung salju mengikuti shade medan
            g.fillStyle = PAL_SNOW[2];
            g.fillRect(px + 2, py, 4, 2);
            g.fillRect(px + 3, py + 2, 2, 1);
        }
    }
    else if (t === SNOW) {
        g.fillStyle = PAL_SNOW[1];
        g.fillRect(px, py, CELL, CELL);
        g.fillStyle = PAL_SNOW[0];
        g.fillRect(px + (h1 * 6 | 0), py + (h2 * 6 | 0), 2, 1);
        g.fillStyle = PAL_SNOW[3];
        g.fillRect(px + (h2 * 5 | 0), py + (h1 * 5 | 0) + 2, 1, 1);
        if (typeAtSafe(x, y - 1) === GRASS || typeAtSafe(x, y - 1) === FOREST)
            edgeDitherPx(g, x, y, 0, PAL_SNOW[0]);
        if (typeAtSafe(x, y + 1) === GRASS || typeAtSafe(x, y + 1) === FOREST)
            edgeDitherPx(g, x, y, 1, PAL_SNOW[0]);
        if (typeAtSafe(x - 1, y) === GRASS || typeAtSafe(x - 1, y) === FOREST)
            edgeDitherPx(g, x, y, 2, PAL_SNOW[0]);
        if (typeAtSafe(x + 1, y) === GRASS || typeAtSafe(x + 1, y) === FOREST)
            edgeDitherPx(g, x, y, 3, PAL_SNOW[0]);
    }
    // ---- Undakan: dinding di sisi selatan tile yang lebih tinggi dari
    // tetangga selatannya (pasir tipis 1 px, lainnya 2 px), dan bayangan
    // 1 px di sisi utara tile yang tetangga utaranya lebih tinggi. ----
    if (elev > elevAt(x, y + 1)) {
        var wallH = t === SAND ? 1 : 2;
        g.fillStyle = t === MOUNT ? PAL_ROCK[0] : (t === SAND ? PAL_SAND[0] : PAL_DIRT[0]);
        g.fillRect(px, py + CELL - wallH, CELL, wallH);
        g.fillStyle = PAL_HILITE;
        g.fillRect(px, py + CELL - wallH, CELL, 1);
    }
    if (elevAt(x, y - 1) > elev) {
        g.fillStyle = PAL_SHADOW;
        g.fillRect(px, py, CELL, 1);
    }
    // garis kotak blok sangat tipis (dipertahankan dari mode blok lama)
    g.strokeStyle = 'rgba(0,0,0,.10)';
    g.lineWidth = 0.6;
    g.strokeRect(px + 0.3, py + 0.3, CELL - 0.6, CELL - 0.6);
    if (fireT[id] > 0) {
        g.fillStyle = 'rgba(30,18,8,.45)';
        g.fillRect(px, py, CELL, CELL);
    }
}
function drawHouse(g, hx, hy, detail) {
    var px = hx * CELL, py = hy * CELL;
    if (detail) {
        g.fillStyle = 'rgba(0,0,0,.18)';
        g.fillRect(px, py + 7, 8, 1);
        g.fillStyle = '#a9743f';
        g.fillRect(px + 1, py + 3, 6, 5);
        g.fillStyle = '#7a5230';
        g.fillRect(px + 1, py + 5, 6, 1);
        g.fillStyle = '#8f2f27';
        g.fillRect(px, py + 2, 8, 2);
        g.fillStyle = '#b03a2e';
        g.fillRect(px + 1, py + 0, 6, 2);
        g.fillStyle = '#d84a47';
        g.fillRect(px + 2, py - 1, 4, 1);
        g.fillStyle = '#4a2c14';
        g.fillRect(px + 3, py + 5, 2, 3);
        g.fillStyle = 'rgba(255,220,130,.95)';
        g.fillRect(px + 6, py + 4, 1, 2);
        g.fillRect(px + 1, py + 4, 1, 2);
    }
    else {
        g.fillStyle = '#7a5230';
        g.fillRect(px + 1, py + 3, 6, 5);
        g.fillStyle = '#b03a2e';
        g.beginPath();
        g.moveTo(px, py + 3);
        g.lineTo(px + 4, py);
        g.lineTo(px + 8, py + 3);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(255,220,130,.95)';
        g.fillRect(px + 3, py + 5, 2, 3);
    }
}
function drawEntityBlocky(g, e, px, py, s, bob) {
    var cfg = SPECIES[e.sp];
    if (e.sp === 'halfling')
        s *= 0.78; // FASE 9: halfling memang lebih kecil
    if (e.sp === 'drakon')
        s *= 1.12; // drakon lebih besar
    g.fillStyle = 'rgba(0,0,0,.20)';
    g.fillRect(px - 3 * s, py + 3.4 * s, 6 * s, 1.4 * s);
    if (e.sp === 'domba') {
        g.fillStyle = '#eceade';
        g.fillRect(px - 3.2 * s, py - 1.6 * s + bob * 0.3, 6.4 * s, 4.4 * s);
        g.fillStyle = '#f7f7f2';
        g.fillRect(px - 3.2 * s, py - 2.6 * s + bob * 0.3, 6.4 * s, 1.6 * s);
        g.fillStyle = '#3a3a3a';
        g.fillRect(px + 2.4 * s, py - 1.8 * s + bob * 0.3, 2.6 * s, 3 * s);
        g.fillStyle = '#fff';
        g.fillRect(px + 3.6 * s, py - 0.9 * s + bob * 0.3, 0.9 * s, 0.9 * s);
    }
    else if (e.sp === 'serigala') {
        g.fillStyle = '#79828d';
        g.fillRect(px - 3.8 * s, py - 1.2 * s + bob * 0.3, 7 * s, 3.6 * s);
        g.fillStyle = '#98a2ad';
        g.fillRect(px - 3.8 * s, py - 1.2 * s + bob * 0.3, 7 * s, 1.2 * s);
        g.fillStyle = '#5d656f';
        g.fillRect(px + 2.8 * s, py - 2.6 * s + bob * 0.3, 3 * s, 3 * s);
        g.fillStyle = '#e0483e';
        g.fillRect(px + 4.6 * s, py - 1.6 * s + bob * 0.3, 0.9 * s, 0.9 * s);
        g.fillStyle = '#5d656f';
        g.fillRect(px - 5 * s, py - 2 * s + bob * 0.3, 1.6 * s, 1.6 * s);
    }
    else {
        g.fillStyle = cfg.color;
        g.fillRect(px - 2.2 * s, py - 0.4 * s + bob * 0.3, 4.4 * s, 3.6 * s);
        g.fillStyle = 'rgba(0,0,0,.22)';
        g.fillRect(px - 2.2 * s, py + 3.2 * s, 1.8 * s, 1.8 * s);
        g.fillRect(px + 0.4 * s, py + 3.2 * s, 1.8 * s, 1.8 * s);
        g.fillStyle = cfg.skin;
        g.fillRect(px - 2.1 * s, py - 4.4 * s + bob * 0.3, 4.2 * s, 4.2 * s);
        g.fillStyle = '#20242a';
        g.fillRect(px - 1.3 * s, py - 2.6 * s + bob * 0.3, 0.8 * s, 1.1 * s);
        g.fillRect(px + 0.6 * s, py - 2.6 * s + bob * 0.3, 0.8 * s, 1.1 * s);
        if (e.sp === 'dwarf') {
            g.fillStyle = '#8a4b1d';
            g.fillRect(px - 2.1 * s, py - 1.5 * s + bob * 0.3, 4.2 * s, 1.5 * s);
        }
        if (e.sp === 'elf') {
            g.fillStyle = '#2c7a45';
            g.fillRect(px - 2.1 * s, py - 5.6 * s + bob * 0.3, 4.2 * s, 1.4 * s);
            g.fillRect(px - 0.7 * s, py - 6.8 * s + bob * 0.3, 1.4 * s, 1.2 * s);
        }
        if (e.sp === 'orc') {
            g.fillStyle = '#fff';
            g.fillRect(px - 1.6 * s, py - 1.1 * s + bob * 0.3, 0.7 * s, 1 * s);
            g.fillRect(px + 1 * s, py - 1.1 * s + bob * 0.3, 0.7 * s, 1 * s);
        }
        // FASE 9: penanda siluet ras baru di zoom menengah
        if (e.sp === 'goblin') {
            g.fillStyle = cfg.skin;
            g.fillRect(px - 3.6 * s, py - 3.1 * s + bob * 0.3, 1.3 * s, 0.9 * s);
            g.fillRect(px + 2.3 * s, py - 3.1 * s + bob * 0.3, 1.3 * s, 0.9 * s);
        } // telinga panjang
        if (e.sp === 'elfkelam') {
            g.fillStyle = '#e8e6f0';
            g.fillRect(px - 2.1 * s, py - 4.4 * s + bob * 0.3, 4.2 * s, 1.3 * s);
        } // rambut perak
        if (e.sp === 'lupin') {
            g.fillStyle = cfg.skin;
            g.fillRect(px - 1.8 * s, py - 5.5 * s + bob * 0.3, 1 * s, 1.3 * s);
            g.fillRect(px + 0.9 * s, py - 5.5 * s + bob * 0.3, 1 * s, 1.3 * s); // telinga tegak
            g.fillStyle = '#86664a';
            g.fillRect(px - 3.7 * s, py + 0.6 * s, 1.5 * s, 1.5 * s); // ekor
        }
        if (e.sp === 'drakon') {
            g.fillStyle = '#ffd94d';
            g.fillRect(px - 2 * s, py - 5.6 * s + bob * 0.3, 0.9 * s, 1.3 * s);
            g.fillRect(px + 1.1 * s, py - 5.6 * s + bob * 0.3, 0.9 * s, 1.3 * s); // tanduk
            g.fillStyle = '#9c4034';
            g.fillRect(px - 3.9 * s, py + 1 * s, 1.7 * s, 1.7 * s); // ekor
        }
    }
}
/* TITIK MAKHLUK PETA JAUH (zoom < 2): tiap makhluk digambar sebagai
   titik berwarna spesies dengan ukuran KONSTAN di layar (radius dalam
   satuan dunia menyusut sebanding zoom), jadi makhluk SELALU terlihat
   di semua zoom — tidak ada lagi makhluk yang "baru muncul" saat
   di-zoom; yang berubah antar zoom hanya detail gambarnya (titik →
   sprite sederhana → sprite animasi), bukan keberadaannya. Jalur ini
   berjalan SETELAH layer tanah/objek/rumah, jadi titik tidak pernah
   tertutup pohon atau hutan. */
function drawEntityDot(g, e) {
    var cfg = SPECIES[e.sp];
    var rd = raceDefOf(e.sp); // FASE 9: warna titik ras cerdas dari RaceDef.warna (nilainya sama dengan SPECIES.color untuk 4 ras lama)
    var px = e.x * CELL + 4, py = e.y * CELL + 4;
    var baby = e.age < 3;
    var r = Math.max(2.7, 4.3 / camZoom) * (baby ? 0.68 : 1);
    g.beginPath();
    g.arc(px, py, r + 1.1 / camZoom, 0, Math.PI * 2);
    g.fillStyle = 'rgba(8,12,8,.62)';
    g.fill();
    g.beginPath();
    g.arc(px, py, r, 0, Math.PI * 2);
    g.fillStyle = rd ? rd.warna : cfg.color;
    g.fill();
    g.beginPath();
    g.arc(px - r * 0.3, py - r * 0.3, Math.max(0.7, r * 0.34), 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.fill();
    if (e.poison > 0 || e.sickId > 0) {
        g.fillStyle = 'rgba(140,220,80,.95)';
        g.beginPath();
        g.arc(px + r * 0.8, py - r * 0.9, Math.max(0.8, r * 0.36), 0, Math.PI * 2);
        g.fill();
    }
    // FASE 10: cincin tipis role penting di peta jauh (emas penguasa,
    // putih santo, merah panglima) — ukuran konstan di layar seperti titiknya.
    var ringC = roleRingColor(e);
    if (ringC) {
        g.beginPath();
        g.arc(px, py, r + 2.3 / camZoom, 0, Math.PI * 2);
        g.strokeStyle = ringC;
        g.lineWidth = Math.max(0.9, 1.7 / camZoom);
        g.stroke();
    }
}
/* Gambar SATU makhluk (dipakai jalur datar LOD 0/1 dan jalur urut
   baris LOD 2 — TAHAP 4). Isi sama persis dengan gambar makhluk lama. */
function drawOneEntity(g, e, detail) {
    var cfg = SPECIES[e.sp];
    var px = e.x * CELL + 4, py = e.y * CELL + 4;
    var baby = e.age < 3;
    var s = baby ? 0.62 : 1;
    var bob = Math.sin(e.wob) * 0.7;
    if (detail) {
        drawEntityBlocky(g, e, px, py, s * 1.15, bob);
    }
    else if (e.sp === 'domba') {
        g.fillStyle = '#f7f7f2';
        g.beginPath();
        g.arc(px, py + bob * 0.4, 3.4 * s, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#3a3a3a';
        g.beginPath();
        g.arc(px + 2.6 * s, py - 1 + bob * 0.4, 1.5 * s, 0, Math.PI * 2);
        g.fill();
    }
    else if (e.sp === 'serigala') {
        g.fillStyle = '#79828d';
        g.beginPath();
        g.ellipse(px, py + bob * 0.4, 3.8 * s, 2.4 * s, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#5d656f';
        g.beginPath();
        g.arc(px + 3.4 * s, py - 1.2 + bob * 0.4, 1.7 * s, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#e0483e';
        g.fillRect(px + 3.8 * s, py - 1.6 + bob * 0.4, 1, 1);
    }
    else {
        g.fillStyle = cfg.color;
        g.fillRect(px - 2 * s, py - 0.5 + bob * 0.3, 4 * s, 4.4 * s);
        g.fillStyle = cfg.skin;
        g.beginPath();
        g.arc(px, py - 2.4 * s + bob * 0.3, 2.1 * s, 0, Math.PI * 2);
        g.fill();
        if (e.sp === 'dwarf') {
            g.fillStyle = '#8a4b1d';
            g.fillRect(px - 2 * s, py - 1.6 * s + bob * 0.3, 4 * s, 1.6 * s);
        }
        if (e.sp === 'elf') {
            g.fillStyle = '#2c7a45';
            g.beginPath();
            g.moveTo(px - 2.2 * s, py - 3.6 * s + bob * 0.3);
            g.lineTo(px, py - 6 * s + bob * 0.3);
            g.lineTo(px + 2.2 * s, py - 3.6 * s + bob * 0.3);
            g.closePath();
            g.fill();
        }
        if (e.sp === 'orc') {
            g.fillStyle = '#5d1f16';
            g.fillRect(px - 2.4 * s, py + 0.4 * s, 1.4 * s, 3 * s);
            g.fillRect(px + 1 * s, py + 0.4 * s, 1.4 * s, 3 * s);
        }
    }
    if (e.poison > 0 || e.sickId > 0) {
        g.fillStyle = 'rgba(140,220,80,.9)';
        g.beginPath();
        g.arc(px + 3, py - 5, 1.4, 0, Math.PI * 2);
        g.fill();
    }
    // FASE 10: penanda role zoom menengah — kotak kecil warna kelas di atas kepala
    if (e.role) {
        var rd4 = roleDefOf(e.role);
        if (rd4) {
            g.fillStyle = ROLE_CLASS_COLOR[rd4.kelas];
            g.fillRect(px - 1.3 * s, py - 8.6 * s + bob * 0.3, 2.6 * s, 2.6 * s);
        }
    }
    if (e.hp < e.maxHp * 0.55) {
        g.fillStyle = 'rgba(0,0,0,.45)';
        g.fillRect(px - 3.5, py - 7.5, 7, 1.8);
        g.fillStyle = e.hp < e.maxHp * 0.28 ? '#e0483e' : '#e9b949';
        g.fillRect(px - 3.5, py - 7.5, 7 * clamp(e.hp / e.maxHp, 0, 1), 1.8);
    }
}
/* TAHAP 4 — bucket makhluk per baris untuk y-sort: rantai indeks
   dalam array yang dialokasikan sekali (tumbuh hanya bila populasi
   melewati kapasitas) — TANPA sort() dan tanpa alokasi per frame. */
const rowEntHead = new Int32Array(TH);
let rowEntNext = new Int32Array(2048);
function bucketEntities(vr) {
    rowEntHead.fill(-1);
    if (rowEntNext.length < entities.length)
        rowEntNext = new Int32Array(entities.length * 2);
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.x < vr.x0 - 2 || e.x > vr.x1 + 2 || e.y < vr.y0 - 2 || e.y > vr.y1 + 2) {
            perfEntCulled++;
            continue;
        }
        perfEntDrawn++;
        var row = clamp(Math.floor(e.y), 0, TH - 1);
        rowEntNext[i] = rowEntHead[row];
        rowEntHead[row] = i;
    }
}
/* Jumlah rumah terakhir yang diketahui layer objek statis; berubah
   (desa berkembang/runtuh/kena ledakan) → semua chunk ditandai kotor
   supaya bake objek LOD 1 ikut segar. */
let objHouseCountSeen = -1;
function render() {
    var detail = isDetailZoom();
    /* TAHAP 4: jumlah rumah berubah → bake objek statis harus segar. */
    var hcNow = countHouses();
    if (hcNow !== objHouseCountSeen) {
        objHouseCountSeen = hcNow;
        for (var hcy = 0; hcy < CHUNKS_Y; hcy++)
            for (var hcx = 0; hcx < CHUNKS_X; hcx++)
                markChunkDirty(hcx, hcy);
    }
    /* TAHAP 1: bake chunk kotor bertahap + culling semua gambar ke area terlihat. */
    processDirtyChunks();
    var vr = visibleRange();
    perfEntDrawn = 0;
    perfEntCulled = 0;
    ctx.save();
    ctx.fillStyle = '#1d4e89';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(Math.round(canvas.width / 2), Math.round(canvas.height / 2));
    if (shakeT > 0) {
        var shakeMul = REDUCED_MOTION ? 0.3 : 1; // TAHAP 6: gerak dikurangi → getar layar diperkecil
        ctx.translate(Math.round(vrand(-1, 1) * shakeT * 7 * shakeMul), Math.round(vrand(-1, 1) * shakeT * 7 * shakeMul)); // visual murni — jangan pakai RNG simulasi (FASE 0)
    }
    ctx.scale(camZoom, camZoom);
    ctx.translate(-Math.round(camCX), -Math.round(camCY));
    /* TAHAP 2 — LOD tanah: satu drawImage per layer, source rect = area
       terlihat + margin clip 4 tile. LOD 0 peta jauh, LOD 1 tanah detail,
       LOD 2 tanah detail + dekorasi; peralihan di-crossfade ±150 ms
       (lapisan lama digambar penuh, lapisan baru memudar masuk). */
    updateLOD();
    var fade = lodFadeProgress();
    var vwPx = canvas.width / camZoom, vhPx = canvas.height / camZoom;
    var bx = clamp(Math.floor(camCX - vwPx / 2), 0, TW * CELL - 1), by = clamp(Math.floor(camCY - vhPx / 2), 0, TH * CELL - 1);
    var bw = Math.min(TW * CELL - bx, Math.ceil(vwPx) + 1), bh = Math.min(TH * CELL - by, Math.ceil(vhPx) + 1);
    var m4 = 4 * CELL;
    var gx = Math.max(0, bx - m4), gy = Math.max(0, by - m4);
    var gw = Math.min(TW * CELL - gx, bw + (bx - gx) + m4), gh = Math.min(TH * CELL - gy, bh + (by - gy) + m4);
    ctx.imageSmoothingEnabled = false; // sprite & blok harus tajam, tidak blur
    if (fade >= 1) {
        if (lodLevel === 0) {
            ctx.drawImage(tileCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
        }
        else {
            ctx.drawImage(detailCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
            if (lodLevel === 2)
                ctx.drawImage(decorCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
        }
    }
    else if (lodPrevLevel === 0 && lodLevel >= 1) { // peta jauh → detail
        ctx.drawImage(tileCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
        ctx.globalAlpha = fade;
        ctx.drawImage(detailCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
        if (lodLevel === 2)
            ctx.drawImage(decorCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
    }
    else if (lodPrevLevel >= 1 && lodLevel === 0) { // detail → peta jauh
        ctx.drawImage(detailCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
        if (lodPrevLevel === 2)
            ctx.drawImage(decorCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
        ctx.globalAlpha = fade;
        ctx.drawImage(tileCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
    }
    else if (lodPrevLevel === 1 && lodLevel === 2) { // dekorasi memudar masuk
        ctx.drawImage(detailCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
        ctx.globalAlpha = fade;
        ctx.drawImage(decorCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
    }
    else if (lodPrevLevel === 2 && lodLevel === 1) { // dekorasi memudar keluar
        ctx.drawImage(detailCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
        ctx.globalAlpha = 1 - fade;
        ctx.drawImage(decorCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
    }
    else {
        ctx.drawImage(detailCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
    }
    ctx.globalAlpha = 1;
    /* TAHAP 3 — layer air animasi di atas tanah detail (LOD ≥ 1): satu
       drawImage frame aktif; alpha mengikuti crossfade LOD yang sama
       (masuk bersama tanah detail, keluar bersama tanah detail). Riak &
       ikan digambar di atasnya selama air terlihat. */
    var waterAlpha = 1;
    if (fade >= 1)
        waterAlpha = lodLevel >= 1 ? 1 : 0;
    else if (lodPrevLevel === 0 && lodLevel >= 1)
        waterAlpha = fade;
    else if (lodPrevLevel >= 1 && lodLevel === 0)
        waterAlpha = 1 - fade;
    if (waterAlpha > 0) {
        var nowMs = performance.now();
        updateWaterFrame(nowMs);
        ctx.globalAlpha = waterAlpha;
        ctx.drawImage(waterCanvases[waterFrameNow], gx, gy, gw, gh, gx, gy, gw, gh);
        ctx.globalAlpha = 1;
        drawWaterFx(ctx, nowMs);
    }
    /* TAHAP 5 — LAPISAN 3 (bekas bakar): tanah hangus + tunggul yang
       memudar ±20 detik setelah api padam, digambar di atas tanah &
       air, bersama overlay dinamis lain (wilayah desa di bawah). */
    var now5 = performance.now();
    drawScorchLayer(ctx, vr, now5);
    // village territories (di-cull: radius wilayah ±46px ≈ 6 tile + margin)
    villages.forEach(function (v) {
        if (v.x < vr.x0 - 8 || v.x > vr.x1 + 8 || v.y < vr.y0 - 8 || v.y > vr.y1 + 8)
            return;
        ctx.beginPath();
        ctx.arc(v.x * CELL + 4, v.y * CELL + 4, 46, 0, Math.PI * 2);
        ctx.fillStyle = hexA(v.color, 0.10);
        ctx.fill();
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5 / Math.max(1, camZoom * 0.6);
        ctx.strokeStyle = hexA(v.color, 0.55);
        ctx.stroke();
        ctx.setLineDash([]);
    });
    /* TAHAP 4 — LAYER OBJEK (pohon/batu/rumah): alpha lapisan statis
       (objCanvas ter-bake, LOD 1) & dinamis (y-sort, LOD 2) mengikuti
       crossfade LOD tanah yang sama. Layar penuh dengan >1.600 tile
       terlihat memakai objek statis (LOD tengah) walau zoom ≥ 3,5. */
    var tilesSeenNow = (vr.x1 - vr.x0 + 1) * (vr.y1 - vr.y0 + 1);
    /* TAHAP 6: kualitas Rendah → pohon statis di semua zoom (objek
       dinamis mati, jalur statis yang dipakai). */
    var wantDyn = lodLevel === 2 && tilesSeenNow <= 1600 && qLevelNow >= 1;
    var prevDyn = lodPrevLevel === 2 && tilesSeenNow <= 1600 && qLevelNow >= 1;
    var staticA = 0, dynA = 0;
    if (fade >= 1) {
        staticA = (lodLevel === 1 || (lodLevel === 2 && !wantDyn)) ? 1 : 0;
        dynA = wantDyn ? 1 : 0;
    }
    else if (lodPrevLevel === 0 && lodLevel >= 1)
        staticA = fade;
    else if (lodPrevLevel >= 1 && lodLevel === 0)
        staticA = 1 - fade;
    else if (lodPrevLevel === 1 && lodLevel === 2) {
        if (wantDyn) {
            staticA = 1 - fade;
            dynA = fade;
        }
        else
            staticA = 1;
    }
    else if (lodPrevLevel === 2 && lodLevel === 1) {
        staticA = fade;
        dynA = prevDyn ? 1 - fade : 0;
    }
    else if (lodLevel >= 1)
        staticA = 1;
    objModeNow = dynA > 0 ? 2 : (staticA > 0 ? 1 : 0);
    if (staticA > 0) {
        ctx.globalAlpha = staticA;
        ctx.drawImage(objCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
        ctx.globalAlpha = 1;
    }
    // houses jalur datar: hanya peta jauh (LOD ≥1 rumah ada di layer objek)
    if (dynA <= 0 && staticA <= 0) {
        villages.forEach(function (v) {
            v.houses.forEach(function (h) {
                if (h.x < vr.x0 - 1 || h.x > vr.x1 + 1 || h.y < vr.y0 - 1 || h.y > vr.y1 + 1)
                    return;
                drawHouse(ctx, h.x, h.y, detail);
            });
        });
    }
    if (dynA > 0) {
        /* TAHAP 4 — LAPISAN 4 DINAMIS: urut baris dari atas ke bawah;
           tiap baris gambar pohon/batu/rumah (objects.ts), lalu makhluk
           di baris itu — makhluk di belakang pohon tertutup kanopi,
           makhluk di depan menutupi pangkal pohon. Partikel suasana
           (asap & daun) digambar terakhir di atas objek.
           TAHAP 5: makhluk digambar drawCreatureAnim (sprite animasi
           per status: jalan/serang/makan/berenang + kedip kena serang),
           hantu kematian memudar di barisnya, gelembung status di akhir. */
        var nowObj = performance.now();
        bucketEntities(vr);
        creGhostUpdate(vr, nowObj);
        beginObjectFrame(nowObj, vr);
        var rowStart = Math.max(0, vr.y0 - 4), rowEnd = Math.min(TH - 1, vr.y1 + 1);
        for (var row = rowStart; row <= rowEnd; row++) {
            ctx.globalAlpha = dynA;
            drawRowObjects(ctx, row, vr.x0 - 1, vr.x1 + 1, nowObj);
            ctx.globalAlpha = 1;
            for (var ei = rowEntHead[row]; ei !== -1; ei = rowEntNext[ei])
                drawCreatureAnim(ctx, entities[ei], nowObj);
            drawGhostsInRow(ctx, row, nowObj);
        }
        ctx.globalAlpha = dynA;
        drawAmbientFx(ctx, nowObj);
        ctx.globalAlpha = 1;
        drawBubbles(ctx, nowObj);
        /* TAHAP 6: kupu-kupu & kunang-kunang (pool suasana dunia). */
        drawAmbientCritters(ctx, nowObj, vr);
    }
    else {
        // entities jalur datar (di-cull: hanya yang masuk area terlihat + margin 2 tile)
        // zoom < 2 → titik warna spesies ukuran layar konstan (selalu terlihat);
        // zoom 2–<3,5 → sprite sederhana/blok seperti sebelumnya.
        var farDots = camZoom < 2;
        entities.forEach(function (e) {
            if (e.x < vr.x0 - 2 || e.x > vr.x1 + 2 || e.y < vr.y0 - 2 || e.y > vr.y1 + 2) {
                perfEntCulled++;
                return;
            }
            perfEntDrawn++;
            if (farDots)
                drawEntityDot(ctx, e);
            else
                drawOneEntity(ctx, e, detail);
        });
    }
    // village labels (ukuran dikecilkan relatif saat zoom supaya tetap terbaca)
    ctx.textAlign = 'center';
    var labelScale = Math.pow(camZoom, 0.55);
    villages.forEach(function (v) {
        if (v.x < vr.x0 - 10 || v.x > vr.x1 + 10 || v.y < vr.y0 - 10 || v.y > vr.y1 + 10)
            return;
        var fs = 10 / labelScale;
        ctx.font = '700 ' + fs + 'px "Plus Jakarta Sans", sans-serif';
        var label = '🏘️ ' + v.name + (v.flags && v.flags.mageTower ? ' 🗼🔮' : ''); // FASE 11: penanda Menara Penyihir
        var w = ctx.measureText(label).width + 10 / labelScale;
        var lh = 14 / labelScale;
        ctx.fillStyle = 'rgba(10,16,12,.72)';
        roundRect(ctx, v.x * CELL + 4 - w / 2, v.y * CELL - 12 - lh, w, lh, 7 / labelScale);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(label, v.x * CELL + 4, v.y * CELL - 12 - lh * 0.25);
    });
    /* TAHAP 5 — LAPISAN 5 (api, efek, partikel): digambar setelah
       objek & makhluk — pendar + nyala api animasi, bara & asap dari
       pool fx, lalu efek alat dewa & partikel simulasi seperti biasa. */
    fireFxHousekeeping();
    drawFireLayer(ctx, vr, now5);
    // effects
    effects.forEach(function (fx) {
        var k = fx.t / fx.max;
        if (fx.kind === 'bolt') {
            ctx.strokeStyle = 'rgba(255,240,160,' + (1 - k) + ')';
            ctx.lineWidth = 2.4 / Math.max(1, camZoom * 0.6);
            ctx.beginPath();
            fx.pts.forEach(function (p, i) { if (i === 0)
                ctx.moveTo(p[0], p[1]);
            else
                ctx.lineTo(p[0], p[1]); });
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k) * 0.8 + ')';
            ctx.lineWidth = 1 / Math.max(1, camZoom * 0.6);
            ctx.stroke();
        }
        else if (fx.kind === 'boom') {
            if (fx.x < vr.x0 - fx.r - 2 || fx.x > vr.x1 + fx.r + 2 || fx.y < vr.y0 - fx.r - 2 || fx.y > vr.y1 + fx.r + 2)
                return;
            var r = fx.r * CELL * (0.4 + k * 0.9);
            ctx.beginPath();
            ctx.arc(fx.x * CELL + 4, fx.y * CELL + 4, r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,140,40,' + (0.55 * (1 - k)) + ')';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(fx.x * CELL + 4, fx.y * CELL + 4, r * 0.55, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,225,150,' + (0.8 * (1 - k)) + ')';
            ctx.fill();
        }
    });
    particles.forEach(function (p) {
        if (p.x < vr.x0 - 2 || p.x > vr.x1 + 2 || p.y < vr.y0 - 2 || p.y > vr.y1 + 2)
            return;
        ctx.globalAlpha = 1 - p.t / p.max;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x * CELL + 4 - p.size / 2, p.y * CELL + 4 - p.size / 2, p.size, p.size);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
    /* TAHAP 6 — LAPISAN 6 ATMOSFER (koordinat layar): bayangan awan,
       satu fillRect rona siang–malam/musim/era, vignette, hujan/salju,
       burung melintas. Digambar di atas segalanya. */
    drawAtmosphere(ctx, now5);
    if (shakeT > 0)
        shakeT = Math.max(0, shakeT - 0.03);
}
function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
}
function hexA(hex, a) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
}
