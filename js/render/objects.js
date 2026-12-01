"use strict";
// ============================================================
//  WorldBox Mini — modul: src/render/objects.ts
//  VISUAL ZOOM TAHAP 4 — pohon, batu, rumah (Lapisan 4: objek &
//  makhluk urut baris / y-sort).
//  Semua sprite objek DIBUAT LEWAT KODE (pelukis prosedural dengan
//  RNG lokal ber-seed tetap per varian — BUKAN Math.random dan BUKAN
//  RNG simulasi) lalu di-bake SEKALI saat start ke atlas offscreen
//  `objAtlas` — tanpa file gambar eksternal, jadi file:// tetap
//  jalan dan "Simpan Gambar" (toDataURL) tidak kena taint.
//  Dua cara gambar:
//   • LOD 1 (zoom 2–<3,5): objek STATIS ter-bake ke objCanvas lewat
//     sistem chunk kotor (bakeObjectsChunk, margin clip 4 tile).
//   • LOD 2 (zoom ≥3,5): objek DINAMIS digambar renderer per baris
//     (y-sort) bersama makhluk — kanopi bergoyang angin 4 frame,
//     pohon menutupi makhluk di belakangnya, dan pohon yang menutupi
//     kursor / titik inspeksi jadi transparan 50%.
//  Variasi per tile SELALU dari hash2 (deterministik); Math.random
//  hanya untuk partikel suasana (daun rontok & asap cerobong).
//  Cahaya dari kiri atas untuk semua objek (palette.ts).
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
/* RNG lokal khusus pelukis sprite (mulberry32, seed tetap per
   varian) — deterministik, tidak menyentuh RNG simulasi. */
function objRng(seedN) {
    var a = seedN >>> 0;
    return function () {
        a |= 0;
        a = (a + 0x6D2B79F5) | 0;
        var t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
/* ---------------- Atlas objek ---------------- */
const objAtlas = document.createElement('canvas');
objAtlas.width = 1024;
objAtlas.height = 512;
const objAtlasCtx = objAtlas.getContext('2d');
objAtlasCtx.imageSmoothingEnabled = false;
const objTemp = document.createElement('canvas');
let objPenX = 0, objPenY = 0, objPenRowH = 0;
let objSpriteCount = 0;
/* Salin canvas temp (w×h) ke atlas: salinan normal + cermin horizontal.
   Mengembalikan rect salinan normal; rect cermin ada di index+1 pada
   array pemanggil (konvensi: genap = normal, ganjil = cermin). */
function atlasPlace(temp, w, h) {
    if (objPenX + w * 2 > objAtlas.width) {
        objPenX = 0;
        objPenY += objPenRowH;
        objPenRowH = 0;
    }
    var nx = objPenX, ny = objPenY;
    objAtlasCtx.drawImage(temp, 0, 0, w, h, nx, ny, w, h);
    objAtlasCtx.save();
    objAtlasCtx.translate(nx + w * 2, ny);
    objAtlasCtx.scale(-1, 1);
    objAtlasCtx.drawImage(temp, 0, 0, w, h, 0, 0, w, h);
    objAtlasCtx.restore();
    objPenX += w * 2;
    if (h > objPenRowH)
        objPenRowH = h;
    objSpriteCount += 2;
    return { x: nx, y: ny, w: w, h: h };
}
function paintTemp(w, h, painter) {
    objTemp.width = w;
    objTemp.height = h;
    var g = objTemp.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, w, h);
    painter(g);
    return atlasPlace(objTemp, w, h);
}
function drawObjRect(g, r, dx, dy) {
    g.drawImage(objAtlas, r.x, r.y, r.w, r.h, Math.round(dx), Math.round(dy), r.w, r.h);
}
function drawObjSlice(g, r, sy, sh, dx, dy) {
    g.drawImage(objAtlas, r.x, r.y + sy, r.w, sh, Math.round(dx), Math.round(dy), r.w, sh);
}
const TREE_META = [];
const TREE_FULL = []; // index = varian*2 + (cermin?1:0)
const KIND_ROUND = 0, KIND_PINE = 1, KIND_PALM = 2, KIND_DEAD = 3, KIND_BUSH = 4;
function paintTrunkBase(g, w, h, baseH, rng, lean) {
    // bayangan elips di tanah: jatuh ke kanan bawah, sedikit kebiruan
    g.fillStyle = 'rgba(38,52,86,.26)';
    g.beginPath();
    g.ellipse(w / 2 + 1.5, h - 1.5, w * 0.36, 1.8, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(38,52,86,.16)';
    g.beginPath();
    g.ellipse(w / 2 + 1, h - 2, w * 0.44, 2.4, 0, 0, Math.PI * 2);
    g.fill();
    // batang bertekstur: gelap di kanan, terang di kiri (cahaya kiri atas)
    var tw = 3, tx = Math.round(w / 2 - tw / 2) + lean;
    var top = h - baseH;
    g.fillStyle = PAL_TRUNK[0];
    g.fillRect(tx + 1, top, tw - 1, baseH - 1);
    g.fillStyle = PAL_TRUNK[1];
    g.fillRect(tx, top, tw - 1, baseH - 1);
    g.fillStyle = PAL_TRUNK[2];
    g.fillRect(tx, top, 1, baseH - 2);
    // akar melebar di pangkal + bintik tekstur kulit kayu
    g.fillStyle = PAL_TRUNK[0];
    g.fillRect(tx - 1, h - 2, tw + 2, 1);
    g.fillRect(tx - 2, h - 1, 2, 1);
    g.fillRect(tx + tw, h - 1, 2, 1);
    g.fillStyle = PAL_TRUNK[2];
    if (rng() < 0.8)
        g.fillRect(tx, top + 2 + ((rng() * 3) | 0), 1, 1);
    if (rng() < 0.6)
        g.fillRect(tx + 1, top + 4 + ((rng() * 2) | 0), 1, 1);
}
/* Kanopi gumpalan: 3–5 lingkaran daun — sisi gelap penuh dulu, lalu
   lapisan terang bergeser ke kiri atas, bintik sorotan terakhir. */
function paintCanopyBlobs(g, w, h, baseH, pal, rng) {
    var cx = w / 2, cy = (h - baseH) * 0.52 + 1, r = Math.min(w * 0.34, (h - baseH) * 0.52);
    var blobs = [
        [cx, cy, r], [cx - r * 0.58, cy + r * 0.28, r * 0.72], [cx + r * 0.58, cy + r * 0.30, r * 0.74],
        [cx - r * 0.18, cy - r * 0.52, r * 0.66], [cx + r * 0.30, cy + r * 0.52, r * 0.58]
    ];
    var i, b;
    g.fillStyle = pal[0];
    for (i = 0; i < blobs.length; i++) {
        b = blobs[i];
        g.beginPath();
        g.arc(b[0], b[1], b[2], 0, Math.PI * 2);
        g.fill();
    }
    g.fillStyle = pal[1];
    for (i = 0; i < blobs.length; i++) {
        b = blobs[i];
        g.beginPath();
        g.arc(b[0] - 1, b[1] - 1, b[2] * 0.80, 0, Math.PI * 2);
        g.fill();
    }
    g.fillStyle = pal[2];
    for (i = 0; i < 4; i++) {
        b = blobs[i];
        g.beginPath();
        g.arc(b[0] - 1.5, b[1] - 1.5, b[2] * 0.52, 0, Math.PI * 2);
        g.fill();
    }
    // bintik sorotan kekuningan di kiri atas + titik gelap di kanan bawah
    g.fillStyle = pal[3];
    for (i = 0; i < 12; i++) {
        var a = rng() * Math.PI * 2, d = rng() * r * 0.8;
        var sx = cx + Math.cos(a) * d - 1.5, sy = cy + Math.sin(a) * d - 1.5;
        if (sx < cx + 1 && sy < cy + 1)
            g.fillRect(Math.round(sx), Math.round(sy), 1, 1);
    }
    g.fillStyle = pal[0];
    for (i = 0; i < 6; i++) {
        var a2 = rng() * Math.PI * 2, d2 = rng() * r * 0.85;
        var dx2 = cx + Math.cos(a2) * d2 + 1.5, dy2 = cy + Math.sin(a2) * d2 + 1.5;
        if (dx2 > cx && dy2 > cy)
            g.fillRect(Math.round(dx2), Math.round(dy2), 1, 1);
    }
    // outline gelap tipis hanya di sisi bawah kanopi
    g.fillStyle = 'rgba(24,40,26,.55)';
    g.beginPath();
    g.ellipse(cx, cy + r * 0.86, r * 0.92, 1.6, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    g.fill();
}
function paintPine(g, w, h, baseH, pal, rng, snowy) {
    paintTrunkBase(g, w, h, baseH, rng, 0);
    var cx = w / 2, topY = 1, botY = h - baseH + 3;
    var tiers = 3;
    for (var t = 0; t < tiers; t++) {
        var ty0 = topY + (botY - topY) * t / tiers, ty1 = topY + (botY - topY) * (t + 0.95) / tiers;
        var hw = (w / 2 - 1) * (1 - t * 0.26);
        g.fillStyle = pal[0];
        g.beginPath();
        g.moveTo(cx - hw, ty1);
        g.lineTo(cx, ty0);
        g.lineTo(cx + hw, ty1);
        g.closePath();
        g.fill();
        g.fillStyle = pal[1];
        g.beginPath();
        g.moveTo(cx - hw, ty1);
        g.lineTo(cx, ty0);
        g.lineTo(cx, ty1);
        g.closePath();
        g.fill();
        g.fillStyle = pal[2];
        g.fillRect(Math.round(cx - hw * 0.45), Math.round(ty0 + (ty1 - ty0) * 0.4), Math.max(1, Math.round(hw * 0.4)), 1);
        if (snowy) { // ujung tingkat berdebu salju
            g.fillStyle = PAL_SNOW[2];
            g.fillRect(Math.round(cx - hw), Math.round(ty1) - 1, 2, 1);
            g.fillRect(Math.round(cx + hw) - 2, Math.round(ty1) - 1, 2, 1);
            g.fillRect(Math.round(cx) - 1, Math.round(ty0), 2, 1);
        }
    }
}
function paintPalm(g, w, h, baseH, pal, rng) {
    // bayangan + batang melengkung (segmen bergeser mengikuti lengkung)
    g.fillStyle = 'rgba(38,52,86,.24)';
    g.beginPath();
    g.ellipse(w / 2 + 2, h - 1.5, w * 0.34, 1.8, 0, 0, Math.PI * 2);
    g.fill();
    var lean = 2 + ((rng() * 2) | 0), bx = w / 2 - 2, topX = bx + lean, topY = 4;
    var trunkH = h - 4;
    for (var i = 0; i < trunkH; i++) {
        var t = i / trunkH, sx = Math.round(bx + (topX - bx) * t * t);
        g.fillStyle = i % 3 === 2 ? PAL_TRUNK[0] : PAL_TRUNK[1];
        g.fillRect(sx, h - 1 - i, 2, 1);
        if (i % 3 === 0) {
            g.fillStyle = PAL_TRUNK[2];
            g.fillRect(sx, h - 1 - i, 1, 1);
        }
    }
    // pelepah: lengkung kuadratik ke lima arah, digambar sebagai titiktitik 1px
    var fronds = [[-8, 3], [-5, 0], [0, -2], [5, 0], [8, 3], [-3, -1], [3, -1]];
    for (var f = 0; f < fronds.length; f++) {
        var ex = topX + fronds[f][0], ey = topY + 4 + fronds[f][1];
        var mx = topX + fronds[f][0] * 0.5, my = topY - 2 + fronds[f][1] * 0.3;
        g.fillStyle = f % 2 ? pal[1] : pal[2];
        for (var s2 = 0; s2 <= 8; s2++) {
            var u = s2 / 8, iu = 1 - u;
            var px2 = Math.round(iu * iu * topX + 2 * iu * u * mx + u * u * ex);
            var py2 = Math.round(iu * iu * topY + 2 * iu * u * my + u * u * ey);
            g.fillRect(px2, py2, 1, 1);
            if (s2 > 2 && s2 < 8 && rng() < 0.7)
                g.fillRect(px2, py2 + 1, 1, 1); // helai menjuntai
        }
    }
    g.fillStyle = pal[0];
    g.fillRect(Math.round(topX) - 1, topY - 1, 3, 2); // mahkota pangkal
    g.fillStyle = '#8a6a2f';
    g.fillRect(Math.round(topX) - 2, topY + 1, 2, 2);
    g.fillRect(Math.round(topX) + 1, topY + 1, 2, 2); // kelapa
}
function paintDeadTree(g, w, h, baseH, rng) {
    var pal = ['#4c4238', '#67594a', '#857462'];
    g.fillStyle = 'rgba(38,52,86,.22)';
    g.beginPath();
    g.ellipse(w / 2 + 1.5, h - 1.5, w * 0.32, 1.7, 0, 0, Math.PI * 2);
    g.fill();
    var cx = Math.round(w / 2), top = h - baseH;
    g.fillStyle = pal[0];
    g.fillRect(cx, top, 3, baseH);
    g.fillStyle = pal[1];
    g.fillRect(cx, top, 2, baseH);
    g.fillStyle = pal[2];
    g.fillRect(cx, top + 1, 1, baseH - 3);
    g.fillStyle = pal[0];
    g.fillRect(cx - 2, h - 2, 7, 1); // akar gosong
    // cabang gundul: garis patah ke atas kiri/kanan
    g.fillStyle = pal[1];
    var branches = [[-4, -5, -6, -8], [3, -6, 5, -9], [-3, -8, -4, -11], [2, -10, 4, -13], [0, -12, 1, -15]];
    for (var i = 0; i < branches.length; i++) {
        var b = branches[i], x0 = cx + 1, y0 = top + 6 + i, x1 = cx + b[0], y1 = top + 6 + b[1], x2 = cx + b[2], y2 = top + 6 + b[3];
        for (var s = 0; s <= 4; s++)
            g.fillRect(Math.round(x0 + (x1 - x0) * s / 4), Math.round(y0 + (y1 - y0) * s / 4), 1, 1);
        for (var s3 = 0; s3 <= 3; s3++)
            g.fillRect(Math.round(x1 + (x2 - x1) * s3 / 3), Math.round(y1 + (y2 - y1) * s3 / 3), 1, 1);
    }
    g.fillStyle = 'rgba(20,16,12,.5)';
    g.fillRect(cx - 1, h - 4, 1, 2); // bekas gosong
}
function paintBush(g, w, h, pal, rng) {
    g.fillStyle = 'rgba(38,52,86,.20)';
    g.beginPath();
    g.ellipse(w / 2 + 1, h - 1.2, w * 0.36, 1.5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = PAL_TRUNK[1];
    g.fillRect(Math.round(w / 2) - 1, h - 3, 2, 2);
    var blobs = [[w * 0.32, h - 4, w * 0.30], [w * 0.62, h - 5, w * 0.34], [w * 0.48, h - 7, w * 0.28]];
    var i, b;
    g.fillStyle = pal[0];
    for (i = 0; i < blobs.length; i++) {
        b = blobs[i];
        g.beginPath();
        g.arc(b[0], b[1], b[2], 0, Math.PI * 2);
        g.fill();
    }
    g.fillStyle = pal[1];
    for (i = 0; i < blobs.length; i++) {
        b = blobs[i];
        g.beginPath();
        g.arc(b[0] - 1, b[1] - 1, b[2] * 0.78, 0, Math.PI * 2);
        g.fill();
    }
    g.fillStyle = pal[3];
    for (i = 0; i < 5; i++)
        g.fillRect(Math.round(w * 0.25 + rng() * w * 0.45), Math.round(h - 8 + rng() * 4), 1, 1);
    if (rng() < 0.7) {
        g.fillStyle = PAL_FLOWER[1];
        g.fillRect(Math.round(w * 0.3 + rng() * w * 0.4), Math.round(h - 6), 1, 1);
    } // bunga semak
}
/* ---------------- Pelukis batu & gunung ---------------- */
const ROCK_FULL = []; // index = varian*2 + (cermin?1:0); 0 rendah, 1 sedang, 2 tinggi, 3 puncak salju, 4 berlumut, 5 bongkahan
const ROCK_META = [
    { w: 12, h: 10 }, { w: 14, h: 14 }, { w: 16, h: 20 }, { w: 16, h: 22 }, { w: 14, h: 13 }, { w: 9, h: 7 }
];
function paintRock(g, w, h, kind, rng) {
    g.fillStyle = 'rgba(38,52,86,.24)';
    g.beginPath();
    g.ellipse(w / 2 + 1.5, h - 1.2, w * 0.42, 1.7, 0, 0, Math.PI * 2);
    g.fill();
    // massa berundak: baris menyempit ke atas, sisi kiri terang, kanan gelap
    var rows = h - 2;
    for (var r = 0; r < rows; r++) {
        var t = r / rows; // 0 bawah → 1 atas
        var inset = Math.floor(Math.pow(t, 1.4) * w * 0.30) + (r % 3 === 2 ? 1 : 0);
        var rw = w - inset * 2 - ((rng() * 1.6) | 0);
        var rx = Math.floor((w - rw) / 2) + (t > 0.6 ? 1 : 0);
        var y = h - 2 - r;
        g.fillStyle = PAL_ROCK[1];
        g.fillRect(rx, y, rw, 1);
        g.fillStyle = PAL_ROCK[2];
        g.fillRect(rx, y, Math.max(1, Math.round(rw * 0.45)), 1);
        g.fillStyle = PAL_ROCK[0];
        g.fillRect(rx + rw - Math.max(1, Math.round(rw * 0.28)), y, Math.max(1, Math.round(rw * 0.28)), 1);
        if (r === rows - 1) {
            g.fillStyle = PAL_ROCK[3];
            g.fillRect(rx + 1, y, Math.max(1, Math.round(rw * 0.4)), 1);
        }
    }
    // retakan gelap + tonjolan terang
    g.fillStyle = PAL_ROCK[0];
    var cx0 = Math.round(w * (0.3 + rng() * 0.3));
    for (var c = 0; c < 4; c++)
        g.fillRect(cx0 + (c === 2 ? 1 : 0), h - 4 - c * 2, 1, 2);
    g.fillStyle = PAL_ROCK[3];
    g.fillRect(Math.round(w * 0.24), Math.round(h * 0.45), 1, 1);
    g.fillRect(Math.round(w * 0.6), Math.round(h * 0.62), 1, 1);
    if (kind === 3) { // tudung salju di puncak terdalam
        g.fillStyle = PAL_SNOW[2];
        g.fillRect(Math.round(w * 0.30), 1, Math.round(w * 0.42), 2);
        g.fillRect(Math.round(w * 0.38), 3, Math.round(w * 0.26), 1);
        g.fillStyle = PAL_SNOW[3];
        g.fillRect(Math.round(w * 0.34), 1, Math.round(w * 0.2), 1);
        g.fillStyle = PAL_SNOW[0];
        g.fillRect(Math.round(w * 0.62), 3, 2, 1);
    }
    if (kind === 4) { // lumut dekat hutan: hijau di kaki kiri
        g.fillStyle = PAL_LEAF[1];
        g.fillRect(1, h - 4, 3, 1);
        g.fillRect(2, h - 5, 2, 1);
        g.fillRect(0, h - 3, 2, 1);
        g.fillStyle = PAL_LEAF[2];
        g.fillRect(2, h - 4, 1, 1);
    }
    if (kind === 2 && rng() < 0.9) { // bijih berkilau (dekorasi) di batu tinggi
        g.fillStyle = '#ffd94d';
        g.fillRect(Math.round(w * 0.55), Math.round(h * 0.5), 1, 1);
        g.fillStyle = '#fff3b0';
        g.fillRect(Math.round(w * 0.55) - 1, Math.round(h * 0.5), 1, 1);
    }
}
/* ---------------- Pelukis rumah ----------------
   3 variasi × 4 spesies pembangun. Atap & dinding bervolume (kiri
   terang, kanan gelap), pintu, jendela hangat, cerobong — posisi
   cerobong disimpan untuk titik spawn asap. */
const HOUSE_SP = ['manusia', 'elf', 'orc', 'dwarf', 'halfling', 'goblin', 'elfkelam', 'lupin', 'drakon'];
const HOUSE_WALLS = [
    ['#b89a6a', '#e8dcc0', '#d9c49a'], // manusia: plester krem
    ['#77572f', '#b08c58', '#9a7a4e'], // elf: kayu terang
    ['#4a3426', '#7d5836', '#6b4c33'], // orc: kayu gelap
    ['#4f525b', '#8e929b', '#6c7079'], // dwarf: batu
    ['#a87f4f', '#e6cf9e', '#cdb27e'], // halfling (FASE 9): plester hangat
    ['#5d4a2f', '#8a6f45', '#75592f'], // goblin: kayu rakitan kusam
    ['#3a3444', '#5d5470', '#4a4260'], // elf kelam: batu gelap keunguan
    ['#6b4c33', '#96754e', '#7d5c3d'], // lupin: kayu & kulit
    ['#6e3a30', '#a85a48', '#8a4638'] // drakon: batu vulkanik kemerahan
];
const HOUSE_ROOFS = [
    ['#8f2f27', '#b03a2e', '#d84a47'], // manusia: genteng merah
    ['#2f6b34', '#418a3d', '#5cab48'], // elf: atap daun
    ['#2e2119', '#54402a', '#6b4c33'], // orc: jerami gelap
    ['#3c3f46', '#6c7079', '#8e929b'], // dwarf: sirap batu
    ['#7a9a3a', '#94b84e', '#b5d16a'], // halfling: atap rumput/jerami hijau
    ['#4a5d23', '#677d31', '#87a047'], // goblin: atap lumut
    ['#241f31', '#372e4a', '#4c4066'], // elf kelam: sirap malam
    ['#5d5148', '#7a6c5f', '#96887a'], // lupin: atap kulit abu-cokelat
    ['#3f3a3a', '#5c4a42', '#7a5c4a'] // drakon: batu bara & tanah bakar
];
const HOUSE_W = 15, HOUSE_H = 14;
const HOUSE_FULL = []; // index = spIdx*3 + varian (tanpa cermin)
const HOUSE_CHIMNEY = []; // relatif titik jangkar (tengah bawah tile)
function paintHouse(g, spIdx, variant) {
    var walls = HOUSE_WALLS[spIdx], roofs = HOUSE_ROOFS[spIdx];
    var w = HOUSE_W, h = HOUSE_H;
    // bayangan jatuh ke kanan bawah
    g.fillStyle = 'rgba(38,52,86,.26)';
    g.beginPath();
    g.ellipse(w / 2 + 1.5, h - 1, w * 0.44, 1.8, 0, 0, Math.PI * 2);
    g.fill();
    // dinding: x 2..12, y 7..12 — kiri terang, kanan gelap
    g.fillStyle = walls[0];
    g.fillRect(2, 7, 11, 6);
    g.fillStyle = walls[1];
    g.fillRect(2, 7, 6, 6);
    g.fillStyle = walls[2];
    g.fillRect(8, 7, 3, 6);
    g.fillStyle = 'rgba(38,52,86,.35)';
    g.fillRect(2, 12, 11, 1); // outline bawah dinding
    if (spIdx === 3) {
        g.fillStyle = 'rgba(0,0,0,.18)';
        g.fillRect(2, 9, 11, 1);
        g.fillRect(5, 7, 1, 6);
        g.fillRect(9, 10, 1, 3);
    } // sambungan batu dwarf
    if (spIdx === 1 || spIdx === 2 || spIdx === 5 || spIdx === 7) {
        g.fillStyle = 'rgba(0,0,0,.16)';
        g.fillRect(2, 9, 11, 1);
        g.fillRect(2, 11, 11, 1);
    } // papan kayu (elf, orc, goblin, lupin)
    if (spIdx === 6 || spIdx === 8) {
        g.fillStyle = 'rgba(0,0,0,.18)';
        g.fillRect(2, 9, 11, 1);
        g.fillRect(5, 7, 1, 6);
        g.fillRect(9, 10, 1, 3);
    } // sambungan batu (elf kelam, drakon)
    // pintu + jendela menyala hangat
    g.fillStyle = '#3a2716';
    g.fillRect(6, 9, 3, 4);
    g.fillStyle = '#ffd94d';
    g.fillRect(3, 9, 2, 2);
    g.fillRect(11, 9, 1, 2);
    g.fillStyle = '#fff3b0';
    g.fillRect(3, 9, 1, 1);
    // atap: 3 bentuk — 0 pelana, 1 lebar landai, 2 tinggi curam
    var chimX = variant === 1 ? 3 : 10;
    var roofTop = variant === 2 ? 0 : (variant === 1 ? 3 : 1);
    var rows = 7 - roofTop;
    for (var r = 0; r < rows; r++) {
        var t = r / rows;
        var inset = variant === 1 ? Math.floor(t * 1.2) : Math.floor(t * t * 5.2);
        var rw = w - inset * 2, rx = inset, y = roofTop + r;
        g.fillStyle = roofs[1];
        g.fillRect(rx, y, rw, 1);
        g.fillStyle = roofs[2];
        g.fillRect(rx, y, Math.max(1, Math.round(rw * 0.42)), 1);
        g.fillStyle = roofs[0];
        g.fillRect(rx + rw - Math.max(1, Math.round(rw * 0.3)), y, Math.max(1, Math.round(rw * 0.3)), 1);
    }
    g.fillStyle = roofs[0];
    g.fillRect(0, 7, w, 1); // lis atap / overhang
    g.fillStyle = roofs[2];
    g.fillRect(0, 7, 6, 1);
    // cerobong batu di satu sisi atap
    g.fillStyle = PAL_ROCK[1];
    g.fillRect(chimX, roofTop + 1, 2, 3);
    g.fillStyle = PAL_ROCK[2];
    g.fillRect(chimX, roofTop + 1, 1, 3);
    g.fillStyle = PAL_ROCK[0];
    g.fillRect(chimX, roofTop + 1, 2, 1);
    return { dx: chimX + 1 - Math.floor(w / 2), dy: roofTop + 1 - h };
}
/* Api unggun pusat desa: 2 frame nyala. */
const FLAME_FULL = [];
function paintFlame(g, frame) {
    g.fillStyle = 'rgba(255,150,50,.20)';
    g.beginPath();
    g.ellipse(4, 7, 4, 1.4, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#5e4128';
    g.fillRect(1, 6, 6, 1);
    g.fillRect(2, 7, 4, 1); // kayu bakar
    g.fillStyle = '#e86a1e';
    g.beginPath();
    g.ellipse(4, 4.6, 2.2, 2.6 - frame * 0.5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffb03a';
    g.beginPath();
    g.ellipse(4, 5.2, 1.4, 1.8 - frame * 0.3, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffe98a';
    g.fillRect(3, 4 + frame, 2, 2);
}
/* ---------------- Bake atlas objek (sekali saat start) ---------------- */
function buildObjectAtlas() {
    var defs = [
        { w: 16, h: 21, baseH: 8, kind: KIND_ROUND, pal: PAL_LEAF }, // 0 bulat hijau kecil
        { w: 18, h: 24, baseH: 8, kind: KIND_ROUND, pal: PAL_LEAF }, // 1 bulat hijau sedang
        { w: 20, h: 26, baseH: 9, kind: KIND_ROUND, pal: PAL_LEAF }, // 2 bulat hijau besar
        { w: 17, h: 22, baseH: 8, kind: KIND_ROUND, pal: ['#5d7a24', '#7d9b2e', '#a3bd3f', '#cfe07a'] }, // 3 hijau-kuning
        { w: 19, h: 25, baseH: 8, kind: KIND_ROUND, pal: ['#5d7a24', '#7d9b2e', '#a3bd3f', '#cfe07a'] }, // 4 hijau-kuning
        { w: 17, h: 22, baseH: 8, kind: KIND_ROUND, pal: PAL_LEAF_ORANGE }, // 5 jingga
        { w: 19, h: 24, baseH: 8, kind: KIND_ROUND, pal: PAL_LEAF_ORANGE }, // 6 jingga
        { w: 14, h: 23, baseH: 7, kind: KIND_PINE, pal: PAL_LEAF }, // 7 pinus
        { w: 16, h: 26, baseH: 7, kind: KIND_PINE, pal: PAL_LEAF }, // 8 pinus tinggi
        { w: 15, h: 24, baseH: 7, kind: KIND_PINE, pal: PAL_LEAF }, // 9 pinus salju
        { w: 18, h: 21, baseH: 8, kind: KIND_PALM, pal: PAL_LEAF }, // 10 palem
        { w: 20, h: 24, baseH: 8, kind: KIND_PALM, pal: PAL_LEAF }, // 11 palem tinggi
        { w: 12, h: 17, baseH: 8, kind: KIND_DEAD, pal: PAL_TRUNK }, // 12 mati
        { w: 14, h: 20, baseH: 8, kind: KIND_DEAD, pal: PAL_TRUNK }, // 13 mati besar
        { w: 11, h: 9, baseH: 9, kind: KIND_BUSH, pal: PAL_LEAF }, // 14 semak
        { w: 13, h: 10, baseH: 10, kind: KIND_BUSH, pal: PAL_LEAF }, // 15 semak lebar
        { w: 12, h: 10, baseH: 10, kind: KIND_BUSH, pal: PAL_LEAF_ORANGE } // 16 semak jingga
    ];
    for (var i = 0; i < defs.length; i++) {
        (function (di, d) {
            TREE_META.push(d);
            var rect = paintTemp(d.w, d.h, function (g) {
                var rng = objRng(1000 + di * 77);
                if (d.kind === KIND_ROUND) {
                    paintTrunkBase(g, d.w, d.h, d.baseH, rng, 0);
                    paintCanopyBlobs(g, d.w, d.h, d.baseH, d.pal, rng);
                }
                else if (d.kind === KIND_PINE)
                    paintPine(g, d.w, d.h, d.baseH, d.pal, rng, di === 9);
                else if (d.kind === KIND_PALM)
                    paintPalm(g, d.w, d.h, d.baseH, d.pal, rng);
                else if (d.kind === KIND_DEAD)
                    paintDeadTree(g, d.w, d.h, d.baseH, rng);
                else
                    paintBush(g, d.w, d.h, d.pal, rng);
            });
            TREE_FULL.push(rect);
            TREE_FULL.push({ x: rect.x + d.w, y: rect.y, w: d.w, h: d.h });
        })(i, defs[i]);
    }
    for (var rk = 0; rk < ROCK_META.length; rk++) {
        (function (rki) {
            var m = ROCK_META[rki];
            var rect = paintTemp(m.w, m.h, function (g) { paintRock(g, m.w, m.h, rki, objRng(5000 + rki * 131)); });
            ROCK_FULL.push(rect);
            ROCK_FULL.push({ x: rect.x + m.w, y: rect.y, w: m.w, h: m.h });
        })(rk);
    }
    for (var s = 0; s < HOUSE_SP.length; s++) {
        for (var v = 0; v < 3; v++) {
            (function (si, vi) {
                var chim = { dx: 0, dy: 0 };
                var rect = paintTemp(HOUSE_W, HOUSE_H, function (g) { chim = paintHouse(g, si, vi); });
                HOUSE_FULL.push(rect);
                HOUSE_CHIMNEY.push(chim); // slot cermin atlas tidak dipakai rumah
            })(s, v);
        }
    }
    for (var f = 0; f < 2; f++) {
        (function (fi) {
            var rect = paintTemp(8, 8, function (g) { paintFlame(g, fi); });
            FLAME_FULL.push(rect);
        })(f);
    }
}
buildObjectAtlas();
/* ================================================================
   KLASIFIKASI OBJEK PER TILE — murni hash2 + tetangga (deterministik,
   tanpa alokasi: hasil ditulis ke variabel scratch global).
   objClsV: index varian pohon (-1 = tidak ada), objClsMirror,
   objClsDx: geser jangkar ±2 px. objRockV: varian batu (-1 = tidak ada).
   ================================================================ */
let objClsV = -1, objClsMirror = false, objClsDx = 0;
let objRockV = -1, objRockMirror = false, objRockDx = 0;
function classifyForest(x, y) {
    objClsV = -1;
    var id = idx(x, y);
    var hBig = hash2(x * 13 + 91, y * 17 + 53);
    objClsMirror = hash2(x * 3 + 77, y * 5 + 31) < 0.5;
    objClsDx = Math.floor(hash2(x * 19 + 7, y * 23 + 11) * 5) - 2;
    // pohon mati: tile sedang terbakar atau di atas abu bekas kebakaran
    if (fireT[id] > 0 || (ashLayer[id] > 0 && hash2(x * 29 + 3, y * 31 + 13) < 0.7)) {
        if (hBig < 0.62)
            objClsV = hash2(x * 7 + 41, y * 3 + 17) < 0.6 ? 12 : 13;
        else
            objClsV = 14;
        return;
    }
    var nearSnow = typeAtSafe(x, y - 1) === SNOW || typeAtSafe(x, y + 1) === SNOW ||
        typeAtSafe(x - 1, y) === SNOW || typeAtSafe(x + 1, y) === SNOW;
    var nearSand = typeAtSafe(x, y - 1) === SAND || typeAtSafe(x, y + 1) === SAND ||
        typeAtSafe(x - 1, y) === SAND || typeAtSafe(x + 1, y) === SAND;
    if (hBig < 0.40) {
        // ±40% tile hutan berisi pohon besar
        if (nearSnow)
            objClsV = hash2(x * 11 + 5, y * 13 + 7) < 0.25 ? 9 : (hash2(x * 5 + 23, y * 7 + 29) < 0.5 ? 7 : 8);
        else if (nearSand)
            objClsV = hash2(x * 5 + 23, y * 7 + 29) < 0.5 ? 10 : 11;
        else {
            var hc = hash2(x * 7 + 3, y * 11 + 19);
            if (hc < 0.55)
                objClsV = (hash2(x * 17 + 13, y * 19 + 3) * 3) | 0; // hijau 0..2
            else if (hc < 0.80)
                objClsV = 3 + ((hash2(x * 17 + 13, y * 19 + 3) * 2) | 0); // hijau-kuning 3..4
            else
                objClsV = 5 + ((hash2(x * 17 + 13, y * 19 + 3) * 2) | 0); // jingga 5..6
        }
    }
    else if (hBig < 0.78) {
        objClsV = 14 + ((hash2(x * 23 + 31, y * 29 + 7) * 3) | 0); // semak 14..16
    }
    // sisanya: lantai hutan saja (serasah sudah ter-bake di tanah detail)
}
function classifyRock(x, y) {
    objRockV = -1;
    var t = tiles[idx(x, y)];
    objRockMirror = hash2(x * 41 + 3, y * 43 + 9) < 0.5;
    objRockDx = Math.floor(hash2(x * 37 + 19, y * 39 + 23) * 3) - 1;
    if (t === MOUNT) {
        var mask = neighborMask8(x, y);
        var cardinals = ((mask & 1) ? 1 : 0) + ((mask & 4) ? 1 : 0) + ((mask & 16) ? 1 : 0) + ((mask & 64) ? 1 : 0);
        if (cardinals < 4)
            objRockV = hash2(x * 3 + 7, y * 5 + 11) < 0.5 ? 0 : 1; // tepi gugusan: rendah
        else if (mask === 255)
            objRockV = shade[idx(x, y)] > 0.40 ? 3 : 2; // inti terdalam: tinggi / bersalju
        else {
            var nearForest = typeAtSafe(x, y - 1) === FOREST || typeAtSafe(x, y + 1) === FOREST ||
                typeAtSafe(x - 1, y) === FOREST || typeAtSafe(x + 1, y) === FOREST;
            objRockV = (nearForest && hash2(x * 31 + 17, y * 33 + 5) < 0.45) ? 4 : 1; // sedang / berlumut
        }
    }
    else if ((t === GRASS || t === SAND) && hash2(x * 43 + 29, y * 47 + 37) < 0.10) {
        // bongkahan lepas di kaki gunung
        if (typeAtSafe(x, y - 1) === MOUNT || typeAtSafe(x, y + 1) === MOUNT ||
            typeAtSafe(x - 1, y) === MOUNT || typeAtSafe(x + 1, y) === MOUNT)
            objRockV = 5;
    }
}
function houseVariantAt(hx, hy) {
    return ((hash2(hx * 53 + 7, hy * 59 + 13) * 3) | 0) % 3;
}
function houseSpIdx(sp) {
    for (var i = 0; i < HOUSE_SP.length; i++)
        if (HOUSE_SP[i] === sp)
            return i;
    return 0;
}
/* ================================================================
   LAYER OBJEK STATIS (LOD 1) — objCanvas di-bake per chunk.
   Wilayah bake = chunk + margin 4 tile; gambar di-clip ke wilayah
   itu yang diperluas ke atas 26 px & ke samping 8 px (jangkauan
   terjauh sprite) supaya tidak ada objek terpotong di batas chunk.
   Isi deterministik per jangkar → bake tumpang-tindih antar chunk
   menghasilkan piksel yang sama.
   ================================================================ */
const objCanvas = document.createElement('canvas');
objCanvas.width = TW * CELL;
objCanvas.height = TH * CELL;
const objCtx = objCanvas.getContext('2d');
objCtx.imageSmoothingEnabled = false;
function drawTreeFull(g, vIdx, mirror, baseCx, baseY) {
    var m = TREE_META[vIdx], fr = TREE_FULL[vIdx * 2 + (mirror ? 1 : 0)];
    drawObjRect(g, fr, baseCx - m.w / 2, baseY - m.h);
}
function drawRockFull(g, vIdx, mirror, baseCx, baseY) {
    var m = ROCK_META[vIdx], fr = ROCK_FULL[vIdx * 2 + (mirror ? 1 : 0)];
    drawObjRect(g, fr, baseCx - m.w / 2, baseY - m.h);
}
function drawHouseFull(g, hx, hy, spIdx, variant) {
    var fr = HOUSE_FULL[spIdx * 3 + variant];
    drawObjRect(g, fr, hx * CELL + 4 - HOUSE_W / 2, hy * CELL + CELL - HOUSE_H);
}
/* Bendera desa statis (LOD 1): tiang + kain warna desa, tanpa kibaran. */
function drawFlagStatic(g, hx, hy, color) {
    var px = hx * CELL + 4 + 5, py = hy * CELL + CELL - HOUSE_H;
    g.fillStyle = '#4a3426';
    g.fillRect(px, py - 5, 1, 6);
    g.fillStyle = color;
    g.fillRect(px + 1, py - 5, 4, 3);
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.fillRect(px + 1, py - 3, 4, 1);
}
/* FASE 11 — Menara Penyihir: menara ramping ungu dengan bola kristal,
   digambar di rumah pusat permukiman yang flags.mageTower-nya berdiri
   (sprite sederhana dari rect, gaya yang sama seperti bendera desa). */
function drawMageTowerStatic(g, hx, hy) {
    var px = hx * CELL + 4 - 6, py = hy * CELL + CELL - HOUSE_H;
    g.fillStyle = '#4b3a63';
    g.fillRect(px, py - 9, 4, 10); // badan menara
    g.fillStyle = '#6d4c9f';
    g.fillRect(px - 1, py - 11, 6, 2); // atap
    g.fillStyle = '#c9a7ff';
    g.fillRect(px + 1, py - 14, 2, 3); // bola kristal
    g.fillStyle = '#fff0a0';
    g.fillRect(px + 1, py - 6, 2, 2); // jendela menyala
}
function bakeObjectsChunk(cx, cy) {
    var M = DIRTY_MARGIN_TILES;
    var x0 = Math.max(0, cx * CHUNK_TILES - M), y0 = Math.max(0, cy * CHUNK_TILES - M);
    var x1 = Math.min(TW - 1, cx * CHUNK_TILES + CHUNK_TILES - 1 + M), y1 = Math.min(TH - 1, cy * CHUNK_TILES + CHUNK_TILES - 1 + M);
    var rx = Math.max(0, x0 * CELL - 8), ry = Math.max(0, y0 * CELL - 26);
    var rw = Math.min(TW * CELL, (x1 + 1) * CELL + 8) - rx, rh = (y1 + 1) * CELL - ry;
    objCtx.save();
    objCtx.beginPath();
    objCtx.rect(rx, ry, rw, rh);
    objCtx.clip();
    objCtx.clearRect(rx, ry, rw, rh);
    /* Jangkar digambar dari wilayah yang sedikit lebih luas dari wilayah
       bersih (1 tile ke samping, 3 ke bawah): sprite jangkar di luar
       wilayah bisa menjulur masuk, dan clip menjaga pikselnya tetap di
       dalam wilayah bersih — tidak ada sisa basi atau potongan. */
    var ax0 = Math.max(0, x0 - 1), ax1 = Math.min(TW - 1, x1 + 1), ay1 = Math.min(TH - 1, y1 + 3);
    for (var y = y0; y <= ay1; y++)
        for (var x = ax0; x <= ax1; x++) {
            var t = tiles[idx(x, y)];
            if (t === FOREST) {
                classifyForest(x, y);
                if (objClsV >= 0)
                    drawTreeFull(objCtx, objClsV, objClsMirror, x * CELL + 4 + objClsDx, y * CELL + CELL);
            }
            else if (t === MOUNT || t === GRASS || t === SAND) {
                classifyRock(x, y);
                if (objRockV >= 0)
                    drawRockFull(objCtx, objRockV, objRockMirror, x * CELL + 4 + objRockDx, y * CELL + CELL);
            }
        }
    // rumah + bendera desa yang jangkarnya masuk wilayah bake
    for (var vi = 0; vi < villages.length; vi++) {
        var v = villages[vi];
        if (v.houses.length === 0)
            continue;
        var spI = houseSpIdx(v.sp);
        var bestD = 1e9, bestHx = -1, bestHy = -1;
        for (var hi = 0; hi < v.houses.length; hi++) {
            var d = dist2(v.houses[hi].x, v.houses[hi].y, v.x, v.y);
            if (d < bestD) {
                bestD = d;
                bestHx = v.houses[hi].x;
                bestHy = v.houses[hi].y;
            }
        }
        for (var hj = 0; hj < v.houses.length; hj++) {
            var hh = v.houses[hj];
            if (hh.x < ax0 || hh.x > ax1 || hh.y < y0 || hh.y > ay1)
                continue;
            drawHouseFull(objCtx, hh.x, hh.y, spI, houseVariantAt(hh.x, hh.y));
            if (hh.x === bestHx && hh.y === bestHy) {
                drawFlagStatic(objCtx, hh.x, hh.y, v.color);
                if (v.flags && v.flags.mageTower)
                    drawMageTowerStatic(objCtx, hh.x, hh.y); // FASE 11
            }
        }
    }
    objCtx.restore();
}
function bakeObjectsAll() {
    for (var cy = 0; cy < CHUNKS_Y; cy++)
        for (var cx = 0; cx < CHUNKS_X; cx++)
            bakeObjectsChunk(cx, cy);
}
/* ================================================================
   LAYER OBJEK DINAMIS (LOD 2) — digambar renderer per baris.
   Jam angin terakumulasi (tetap bergerak pelan saat jeda; makhluk
   diam karena simulasi berhenti, bukan karena render). Ledakan
   terdekat dicari sekali per frame dari daftar efek untuk getaran
   pohon + daun rontok.
   ================================================================ */
let windMs = 0, objLastNow = 0;
const SWAY4 = [0, 1, 1, 0];
let objDynSprites = 0; // sprite dinamis digambar frame ini (panel P)
let objModeNow = 0; // 0 jauh, 1 statis, 2 dinamis (panel P)
const boomScrX = [0, 0, 0, 0], boomScrY = [0, 0, 0, 0], boomScrR = [0, 0, 0, 0], boomScrK = [0, 0, 0, 0];
let boomScrN = 0;
/* Titik kursor & titik inspeksi terakhir (piksel dunia) untuk pohon
   transparan; inspectPt ditulis ui.ts saat alat Inspeksi dipakai. */
let hoverWX = -9999, hoverWY = -9999;
let inspectPtX = -9999, inspectPtY = -9999;
canvas.addEventListener('pointermove', function (ev) {
    var w = clientToWorld(ev.clientX, ev.clientY);
    hoverWX = w.x;
    hoverWY = w.y;
});
canvas.addEventListener('pointerleave', function () { hoverWX = -9999; hoverWY = -9999; });
const housePool = [];
let housePoolN = 0;
const rowHouseHead = new Int32Array(TH);
let rowHouseNext = new Int32Array(256);
const rowCampHead = new Int32Array(TH);
let rowCampNext = new Int32Array(128);
const campPool = [];
let campPoolN = 0;
/* Tile hutan terlihat (untuk spawn daun suasana), maks 64 sampel. */
const objForestX = new Int32Array(64), objForestY = new Int32Array(64);
let objForestN = 0;
function beginObjectFrame(nowMs, vr) {
    var dtMs = objLastNow ? Math.min(100, nowMs - objLastNow) : 16;
    objLastNow = nowMs;
    windMs += dtMs * (paused ? 0.3 : 1) * (REDUCED_MOTION ? 0.4 : 1);
    objDynSprites = 0;
    objForestN = 0;
    // ledakan aktif (maks 4) untuk getaran pohon
    boomScrN = 0;
    for (var i = 0; i < effects.length && boomScrN < 4; i++) {
        var fx = effects[i];
        if (fx.kind === 'boom') {
            boomScrX[boomScrN] = fx.x;
            boomScrY[boomScrN] = fx.y;
            boomScrR[boomScrN] = fx.r;
            boomScrK[boomScrN] = fx.t / fx.max;
            boomScrN++;
        }
    }
    // bucket rumah per baris + api unggun pusat desa
    rowHouseHead.fill(-1);
    rowCampHead.fill(-1);
    housePoolN = 0;
    campPoolN = 0;
    for (var vi = 0; vi < villages.length; vi++) {
        var v = villages[vi];
        if (v.houses.length === 0)
            continue;
        var bestD = 1e9, bestI = -1;
        for (var bi = 0; bi < v.houses.length; bi++) {
            var bd = dist2(v.houses[bi].x, v.houses[bi].y, v.x, v.y);
            if (bd < bestD) {
                bestD = bd;
                bestI = bi;
            }
        }
        for (var hi = 0; hi < v.houses.length; hi++) {
            var hh = v.houses[hi];
            if (hh.x < vr.x0 - 1 || hh.x > vr.x1 + 1 || hh.y < vr.y0 - 4 || hh.y > vr.y1 + 1)
                continue;
            if (housePoolN >= rowHouseNext.length) {
                var grown = new Int32Array(rowHouseNext.length * 2);
                grown.set(rowHouseNext);
                rowHouseNext = grown;
            }
            var item;
            if (housePoolN < housePool.length)
                item = housePool[housePoolN];
            else {
                item = { x: 0, y: 0, v: v, flag: false };
                housePool.push(item);
            }
            item.x = hh.x;
            item.y = hh.y;
            item.v = v;
            item.flag = hi === bestI;
            rowHouseNext[housePoolN] = rowHouseHead[hh.y];
            rowHouseHead[hh.y] = housePoolN;
            housePoolN++;
        }
        if (v.x >= vr.x0 - 1 && v.x <= vr.x1 + 1 && v.y >= vr.y0 - 4 && v.y <= vr.y1 + 1) {
            if (campPoolN >= rowCampNext.length) {
                var grown2 = new Int32Array(rowCampNext.length * 2);
                grown2.set(rowCampNext);
                rowCampNext = grown2;
            }
            var citem;
            if (campPoolN < campPool.length)
                citem = campPool[campPoolN];
            else {
                citem = { x: 0, y: 0 };
                campPool.push(citem);
            }
            citem.x = v.x;
            citem.y = v.y;
            rowCampNext[campPoolN] = rowCampHead[v.y];
            rowCampHead[v.y] = campPoolN;
            campPoolN++;
        }
    }
}
/* Getaran pohon oleh ledakan terdekat (0 = tidak bergetar). */
function treeShakeAt(x, y, nowMs) {
    if (REDUCED_MOTION || boomScrN === 0)
        return 0;
    for (var b = 0; b < boomScrN; b++) {
        var rr = boomScrR[b] + 2.5;
        if (dist2(x, y, boomScrX[b], boomScrY[b]) <= rr * rr) {
            return Math.round(Math.sin(nowMs / 23 + x * 1.3 + y * 0.7) * 2 * (1 - boomScrK[b]));
        }
    }
    return 0;
}
/* Gambar pohon dinamis satu tile: dasar diam, kanopi bergoyang. */
function drawTreeDynamic(g, x, y, vIdx, nowMs) {
    var m = TREE_META[vIdx];
    var baseCx = x * CELL + 4 + objClsDx, baseY = y * CELL + CELL;
    var shake = treeShakeAt(x, y, nowMs);
    var fr = TREE_FULL[vIdx * 2 + (objClsMirror ? 1 : 0)];
    // transparan 50% bila kanopi menutupi kursor / titik inspeksi
    var fade = false;
    var canH = m.h - m.baseH;
    var left = baseCx - m.w / 2, top = baseY - m.h;
    if ((hoverWX >= left && hoverWX <= left + m.w && hoverWY >= top && hoverWY <= top + canH) ||
        (inspectPtX >= left && inspectPtX <= left + m.w && inspectPtY >= top && inspectPtY <= top + canH))
        fade = true;
    var prevAlpha = g.globalAlpha;
    if (fade)
        g.globalAlpha = prevAlpha * 0.5;
    if (m.baseH >= m.h) { // semak: satu irisan, ikut bergoyang halus
        var swB = REDUCED_MOTION ? 0 : SWAY4[Math.floor(windMs / 300 + x * 0.35 + y * 0.2) & 3];
        drawObjRect(g, fr, baseCx - m.w / 2 + shake + swB, baseY - m.h);
        objDynSprites++;
    }
    else {
        drawObjSlice(g, fr, canH, m.baseH, baseCx - m.w / 2 + shake, baseY - m.baseH);
        var sw = REDUCED_MOTION ? 0 : SWAY4[Math.floor(windMs / 260 + x * 0.35 + y * 0.2) & 3];
        drawObjSlice(g, fr, 0, canH, baseCx - m.w / 2 + shake + sw, baseY - m.h);
        objDynSprites += 2;
    }
    if (fade)
        g.globalAlpha = prevAlpha;
    // daun rontok sesekali saat pohon bergetar kena ledakan (diskala kualitas, Tahap 6)
    if (shake !== 0 && Math.random() < 0.25 * qParticleScale()) {
        spawnAmb(0, baseCx + (Math.random() * 10 - 5), baseY - m.h + 4);
    }
    if (objForestN < 64 && ((x * 7 + y * 13) & 7) === 0) {
        objForestX[objForestN] = x;
        objForestY[objForestN] = y;
        objForestN++;
    }
}
function drawRockDynamic(g, x, y) {
    var m = ROCK_META[objRockV], fr = ROCK_FULL[objRockV * 2 + (objRockMirror ? 1 : 0)];
    drawObjRect(g, fr, x * CELL + 4 + objRockDx - m.w / 2, y * CELL + CELL - m.h);
    objDynSprites++;
}
function drawHouseDynamic(g, item, nowMs) {
    var v = item.v;
    var fr = HOUSE_FULL[houseSpIdx(v.sp) * 3 + houseVariantAt(item.x, item.y)];
    drawObjRect(g, fr, item.x * CELL + 4 - HOUSE_W / 2, item.y * CELL + CELL - HOUSE_H);
    objDynSprites++;
    if (item.flag) { // bendera warna desa berkibar (2 frame dari jam angin)
        var px = item.x * CELL + 4 + 5, py = item.y * CELL + CELL - HOUSE_H - 5;
        g.fillStyle = '#4a3426';
        g.fillRect(px, py, 1, 6);
        var wave = REDUCED_MOTION ? 0 : (Math.floor(windMs / 240 + item.x * 0.4) & 1);
        g.fillStyle = v.color;
        g.fillRect(px + 1, py, 4 - wave, 3);
        if (wave)
            g.fillRect(px + 1, py + 1, 4, 1);
        g.fillStyle = 'rgba(0,0,0,.22)';
        g.fillRect(px + 1, py + 2, 4 - wave, 1);
    }
}
/* Satu baris objek dinamis: pohon & batu per tile, lalu rumah &
   api unggun dari bucket baris ini. Makhluk baris ini digambar
   renderer SETELAH fungsi ini (urut baris = y-sort). */
function drawRowObjects(g, row, x0, x1, nowMs) {
    for (var x = x0; x <= x1; x++) {
        var t = tiles[idx(x, row)];
        if (t === FOREST) {
            classifyForest(x, row);
            if (objClsV >= 0 && objDynSprites < 800)
                drawTreeDynamic(g, x, row, objClsV, nowMs);
        }
        else if (t === MOUNT || t === GRASS || t === SAND) {
            classifyRock(x, row);
            if (objRockV >= 0 && objDynSprites < 800)
                drawRockDynamic(g, x, row);
            // rumput bergoyang: rumpun dinamis dari atlas Tahap 2 (pita hash berbeda dari dekorasi ter-bake)
            if (t === GRASS && dirtLayer[idx(x, row)] === 0 && objDynSprites < 780) {
                var hg = hash2(x * 41 + 7, row * 43 + 3);
                if (hg > 0.05 && hg < 0.13) {
                    var swG = (REDUCED_MOTION || qLevelNow <= 1) ? 0 : SWAY4[Math.floor(windMs / 300 + x * 0.35 + row * 0.2) & 3]; // TAHAP 6: Sedang/Rendah → rumput diam
                    drawSprite(g, 'tuft' + ((hg * 997) | 0) % 6, x * CELL + swG, row * CELL);
                    objDynSprites++;
                }
            }
        }
    }
    for (var ci = rowCampHead[row]; ci !== -1; ci = rowCampNext[ci]) {
        var camp = campPool[ci];
        var frF = FLAME_FULL[Math.floor(windMs / 180) & 1];
        drawObjRect(g, frF, camp.x * CELL, camp.y * CELL);
        objDynSprites++;
        if (!REDUCED_MOTION && Math.random() < 0.05)
            spawnAmb(1, camp.x * CELL + 4, camp.y * CELL); // asap unggun
    }
    for (var hi2 = rowHouseHead[row]; hi2 !== -1; hi2 = rowHouseNext[hi2]) {
        drawHouseDynamic(g, housePool[hi2], nowMs);
    }
}
const AMB_MAX = 160;
const ambPool = [];
for (var ambI = 0; ambI < AMB_MAX; ambI++)
    ambPool.push({ active: false, kind: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, max: 1, seed: 0 });
let ambActiveCount = 0;
let ambSmokeNext = 0, ambLeafNext = 0, ambLastDraw = 0;
function spawnAmb(kind, wx, wy) {
    for (var i = 0; i < AMB_MAX; i++) {
        var p = ambPool[i];
        if (p.active)
            continue;
        p.active = true;
        p.kind = kind;
        p.x = wx;
        p.y = wy;
        p.t = 0;
        p.seed = Math.random() * 10;
        if (kind === 0) {
            p.max = 1.6 + Math.random() * 1.2;
            p.vx = 2 + Math.random() * 3;
            p.vy = 3.5 + Math.random() * 2;
        }
        else {
            p.max = 2.2 + Math.random() * 1.4;
            p.vx = 1 + Math.random() * 1.5;
            p.vy = -4.5 - Math.random() * 2;
        }
        ambActiveCount++;
        return;
    }
}
/* Dipanggil renderer di akhir layer dinamis: spawn berkala dari
   cerobong rumah terlihat & pohon terlihat, lalu gambar semua. */
function drawAmbientFx(g, nowMs) {
    var dt = ambLastDraw ? Math.min(0.1, (nowMs - ambLastDraw) / 1000) : 0.016;
    ambLastDraw = nowMs;
    var baseA = g.globalAlpha;
    /* TAHAP 6: skala partikel kualitas — Sedang 50% (interval ×2),
       Rendah 0 (spawn suasana mati; partikel lama tetap memudar). */
    var pScale = qParticleScale();
    if (pScale > 0 && nowMs >= ambSmokeNext) {
        ambSmokeNext = nowMs + ((REDUCED_MOTION ? 1400 : 380) + Math.random() * 320) / pScale;
        if (housePoolN > 0) {
            var it = housePool[(Math.random() * housePoolN) | 0];
            var chim = HOUSE_CHIMNEY[houseSpIdx(it.v.sp) * 3 + houseVariantAt(it.x, it.y)];
            spawnAmb(1, it.x * CELL + 4 + chim.dx, it.y * CELL + CELL + chim.dy);
        }
    }
    if (pScale > 0 && nowMs >= ambLeafNext) {
        ambLeafNext = nowMs + ((REDUCED_MOTION ? 2600 : 700) + Math.random() * 600) / pScale;
        if (objForestN > 0) {
            var fi2 = (Math.random() * objForestN) | 0;
            spawnAmb(0, objForestX[fi2] * CELL + 4, objForestY[fi2] * CELL + 2);
        }
    }
    for (var i = 0; i < AMB_MAX; i++) {
        var p = ambPool[i];
        if (!p.active)
            continue;
        p.t += dt;
        if (p.t >= p.max) {
            p.active = false;
            ambActiveCount--;
            continue;
        }
        var k = p.t / p.max;
        if (p.kind === 0) { // daun: jatuh bergoyang mengikuti angin
            p.x += (p.vx + Math.sin(p.t * 5 + p.seed) * 2.4) * dt;
            p.y += p.vy * dt;
            g.globalAlpha = baseA * (k < 0.75 ? 0.9 : 0.9 * (1 - (k - 0.75) / 0.25));
            g.fillStyle = p.seed > 5 ? PAL_LEAF[2] : PAL_LEAF_ORANGE[2];
            g.fillRect(Math.round(p.x), Math.round(p.y), 2, 1);
        }
        else { // asap: naik, membesar, memudar
            p.x += (p.vx + Math.sin(p.t * 2 + p.seed) * 0.8) * dt;
            p.y += p.vy * dt;
            var r = 1.2 + k * 2.6;
            g.globalAlpha = baseA * 0.34 * (1 - k);
            g.fillStyle = '#cfd4d9';
            g.beginPath();
            g.arc(p.x, p.y, r, 0, Math.PI * 2);
            g.fill();
        }
    }
    g.globalAlpha = baseA;
}
