"use strict";
// ============================================================
//  WorldBox Mini — modul: src/entities/villages.ts
//  Sistem desa: pendirian, ekspansi rumah, bergabungnya pengembara, keruntuhan.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
function foundVillage(anchor) {
    var cfg = SPECIES[anchor.sp];
    var name = genPlaceName(anchor.sp, -1); // nama dari bahasa pendiri (Bagian 9)
    var v = {
        id: villages.length ? Math.max.apply(null, villages.map(function (q) { return q.id; })) + 1 : 1,
        name: name, sp: anchor.sp, x: anchor.x, y: anchor.y,
        color: VILLAGE_COLORS[villageColorIdx++ % VILLAGE_COLORS.length],
        houses: [], expandCd: 0.3, foundedYear: Math.floor(yearFloat),
        tier: 0, stock: { food: 20, wood: 30, stone: 0, iron: 0, gold: 0 },
        wallet: 0, foreign: {}, kingdomId: -1,
        languageId: protoLanguage(anchor.sp).id, drift: 0,
        religionId: -1, piety: 10, cultureId: ensureCulture(anchor.sp, anchor.x, anchor.y).id,
        loyalty: 60, loyaltyLowYears: 0, starveMonths: 0, noDefendMonths: 0,
        flags: { market: false, temple: false, library: false, walls: false, barracks: false, palace: false, mageTower: false },
        ruin: false
    };
    // initial houses on nearby land
    for (var i = 0; i < 3; i++) {
        var p = findLandNear(v.x, v.y, [GRASS, FOREST, SAND, SNOW]);
        if (p && !houseAt(p.x, p.y))
            v.houses.push(p);
    }
    villages.push(v);
    villageMap.set(v.id, v);
    // FASE 0: perekrutan awal desa lewat spatial hash (radius 12), bukan pindai semua entity.
    forEachNear(v.x, v.y, 12, function (e) {
        if (e.sp === v.sp && e.village < 0)
            e.village = v.id;
    });
    markVillagePopDirty();
    addLog('🏘️ Desa <b>' + name + '</b> didirikan oleh para ' + cfg.name + ' (tahun ' + v.foundedYear + ').');
    return v;
}
function houseAt(x, y) {
    for (var i = 0; i < villages.length; i++) {
        var hs = villages[i].houses;
        for (var j = 0; j < hs.length; j++)
            if (hs[j].x === x && hs[j].y === y)
                return true;
    }
    return false;
}
/* Peta id → desa: villageById dipanggil dari jalur panas simulasi,
   jadi harus O(1), bukan pindai linear (dulu O(jumlah desa) per panggil). */
const villageMap = new Map();
function villageById(id) { return villageMap.get(id) || null; }
/* FASE 0: villagePop membaca cache yang dibangun 1× lewat O(n) di
   core/spatial.ts — bukan lagi memindai seluruh entity per desa. */
function villagePop(v) {
    if (villagePopDirty)
        refreshVillagePopCache();
    return villagePopCache.get(v.id) || 0;
}
function updateVillages(dt) {
    // founding check — FASE 0: hitung tetangga sejenis via spatial hash, bukan O(n²).
    // Sejak Fase 3, upkeep/ekspansi/runtuh diurus tickSettlementsMonthly
    // (economy.ts) dan pengembara bergabung di sana juga — fungsi ini
    // tinggal mengurus pendirian permukiman baru saja.
    void dt;
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || !SPECIES[e.sp].build || e.village >= 0 || e.age < SPECIES[e.sp].adultAge)
            continue;
        var near = 0;
        forEachNear(e.x, e.y, 6, function (o) {
            if (o !== e && o.sp === e.sp && o.age >= SPECIES[o.sp].adultAge)
                near++;
        });
        if (near >= WORLD_RULES.villageFoundNeighbors) {
            foundVillage(e);
            break;
        }
    }
}
