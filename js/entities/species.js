"use strict";
// ============================================================
//  WorldBox Mini — modul: src/entities/species.ts
//  Config 6 spesies + state global (entities, villages, effects, particles) & fungsi spawn.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
const SPECIES = {
    manusia: { name: 'Manusia', icon: '🧑', color: '#3b6fe0', skin: '#f2c894', hp: 34, speed: 7.5, life: [55, 90], diet: 'plant', build: true, hostile: [], pref: [GRASS, FOREST, SAND], adultAge: 14, gestYears: 0.75, gapYears: 1.5, twinChance: 0.02 },
    elf: { name: 'Elf', icon: '🧝', color: '#37b06a', skin: '#ffe3b3', hp: 30, speed: 8.5, life: [90, 160], diet: 'plant', build: true, hostile: [], pref: [FOREST, GRASS], adultAge: 20, gestYears: 1.2, gapYears: 2.3, twinChance: 0.02 },
    orc: { name: 'Orc', icon: '👹', color: '#c8402e', skin: '#7fae4c', hp: 48, speed: 7, life: [40, 70], diet: 'meat', build: true, hostile: ['manusia', 'elf', 'dwarf'], pref: [GRASS, SAND, FOREST], adultAge: 10, gestYears: 0.6, gapYears: 1.9, twinChance: 0.04 },
    dwarf: { name: 'Dwarf', icon: '🧔', color: '#e07f2e', skin: '#e8b07e', hp: 44, speed: 6.5, life: [80, 140], diet: 'plant', build: true, hostile: [], pref: [MOUNT, GRASS, SAND], adultAge: 18, gestYears: 1.0, gapYears: 2.40, twinChance: 0.04 },
    domba: { name: 'Domba', icon: '🐑', color: '#f2f2f2', skin: '#f7f7f7', hp: 14, speed: 6, life: [10, 18], diet: 'plant', build: false, hostile: [], pref: [GRASS, FOREST], adultAge: 2, gestYears: 0.42, gapYears: 0.9, twinChance: 0.10 },
    serigala: { name: 'Serigala', icon: '🐺', color: '#7d8590', skin: '#9aa1ab', hp: 34, speed: 10, life: [12, 20], diet: 'meat', build: false, hostile: ['domba'], pref: [GRASS, FOREST, SNOW], adultAge: 2, gestYears: 0.2, gapYears: 1.0, twinChance: 0.40 },
    /* FASE 9 — 5 ras cerdas baru. Semua angka = Manusia × pengali di
       RACE_DEFS (entities/races.ts): hp & kecepatan rasio langsung; umur =
       rentang life Manusia × pengali umur; kesuburan diwujudkan lewat
       siklus lahir (gestasi + jeda = 2,25 / pengali kesuburan), persis
       cara ras lama diturunkan di Fase 8. Serang & sihir hidup di
       RACE_DEFS.pengali (serang dibaca simulation.ts, sihir Fase 11).
       KALIBRASI KESEIMBANGAN REPRODUKSI (pasca Fase 13, dari ukur
       baseline 3 seed × 200 thn — lihat README): HANYA gestasi/jeda/
       kembar yang digeser, stat tempur & umur TIDAK berubah. Prinsip:
       ras kuat (termasuk sihir tinggi) → reproduksi rendah; ras lemah →
       kesuburan ±1,2 (di atas Manusia). Orc 1,41→0,90 (terkuat ke-2 tapi
       dulu paling subur ke-2), goblin 1,61→1,29, halfling 1,32→1,13,
       lupin 0,90→0,85, drakon 0,30→0,32 (tetap terendah; bantuan
       kelangsungan minimal), elf 0,50→0,64, dwarf 0,64→0,66,
       elf kelam 0,50→0,58 (sihir 1,5 = kuat-menengah, sengaja TIDAK
       dibuff besar). Manusia tetap referensi 1,00. Angka akhir hasil
       4 iterasi ukur: iterasi 1 lupin 0,80 terlalu dalam (punah 3/3
       seed ukur → dikembalikan sebagian ke 0,85); dwarf 0,78 lalu
       0,71 masih dominan 51–66% (ceruk gunung + mortalitas rendah)
       → akhir 0,66, kenaikan kecil saja karena penyelamat utamanya
       orc yang diturunkan; halfling 1,18 masih sempat 86% di satu
       seed ukur (→ 1,13). */
    halfling: { name: 'Halfling', icon: '🧑‍🌾', color: '#dfa32e', skin: '#f2c894', hp: 24, speed: 6.4, life: [72, 117], diet: 'plant', build: true, hostile: [], pref: [GRASS, SAND, FOREST], adultAge: 13, gestYears: 0.6, gapYears: 1.40, twinChance: 0.06 },
    goblin: { name: 'Goblin', icon: '👺', color: '#8ac926', skin: '#8fbf5a', hp: 20, speed: 8.3, life: [33, 54], diet: 'plant', build: true, hostile: [], pref: [FOREST, MOUNT, GRASS], adultAge: 8, gestYears: 0.4, gapYears: 1.35, twinChance: 0.10 },
    elfkelam: { name: 'Elf Kelam', icon: '🌑', color: '#6d4c9f', skin: '#6a5a7d', hp: 27, speed: 8.6, life: [138, 225], diet: 'plant', build: true, hostile: [], pref: [FOREST, MOUNT, GRASS], adultAge: 24, gestYears: 1.3, gapYears: 2.6, twinChance: 0.01 },
    lupin: { name: 'Lupin', icon: '🐺', color: '#9c6644', skin: '#a98a68', hp: 44, speed: 9.4, life: [50, 81], diet: 'meat', build: true, hostile: ['domba'], pref: [FOREST, SNOW, GRASS], adultAge: 12, gestYears: 0.8, gapYears: 1.85, twinChance: 0.09 },
    drakon: { name: 'Drakon', icon: '🐲', color: '#a4133c', skin: '#c65b4e', hp: 61, speed: 6.0, life: [165, 270], diet: 'plant', build: true, hostile: [], pref: [MOUNT, SAND, GRASS], adultAge: 30, gestYears: 2.0, gapYears: 5.0, twinChance: 0.05 }
};
const SPECIES_KEYS = Object.keys(SPECIES);
const POP_CAP = WORLD_RULES.popCap; // FASE 0: angka pindah ke core/rules.ts
const entities = [];
/* DUNIA BARU KOSONG DARI KEHIDUPAN — kehidupan hanya lahir dari tangan
   pemain (alat dewa Kehidupan / tombol Lahirkan Peradaban). Set ini
   mencatat spesies yang PERNAH hidup di dunia yang sedang berjalan;
   ditandai di spawnCritter (satu-satunya pintu lahirnya entitas) dan
   dibangun ulang dari isi simpanan di applySave. Aturan "hewan punah
   muncul kembali" (world/nature.ts) dan serbuan monster
   (events/disasters.ts) hanya berlaku untuk dunia yang pernah hidup —
   dunia yang belum pernah disentuh dewa tetap kosong selamanya.
   Dikosongkan tiap dunia baru di resetWorldState (world/generator.ts). */
const everLivedSpecies = new Set();
function anyLifeEverLived() { return everLivedSpecies.size > 0; }
const villages = [];
const effects = [];
const particles = [];
let yearFloat = 1;
const popHistory = [];
const YEAR_SEC = WORLD_RULES.yearSec; // 1 tahun game = sekian detik sim pada 1x (core/rules.ts)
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
        age: (age != null ? age : rand(cfg.adultAge, cfg.adultAge + 10)), // dari alat dewa / peradaban awal: dewasa muda (Bagian 7)
        maxAge: rand(cfg.life[0], cfg.life[1]),
        hunger: rand(65, 100),
        think: rand(0, 0.4), atkCd: 0, reproCd: rand(0.2, 1),
        poison: 0, village: -1, wob: rand(0, Math.PI * 2), dead: false,
        sex: rngChance(0.5) ? 1 : 0,
        preg: 0,
        traits: rollTraits(null),
        name: '',
        clanId: -1,
        job: 'takada',
        sickId: 0, sickPhase: 0, sickT: 0, sickWillDie: false, immuneT: 0,
        grazeMult: 1,
        // Fase 8: fondasi role — konstanta, SENGAJA tanpa undian RNG agar
        // urutan RNG (dan hash dunia) tidak bergeser dari baseline.
        role: '', roleTier: 0, roleXp: 0, mana: 0, manaMax: 0, abilityCd: {},
        deeds: [], // Fase 10: riwayat perbuatan role (diisi roles.ts, tanpa RNG)
        // Fase 11: kemampuan role — konstanta netral, tanpa undian RNG
        school: '', fxAtk: 1, fxDef: 1, fxUntil: 0, blessUntil: 0, stash: 0, stashCur: -1,
        // Fase 12: penghitung perbuatan santo/pahlawan — konstanta, tanpa RNG
        careDeeds: 0, heroDeeds: 0
    };
    if (cfg.build)
        e.name = genPersonName(sp, -1);
    entities.push(e);
    everLivedSpecies.add(sp);
    // grid spasial dibangun ulang 1× per step di stepWorld — spawn di tengah
    // step tidak perlu menandainya kotor (entity baru terindeks step berikutnya).
    markVillagePopDirty();
    return e;
}
function spawnCluster(sp, cx, cy, n, onlyTiles) {
    var placed = 0, tries = 0;
    while (placed < n && tries < n * 30) {
        tries++;
        var x = clamp(Math.round(cx + rand(-4, 4)), 1, TW - 2);
        var y = clamp(Math.round(cy + rand(-4, 4)), 1, TH - 2);
        var t = tileAt(x, y);
        if (isLandT(t) && (!onlyTiles || onlyTiles.indexOf(t) >= 0)) {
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
