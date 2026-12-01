"use strict";
// ============================================================
//  WorldBox Mini — modul: src/render/creatures.ts
//  VISUAL ZOOM TAHAP 5 — animasi makhluk.
//  Sprite makhluk ±8×10 px per spesies (Manusia, Elf, Orc, Dwarf,
//  Domba, Serigala) digambar LEWAT KODE (pelukis prosedural dengan
//  palet per spesies) lalu di-bake SEKALI saat start ke atlas
//  offscreen `creAtlas` — tanpa file gambar eksternal, jadi file://
//  tetap jalan dan "Simpan Gambar" (toDataURL) tidak kena taint.
//  Tiap sprite punya 4 varian atlas: normal, cermin horizontal,
//  siluet putih, siluet putih cermin (untuk kedip saat kena serang).
//  Frame per makhluk: jalan 4, diam bernapas 2, serang 3, makan 2.
//  Anak (umur < 3, aturan visual yang sama seperti sebelumnya)
//  memakai sprite sendiri yang lebih kecil & berkepala besar.
//  Animasi MURNI menampilkan status simulasi yang sudah ada —
//  tidak ada aturan simulasi yang diubah di sini: jalan (posisi
//  benar-benar berpindah), serang (preyRef + atkCd), makan (kondisi
//  merumput simulasi / lonjakan kenyang setelah membunuh), lapar
//  (hunger < 30), bertarung & sakit (gelembung ikon, maks 15),
//  berenang (tile air), mati (hantu memudar — entitas yang hilang
//  dari array digambar memudar sebentar, visual saja).
//  Jam animasi = jam SIMULASI (dari yearFloat): saat game dijeda
//  makhluk diam membeku, sesuai aturan. Math.random hanya untuk
//  partikel debu langkah (lewat pool fx di firefx.ts).
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
/* ---------------- Atlas makhluk ---------------- */
const CRE_CELL = 14; // slot atlas 14×14, sprite berjangkar bawah-tengah
const CRE_COLS = 48;
const creAtlas = document.createElement('canvas');
const creTemp = document.createElement('canvas');
const creTempW = document.createElement('canvas');
let creSlotNext = 0;
/* Urutan frame dalam satu set sprite: jalan 0-3, diam 4-5,
   serang 6-8, makan 9-10. */
const CRE_NFRAMES = 11;
function creSlotXY(slot) {
    return [(slot % CRE_COLS) * CRE_CELL, Math.floor(slot / CRE_COLS) * CRE_CELL];
}
/* Bake satu sprite dari pelukis → 4 slot (normal, cermin, putih,
   putih cermin). Mengembalikan nomor slot dasar (kelipatan 4). */
function creBake(painter) {
    creTemp.width = CRE_CELL;
    creTemp.height = CRE_CELL;
    var g = creTemp.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, CRE_CELL, CRE_CELL);
    painter(g);
    // versi siluet putih dari sprite yang sama
    creTempW.width = CRE_CELL;
    creTempW.height = CRE_CELL;
    var gw = creTempW.getContext('2d');
    gw.imageSmoothingEnabled = false;
    gw.clearRect(0, 0, CRE_CELL, CRE_CELL);
    gw.drawImage(creTemp, 0, 0);
    gw.globalCompositeOperation = 'source-in';
    gw.fillStyle = '#ffffff';
    gw.fillRect(0, 0, CRE_CELL, CRE_CELL);
    gw.globalCompositeOperation = 'source-over';
    var base = creSlotNext;
    creSlotNext += 4;
    var needH = Math.ceil(creSlotNext / CRE_COLS) * CRE_CELL;
    if (creAtlas.height < needH) { /* atlas tumbuh sekali saat bake awal */
        var keep = document.createElement('canvas');
        keep.width = creAtlas.width;
        keep.height = creAtlas.height;
        if (creAtlas.width > 0 && creAtlas.height > 0)
            keep.getContext('2d').drawImage(creAtlas, 0, 0);
        creAtlas.width = CRE_COLS * CRE_CELL;
        creAtlas.height = needH;
        var ga = creAtlas.getContext('2d');
        ga.imageSmoothingEnabled = false;
        if (keep.height > 0)
            ga.drawImage(keep, 0, 0);
    }
    var ag = creAtlas.getContext('2d');
    ag.imageSmoothingEnabled = false;
    var p = creSlotXY(base);
    ag.drawImage(creTemp, p[0], p[1]);
    ag.save();
    ag.translate(p[0] + CRE_CELL * 2, p[1]);
    ag.scale(-1, 1);
    ag.drawImage(creTemp, 0, 0);
    ag.restore();
    var pw = creSlotXY(base + 2);
    ag.drawImage(creTempW, pw[0], pw[1]);
    ag.save();
    ag.translate(pw[0] + CRE_CELL * 2, pw[1]);
    ag.scale(-1, 1);
    ag.drawImage(creTempW, 0, 0);
    ag.restore();
    return base;
}
function creDraw(g, baseSlot, variant, dx, dy) {
    var slot = baseSlot + variant;
    var sx = (slot % CRE_COLS) * CRE_CELL, sy = Math.floor(slot / CRE_COLS) * CRE_CELL;
    g.drawImage(creAtlas, sx, sy, CRE_CELL, CRE_CELL, Math.round(dx), Math.round(dy), CRE_CELL, CRE_CELL);
}
function creDrawSlice(g, baseSlot, variant, dx, dy, rows) {
    var slot = baseSlot + variant;
    var sx = (slot % CRE_COLS) * CRE_CELL, sy = Math.floor(slot / CRE_COLS) * CRE_CELL;
    g.drawImage(creAtlas, sx, sy, CRE_CELL, rows, Math.round(dx), Math.round(dy), CRE_CELL, rows);
}
const HUM_PALS = [
    { skin: '#f2c894', skinD: '#d9a566', cloth: '#3b6fe0', clothD: '#2c56ad', clothL: '#5b87e8', hair: '#6b4a2a', pants: '#3a3f4a', boot: '#2e2620' }, // manusia
    { skin: '#ffe3b3', skinD: '#ecc088', cloth: '#37b06a', clothD: '#27824d', clothL: '#57c584', hair: '#e8d189', pants: '#4a5a3a', boot: '#2e2620' }, // elf
    { skin: '#7fae4c', skinD: '#639638', cloth: '#c8402e', clothD: '#9c2f21', clothL: '#dd5f4a', hair: '#2e2a26', pants: '#4a3426', boot: '#241a12' }, // orc
    { skin: '#e8b07e', skinD: '#cf9257', cloth: '#e07f2e', clothD: '#b25f1d', clothL: '#f09a4d', hair: '#b45f22', pants: '#4f525b', boot: '#2e2620' }, // dwarf
    { skin: '#f7f7f7', skinD: '#c9c9ba', cloth: '#eceade', clothD: '#c9c9ba', clothL: '#ffffff', hair: '#3a3a3a', pants: '#4a4a44', boot: '#3a3a3a' }, // 4 domba — TIDAK dipakai (pelukis sendiri), jaga indeks SP_IDX
    { skin: '#9aa1ab', skinD: '#5d656f', cloth: '#79828d', clothD: '#5d656f', clothL: '#98a2ad', hair: '#2e2a26', pants: '#5d656f', boot: '#2e2a26' }, // 5 serigala — TIDAK dipakai (pelukis sendiri), jaga indeks SP_IDX
    { skin: '#f2c894', skinD: '#d9a566', cloth: '#7a9a3a', clothD: '#5d7a24', clothL: '#9cbd4f', hair: '#8a5a24', pants: '#6b4c33', boot: '#d9a566' }, // halfling (FASE 9): bertelanjang kaki
    { skin: '#8fbf5a', skinD: '#6f9c3e', cloth: '#6b4c33', clothD: '#4a3426', clothL: '#8a6a47', hair: '#2e2a26', pants: '#4a4038', boot: '#241a12' }, // goblin: kulit hijau
    { skin: '#6a5a7d', skinD: '#4c3f5e', cloth: '#372e4a', clothD: '#241f31', clothL: '#4c4066', hair: '#e8e6f0', pants: '#2a2438', boot: '#1a1626' }, // elf kelam: kulit gelap, rambut perak
    { skin: '#a98a68', skinD: '#86664a', cloth: '#795548', clothD: '#5d4037', clothL: '#a1887f', hair: '#6d4c41', pants: '#5d4a38', boot: '#3e2f23' }, // lupin: bulu cokelat
    { skin: '#c65b4e', skinD: '#9c4034', cloth: '#7a2e22', clothD: '#5c1f16', clothL: '#dd7a5f', hair: '#8a2f24', pants: '#4a3426', boot: '#2e1a12' } // drakon: sisik merah
];
const SP_IDX = { manusia: 0, elf: 1, orc: 2, dwarf: 3, domba: 4, serigala: 5, halfling: 6, goblin: 7, elfkelam: 8, lupin: 9, drakon: 10 };
function crePx(g, x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
}
/* Pelukis humanoid — sel 14×14, kaki di baris 13, menghadap KANAN.
   state: 0 jalan (frame 0-3), 1 diam (0-1), 2 serang (0-2), 3 makan (0-1). */
function paintHumanoid(g, sp, baby, state, frame) {
    var P = HUM_PALS[sp];
    if (baby) {
        // anak: kepala besar 6×5, badan mungil — proporsi sendiri
        var hy = 5 + (state === 3 && frame === 0 ? 1 : 0); // makan: kepala menunduk
        crePx(g, 4, hy, 6, 5, P.skin);
        crePx(g, 9, hy + 1, 1, 4, P.skinD);
        crePx(g, 4, hy, 6, 1, P.hair);
        crePx(g, 4, hy + 1, 1, 1, P.hair);
        if (sp === 3)
            crePx(g, 4, hy + 4, 6, 1, P.hair); // janggut dwarf cilik
        if (sp === 2) {
            crePx(g, 4, hy + 4, 1, 1, '#fff');
            crePx(g, 9, hy + 4, 1, 1, '#fff');
        } // taring orc
        if (sp === 7) {
            crePx(g, 3, hy + 2, 1, 1, P.skin);
            crePx(g, 10, hy + 2, 1, 1, P.skin);
        } // telinga goblin cilik
        if (sp === 9) {
            crePx(g, 5, hy - 1, 1, 1, P.skinD);
            crePx(g, 8, hy - 1, 1, 1, P.skinD);
        } // telinga lupin cilik
        if (sp === 10) {
            crePx(g, 4, hy - 1, 1, 1, '#ffd94d');
            crePx(g, 9, hy - 1, 1, 1, '#ffd94d');
        } // tanduk drakon cilik
        crePx(g, 5, hy + 2, 1, 1, '#20242a');
        crePx(g, 8, hy + 2, 1, 1, sp === 2 ? '#e0483e' : '#20242a');
        crePx(g, 5, 10, 4, 2, P.cloth);
        crePx(g, 5, 10, 1, 2, P.clothL);
        crePx(g, 8, 10, 1, 2, P.clothD);
        crePx(g, 4, 10, 1, 2, P.skin);
        crePx(g, 9, 10, 1, 2, P.skin);
        var bl = state === 0 ? (frame === 0 ? -1 : frame === 2 ? 1 : 0) : 0;
        crePx(g, 5 + bl, 12, 1, 1, P.pants);
        crePx(g, 8 - bl, 12, 1, 1, P.pants);
        crePx(g, 5 + bl, 13, 1, 1, P.boot);
        crePx(g, 8 - bl, 13, 1, 1, P.boot);
        return;
    }
    var dwarf = sp === 3, orc = sp === 2, elf = sp === 1;
    // FASE 9: siluet ras baru — halfling pendek, goblin kurus, elf kelam
    // tinggi, lupin berbulu berekor, drakon bertanduk bersisik. Geometri
    // 4 ras lama tidak berubah (torsoX 4, torsoW 6, legY 10, pantsH 3).
    var halfling = sp === 6, goblin = sp === 7, darkelf = sp === 8, lupin = sp === 9, drakon = sp === 10;
    var headTop = dwarf ? 2 : halfling ? 3 : darkelf ? 0 : 1;
    var headW = orc ? 8 : drakon ? 7 : 6, headX = orc || drakon ? 3 : 4;
    var torsoX = goblin ? 5 : 4, torsoW = goblin ? 4 : 6;
    var armLX = torsoX - 1, armRX = torsoX + torsoW;
    var crouch = (state === 1 && frame === 1) ? 1 : 0; // napas: kepala turun 1 px
    var headDown = (state === 3 && frame === 0) ? 1 : 0; // makan: menunduk
    var hy2 = headTop + crouch + headDown;
    var lean = (state === 2 && frame === 1) ? 1 : 0; // serang: condong ke depan saat memukul
    var hx = headX + lean;
    // ---- kaki (di belakang badan) ----
    var legY = halfling || darkelf ? 11 : 10, bootY = 12;
    var pantsH = halfling || darkelf ? 2 : 3;
    if (state === 0) {
        if (frame === 0) { // langkah: kiri maju, kanan tertinggal terangkat
            crePx(g, 4, legY, 2, pantsH, P.pants);
            crePx(g, 3, 13, 2, 1, P.boot);
            crePx(g, 8, legY, 2, pantsH - 1, P.pants);
            crePx(g, 9, bootY, 2, 1, P.boot);
        }
        else if (frame === 2) {
            crePx(g, 8, legY, 2, pantsH, P.pants);
            crePx(g, 9, 13, 2, 1, P.boot);
            crePx(g, 4, legY, 2, pantsH - 1, P.pants);
            crePx(g, 3, bootY, 2, 1, P.boot);
        }
        else { // frame 1 & 3: posisi lewat, kaki rapat
            crePx(g, 4, legY, 2, pantsH, P.pants);
            crePx(g, 4, 13, 2, 1, P.boot);
            crePx(g, 8, legY, 2, pantsH, P.pants);
            crePx(g, 8, 13, 2, 1, P.boot);
        }
    }
    else {
        crePx(g, 4, legY, 2, pantsH, P.pants);
        crePx(g, 4, 13, 2, 1, P.boot);
        crePx(g, 8, legY, 2, pantsH, P.pants);
        crePx(g, 8, 13, 2, 1, P.boot);
    }
    // ---- ekor & sayap (di belakang badan, sebelum torso) ----
    if (lupin) { // ekor berbulu bergoyang saat diam
        var wag = (state === 1 && frame === 1) ? -1 : 0;
        crePx(g, 2, 9 + wag, 2, 1, P.skinD);
        crePx(g, 1, 8 + wag, 1, 1, P.skinD);
    }
    var torsoY = dwarf ? 7 : halfling ? 8 : darkelf ? 5 : 6, torsoBot = halfling || darkelf ? 10 : 9;
    if (drakon) { // ekor bersisik tebal + sayap kecil di punggung
        crePx(g, 1, torsoBot, 3, 1, P.skinD);
        crePx(g, 0, torsoBot + 1, 2, 1, P.skinD);
        crePx(g, 2, torsoY, 2, 3, P.clothD);
        crePx(g, 1, torsoY + 1, 1, 2, P.clothD);
    }
    // ---- badan ----
    crePx(g, torsoX + lean, torsoY, torsoW, torsoBot - torsoY + 1, P.cloth);
    crePx(g, torsoX + lean, torsoY, 2, torsoBot - torsoY + 1, P.clothL); // terang kiri atas
    crePx(g, torsoX + torsoW - 1 + lean, torsoY, 1, torsoBot - torsoY + 1, P.clothD); // gelap kanan
    crePx(g, torsoX + lean, torsoBot, torsoW, 1, 'rgba(20,16,12,.35)'); // ikat pinggang / outline bawah
    if (drakon) {
        crePx(g, torsoX + 2 + lean, torsoY + 1, 1, 1, P.skinD);
        crePx(g, torsoX + 4 + lean, torsoY + 2, 1, 1, P.skinD);
    } // bintik sisik
    // ---- lengan kiri (belakang) ----
    crePx(g, armLX, torsoY, 1, 2, P.clothD);
    crePx(g, armLX, torsoY + 2, 1, 2, P.skin);
    // ---- lengan kanan (depan, sisi hadap) ----
    if (state === 2) {
        if (frame === 0) {
            crePx(g, armRX, torsoY - 1, 1, 2, P.cloth);
            crePx(g, armRX + 1, torsoY - 2, 1, 1, P.skin);
        } // ancang-ancang ke atas
        else if (frame === 1) {
            crePx(g, armRX + lean, torsoY + 1, 3, 1, P.cloth);
            crePx(g, armRX + 3, torsoY + 1, 1, 1, P.skin);
        } // pukulan menjulur
        else {
            crePx(g, armRX, torsoY + 2, 2, 1, P.cloth);
            crePx(g, armRX + 2, torsoY + 2, 1, 1, P.skin);
        } // pulih
    }
    else if (state === 3) {
        crePx(g, armRX, torsoY + 1, 1, 2, P.cloth);
        if (frame === 0)
            crePx(g, armRX, torsoY + 3, 1, 1, P.skin);
        else {
            crePx(g, armRX, torsoY, 1, 1, P.skin);
            crePx(g, armRX + 1, torsoY, 1, 1, '#7d9b3a');
        } // tangan ke mulut + makanan
    }
    else {
        var swing = state === 0 ? (frame === 0 ? -1 : frame === 2 ? 1 : 0) : 0;
        crePx(g, armRX, torsoY, 1, 2, P.cloth);
        crePx(g, armRX, torsoY + 2 + swing, 1, 1, P.skin);
    }
    // ---- kepala ----
    crePx(g, hx, hy2, headW, 5, P.skin);
    crePx(g, hx + headW - 1, hy2 + 1, 1, 4, P.skinD); // bayangan kanan kepala
    crePx(g, hx, hy2, headW, 1, P.hair); // rambut atas
    crePx(g, hx, hy2 + 1, 1, headDown ? 2 : 1, P.hair);
    if (elf) { // telinga lancip + jambul daun
        crePx(g, hx - 1, hy2 + 2, 1, 1, P.skin);
        crePx(g, hx + headW, hy2 + 2, 1, 1, P.skin);
        crePx(g, hx - 1, hy2 + 1, 1, 1, P.skin);
        crePx(g, hx + headW, hy2 + 1, 1, 1, P.skin);
        crePx(g, hx + 2, hy2 - 1, 2, 1, PAL_LEAF[2]);
    }
    if (orc) { // alis gelap, mata merah, taring putih dari rahang bawah
        crePx(g, hx, hy2 + 1, headW, 1, P.hair);
        crePx(g, hx + 1, hy2 + 4, 1, 1, '#fff');
        crePx(g, hx + headW - 2, hy2 + 4, 1, 1, '#fff');
    }
    if (dwarf) { // janggut menutupi dagu sampai dada
        crePx(g, hx, hy2 + 3, headW, 2, P.hair);
        crePx(g, hx + 1, hy2 + 5, headW - 2, 1, P.hair);
    }
    if (goblin) { // telinga runcing panjang menjulur ke dua sisi + taring kecil
        crePx(g, hx - 2, hy2 + 2, 2, 1, P.skin);
        crePx(g, hx - 2, hy2 + 1, 1, 1, P.skin);
        crePx(g, hx + headW, hy2 + 2, 2, 1, P.skin);
        crePx(g, hx + headW + 1, hy2 + 1, 1, 1, P.skin);
        crePx(g, hx + 1, hy2 + 4, 1, 1, '#fff');
    }
    if (darkelf) { // telinga lancip seperti elf + rambut perak menjuntai
        crePx(g, hx - 1, hy2 + 2, 1, 1, P.skin);
        crePx(g, hx + headW, hy2 + 2, 1, 1, P.skin);
        crePx(g, hx - 1, hy2 + 1, 1, 1, P.skin);
        crePx(g, hx + headW, hy2 + 1, 1, 1, P.skin);
        crePx(g, hx, hy2 + 5, 1, 2, P.hair);
        crePx(g, hx + headW - 1, hy2 + 5, 1, 2, P.hair);
    }
    if (lupin) { // telinga tegak di atas kepala
        crePx(g, hx + 1, hy2 - 1, 1, 1, P.skinD);
        crePx(g, hx + headW - 2, hy2 - 1, 1, 1, P.skinD);
    }
    if (drakon) { // tanduk emas + jambul sisik
        crePx(g, hx, hy2 - 1, 1, 1, '#ffd94d');
        crePx(g, hx + headW - 1, hy2 - 1, 1, 1, '#ffd94d');
        crePx(g, hx + 3, hy2 - 1, 1, 1, P.skinD);
    }
    if (halfling) { // rambut keriting menebal di sisi kepala
        crePx(g, hx, hy2 + 1, 1, 2, P.hair);
        crePx(g, hx + headW - 1, hy2 + 1, 1, 2, P.hair);
    }
    var eyeY = hy2 + 2 + headDown;
    var eyeCol = orc ? '#e0483e' : drakon ? '#ffcf3f' : '#20242a';
    crePx(g, hx + 1, eyeY, 1, 1, eyeCol);
    crePx(g, hx + headW - 2, eyeY, 1, 1, eyeCol);
    if (lupin)
        crePx(g, hx + headW, eyeY + 1, 1, 1, P.skinD); // moncong lupin
}
/* Pelukis domba — badan wol, kepala gelap di kanan (arah hadap). */
function paintSheep(g, baby, state, frame) {
    var W1 = '#f7f7f2', W2 = '#eceade', W3 = '#c9c9ba', HD = '#3a3a3a', LG = '#4a4a44';
    var by = baby ? 7 : 5, bh = baby ? 4 : 5, bx = baby ? 3 : 2, bw = baby ? 7 : 9;
    var headDown = state === 3; // makan = merumput, kepala ke tanah di kedua frame (naik-turun 1 px)
    var hX = bx + bw, hY = headDown ? by + 3 + (frame === 1 ? -1 : 0) : (state === 2 && frame === 1 ? by + 2 : by + (state === 1 && frame === 1 ? 1 : 0));
    if (state === 2 && frame === 0)
        hX -= 1; // ancang-ancang seruduk
    if (state === 2 && frame === 1)
        hX += 1; // seruduk menjulur
    // kaki: pasangan bergantian terangkat saat jalan
    var liftA = state === 0 && (frame === 0), liftB = state === 0 && (frame === 2);
    var legTop = by + bh, legBot = baby ? 12 : 12;
    var legsX = baby ? [4, 6, 8] : [3, 5, 8, 10];
    for (var i = 0; i < legsX.length; i++) {
        var lift = (i % 2 === 0) ? liftA : liftB;
        crePx(g, legsX[i], legTop, 1, legBot - legTop + (lift ? 0 : 1), LG);
    }
    // badan wol: terang kiri atas, bayangan kebiruan-gelap di bawah
    crePx(g, bx, by, bw, bh, W2);
    crePx(g, bx, by, bw, 2, W1);
    crePx(g, bx, by + bh - 1, bw, 1, W3);
    crePx(g, bx + 1, by - 1, 2, 1, W1);
    crePx(g, bx + 4, by - 1, 2, 1, W1); // gumpalan wol atas
    if (!baby)
        crePx(g, bx + 7, by - 1, 1, 1, W1);
    crePx(g, bx - 1, by + 1, 1, 2, W2); // ekor wol kecil
    // kepala
    crePx(g, hX, hY, 3, 3, HD);
    crePx(g, hX, hY - 1, 1, 1, HD); // telinga
    if (!headDown)
        crePx(g, hX + 2, hY + 1, 1, 1, '#fff'); // mata
}
/* Pelukis serigala — badan abu, moncong di kanan (arah hadap). */
function paintWolf(g, baby, state, frame) {
    var B1 = '#98a2ad', B2 = '#79828d', B3 = '#5d656f', DK = '#2e2a26';
    var by = baby ? 7 : 6, bx = baby ? 2 : 1, bw = baby ? 7 : 9;
    var lunge = (state === 2 && frame === 1) ? 1 : 0;
    var headDown = state === 3;
    var hX = bx + bw + lunge, hY = headDown ? by + 2 + (frame === 1 ? -1 : 0) : by - (baby ? 1 : 2) + (state === 2 && frame === 1 ? 1 : 0);
    // ekor (naik; bergoyang saat diam frame 1)
    crePx(g, bx - 1, by - 1 + (state === 1 && frame === 1 ? -1 : 0), 1, 2, B3);
    // kaki
    var liftA = state === 0 && frame === 0, liftB = state === 0 && frame === 2;
    var legTop = by + 4, legsX = baby ? [3, 5, 7] : [2, 4, 7, 9];
    for (var i = 0; i < legsX.length; i++) {
        var lift = (i % 2 === 0) ? liftA : liftB;
        crePx(g, legsX[i] + lunge, legTop, 1, (baby ? 11 : 12) - legTop + (lift ? 0 : 1), B3);
    }
    // badan
    crePx(g, bx + lunge, by, bw, 4, B2);
    crePx(g, bx + lunge, by, bw, 1, B1);
    crePx(g, bx + lunge, by + 3, bw, 1, B3);
    // kepala + moncong
    crePx(g, hX, hY, 3, 3, B2);
    crePx(g, hX, hY, 3, 1, B1);
    crePx(g, hX, hY - 1, 1, 1, B3); // telinga
    crePx(g, hX + 3, hY + 2, 1, 1, B3); // moncong
    crePx(g, hX + 3, hY + 2, 1, 1, DK);
    if (state === 2 && frame === 1) {
        crePx(g, hX + 2, hY + 3, 1, 1, '#e0483e');
        crePx(g, hX + 3, hY + 3, 1, 1, '#fff');
    } // rahang terbuka
    if (!headDown)
        crePx(g, hX + 2, hY + 1, 1, 1, '#e0483e'); // mata merah
}
/* Ikon gelembung status 9×9 (digambar dari array piksel seperti
   sprite Tahap 2): 0 lapar (roti), 1 bertarung (pedang silang),
   2 sakit (palang hijau). */
const BUB_ICON_DEFS = [
    { pal: { o: '#d9a45b', O: '#b57e35' }, rows: [
            '.........', '..ooooo..', '.ooooooo.', '.oOoooOo.', '.ooooooo.', '..ooooo..', '.........', '.........', '.........'
        ] },
    { pal: { s: '#d8dee6', S: '#9aa5b1', h: '#e9b949' }, rows: [
            's.......s', '.s.....s.', '..s...s..', '...s.s...', '....S....', '...s.s...', '..s...s..', '.h.....h.', 'hh.....hh'
        ] },
    { pal: { g: '#7ed957', G: '#4da33a' }, rows: [
            '.........', '....g....', '....g....', '..ggggg..', '..ggGgg..', '..ggggg..', '....g....', '....g....', '.........'
        ] }
];
const bubIconSlots = [];
function bakeBubbleIcons() {
    for (var i = 0; i < BUB_ICON_DEFS.length; i++) {
        (function (def) {
            var base = creBake(function (g) {
                for (var y = 0; y < def.rows.length; y++)
                    for (var x = 0; x < def.rows[y].length; x++) {
                        var ch = def.rows[y].charAt(x);
                        if (ch === '.')
                            continue;
                        var c = def.pal[ch];
                        if (!c)
                            continue;
                        g.fillStyle = c;
                        g.fillRect(2 + x, 2 + y, 1, 1);
                    }
            });
            bubIconSlots.push(base);
        })(BUB_ICON_DEFS[i]);
    }
}
/* ---------------- Bake semua set sprite ---------------- */
/* CRE_SETS[spIdx][baby?1:0] = slot dasar frame jalan-0; frame lain
   berurutan +0..+10 sesuai urutan bake di bawah. */
const CRE_SETS = [];
function bakeCreatures() {
    creAtlas.width = CRE_COLS * CRE_CELL;
    creAtlas.height = CRE_CELL; // tumbuh sesuai kebutuhan di creBake
    for (var sp = 0; sp < 11; sp++) {
        var row = [];
        for (var bb = 0; bb < 2; bb++) {
            (function (spI, babyI) {
                var baby = babyI === 1;
                var first = -1;
                var order = [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0], [1, 1], [2, 0], [2, 1], [2, 2], [3, 0], [3, 1]];
                for (var k = 0; k < order.length; k++) {
                    (function (st, fr) {
                        var base = creBake(function (g) {
                            if (spI === 4)
                                paintSheep(g, baby, st, fr);
                            else if (spI === 5)
                                paintWolf(g, baby, st, fr);
                            else
                                paintHumanoid(g, spI, baby, st, fr); // 4 ras lama + 5 ras baru FASE 9
                        });
                        if (first < 0)
                            first = base;
                    })(order[k][0], order[k][1]);
                }
                row.push(first);
            })(sp, bb);
        }
        CRE_SETS.push(row);
    }
    bakeBubbleIcons();
}
bakeCreatures();
let creSpriteSets = 22; // 11 spesies × dewasa/anak (panel P) — FASE 9: +5 ras
const creVis = new Map();
function creVisOf(e) {
    var v = creVis.get(e);
    if (!v) {
        v = { lastX: e.x, lastY: e.y, lastHp: e.hp, lastHunger: e.hunger, face: 1, walkPhase: 0, walkHoldMs: 0, flashT0: -9999, eatUntilMs: 0 };
        creVis.set(e, v);
    }
    return v;
}
/* Jam animasi SIMULASI (ms): maju hanya saat simulasi maju —
   dijeda = beku. Diakumulasi dari selisih yearFloat. */
let creAnimMs = 0;
let creLastYearF = -1;
let creDrawn = 0; // sprite makhluk digambar frame ini (panel P)
/* Set entitas terlihat antar frame untuk deteksi kematian (hantu). */
const creSeenPrev = new Set();
const creSeenCur = new Set();
const GHOST_MAX = 24, GHOST_MS = 1400;
const ghostPool = [];
for (var ghi = 0; ghi < GHOST_MAX; ghi++)
    ghostPool.push({ active: false, spIdx: 0, baby: false, face: 1, x: 0, y: 0, t0: 0 });
let ghostActive = 0;
function spawnGhost(e, nowMs) {
    for (var i = 0; i < GHOST_MAX; i++) {
        var gh = ghostPool[i];
        if (gh.active)
            continue;
        var v = creVis.get(e);
        gh.active = true;
        gh.spIdx = SP_IDX[e.sp];
        gh.baby = e.age < 3;
        gh.face = v ? v.face : 1;
        gh.x = e.x;
        gh.y = e.y;
        gh.t0 = nowMs;
        ghostActive++;
        return;
    }
}
/* Dipanggil renderer sekali per frame jalur dinamis (LOD 2):
   majukan jam animasi, deteksi entitas yang hilang (= mati) untuk
   hantu, bersihkan state visual basi. Reset total bila waktu
   berjalan mundur (dunia baru / muat simpanan). */
function creGhostUpdate(vr, nowMs) {
    creDrawn = 0;
    if (creLastYearF >= 0 && yearFloat < creLastYearF - 0.001) {
        creVis.clear();
        creSeenPrev.clear();
        for (var gi = 0; gi < GHOST_MAX; gi++)
            ghostPool[gi].active = false;
        ghostActive = 0;
        creAnimMs = 0;
    }
    else if (creLastYearF >= 0) {
        var dSim = (yearFloat - creLastYearF) * YEAR_SEC * 1000;
        if (dSim > 0 && dSim < 5000)
            creAnimMs += dSim;
    }
    creLastYearF = yearFloat;
    creSeenCur.clear();
    for (var i = 0; i < entities.length; i++)
        creSeenCur.add(entities[i]);
    var deaths = 0;
    creSeenPrev.forEach(function (e) {
        if (creSeenCur.has(e))
            return;
        deaths++;
        if (deaths <= GHOST_MAX && e.x >= vr.x0 - 3 && e.x <= vr.x1 + 3 && e.y >= vr.y0 - 3 && e.y <= vr.y1 + 3)
            spawnGhost(e, nowMs);
    });
    if (deaths > GHOST_MAX) { // kejadian massal (dunia baru / musnahkan semua): jangan banjiri hantu
        for (var gj = 0; gj < GHOST_MAX; gj++)
            ghostPool[gj].active = false;
        ghostActive = 0;
    }
    creSeenPrev.clear();
    creSeenCur.forEach(function (e) { creSeenPrev.add(e); });
    // hantu di luar layar tetap kedaluwarsa di sini (tidak menunggu digambar)
    for (var gk = 0; gk < GHOST_MAX; gk++) {
        if (ghostPool[gk].active && nowMs - ghostPool[gk].t0 >= GHOST_MS) {
            ghostPool[gk].active = false;
            ghostActive--;
        }
    }
    if (creVis.size > entities.length + 128) {
        creVis.forEach(function (_v, e) { if (!creSeenCur.has(e))
            creVis.delete(e); });
    }
}
/* Gambar hantu yang barisnya = row (dipanggil di sela y-sort). */
function drawGhostsInRow(g, row, nowMs) {
    for (var i = 0; i < GHOST_MAX; i++) {
        var gh = ghostPool[i];
        if (!gh.active)
            continue;
        var age = nowMs - gh.t0;
        if (age >= GHOST_MS) {
            gh.active = false;
            ghostActive--;
            continue;
        }
        if (Math.floor(gh.y) !== row)
            continue;
        var k = age / GHOST_MS;
        var px = gh.x * CELL + 4, feetY = Math.round(gh.y * CELL + 4 + 5 + k * 2);
        var base = CRE_SETS[gh.spIdx][gh.baby ? 1 : 0] + 16; // frame diam-0 (indeks frame 4 × 4 slot)
        var prevA = g.globalAlpha;
        g.globalAlpha = prevA * (1 - k) * 0.6;
        creDraw(g, base, gh.face < 0 ? 1 : 0, px - CRE_CELL / 2, feetY - (CRE_CELL - 1));
        g.globalAlpha = prevA;
        creDrawn++;
    }
}
/* ---------------- Gelembung status (maks 15, lengket) ---------------- */
const BUB_MAX = 15;
const bubSlots = [];
for (var bsi = 0; bsi < BUB_MAX; bsi++)
    bubSlots.push({ e: null, kind: 0 });
let bubActive = 0;
const creBubCandE = [];
const creBubCandK = [];
for (var bci = 0; bci < 96; bci++) {
    creBubCandE.push(null);
    creBubCandK.push(0);
}
let creBubCandN = 0;
/* Kebutuhan gelembung entitas: 0 tidak ada, 1 lapar, 2 bertarung,
   3 sakit/wabah. Prioritas sakit > bertarung > lapar. */
function creBubbleKind(e) {
    if (e.poison > 0 || (e.sickId > 0 && e.sickPhase === 2))
        return 3;
    var t = e.preyRef;
    if (t && !t.dead && dist2(e.x, e.y, t.x, t.y) < 6.5)
        return 2;
    if (e.hunger < 30)
        return 1;
    return 0;
}
function creNoteBubble(e, kind) {
    if (creBubCandN >= 96)
        return;
    creBubCandE[creBubCandN] = e;
    creBubCandK[creBubCandN] = kind;
    creBubCandN++;
}
/* Dipanggil renderer SETELAH semua baris makhluk: selesaikan slot
   lengket lalu gambar gelembung di atas kepala pemiliknya. */
function drawBubbles(g, nowMs) {
    var i, s;
    for (i = 0; i < BUB_MAX; i++) {
        s = bubSlots[i];
        if (!s.e)
            continue;
        var k = s.e.dead ? 0 : creBubbleKind(s.e);
        if (k === 0) {
            s.e = null;
            s.kind = 0;
            bubActive--;
        }
        else
            s.kind = k;
    }
    for (i = 0; i < creBubCandN; i++) {
        var e = creBubCandE[i];
        var held = false;
        for (var j = 0; j < BUB_MAX; j++)
            if (bubSlots[j].e === e) {
                held = true;
                break;
            }
        if (held)
            continue;
        for (var j2 = 0; j2 < BUB_MAX; j2++) {
            if (!bubSlots[j2].e) {
                bubSlots[j2].e = e;
                bubSlots[j2].kind = creBubCandK[i];
                bubActive++;
                break;
            }
        }
    }
    creBubCandN = 0;
    for (i = 0; i < BUB_MAX; i++) {
        s = bubSlots[i];
        if (!s.e)
            continue;
        var ee = s.e;
        var px = ee.x * CELL + 4;
        var topY = Math.round(ee.y * CELL + 4 + 5) - (CRE_CELL - 1);
        var bob = Math.round(Math.sin(creAnimMs / 300 + i * 1.7) * 0.8);
        var bw = 13, bh = 12, bx = Math.round(px - bw / 2), by = topY - bh - 3 + bob;
        g.fillStyle = 'rgba(255,255,255,.94)';
        roundRect(g, bx, by, bw, bh, 4);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.94)';
        g.beginPath();
        g.moveTo(Math.round(px) - 2, by + bh - 1);
        g.lineTo(Math.round(px) + 2, by + bh - 1);
        g.lineTo(Math.round(px), by + bh + 2);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(30,35,30,.35)';
        g.lineWidth = 0.7;
        roundRect(g, bx, by, bw, bh, 4);
        g.stroke();
        creDraw(g, bubIconSlots[s.kind - 1], 0, bx + (bw - CRE_CELL) / 2, by + (bh - CRE_CELL) / 2);
    }
}
/* FASE 10: glyph penanda role 5×5 per kelas (digambar piksel seperti
   ikon gelembung status — konsisten di semua perangkat, tanpa emoji). */
const ROLE_GLYPHS = {
    penguasa: ['X.X.X', 'XXXXX', 'XXXXX', '.XXX.', '.....'],
    militer: ['..X..', '..X..', '..X..', '.XXX.', '..X..'],
    gaib: ['..X..', '.XXX.', 'XXXXX', '.XXX.', '..X..'],
    religi: ['..X..', '..X..', '.XXX.', '..X..', '..X..'],
    bayangan: ['X....', '.X...', '..X..', '...X.', '...XX'],
    legenda: ['.X.X.', '..X..', 'XXXXX', '..X..', '.X.X.'],
    budaya: ['...XX', '...X.', '...X.', '.XX..', 'XX...']
};
/* ---------------- Gambar satu makhluk animasi (LOD 2) ----------------
   Menggantikan gambar blok lama di jalur y-sort: memilih sprite &
   frame dari status simulasi saat ini juga. */
function drawCreatureAnim(g, e, nowMs) {
    var cfg = SPECIES[e.sp];
    var v = creVisOf(e);
    var spIdx = SP_IDX[e.sp];
    var baby = e.age < 3;
    // gerak sejak frame lalu → fase langkah & arah hadap
    var mdx = e.x - v.lastX, mdy = e.y - v.lastY;
    var moved = Math.sqrt(mdx * mdx + mdy * mdy);
    v.lastX = e.x;
    v.lastY = e.y;
    if (moved > 0.0008) {
        v.walkPhase += moved * 3.4;
        v.walkHoldMs = nowMs;
        if (mdx > 0.01)
            v.face = 1;
        else if (mdx < -0.01)
            v.face = -1;
    }
    var target = e.preyRef;
    var fighting = false;
    if (target && !target.dead) {
        var td2 = dist2(e.x, e.y, target.x, target.y);
        if (td2 < 6.5) {
            fighting = true;
            if (target.x > e.x + 0.05)
                v.face = 1;
            else if (target.x < e.x - 0.05)
                v.face = -1;
        }
    }
    // kedip putih saat HP turun tajam (kena serang / terbakar)
    if (v.lastHp - e.hp >= 1.5)
        v.flashT0 = nowMs;
    v.lastHp = e.hp;
    // pemakan daging baru membunuh: kenyang melonjak → animasi makan sebentar
    if (e.hunger - v.lastHunger > 20)
        v.eatUntilMs = creAnimMs + 1300;
    v.lastHunger = e.hunger;
    // status saat ini
    var tx = Math.round(e.x), ty = Math.round(e.y);
    var myTile = tileAt(tx, ty);
    var swimming = isWaterT(myTile);
    var walking = (nowMs - v.walkHoldMs) < 95;
    var eating = false;
    if (!fighting && !swimming) {
        if (creAnimMs < v.eatUntilMs)
            eating = true;
        else if (!walking && cfg.diet === 'plant' && (myTile === GRASS || myTile === FOREST) && e.hunger < 92)
            eating = true;
        else if (!walking && (e.sp === 'dwarf' || e.sp === 'drakon') && myTile === MOUNT && e.hunger < 92)
            eating = true;
    }
    var state = 1, frame = 0;
    if (fighting) {
        state = 2;
        frame = e.atkCd > 0.55 ? 1 : e.atkCd > 0.28 ? 2 : 0;
    }
    else if (swimming || walking) {
        state = 0;
        frame = Math.floor(v.walkPhase) & 3;
    }
    else if (eating) {
        state = 3;
        frame = Math.floor(creAnimMs / 300) & 1;
    }
    else {
        state = 1;
        frame = Math.floor(creAnimMs / 520 + spIdx) & 1;
    }
    var frameOff = state === 0 ? frame : state === 1 ? 4 + frame : state === 2 ? 6 + frame : 9 + frame;
    var base = CRE_SETS[spIdx][baby ? 1 : 0] + frameOff * 4;
    var variant = v.face < 0 ? 1 : 0;
    var px = e.x * CELL + 4;
    var feetY = Math.round(e.y * CELL + 4 + 5);
    var dx = px - CRE_CELL / 2;
    var dy = feetY - (CRE_CELL - 1);
    if (state === 2 && frame === 1)
        dx += v.face * 1.5; // lunge memukul
    if (state === 0 && (frame === 1 || frame === 3))
        dy -= 1; // pantulan langkah
    // bayangan tanah (jatuh ke kanan bawah)
    g.fillStyle = 'rgba(20,28,20,.22)';
    g.fillRect(Math.round(px - 3), feetY, 7, 2);
    if (swimming) {
        // setengah badan di atas garis air + riak mengembang
        var wl = Math.round(e.y * CELL + 4 + 3);
        creDrawSlice(g, base, variant, dx, wl - 9, 9);
        var rk = ((creAnimMs / 380) + (tx * 7 + ty * 13) % 10 / 10) % 1;
        g.strokeStyle = 'rgba(235,248,255,' + (0.55 * (1 - rk)).toFixed(3) + ')';
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(px, wl + 1, 2 + rk * 4.5, 1 + rk * 1.6, 0, 0, Math.PI * 2);
        g.stroke();
    }
    else {
        creDraw(g, base, variant, dx, dy);
    }
    creDrawn++;
    // kedip putih kena serang (±130 ms memudar)
    var fAge = nowMs - v.flashT0;
    if (fAge >= 0 && fAge < 130) {
        var prevA = g.globalAlpha;
        g.globalAlpha = prevA * (1 - fAge / 130) * 0.9;
        if (swimming)
            creDrawSlice(g, base, variant + 2, dx, Math.round(e.y * CELL + 4 + 3) - 9, 9);
        else
            creDraw(g, base, variant + 2, dx, dy);
        g.globalAlpha = prevA;
    }
    // penanda sakit kecil (cadangan bila gelembung penuh)
    if (e.poison > 0 || e.sickId > 0) {
        g.fillStyle = 'rgba(140,220,80,.9)';
        g.fillRect(Math.round(px + 3), Math.round(dy + 1), 2, 2);
    }
    // bar HP bila terluka (sama seperti gambar lama)
    if (e.hp < e.maxHp * 0.55) {
        g.fillStyle = 'rgba(0,0,0,.45)';
        g.fillRect(Math.round(px - 3.5), Math.round(dy - 2.5), 7, 1.8);
        g.fillStyle = e.hp < e.maxHp * 0.28 ? '#e0483e' : '#e9b949';
        g.fillRect(Math.round(px - 3.5), Math.round(dy - 2.5), 7 * clamp(e.hp / e.maxHp, 0, 1), 1.8);
    }
    // FASE 10: penanda role — glyph piksel 5×5 warna kelas di atas kepala
    // (mahkota penguasa, pedang militer, bintang gaib, palang religi,
    // belati bayangan, bintang legenda, nada budaya), gaya gelembung status.
    if (e.role) {
        var rdef2 = roleDefOf(e.role);
        if (rdef2) {
            var glyph = ROLE_GLYPHS[rdef2.kelas];
            var gx = Math.round(px - 2.5), gy = Math.round(dy - 7);
            g.fillStyle = 'rgba(10,14,10,.5)';
            for (var gyi = 0; gyi < 5; gyi++)
                for (var gxi = 0; gxi < 5; gxi++)
                    if (glyph[gyi].charAt(gxi) === 'X')
                        g.fillRect(gx + gxi + 0.7, gy + gyi + 0.7, 1, 1);
            g.fillStyle = ROLE_CLASS_COLOR[rdef2.kelas];
            for (var gyj = 0; gyj < 5; gyj++)
                for (var gxj = 0; gxj < 5; gxj++)
                    if (glyph[gyj].charAt(gxj) === 'X')
                        g.fillRect(gx + gxj, gy + gyj, 1, 1);
        }
    }
    // debu langkah di pasir
    if (walking && !swimming && myTile === SAND && !REDUCED_MOTION && fxActiveCount < 185 && Math.random() < 0.12) {
        spawnFxDust(px + (Math.random() * 4 - 2), feetY);
    }
    // daftarkan kebutuhan gelembung status
    var bk = creBubbleKind(e);
    if (bk > 0)
        creNoteBubble(e, bk);
}
