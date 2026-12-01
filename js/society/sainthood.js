"use strict";
// ============================================================
//  WorldBox Mini — modul: src/society/sainthood.ts  (FASE 12)
//  Santo/Santa sebagai PERISTIWA langka (kandidat → pengesahan →
//  aura → mukjizat → relik), Nabi dari kejadian besar, dan
//  Pahlawan dari perbuatan luar biasa (spek 7.3 & 7.7).
//  Prinsip Fase 12:
//  - Agama TIDAK dibuat ulang: pengesahan memakai religion.ts
//    (foundReligion untuk agama baru nabi; pola skisma yang sama
//    seperti tickReligionYearly untuk pecahan nabi/relik).
//  - Perbuatan dihitung di titik perbuatan itu terjadi:
//    careDeeds dari healTarget (abilities.ts), heroDeeds dari
//    onRoleKillCredit (roles.ts) & kesembuhan dari Wabah
//    (disease.ts) — file ini hanya MEMBACA ambangnya.
//  - Uang hanya PINDAH: persembahan peziarah dompet desa →
//    dompet/simpanan asing desa relik (invarian economy.ts).
//  - State (relik, kandidat martir, krisis tertunda, metrik)
//    disimpan save.ts v5; relik menunjuk desa & agama lewat id,
//    bukan referensi entity — santo yang wafat tidak meninggalkan
//    referensi menggantung.
//  - Saklar: WORLD_LAWS.sainthood MATI → tak ada pengesahan,
//    mukjizat, relik baru, nabi (Pendeta tetap berfungsi lewat
//    abilities.ts); WORLD_LAWS.heroesTyrants MATI → tak ada
//    Pahlawan baru; WORLD_LAWS.roles MATI → semuanya membeku.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const relics = [];
let nextRelicId = 1;
const martyrCandidates = [];
const saintLastMiracle = new Map(); // nama santo -> tahun mukjizat terakhir
let pendingCrisis = null; // bencana besar terakhir (pemicu nabi)
const saintMetrics = { canonized: 0, miracles: 0, relicsMade: 0, desecrations: 0, prophets: 0, heroes: 0, pilgrims: 0 };
function resetSaintState() {
    relics.length = 0;
    nextRelicId = 1;
    martyrCandidates.length = 0;
    saintLastMiracle.clear();
    pendingCrisis = null;
    saintMetrics.canonized = 0;
    saintMetrics.miracles = 0;
    saintMetrics.relicsMade = 0;
    saintMetrics.desecrations = 0;
    saintMetrics.prophets = 0;
    saintMetrics.heroes = 0;
    saintMetrics.pilgrims = 0;
}
function serializeSaintState() {
    return {
        relics: relics, nextRelicId: nextRelicId, martyrs: martyrCandidates,
        lastMiracle: Array.from(saintLastMiracle.entries()),
        crisis: pendingCrisis, metrics: saintMetrics
    };
}
function applySaintState(s) {
    resetSaintState();
    if (!s || typeof s !== 'object')
        return;
    if (Array.isArray(s.relics))
        s.relics.forEach(function (r) { if (r && typeof r.religionId === 'number')
            relics.push(r); });
    if (typeof s.nextRelicId === 'number')
        nextRelicId = s.nextRelicId;
    if (Array.isArray(s.martyrs))
        s.martyrs.forEach(function (m) { if (m && typeof m.name === 'string')
            martyrCandidates.push(m); });
    if (Array.isArray(s.lastMiracle))
        s.lastMiracle.forEach(function (p) { if (Array.isArray(p))
            saintLastMiracle.set(String(p[0]), +p[1] || 0); });
    if (s.crisis && typeof s.crisis === 'object')
        pendingCrisis = s.crisis;
    if (s.metrics && typeof s.metrics === 'object') {
        Object.keys(saintMetrics).forEach(function (k) {
            var v = s.metrics[k];
            if (typeof v === 'number' && isFinite(v))
                saintMetrics[k] = v;
        });
    }
}
/* ---------- Helper agama & santo ---------- */
/** Pengikut sebuah agama = total warga permukiman yang menganutnya. */
function religionFollowers(relId) {
    var n = 0;
    for (var i = 0; i < villages.length; i++) {
        var v = villages[i];
        if (!v.ruin && v.religionId === relId)
            n += villagePop(v);
    }
    return n;
}
function religionOfEntity(e) {
    if (e.village >= 0) {
        var v = villageById(e.village);
        if (v && v.religionId >= 0)
            return v.religionId;
        if (v && v.kingdomId >= 0) {
            var k = kingdomById(v.kingdomId);
            if (k)
                return k.religionId;
        }
    }
    return -1;
}
function livingSaintOf(relId) {
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (!e.dead && e.role === 'santo' && religionOfEntity(e) === relId)
            return e;
    }
    return null;
}
/** Desa-desa suci: ada santo hidup bermukim atau ada relik — dipakai
   disease.ts untuk menekan penularan (seperti desa berpendeta). */
function holySiteVillageIds() {
    var out = new Set();
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (!e.dead && e.role === 'santo' && e.village >= 0)
            out.add(e.village);
    }
    for (var j = 0; j < relics.length; j++)
        if (relics[j].villageId >= 0)
            out.add(relics[j].villageId);
    return out;
}
function createRelic(x, y, villageId, religionId, saintName) {
    relics.push({
        id: nextRelicId++, religionId: religionId, x: x, y: y, villageId: villageId,
        saintName: saintName, bornYear: Math.floor(yearFloat), lastMiracle: Math.floor(yearFloat)
    });
    saintMetrics.relicsMade++;
    var rel = religionById(religionId);
    addLog('✨ <b>Relik ' + saintName + '</b> kini disemayamkan' + (villageId >= 0 && villageById(villageId) ? ' di <b>' + villageById(villageId).name + '</b>' : '') + ' — peziarah ' + (rel ? rel.name : 'umat') + ' mulai berdatangan.', 'agama');
}
/* ---------- Kematian tokoh suci (dipanggil simulation.ts SEBELUM
   cleanupRoleOnDeath mencabut role-nya) ---------- */
function onSocietyEntityDeath(e) {
    if (!WORLD_LAWS.roles)
        return;
    if (e.role === 'santo' && WORLD_LAWS.sainthood) {
        var relId = religionOfEntity(e);
        addLog('⚰️😇 Santo <b>' + (e.name || '') + '</b> wafat di tahun ' + Math.floor(yearFloat) + ' — namanya tercatat abadi di kronik agamanya.', 'agama');
        if (relId >= 0)
            createRelic(e.x, e.y, e.village, relId, e.name || 'Santo Tanpa Nama');
        return;
    }
    // martir: pendeta penuh perbuatan baik yang gugur BUKAN karena usia
    // (gugur oleh penyakit saat merawat, atau dibunuh saat melindungi)
    if (e.role === 'pendeta' && WORLD_LAWS.sainthood
        && e.careDeeds >= Math.ceil(WORLD_RULES.saintDeedThreshold * 0.6)
        && e.age < e.maxAge && (e.sickId > 0 || e.preyRef)) {
        var relId2 = religionOfEntity(e);
        if (relId2 >= 0 && martyrCandidates.length < 20) {
            martyrCandidates.push({
                name: e.name || 'Pendeta Tanpa Nama', religionId: relId2, villageId: e.village,
                x: e.x, y: e.y, deeds: e.careDeeds, deathYear: Math.floor(yearFloat)
            });
            addLog('🕯️ Pendeta <b>' + (e.name || '') + '</b> gugur sebagai martir — umatnya mengusulkan pengesahan santo.', 'agama');
        }
    }
}
/* ---------- Mukjizat (spek 7.3) ---------- */
function doMiracle(x, y, v, who) {
    var kind = irand(0, 2);
    if (kind === 0) {
        var healed = 0;
        forEachNear(x, y, 8, function (o) {
            if (o.sickId > 0) {
                cure(o);
                o.immuneT = Math.max(o.immuneT, 2);
                healed++;
            }
            if (o.hp < o.maxHp) {
                o.hp = Math.min(o.maxHp, o.hp + 20);
                healed++;
            }
        });
        addLog('✨ <b>Mukjizat ' + who + '</b>: penyembuhan massal — ' + healed + ' jiwa pulih di sekitar ' + (v ? v.name : 'tempat suci') + '!', 'agama');
    }
    else if (kind === 1) {
        var out = 0;
        var r = 6;
        for (var yy = Math.round(y) - r; yy <= Math.round(y) + r; yy++) {
            for (var xx = Math.round(x) - r; xx <= Math.round(x) + r; xx++) {
                if (!inB(xx, yy) || dist2(xx, yy, x, y) > r * r)
                    continue;
                var id = idx(xx, yy);
                if (fireT[id] > 0) {
                    fireT[id] = 0;
                    burningTiles.delete(id);
                    refreshTile(xx, yy);
                    out++;
                }
            }
        }
        addLog('✨ <b>Mukjizat ' + who + '</b>: api di sekitar ' + (v ? v.name : 'tempat suci') + ' padam seketika (' + out + ' tile)!', 'agama');
    }
    else {
        var r2 = 5;
        for (var yy2 = Math.round(y) - r2; yy2 <= Math.round(y) + r2; yy2++) {
            for (var xx2 = Math.round(x) - r2; xx2 <= Math.round(x) + r2; xx2++) {
                if (!inB(xx2, yy2) || dist2(xx2, yy2, x, y) > r2 * r2)
                    continue;
                var id2 = idx(xx2, yy2);
                if (farmLayer[id2] >= 1 && farmLayer[id2] < 5)
                    farmLayer[id2] = Math.min(5, farmLayer[id2] + 2);
            }
        }
        if (v)
            v.stock.food += 15;
        addLog('✨ <b>Mukjizat ' + who + '</b>: ladang di sekitar ' + (v ? v.name : 'tempat suci') + ' menghijau & berbuah lebat!', 'agama');
    }
    spellFx('cahaya', x, y);
    saintMetrics.miracles++;
}
/* ---------- Skisma kecil (pola yang sama seperti religion.ts) —
   dipakai nabi & penodaan relik: agama pecah, desa pemicu pindah. */
function spawnSchism(source, v) {
    var child = {
        id: nextReligionId++, name: source.name + ' Baru', parentId: source.id, domain: source.domain,
        symbol: source.symbol, tenets: source.tenets.slice(), bornYear: Math.floor(yearFloat), extinct: false
    };
    religions.push(child);
    v.religionId = child.id;
    v.piety = Math.max(v.piety, 40);
    return child;
}
/* ---------- Nabi (spek 7.3) ---------- */
/** Dipanggil disasters.ts sesudah bencana besar tereksekusi. */
function noteCrisisEvent(x, y) {
    pendingCrisis = { x: x, y: y, year: Math.floor(yearFloat) };
}
function tickProphetYearly() {
    if (!pendingCrisis)
        return;
    var crisis = pendingCrisis;
    pendingCrisis = null; // peristiwa berlalu — dipakai atau hangus
    if (!WORLD_LAWS.sainthood || !WORLD_LAWS.religion)
        return;
    if (Math.floor(yearFloat) - crisis.year > 1)
        return;
    if (!rngChance(WORLD_RULES.prophetChanceAfterCrisis))
        return;
    var best = null, bd = 900;
    villages.forEach(function (v) {
        if (v.ruin)
            return;
        var d = dist2(v.x, v.y, crisis.x, crisis.y);
        if (d < bd) {
            bd = d;
            best = v;
        }
    });
    if (!best)
        return;
    var v2 = best;
    // calon nabi: warga dewasa desa itu, utamakan yang saleh
    var prophet = null;
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || e.village !== v2.id || ageStage(e) === 'bayi' || ageStage(e) === 'anak')
            continue;
        if (isRulerRole(e.role) || e.role === 'nabi')
            continue;
        if (hasTrait(e, 'saleh')) {
            prophet = e;
            break;
        }
        if (!prophet)
            prophet = e;
    }
    if (!prophet)
        return;
    var p = prophet;
    grantRole(p, 'nabi');
    addDeed(p, '📯 Menerima wahyu sesudah bencana besar');
    saintMetrics.prophets++;
    if (v2.religionId < 0) {
        var domains = ['Dewa Kasih', 'Dewa Langit', 'Dewa Panen', 'Dewa Api', 'Dewa Laut'];
        var rel = foundReligion(v2, domains[irand(0, domains.length - 1)]);
        addLog('📯 <b>Nabi ' + (p.name || '') + '</b> bangkit di ' + v2.name + ' sesudah bencana — agama <b>' + rel.name + '</b> lahir dari wahyunya!', 'agama');
    }
    else {
        var src = religionById(v2.religionId);
        if (src) {
            var child = spawnSchism(src, v2);
            addLog('📯 <b>Nabi ' + (p.name || '') + '</b> menyerukan pembaruan di ' + v2.name + ' — <b>skisma</b>: lahir <b>' + child.name + '</b> dari ' + src.name + '!', 'agama');
        }
    }
}
/* ---------- Pengesahan santo (spek 7.3) ---------- */
function tickCanonizationYearly() {
    // kandidat hidup: pendeta tingkat ≥ 3, saleh, perbuatan cukup,
    // agama cukup besar, dan agama itu belum punya santo hidup
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || e.role !== 'pendeta' || e.roleTier < 3)
            continue;
        if (e.careDeeds < WORLD_RULES.saintDeedThreshold)
            continue;
        if (!hasTrait(e, 'saleh'))
            continue;
        var relId = religionOfEntity(e);
        if (relId < 0)
            continue;
        if (religionFollowers(relId) < WORLD_RULES.saintMinFollowers)
            continue;
        if (livingSaintOf(relId))
            continue;
        if (!rngChance(WORLD_RULES.saintCanonizeChanceLiving))
            continue;
        var rel = religionById(relId);
        grantRole(e, 'santo');
        saintLastMiracle.set(e.name, Math.floor(yearFloat));
        addDeed(e, '😇 Disahkan sebagai Santo semasa hidup');
        saintMetrics.canonized++;
        addLog('😇 <b>Pengesahan Santo!</b> <b>' + (e.name || '') + '</b> diakui sebagai santo oleh ' + (rel ? rel.name : 'umatnya') + ' — auranya menenangkan wilayah sekitar.', 'agama');
    }
    // kandidat martir (sudah wafat): pengesahan anumerta → relik
    for (var mi = martyrCandidates.length - 1; mi >= 0; mi--) {
        var m = martyrCandidates[mi];
        var rel2 = religionById(m.religionId);
        if (!rel2 || rel2.extinct) {
            martyrCandidates.splice(mi, 1);
            continue;
        }
        if (religionFollowers(m.religionId) < WORLD_RULES.saintMinFollowers)
            continue; // agama belum cukup besar — menunggu
        if (livingSaintOf(m.religionId))
            continue;
        if (relics.some(function (r) { return r.saintName === m.name; })) {
            martyrCandidates.splice(mi, 1);
            continue;
        }
        if (!rngChance(WORLD_RULES.saintCanonizeChanceMartyr))
            continue;
        martyrCandidates.splice(mi, 1);
        saintMetrics.canonized++;
        addLog('😇 <b>Pengesahan Santo (anumerta)!</b> Martir <b>' + m.name + '</b> diakui sebagai santo oleh ' + rel2.name + '.', 'agama');
        createRelic(m.x, m.y, m.villageId, m.religionId, m.name);
    }
}
/* ---------- Relik: peziarah, mukjizat, penodaan (spek 7.3) ---------- */
function tickRelicsYearly() {
    for (var ri = relics.length - 1; ri >= 0; ri--) {
        var relic = relics[ri];
        var rv = relic.villageId >= 0 ? villageById(relic.villageId) : null;
        var rel = religionById(relic.religionId);
        if (!rel || rel.extinct)
            continue;
        // mukjizat berkala di relik
        if (Math.floor(yearFloat) - relic.lastMiracle >= WORLD_RULES.saintMiracleGapYears) {
            doMiracle(relic.x, relic.y, rv, 'Relik ' + relic.saintName);
            relic.lastMiracle = Math.floor(yearFloat);
        }
        // peziarah: desa seagama terdekat memberi persembahan (PINDAH uang)
        if (rv && !rv.ruin) {
            var rvp = rv;
            var pilgrims = [];
            villages.forEach(function (v) {
                if (!v.ruin && v.id !== rvp.id && v.religionId === relic.religionId && v.wallet > 0)
                    pilgrims.push(v);
            });
            pilgrims.sort(function (a, b) { return dist2(a.x, a.y, rvp.x, rvp.y) - dist2(b.x, b.y, rvp.x, rvp.y); });
            var rvK = rvp.kingdomId >= 0 ? kingdomById(rvp.kingdomId) : null;
            var rvCur = rvK ? rvK.currencyId : -1;
            var nPil = Math.min(WORLD_RULES.relicPilgrimMax, pilgrims.length);
            for (var pi = 0; pi < nPil; pi++) {
                var pv = pilgrims[pi];
                var offer = Math.min(pv.wallet, WORLD_RULES.relicPilgrimOffering);
                if (offer <= 0)
                    continue;
                var pvK = pv.kingdomId >= 0 ? kingdomById(pv.kingdomId) : null;
                var pvCur = pvK ? pvK.currencyId : -1;
                pv.wallet -= offer;
                if (pvCur >= 0 && pvCur === rvCur)
                    rv.wallet += offer;
                else if (pvCur >= 0)
                    rv.foreign[pvCur] = (rv.foreign[pvCur] || 0) + offer;
                else
                    rv.wallet += offer; // dua-duanya barter: dompet memang tak terhitung invarian (konsisten lama)
                saintMetrics.pilgrims++;
            }
            if (nPil > 0) {
                rv.piety = clamp(rv.piety + 3, 0, 100);
                rv.stock.food += 2; // peziarah berdagang & membawa bekal — makanan, bukan uang cetakan
                villages.forEach(function (v) { if (!v.ruin && v.religionId === relic.religionId)
                    v.piety = clamp(v.piety + 1, 0, 100); });
            }
        }
        // penodaan: kerajaan musuh yang berperang & beda agama bisa menodai relik
        if (rv && !rv.ruin && rv.kingdomId >= 0 && WORLD_LAWS.war) {
            var desecrator = null;
            for (var ki = 0; ki < kingdoms.length; ki++) {
                var kk = kingdoms[ki];
                if (kk.id === rv.kingdomId)
                    continue;
                var rel2 = getRelation(rv.kingdomId, kk.id);
                if (!rel2 || rel2.status !== 'perang')
                    continue;
                if (kk.religionId >= 0 && kk.religionId === relic.religionId)
                    continue;
                desecrator = kk;
                break;
            }
            if (desecrator && rngChance(WORLD_RULES.relicDesecrateChance)) {
                var dk = desecrator;
                var rvv = rv;
                relics.splice(ri, 1);
                saintMetrics.desecrations++;
                addGrievance(rvv.kingdomId, dk.id, WORLD_RULES.grievanceRelic);
                addLog('🔥 <b>Relik ' + relic.saintName + '</b> di ' + rvv.name + ' <b>dinodai</b> pasukan ' + dk.name + '! Umat murka — dendam ini jadi alasan perang.', 'intrik');
                // kemurkaan bisa memecah agama (skisma kemarahan) di desa relik
                if (rvv.religionId === relic.religionId && rngChance(0.3)) {
                    var src = religionById(relic.religionId);
                    if (src) {
                        var child = spawnSchism(src, rvv);
                        addLog('⛪ Kemurkaan atas penodaan relik memecah ' + src.name + ' — lahir <b>' + child.name + '</b> di ' + rvv.name + '.', 'agama');
                    }
                }
            }
        }
    }
    // mukjizat santo yang masih hidup
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || e.role !== 'santo')
            continue;
        var last = saintLastMiracle.get(e.name);
        if (typeof last !== 'number') {
            saintLastMiracle.set(e.name, Math.floor(yearFloat));
            continue;
        }
        if (Math.floor(yearFloat) - last >= WORLD_RULES.saintMiracleGapYears) {
            doMiracle(e.x, e.y, e.village >= 0 ? villageById(e.village) : null, 'Santo ' + (e.name || ''));
            saintLastMiracle.set(e.name, Math.floor(yearFloat));
        }
    }
}
/* ---------- Pahlawan (spek 7.7) ---------- */
function tickHeroesYearly() {
    if (!WORLD_LAWS.heroesTyrants)
        return;
    var popGlobal = 0, heroes = 0;
    for (var i = 0; i < entities.length; i++) {
        var e0 = entities[i];
        if (e0.dead || !SPECIES[e0.sp].build)
            continue;
        popGlobal++;
        if (e0.role === 'pahlawan')
            heroes++;
    }
    var maxHeroes = Math.floor(popGlobal / WORLD_RULES.heroPerPop);
    if (heroes >= maxHeroes)
        return;
    var candidates = [];
    for (var j = 0; j < entities.length; j++) {
        var e = entities[j];
        if (e.dead || !SPECIES[e.sp].build)
            continue;
        if (e.heroDeeds < WORLD_RULES.heroDeedThreshold)
            continue;
        if (isRulerRole(e.role) || e.role === 'tiran' || e.role === 'pahlawan')
            continue; // penguasa & sesama legenda tidak diangkat
        if (e.role && ROLE_EVENT_ONLY.indexOf(e.role) >= 0)
            continue; // santo/nabi tetap pada perannya
        candidates.push({ e: e, idx: j });
    }
    candidates.sort(function (a, b) { return (b.e.heroDeeds - a.e.heroDeeds) || (a.idx - b.idx); });
    for (var ci = 0; ci < candidates.length && heroes < maxHeroes; ci++) {
        var c = candidates[ci].e;
        grantRole(c, 'pahlawan');
        addDeed(c, '⭐ Perbuatannya melegenda — diangkat sebagai PAHLAWAN');
        saintMetrics.heroes++;
        heroes++;
        addLog('⭐ <b>' + (c.name || 'Seorang warga') + '</b> diangkat sebagai <b>PAHLAWAN</b> — ' + c.heroDeeds + ' perbuatan luar biasa tercatat atas namanya!', 'peran');
    }
}
/* ---------- Tick tahunan & bulanan kesantoan ---------- */
function tickSaintYearly() {
    if (!WORLD_LAWS.roles)
        return; // saklar role MATI: peristiwa role membeku
    if (WORLD_LAWS.sainthood) {
        tickCanonizationYearly();
        tickRelicsYearly();
        tickProphetYearly();
    }
    tickHeroesYearly(); // gerbang heroesTyrants-nya di dalam
}
/** Aura santo & pahlawan — bulanan, murah karena pemegangnya langka. */
function tickSaintMonthly() {
    if (!WORLD_LAWS.roles || !WORLD_LAWS.roleAbilities)
        return;
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead)
            continue;
        if (e.role === 'santo' && WORLD_LAWS.sainthood) {
            forEachNear(e.x, e.y, WORLD_RULES.saintAuraRadius, function (o) {
                if (o.dead || !sameSide(e, o))
                    return;
                if (o.hp < o.maxHp)
                    o.hp = Math.min(o.maxHp, o.hp + WORLD_RULES.saintAuraHeal);
                if (o.sickId === 1 && rngChance(0.1)) {
                    cure(o);
                    o.immuneT = Math.max(o.immuneT, 1);
                }
            });
        }
        else if (e.role === 'pahlawan' && WORLD_LAWS.heroesTyrants) {
            forEachNear(e.x, e.y, 6, function (o) {
                if (o.dead || !sameSide(e, o))
                    return;
                if (o.blessUntil < yearFloat + 1 / 6)
                    o.blessUntil = yearFloat + 1 / 6; // aura moral: ketahanan & semangat sekutu di sekitar
            });
        }
    }
}
