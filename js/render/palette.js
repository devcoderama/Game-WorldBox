"use strict";
// ============================================================
//  WorldBox Mini — modul: src/render/palette.ts
//  VISUAL ZOOM TAHAP 2 — palet warna tunggal untuk seluruh render detail.
//  Arah seni (PROMPT_VISUAL_ZOOM): cahaya dari KIRI ATAS — sisi terang di
//  kiri atas, bayangan jatuh ke kanan bawah, konsisten untuk semua objek.
//  Tiap material 3–5 nada dari gelap → terang; bayangan sedikit kebiruan,
//  sorotan sedikit kekuningan; hindari hitam pekat. Latar (tanah) lebih
//  kalem daripada makhluk & bangunan. Urutan tinggi medan untuk undakan:
//  laut dalam < laut < pasir < rumput/hutan/salju < gunung.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
const PAL_GRASS = ['#4d8f3c', '#5aa044', '#66ad4b', '#7cc05a'];
const PAL_LEAF = ['#2f6b34', '#418a3d', '#5cab48', '#86c95a'];
const PAL_LEAF_ORANGE = ['#8a5a24', '#b07a2c', '#cf9a3a', '#e6bb55'];
const PAL_TRUNK = ['#4a3426', '#6b4c33', '#8c6a47'];
const PAL_DIRT = ['#5e4128', '#7d5836', '#9c7248'];
const PAL_SAND = ['#c9a85f', '#dcc075', '#ead48d', '#f5e6ad'];
const PAL_WATER = ['#17437a', '#2261a3', '#2f80c2', '#52a6d6', '#8fd0e3'];
const PAL_ROCK = ['#4f525b', '#6c7079', '#8e929b', '#b8bcc4'];
const PAL_SNOW = ['#b9cde0', '#d8e6f0', '#eef5fa', '#ffffff'];
/* Nada bantu arah cahaya: bayangan kebiruan & sorotan kekuningan (dipakai
   sebagai warna semi-transparan di atas material apa pun). */
const PAL_SHADOW = 'rgba(38,52,86,.30)';
const PAL_SHADOW_SOFT = 'rgba(38,52,86,.16)';
const PAL_HILITE = 'rgba(255,244,190,.30)';
/* Warna bunga kecil (4 warna, berkelompok — lihat ground.ts). */
const PAL_FLOWER = ['#f2f5f7', '#e86a92', '#ffd94d', '#e0483e'];
/* Pita pasir basah di tepi air: pasir yang digelapkan ke arah tanah basah. */
const PAL_SAND_WET = '#b28c4e';
/* Urutan tinggi medan (undakan & dinding tanah): makin besar makin tinggi.
   Di luar peta dianggap setinggi laut (1) supaya tepi peta tidak berdinding. */
function tileElevation(t) {
    if (t === DEEP)
        return 0;
    if (t === WATER)
        return 1;
    if (t === SAND)
        return 2;
    if (t === MOUNT)
        return 4;
    return 3; // GRASS, FOREST, SNOW
}
function elevAt(x, y) {
    return inB(x, y) ? tileElevation(tiles[idx(x, y)]) : 1;
}
function typeAtSafe(x, y) {
    return inB(x, y) ? tiles[idx(x, y)] : WATER;
}
/* Mask 8 tetangga: bit ke-d = 1 bila tetangga searah d punya TIPE sama.
   Urutan arah: 0=N, 1=NE, 2=E, 3=SE, 4=S, 5=SW, 6=W, 7=NW. */
const NB_DX = [0, 1, 1, 1, 0, -1, -1, -1];
const NB_DY = [-1, -1, 0, 1, 1, 1, 0, -1];
function neighborMask8(x, y) {
    var t = tiles[idx(x, y)], m = 0;
    for (var d = 0; d < 8; d++) {
        var nx = x + NB_DX[d], ny = y + NB_DY[d];
        if (inB(nx, ny) && tiles[idx(nx, ny)] === t)
            m |= (1 << d);
    }
    return m;
}
