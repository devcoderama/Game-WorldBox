"use strict";
// ============================================================
//  WorldBox Mini — modul: js/entities/species.js  (HASIL COMPILE — jangan edit langsung)
//  Config 6 spesies + state global (entities, villages, effects, particles) & fungsi spawn.
//  Edit file TypeScript-nya di src/entities/species.ts lalu compile ulang:
//  tsc -p tsconfig.json   (dari folder root project ini)
//  Classic script: semua modul berbagi scope global, dimuat berurutan.
// ============================================================
// ============================================================
//  WorldBox Mini — modul: src/entities/species.ts
//  Config 6 spesies + state global (entities, villages, effects, particles) & fungsi spawn.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
const SPECIES = {
    manusia: { name: 'Manusia', icon: '🧑', color: '#3b6fe0', skin: '#f2c894', hp: 34, speed: 7.5, life: [55, 90], diet: 'plant', build: true, hostile: [], pref: [GRASS, FOREST, SAND] },
    elf: { name: 'Elf', icon: '🧝', color: '#37b06a', skin: '#ffe3b3', hp: 30, speed: 8.5, life: [90, 160], diet: 'plant', build: true, hostile: [], pref: [FOREST, GRASS] },
    orc: { name: 'Orc', icon: '👹', color: '#c8402e', skin: '#7fae4c', hp: 48, speed: 7, life: [40, 70], diet: 'meat', build: true, hostile: ['manusia', 'elf', 'dwarf'], pref: [GRASS, SAND, FOREST] },
    dwarf: { name: 'Dwarf', icon: '🧔', color: '#e07f2e', skin: '#e8b07e', hp: 44, speed: 6.5, life: [80, 140], diet: 'plant', build: true, hostile: [], pref: [MOUNT, GRASS, SAND] },
    domba: { name: 'Domba', icon: '🐑', color: '#f2f2f2', skin: '#f7f7f7', hp: 14, speed: 6, life: [10, 18], diet: 'plant', build: false, hostile: [], pref: [GRASS, FOREST] },
    serigala: { name: 'Serigala', icon: '🐺', color: '#7d8590', skin: '#9aa1ab', hp: 26, speed: 10, life: [12, 20], diet: 'meat', build: false, hostile: ['domba'], pref: [GRASS, FOREST, SNOW] }
};
const SPECIES_KEYS = Object.keys(SPECIES);
const POP_CAP = 850;
const entities = [];
const villages = [];
const effects = [];
const particles = [];
let yearFloat = 1;
const popHistory = [];
const YEAR_SEC = 4; // 1 tahun game = 4 detik pada 1x
var VILLAGE_COLORS = ['#e9b949', '#57b7e8', '#ef6461', '#5ecb6f', '#f28bb4', '#b79ced', '#ffb26b', '#6be0d2', '#d7e86b', '#ff8a5c'];
let villageColorIdx = 0;
var NAME_A = ['Astra', 'Bumi', 'Kala', 'Tirta', 'Wana', 'Arga', 'Sura', 'Nusa', 'Cakra', 'Bayu', 'Rimba', 'Mega', 'Loka', 'Dewata', 'Pala'];
var NAME_B = ['pura', 'giri', 'sari', 'nagara', 'wangi', 'tani', 'mukta', 'loka', 'jaya', 'sena', 'ratih', 'bumi', 'kencana'];
function spawnCritter(sp, x, y, age) {
    if (entities.length >= POP_CAP)
        return null;
    var cfg = SPECIES[sp];
    var e = {
        sp: sp, x: x + rand(-0.4, 0.4), y: y + rand(-0.4, 0.4),
        tx: x, ty: y, hp: cfg.hp, maxHp: cfg.hp,
        age: (age != null ? age : rand(2, 12)),
        maxAge: rand(cfg.life[0], cfg.life[1]),
        hunger: rand(65, 100),
        think: rand(0, 0.4), atkCd: 0, reproCd: rand(2, 6),
        poison: 0, village: -1, wob: rand(0, Math.PI * 2), dead: false
    };
    entities.push(e);
    return e;
}
function spawnCluster(sp, cx, cy, n) {
    var placed = 0, tries = 0;
    while (placed < n && tries < n * 30) {
        tries++;
        var x = clamp(Math.round(cx + rand(-4, 4)), 1, TW - 2);
        var y = clamp(Math.round(cy + rand(-4, 4)), 1, TH - 2);
        if (isLandT(tileAt(x, y))) {
            spawnCritter(sp, x, y);
            placed++;
        }
    }
    return placed;
}
function findLandNear(cx, cy, prefs) {
    for (var r = 2; r < 26; r += 2) {
        for (var i = 0; i < 14; i++) {
            var x = clamp(Math.round(cx + rand(-r, r)), 1, TW - 2);
            var y = clamp(Math.round(cy + rand(-r, r)), 1, TH - 2);
            var t = tileAt(x, y);
            if (isLandT(t) && (!prefs || prefs.indexOf(t) >= 0))
                return { x: x, y: y };
        }
    }
    for (var k = 0; k < 200; k++) {
        var x2 = irand(1, TW - 2), y2 = irand(1, TH - 2);
        if (isLandT(tileAt(x2, y2)))
            return { x: x2, y: y2 };
    }
    return null;
}
