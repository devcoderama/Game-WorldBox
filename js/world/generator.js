"use strict";
// ============================================================
//  WorldBox Mini — modul: src/world/generator.ts
//  Generator dunia prosedural: preset Kepulauan, Benua, Pangaea, Dataran.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
let lastPreset = 'kepulauan';
/* FASE 0: seed bisa diisi eksplisit (UI / harness uji) supaya dunia
   bisa direproduksi; tanpa seed, dipilih acak seperti biasa. */
function generateWorld(preset, seedOverride) {
    lastPreset = preset || lastPreset;
    seedRng(seedOverride != null ? seedOverride : (Math.random() * 1e9) | 0);
    var freq = 0.045, fallPow = 0.55, sea = 0.46;
    if (lastPreset === 'kepulauan') {
        freq = 0.06;
        fallPow = 0.85;
        sea = 0.47;
    }
    if (lastPreset === 'pangaea') {
        freq = 0.028;
        fallPow = 0.95;
        sea = 0.44;
    }
    if (lastPreset === 'benua') {
        freq = 0.04;
        fallPow = 0.5;
        sea = 0.45;
    }
    if (lastPreset === 'dataran') {
        freq = 0.05;
        fallPow = 0.18;
        sea = 0.60;
    }
    for (var y = 0; y < TH; y++) {
        for (var x = 0; x < TW; x++) {
            var nx = x / TW - 0.5, ny = y / TH - 0.5;
            var d = Math.sqrt(nx * nx * 1.15 + ny * ny * 1.6) * 2; // 0 center → ~1.2 edge
            var e = fbm(x * freq, y * freq, 5) - d * d * fallPow * 0.55 + 0.18;
            var m = fbm(x * 0.05 + 40, y * 0.05 + 40, 4);
            var t;
            if (e < sea - 0.07)
                t = DEEP;
            else if (e < sea)
                t = WATER;
            else if (e < sea + 0.025)
                t = SAND;
            else if (e > sea + 0.34)
                t = MOUNT;
            else {
                var polar = Math.abs(ny) * 2; // 0 equator → 1 poles
                if (polar > 0.82 && rngChance(0.75))
                    t = SNOW;
                else if (m > 0.52)
                    t = FOREST;
                else
                    t = GRASS;
            }
            tiles[idx(x, y)] = t;
            shade[idx(x, y)] = hash2(x * 3 + 11, y * 3 + 7);
            fireT[idx(x, y)] = 0;
        }
    }
    // smooth beaches a touch: water-adjacent grass → sand sometimes
    var copy = new Uint8Array(tiles);
    for (var y2 = 1; y2 < TH - 1; y2++)
        for (var x2 = 1; x2 < TW - 1; x2++) {
            var tt = copy[idx(x2, y2)];
            if (tt === GRASS || tt === FOREST) {
                if (isWaterT(copy[idx(x2 + 1, y2)]) || isWaterT(copy[idx(x2 - 1, y2)]) || isWaterT(copy[idx(x2, y2 + 1)]) || isWaterT(copy[idx(x2, y2 - 1)])) {
                    if (rngChance(0.45))
                        tiles[idx(x2, y2)] = SAND;
                }
            }
        }
    entities.length = 0;
    villages.length = 0;
    effects.length = 0;
    particles.length = 0;
    yearFloat = 1;
    popHistory.length = 0;
    markSpatialDirty();
    markVillagePopDirty();
    resetWorldState();
    genOres();
    redrawTiles();
    addLog('Dunia baru berbentuk: <b>' + presetName(lastPreset) + '</b>. Tanah menunggu sentuhan dewa.');
}
/** Reset semua state sistem Aturan Dunia untuk dunia baru (Fase 1–7). */
function resetWorldState() {
    roadLayer.fill(0);
    snowLayer.fill(0);
    burningTiles.clear();
    ashLayer.fill(0);
    farmLayer.fill(0);
    farmYear.fill(0);
    floodLayer.fill(0);
    villageMap.clear();
    everLivedSpecies.clear(); // dunia baru: belum ada kehidupan yang pernah hidup
    languages.length = 0;
    nextLanguageId = 1;
    usedNames.clear();
    dialectLogged.clear();
    kingdoms.length = 0;
    clans.length = 0;
    nextKingdomId = 1;
    nextClanId = 1;
    relations.clear();
    currencies.length = 0;
    nextCurrencyId = 1;
    religions.length = 0;
    nextReligionId = 1;
    cultures.length = 0;
    nextCultureId = 1;
    activeEvents.length = 0;
    tradedThisYear.clear();
    colonizeCd.clear();
    eraNow = 'harapan';
    eraYearsLeft = 40;
    eraLocked = false;
    droughtUntil = 0;
    stormMonthsLeft = 0;
    bigCooldownUntil = 0;
    lastMonthIdx = -1;
    lastYearIdx = -1;
    villageColorIdx = 0;
    weatherNow = 'cerah';
    resetAbilityState(); // FASE 11: metrik kemampuan mulai dari nol di dunia baru
    resetCourtState(); // FASE 12: istana, kontrak, intel mulai dari nol di dunia baru
    resetSaintState(); // FASE 12: relik, martir, nabi, metrik kesantoan mulai dari nol
}
function presetName(p) {
    return { kepulauan: 'Kepulauan', benua: 'Benua', pangaea: 'Pangaea', dataran: 'Dataran Luas' }[p] || p;
}
