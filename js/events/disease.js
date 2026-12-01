"use strict";
// ============================================================
//  WorldBox Mini — modul: src/events/disease.ts  (FASE 5)
//  Penyakit (Bagian 16): sehat → inkubasi → sakit → sembuh (kebal).
//  Alat dewa Wabah menginfeksi penyakit ini; Berkah menyembuhkan.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const DISEASES = {
    1: { name: 'Demam', incubMonths: 0.5, sickMonths: 2, spreadPerMonth: 0.25, mortality: 0.03 },
    2: { name: 'Wabah', incubMonths: 1, sickMonths: 6, spreadPerMonth: 0.20, mortality: 0.25 },
    3: { name: 'Racun Rawa', incubMonths: 0, sickMonths: 3, spreadPerMonth: 0, mortality: 0.10 }
};
function infect(e, diseaseId) {
    if (!WORLD_LAWS.disease || e.dead || e.sickId > 0 || e.immuneT > 0)
        return;
    // FASE 11: berkat pendeta menahan penyakit ringan (Demam) — mantra
    // Cahaya mengusirnya, berkat mencegahnya (peluang lewat RNG ber-seed).
    if (WORLD_LAWS.roleAbilities && diseaseId === 1 && e.blessUntil > 0 && yearFloat < e.blessUntil && rngChance(0.5))
        return;
    var def = DISEASES[diseaseId];
    e.sickId = diseaseId;
    e.sickWillDie = false;
    if (def.incubMonths <= 0) {
        e.sickPhase = 2;
        e.sickT = def.sickMonths;
        rollDiseaseDeath(e);
    }
    else {
        e.sickPhase = 1;
        e.sickT = def.incubMonths;
    }
}
function rollDiseaseDeath(e) {
    var def = DISEASES[e.sickId];
    var m = def.mortality;
    var st = ageStage(e);
    if (st === 'bayi' || st === 'tua')
        m *= 2;
    if (e.hunger <= 0)
        m *= 2;
    if (hasTrait(e, 'tahanpenyakit'))
        m *= 0.5;
    if (WORLD_LAWS.roleAbilities && e.blessUntil > 0 && yearFloat < e.blessUntil)
        m *= 0.6; // FASE 11: berkat mengurangi kematian penyakit
    if (e.village >= 0) {
        var v = villageById(e.village);
        if (v && v.religionId >= 0) {
            var rel = religionById(v.religionId);
            if (rel && rel.tenets.indexOf('Penyembuh') >= 0)
                m *= 0.75;
        }
    }
    e.sickWillDie = rngChance(clamp(m, 0, 0.95));
}
function cure(e) {
    e.sickId = 0;
    e.sickPhase = 0;
    e.sickT = 0;
    e.sickWillDie = false;
}
function tickDiseaseMonthly() {
    if (!WORLD_LAWS.disease)
        return;
    var mult = eraDiseaseMult();
    // FASE 11: desa berpendeta (role) — penyebaran ke warganya berkurang.
    // Set dibangun 1× per bulan (O(n)), bukan dicari per infeksi.
    // FASE 12: desa suci (santo hidup / relik) ikut menekan penularan.
    var priestVillages = null;
    if (WORLD_LAWS.roles && WORLD_LAWS.roleAbilities) {
        priestVillages = new Set();
        for (var pi = 0; pi < entities.length; pi++) {
            var pe = entities[pi];
            if (!pe.dead && pe.role === 'pendeta' && pe.village >= 0)
                priestVillages.add(pe.village);
        }
        if (WORLD_LAWS.sainthood) {
            var holy = holySiteVillageIds();
            holy.forEach(function (id) { priestVillages.add(id); });
        }
    }
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead)
            continue;
        if (e.sickId > 0) {
            var def = DISEASES[e.sickId];
            // menular saat fase sakit, radius 2 (Bagian 16)
            if (e.sickPhase === 2 && def.spreadPerMonth > 0) {
                forEachNear(e.x, e.y, 2, function (o) {
                    if (o !== e && o.sickId === 0 && o.immuneT <= 0) {
                        var p = def.spreadPerMonth * mult * (hasTrait(o, 'tahanpenyakit') ? 0.5 : 1);
                        if (priestVillages && o.village >= 0 && priestVillages.has(o.village))
                            p *= 0.5; // FASE 11: pendeta desa menekan penularan
                        if (rngChance(p))
                            infect(o, e.sickId);
                    }
                });
            }
            e.sickT -= 1;
            if (e.sickT <= 0) {
                if (e.sickPhase === 1) {
                    e.sickPhase = 2;
                    e.sickT = def.sickMonths;
                    rollDiseaseDeath(e);
                }
                else {
                    if (e.sickWillDie) {
                        e.dead = true;
                        if (rngChance(0.25))
                            addLog('🦠 ' + (e.name ? '<b>' + e.name + '</b>' : 'Seekor ' + SPECIES[e.sp].name.toLowerCase()) + ' meninggal karena ' + def.name.toLowerCase() + '.', 'penyakit');
                    }
                    else {
                        // FASE 12: selamat dari Wabah adalah perbuatan luar biasa (bahan Pahlawan, spek 8.4)
                        if (e.sickId === 2 && WORLD_LAWS.heroesTyrants)
                            e.heroDeeds += 2;
                        cure(e);
                        e.immuneT = 3;
                    }
                }
            }
        }
    }
    // muncul alami di permukiman padat (>90% kapasitas): ±2%/tahun
    villages.forEach(function (v) {
        if (v.ruin)
            return;
        var pop = villagePop(v), cap = settlementCapacity(v);
        if (cap > 0 && pop > cap * 0.9 && rngChance(0.02 / 12)) {
            var members = [];
            entities.forEach(function (e) { if (!e.dead && e.village === v.id && e.sickId === 0)
                members.push(e); });
            if (members.length) {
                infect(members[irand(0, members.length - 1)], rngChance(0.6) ? 1 : 2);
                addLog('🦠 Penyakit muncul di <b>' + v.name + '</b> yang padat penduduk.', 'penyakit');
            }
        }
    });
    // racun rawa: peluang kecil bagi yang berdiri di rumput dekat air saat Panas
    if (currentSeason() === 'panas') {
        for (var k = 0; k < 6; k++) {
            var e2 = entities[irand(0, Math.max(0, entities.length - 1))];
            if (!e2 || e2.dead || e2.sickId > 0)
                continue;
            var tx = Math.round(e2.x), ty = Math.round(e2.y);
            if (tileAt(tx, ty) === GRASS && (isWaterT(tileAt(tx + 1, ty)) || isWaterT(tileAt(tx - 1, ty)) || isWaterT(tileAt(tx, ty + 1)) || isWaterT(tileAt(tx, ty - 1)))) {
                if (rngChance(0.05))
                    infect(e2, 3);
            }
        }
    }
}
/** Penyebaran antar permukiman lewat dagang (dipanggil tradeMonthly). */
function diseaseTradeSpread(a, b) {
    if (!WORLD_LAWS.disease)
        return;
    var sickA = false, sickB = false;
    entities.forEach(function (e) {
        if (e.dead || e.sickId === 0)
            return;
        if (e.village === a.id)
            sickA = true;
        if (e.village === b.id)
            sickB = true;
    });
    if (sickA === sickB)
        return;
    var src = sickA ? a : b, dst = sickA ? b : a;
    var diseaseId = 0;
    entities.forEach(function (e) { if (!e.dead && e.village === src.id && e.sickId > 0)
        diseaseId = e.sickId; });
    if (!diseaseId || DISEASES[diseaseId].spreadPerMonth <= 0)
        return;
    if (!rngChance(0.10))
        return;
    var members = [];
    entities.forEach(function (e) { if (!e.dead && e.village === dst.id && e.sickId === 0 && e.immuneT <= 0)
        members.push(e); });
    if (members.length)
        infect(members[irand(0, members.length - 1)], diseaseId);
}
