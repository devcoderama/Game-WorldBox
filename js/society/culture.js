"use strict";
// ============================================================
//  WorldBox Mini — modul: src/society/culture.ts  (FASE 4)
//  Budaya & teknologi (Bagian 14): 2 ciri dari lingkungan awal,
//  poin riset tahunan, 5 tingkat teknologi.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const cultures = [];
let nextCultureId = 1;
const TECH_NAMES = ['Zaman Batu', 'Perunggu', 'Besi', 'Aksara', 'Kejayaan'];
const TECH_THRESHOLDS = [0, 100, 300, 700, 1500];
function cultureById(id) {
    for (var i = 0; i < cultures.length; i++)
        if (cultures[i].id === id)
            return cultures[i];
    return null;
}
function ensureCulture(sp, x, y) {
    for (var i = 0; i < cultures.length; i++)
        if (cultures[i].sp === sp)
            return cultures[i];
    // 2 ciri dari lingkungan awal (Bagian 14)
    var traits = [];
    var nearWater = false, nearForest = false, nearMount = false;
    for (var r = 0; r < 30 && traits.length < 2; r++) {
        var tx = clamp(Math.round(x + rand(-9, 9)), 0, TW - 1), ty = clamp(Math.round(y + rand(-9, 9)), 0, TH - 1);
        var t = tileAt(tx, ty);
        if (isWaterT(t))
            nearWater = true;
        if (t === FOREST)
            nearForest = true;
        if (t === MOUNT)
            nearMount = true;
    }
    if (nearMount)
        traits.push('Penempa');
    if (nearForest && traits.length < 2)
        traits.push('Pecinta Hutan');
    if (nearWater && traits.length < 2)
        traits.push('Maritim');
    if (traits.length < 2)
        traits.push('Agraris');
    if (traits.length < 2)
        traits.push(rngChance(0.5) ? 'Pedagang' : 'Pejuang');
    var c = {
        id: nextCultureId++, name: 'Budaya ' + SPECIES[sp].name, sp: sp,
        traits: traits.slice(0, 2), researchPoints: 0, techTier: 0
    };
    cultures.push(c);
    return c;
}
function tickCultureYearly() {
    var best = 0;
    cultures.forEach(function (c) { if (c.researchPoints > best)
        best = c.researchPoints; });
    cultures.forEach(function (c) {
        var pop = 0, libs = 0;
        entities.forEach(function (e) { if (e.sp === c.sp && !e.dead)
            pop++; });
        villages.forEach(function (v) { if (!v.ruin && v.cultureId === c.id && v.flags.library)
            libs++; });
        var wise = 0;
        entities.forEach(function (e) { if (e.sp === c.sp && !e.dead && hasTrait(e, 'bijak'))
            wise++; });
        var gain = pop * 0.1 + libs * 5 + wise * 0.25;
        // bonus ajaran Ilmu & sifat Cendekia pemimpin ditangani sederhana di sini
        var relBonus = 1;
        villages.forEach(function (v) {
            if (!v.ruin && v.cultureId === c.id && v.religionId >= 0) {
                var rel = religionById(v.religionId);
                if (rel && rel.tenets.indexOf('Ilmu') >= 0)
                    relBonus = 1.15;
            }
        });
        gain *= relBonus * eraResearchMult();
        // teknologi menyebar: budaya tertinggal ikut terangkat 10% dari selisih ke yang tertinggi
        if (best > c.researchPoints)
            gain += (best - c.researchPoints) * 0.10;
        c.researchPoints += gain;
        var tier = 0;
        for (var i = 0; i < TECH_THRESHOLDS.length; i++)
            if (c.researchPoints >= TECH_THRESHOLDS[i])
                tier = i;
        if (tier > c.techTier) {
            c.techTier = tier;
            addLog('📚 Budaya <b>' + c.name + '</b> memasuki <b>' + TECH_NAMES[tier] + '</b>!', 'budaya');
        }
    });
}
