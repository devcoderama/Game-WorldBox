"use strict";
// ============================================================
//  WorldBox Mini — modul: src/society/diplomacy.ts  (FASE 5)
//  Diplomasi & perang (Bagian 15): opini tahunan, deklarasi perang,
//  kelelahan perang (perang SELALU bisa berakhir), penaklukan.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
/** Pengali damage tempur: senjata budaya, zirah, tembok, medan (Bagian 15). */
function combatDamageMult(att, def) {
    var m = 1;
    var av = att.village >= 0 ? villageById(att.village) : null;
    var dv = def.village >= 0 ? villageById(def.village) : null;
    var ac = av ? cultureById(av.cultureId) : null;
    var dc = dv ? cultureById(dv.cultureId) : null;
    if (ac && ac.techTier === 1)
        m *= 1.15; // senjata perunggu
    if (ac && ac.techTier >= 2)
        m *= 1.30; // senjata besi
    if (dc && dc.techTier >= 2)
        m *= 0.80; // zirah besi penahan
    if (dv && dv.flags.walls && dist2(def.x, def.y, dv.x, dv.y) < 100)
        m *= 0.70; // bertahan di balik tembok
    var dt2 = tileAt(Math.round(def.x), Math.round(def.y));
    if (dt2 === FOREST || dt2 === MOUNT)
        m *= 0.85; // pertahanan medan
    if (hasTrait(att, 'kuat'))
        m *= 1.2;
    // FASE 10: pengali serang role penyerang (statMod ROLE_DEFS) — hanya
    // saat saklar role menyala; tanpa role pengalinya tepat 1 (ekuivalen).
    if (WORLD_LAWS.roles && att.role) {
        var rdef = roleDefOf(att.role);
        if (rdef)
            m *= rdef.statMod.serang;
    }
    // FASE 11: kemampuan pasif tempur (abilities.ts) — hanya saat saklar
    // Kemampuan role menyala; semuanya pengali 1 bila tak berlaku.
    if (WORLD_LAWS.roles && WORLD_LAWS.roleAbilities) {
        // berserker mengamuk: serang naik saat HP < ambang
        if (att.role === 'berserker' && att.hp < att.maxHp * WORLD_RULES.berserkerAmbangHp)
            m *= WORLD_RULES.berserkerBonusSerang;
        // aura panglima sekerajaan di radius penyerang
        if (att.village >= 0)
            m *= commanderAuraMult(att);
        // efek sementara penyerang (pacu amarah / kutuk / krisis moral)
        if (att.fxUntil > 0 && yearFloat < att.fxUntil)
            m *= att.fxAtk;
        // sisi pembela: formasi, zirah ksatria solo, mengamuk (tahan turun), efek sementara
        m *= formationMult(def);
        m *= knightSoloMult(def);
        if (def.role === 'berserker' && def.hp < def.maxHp * WORLD_RULES.berserkerAmbangHp)
            m *= WORLD_RULES.berserkerPenaltiTahan;
        if (def.fxUntil > 0 && yearFloat < def.fxUntil)
            m *= def.fxDef;
    }
    // ajaran Perang Suci: +15% lawan beda iman
    if (av && dv && av.religionId >= 0 && dv.religionId >= 0 && av.religionId !== dv.religionId) {
        var rel = religionById(av.religionId);
        if (rel && rel.tenets.indexOf('Perang Suci') >= 0)
            m *= 1.15;
    }
    return m;
}
/** Cari musuh perang untuk entity: warga kerajaan yang sedang berperang dengan kerajaannya. */
function warTarget(e, range) {
    if (e.village < 0)
        return null;
    var myV = villageById(e.village);
    if (!myV || myV.kingdomId < 0)
        return null;
    var myK = myV.kingdomId;
    var best = null, bd = range * range;
    forEachNear(e.x, e.y, range, function (o) {
        if (o === e || o.village < 0)
            return;
        var ov = villageById(o.village);
        if (!ov || ov.kingdomId < 0 || ov.kingdomId === myK)
            return;
        var r = getRelation(myK, ov.kingdomId);
        if (!r || r.status !== 'perang')
            return;
        if (e.job !== 'prajurit' && o.job !== 'prajurit' && rngChance(0.7))
            return; // warga sipil jarang disasar bukan prajurit
        var d = dist2(e.x, e.y, o.x, o.y);
        if (d < bd) {
            bd = d;
            best = o;
        }
    });
    return best;
}
function endWar(r, a, b, forced) {
    r.status = 'gencatan';
    r.truceUntil = Math.floor(yearFloat) + 10;
    r.pastWar = 3;
    r.warYears = 0;
    r.casualtiesA = 0;
    r.casualtiesB = 0;
    a.warExhaustion = Math.max(0, a.warExhaustion - 30);
    b.warExhaustion = Math.max(0, b.warExhaustion - 30);
    addLog('🕊️ Perang <b>' + a.name + '</b> vs <b>' + b.name + '</b> berakhir' + (forced ? ' (kelelahan perang memaksa damai)' : '') + ' — gencatan senjata 10 tahun.', 'perang');
}
/** FASE 12: dekrit perang — jalur pengumuman perang dari istana
   (court.ts). Memakai status & aturan yang sama seperti deklarasi
   organik di tickDiplomacyYearly; alasan dicatat di kronik. */
function declareWarByDecree(a, b, reason) {
    if (!WORLD_LAWS.war || WORLD_LAWS.peacefulWorld)
        return;
    var r = getRelation(a.id, b.id);
    if (!r || r.status === 'perang')
        return;
    r.status = 'perang';
    r.warYears = 0;
    r.casualtiesA = 0;
    r.casualtiesB = 0;
    addLog('⚔️ <b>' + a.name + '</b> menyatakan PERANG kepada <b>' + b.name + '</b> (' + reason + ')!', 'perang');
}
/** FASE 12: dekrit damai — mengakhiri perang lewat endWar yang sama. */
function makePeaceByDecree(a, b, reason) {
    var r = getRelation(a.id, b.id);
    if (!r || r.status !== 'perang')
        return;
    endWar(r, a, b, false);
    addLog('📜 Perdamaian ' + a.name + ' ↔ ' + b.name + ' diumumkan lewat ' + reason + '.', 'perang');
}
function tickDiplomacyYearly() {
    // kelelahan perang: +10/tahun berperang → 100 = damai paksa (perang selalu berakhir)
    kingdoms.forEach(function (k) { if (kingdomAtWar(k.id))
        k.warExhaustion = clamp(k.warExhaustion + 10, 0, 100); });
    for (var i = 0; i < kingdoms.length; i++) {
        for (var j = i + 1; j < kingdoms.length; j++) {
            var a = kingdoms[i], b = kingdoms[j];
            var r = getRelation(a.id, b.id);
            if (!r)
                continue;
            if (r.pastWar > 0)
                r.pastWar--;
            // FASE 12: dendam peristiwa (grievance) pulih pelan tiap tahun
            if (r.grievance)
                r.grievance = Math.max(0, r.grievance - WORLD_RULES.grievanceDecay);
            if (r.status === 'gencatan' && Math.floor(yearFloat) >= r.truceUntil)
                r.status = 'damai';
            if (!WORLD_LAWS.diplomacy && r.status !== 'perang')
                continue;
            // hitung opini dari faktor-faktor (Bagian 15)
            var capA = villageById(a.capitalId), capB = villageById(b.capitalId);
            var op = 0;
            if ((a.sp === 'orc') !== (b.sp === 'orc'))
                op -= 40;
            if (capA && capB && dist2(capA.x, capA.y, capB.x, capB.y) < 3600)
                op -= 10;
            if (a.religionId >= 0 && b.religionId >= 0)
                op += a.religionId === b.religionId ? 15 : -10;
            if (intelligibility(a.languageId, b.languageId) > 0.5)
                op += 10;
            var traded = false;
            villages.forEach(function (v) { if (tradedThisYear.has(v.id) && (v.kingdomId === a.id || v.kingdomId === b.id))
                traded = true; });
            if (traded)
                r.tradeYears = Math.min(20, r.tradeYears + 1);
            op += r.tradeYears;
            if (r.pastWar > 0)
                op -= 30;
            if (a.leaderTrait === 'Agresif' || b.leaderTrait === 'Agresif')
                op -= 20;
            if (a.leaderTrait === 'Diplomatis' || b.leaderTrait === 'Diplomatis')
                op += 20;
            op += eraOpinionFlat();
            // FASE 9 → FASE 12: opini dasar antar ras dari RACE_DEFS.afinitas
            // (spek 8.1) — kini berlaku untuk SEMUA pasangan berbeda ras
            // (Fase 9 membatasinya ke pasangan yang melibatkan ras baru);
            // tetap hanya bila saklar Hubungan antar ras menyala, jadi jalur
            // saklar MATI tidak berubah sama sekali.
            if (WORLD_LAWS.raceRelations && a.sp !== b.sp)
                op += raceAffinityBetween(a.sp, b.sp);
            // FASE 12: dendam peristiwa (pembunuhan raja, penodaan relik,
            // intrik terbongkar) menekan opini sampai pulih — casus belli.
            op -= (r.grievance || 0);
            var relA2 = a.religionId >= 0 ? religionById(a.religionId) : null;
            if (relA2 && relA2.tenets.indexOf('Damai') >= 0)
                op += 10;
            r.opinion = clamp(op, -100, 100);
            // status
            if (r.status === 'perang') {
                r.warYears++;
                if (a.warExhaustion >= 100 || b.warExhaustion >= 100) {
                    endWar(r, a, b, true);
                    continue;
                }
                if (r.opinion > 0 && rngChance(0.2)) {
                    endWar(r, a, b, false);
                    continue;
                }
            }
            else if (r.status !== 'gencatan') {
                r.status = (WORLD_LAWS.diplomacy && r.opinion > 50) ? 'aliansi' : 'damai';
                // deklarasi perang
                if (WORLD_LAWS.war && !WORLD_LAWS.peacefulWorld && r.opinion < -40 && rngChance(0.10)) {
                    var sa = kingdomStrength(a), sb = kingdomStrength(b);
                    var attacker = null, defender = null;
                    if (sa >= sb * 1.2) {
                        attacker = a;
                        defender = b;
                    }
                    else if (sb >= sa * 1.2) {
                        attacker = b;
                        defender = a;
                    }
                    if (attacker && defender) {
                        r.status = 'perang';
                        r.warYears = 0;
                        r.casualtiesA = 0;
                        r.casualtiesB = 0;
                        addLog('⚔️ <b>' + attacker.name + '</b> menyatakan PERANG kepada <b>' + defender.name + '</b>!', 'perang');
                    }
                }
            }
        }
    }
}
/** Penaklukan (bulanan): permukiman tanpa pembela 3 bulan saat perang berpindah pemilik. */
function tickDiplomacyMonthly() {
    // cache sekali per bulan: jumlah pembela per permukiman & kekuatan per kerajaan
    var defenderCount = new Map();
    entities.forEach(function (e) {
        if (!e.dead && e.village >= 0 && e.job === 'prajurit')
            defenderCount.set(e.village, (defenderCount.get(e.village) || 0) + 1);
    });
    var strengthCache = new Map();
    kingdoms.forEach(function (k) { strengthCache.set(k.id, kingdomStrength(k)); });
    villages.forEach(function (v) {
        if (v.ruin || v.kingdomId < 0)
            return;
        var myK = v.kingdomId;
        var enemyNear = false, defenders = defenderCount.get(v.id) || 0, strongestEnemy = null, bestStr = 0;
        kingdoms.forEach(function (k) {
            if (k.id === myK)
                return;
            var r = getRelation(myK, k.id);
            if (!r || r.status !== 'perang')
                return;
            // ada prajurit musuh di sekitar permukiman ini?
            var found = false;
            forEachNear(v.x, v.y, 12, function (o) {
                if (o.village >= 0 && o.job === 'prajurit') {
                    var ov = villageById(o.village);
                    if (ov && ov.kingdomId === k.id)
                        found = true;
                }
            });
            if (found) {
                enemyNear = true;
                var s = strengthCache.get(k.id) || 0;
                if (s > bestStr) {
                    bestStr = s;
                    strongestEnemy = k;
                }
            }
        });
        var conqueror = strongestEnemy;
        if (enemyNear && defenders === 0) {
            v.noDefendMonths++;
            if (v.noDefendMonths >= 3 && conqueror !== null) {
                var cq = conqueror;
                var oldK = kingdomById(myK);
                setKingdom(v, cq.id);
                v.loyalty = 20;
                v.noDefendMonths = 0;
                addLog('🏴 <b>' + v.name + '</b> ditaklukkan ' + cq.name + ' dari ' + (oldK ? oldK.name : 'penguasa lama') + '!', 'perang');
            }
        }
        else
            v.noDefendMonths = 0;
    });
}
