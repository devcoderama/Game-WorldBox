"use strict";
// ============================================================
//  WorldBox Mini — modul: src/society/court.ts  (FASE 12)
//  Istana, dekrit, suksesi per tipe pemerintahan, Tiran, dan
//  INTRIK (kontrak pembunuhan & mata-mata — spek 7.4 & 7.5).
//  Prinsip Fase 12 (sama seperti Fase 10/11):
//  - Sistem yang sudah ada TIDAK ditulis ulang: suksesi tetap di
//    kingdoms.ts (file ini hanya menyediakan pemilih pewaris per
//    tipe pemerintahan lewat pickHeirForKingdom), perang/damai
//    tetap di diplomacy.ts (dekrit memanggil declareWarByDecree /
//    makePeaceByDecree di sana), uang hanya PINDAH (bayaran
//    kontrak & dekrit pembangunan: kas → dompet desa).
//  - State intrik hidup di sini (kontrak, dendam lewat
//    Relation.grievance di diplomacy.ts, intel mata-mata) dan ikut
//    disimpan save.ts v5 — nama entity dipakai sebagai kunci
//    kontrak, pola yang sama dengan rulerName kingdoms.ts, jadi
//    tidak ada referensi entity yang bisa menggantung.
//  - Semua undian lewat RNG ber-seed; iterasi urut array.
//  - Saklar: WORLD_LAWS.roles MATI → seluruh file ini membeku;
//    WORLD_LAWS.intrigue MATI → tidak ada kontrak/mata-mata baru
//    dan kontrak aktif dibatalkan; WORLD_LAWS.heroesTyrants MATI →
//    tidak ada Tiran baru.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const contracts = [];
let nextContractId = 1;
const lastDecreeYear = new Map(); // kingdomId -> tahun dekrit terakhir
const lastContractYear = new Map(); // kingdomId -> tahun kontrak terakhir
const tyrannyScore = new Map(); // kingdomId -> skor kekejaman penguasa
const rulerVacancySince = new Map(); // kingdomId -> tahun takhta mulai kosong
const spyIntel = new Map(); // "a>b" -> tahun intel kedaluwarsa
const societyMetrics = {
    dekrit: 0, kontrakDipesan: 0, kontrakSukses: 0, kontrakGagal: 0,
    pemesanTerbongkar: 0, insidenMataMata: 0, mataMataTertangkap: 0,
    tiranLahir: 0, perburuanPenyihir: 0, krisisSuksesi: 0
};
function resetCourtState() {
    contracts.length = 0;
    nextContractId = 1;
    lastDecreeYear.clear();
    lastContractYear.clear();
    tyrannyScore.clear();
    rulerVacancySince.clear();
    spyIntel.clear();
    societyMetrics.dekrit = 0;
    societyMetrics.kontrakDipesan = 0;
    societyMetrics.kontrakSukses = 0;
    societyMetrics.kontrakGagal = 0;
    societyMetrics.pemesanTerbongkar = 0;
    societyMetrics.insidenMataMata = 0;
    societyMetrics.mataMataTertangkap = 0;
    societyMetrics.tiranLahir = 0;
    societyMetrics.perburuanPenyihir = 0;
    societyMetrics.krisisSuksesi = 0;
}
function serializeCourtState() {
    return {
        contracts: contracts, nextContractId: nextContractId,
        lastDecree: Array.from(lastDecreeYear.entries()), lastContract: Array.from(lastContractYear.entries()),
        tyranny: Array.from(tyrannyScore.entries()), vacancy: Array.from(rulerVacancySince.entries()),
        spyIntel: Array.from(spyIntel.entries()), metrics: societyMetrics
    };
}
function applyCourtState(s) {
    resetCourtState();
    if (!s || typeof s !== 'object')
        return;
    if (Array.isArray(s.contracts))
        s.contracts.forEach(function (c) { if (c && typeof c.targetName === 'string')
            contracts.push(c); });
    if (typeof s.nextContractId === 'number')
        nextContractId = s.nextContractId;
    var fill = function (m, arr) {
        if (Array.isArray(arr))
            arr.forEach(function (p) { if (Array.isArray(p))
                m.set(p[0] | 0, +p[1] || 0); });
    };
    fill(lastDecreeYear, s.lastDecree);
    fill(lastContractYear, s.lastContract);
    fill(tyrannyScore, s.tyranny);
    fill(rulerVacancySince, s.vacancy);
    if (Array.isArray(s.spyIntel))
        s.spyIntel.forEach(function (p) { if (Array.isArray(p))
            spyIntel.set(String(p[0]), +p[1] || 0); });
    if (s.metrics && typeof s.metrics === 'object') {
        Object.keys(societyMetrics).forEach(function (k) {
            var v = s.metrics[k];
            if (typeof v === 'number' && isFinite(v))
                societyMetrics[k] = v;
        });
    }
}
/* ---------- Pencarian entity dalam kerajaan (pola kingdoms.ts) ---------- */
function entityInKingdomByName(kid, name) {
    var best = null;
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || e.village < 0 || e.name !== name)
            continue;
        var v = villageById(e.village);
        if (!v || v.kingdomId !== kid)
            continue;
        if (!best || e.age > best.age)
            best = e;
    }
    return best;
}
function rulerEntityOf(k) {
    return entityInKingdomByName(k.id, k.rulerName);
}
function courtOf(k) {
    var out = { penasihat: null, panglima: null, kepalaPendeta: null, bangsawan: [] };
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || roleKingdomIdOf(e) !== k.id)
            continue;
        if (e.role === 'penasihat' && !out.penasihat)
            out.penasihat = e;
        else if ((e.role === 'panglima' || e.role === 'panglimaPerang') && !out.panglima)
            out.panglima = e;
        else if (e.role === 'pendeta' && (!out.kepalaPendeta || e.roleTier > out.kepalaPendeta.roleTier))
            out.kepalaPendeta = e;
        else if (e.role === 'bangsawan')
            out.bangsawan.push(e);
    }
    return out;
}
/** Pengaruh istana ke target loyalitas (dipakai tickKingdomsYearly):
   Tiran menekan, penguasa Adil berpajak rendah menenangkan.
   0 bila saklar role mati — jalur lama tidak berubah. */
function courtLoyaltyMod(k) {
    if (!WORLD_LAWS.roles)
        return 0;
    var ruler = rulerEntityOf(k);
    if (ruler && ruler.role === 'tiran')
        return -WORLD_RULES.tyrantLoyaltyPenalty;
    if (k.leaderTrait === 'Adil' && k.taxRate <= 0.10)
        return WORLD_RULES.justLoyaltyBonus;
    return 0;
}
/** Dendam diplomatik peristiwa (pembunuhan, relik, intrik) — menempel
   di Relation.grievance, ikut menurunkan opini di diplomacy.ts dan
   pulih grievanceDecay poin per tahun. */
function addGrievance(aId, bId, pts) {
    var r = getRelation(aId, bId);
    if (r)
        r.grievance = (r.grievance || 0) + pts;
}
/* ---------- Suksesi per tipe pemerintahan (spek 5.3) ----------
   Dipanggil kingdoms.ts HANYA bila WORLD_LAWS.roles menyala; bila
   mati, jalur lama kingdoms.ts berjalan persis seperti sebelumnya.
   'turun-temurun' mereplikasi pilihan lama (tetua klan → tetua
   kerajaan) supaya kerajaan Manusia/Dwarf tidak berubah rasa. */
function pickHeirForKingdom(k) {
    var adults = [];
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || e.village < 0 || e.age < SPECIES[e.sp].adultAge)
            continue;
        var v = villageById(e.village);
        if (v && v.kingdomId === k.id)
            adults.push(e);
    }
    if (!adults.length)
        return null;
    var eldestOf = function (pool) {
        var best = null;
        pool.forEach(function (c) { if (!best || c.age > best.age)
            best = c; });
        return best;
    };
    var clanPool = adults.filter(function (c) { return c.clanId === k.clanId; });
    var legacy = eldestOf(clanPool) || eldestOf(adults);
    var rd = raceDefOf(k.sp);
    var gov = rd ? rd.pemerintahan : 'turun-temurun';
    if (gov === 'tertua')
        return eldestOf(adults);
    if (gov === 'dewan') {
        var council = adults.filter(function (c) {
            return hasTrait(c, 'bijak') || c.job === 'cendekia' || c.role === 'pendeta' || c.role === 'penasihat' || c.role === 'pujangga';
        });
        return eldestOf(council) || legacy;
    }
    if (gov === 'duel' || gov === 'alfa') {
        // yang terkuat merebut takhta: gabungan nyawa, serang ras, tingkat & kelas militer
        var bestD = null, bestScore = -1;
        adults.forEach(function (c) {
            var d = roleDefOf(c.role);
            var s = c.maxHp * raceAttackMult(c.sp) + c.roleTier * 10 + (d && d.kelas === 'militer' ? 15 : 0) + (isRulerRole(c.role) ? 5 : 0);
            if (s > bestScore || (s === bestScore && bestD && c.age > bestD.age)) {
                bestScore = s;
                bestD = c;
            }
        });
        return bestD;
    }
    if (gov === 'pemilihan') {
        // warga memilih: bobot dari sifat baik & tingkat peran; undian ber-seed
        var total = 0;
        var weights = adults.map(function (c) {
            var w = 1 + (hasTrait(c, 'saleh') ? 2 : 0) + (hasTrait(c, 'bijak') ? 2 : 0) + Math.max(0, c.roleTier - 1);
            total += w;
            return w;
        });
        var roll = rngNext() * total;
        for (var wi = 0; wi < adults.length; wi++) {
            roll -= weights[wi];
            if (roll <= 0)
                return adults[wi];
        }
        return adults[adults.length - 1];
    }
    if (gov === 'terlicik') {
        var sneaky = adults.filter(function (c) {
            return c.role === 'pembunuh' || c.role === 'bayangan' || c.role === 'pencuri' || c.role === 'pencuriUlung' || c.role === 'matamata';
        });
        if (sneaky.length) {
            var bestS = null;
            sneaky.forEach(function (c) { if (!bestS || c.roleTier > bestS.roleTier || (c.roleTier === bestS.roleTier && c.age > bestS.age))
                bestS = c; });
            return bestS;
        }
        var agile = adults.filter(function (c) { return hasTrait(c, 'lincah'); });
        return eldestOf(agile) || legacy;
    }
    return legacy; // turun-temurun
}
/** FASE 13 — PRATINJAU pewaris untuk panel Kerajaan (TAMPILAN SAJA).
   Meniru cabang pickHeirForKingdom tanpa menyentuh RNG: cabang
   'pemilihan' yang di sana diundi di sini diganti kandidat berbobot
   tertinggi, jadi hasilnya bisa beda tipis dari suksesi sungguhan.
   JANGAN dipakai logika simulasi — suksesi tetap pickHeirForKingdom. */
function previewHeirForKingdom(k) {
    var adults = [];
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || e.village < 0 || e.age < SPECIES[e.sp].adultAge)
            continue;
        var v = villageById(e.village);
        if (v && v.kingdomId === k.id)
            adults.push(e);
    }
    if (!adults.length)
        return null;
    var eldestOf = function (pool) {
        var best = null;
        pool.forEach(function (c) { if (!best || c.age > best.age)
            best = c; });
        return best;
    };
    var clanPool = adults.filter(function (c) { return c.clanId === k.clanId; });
    var legacy = eldestOf(clanPool) || eldestOf(adults);
    var rd = raceDefOf(k.sp);
    var gov = rd ? rd.pemerintahan : 'turun-temurun';
    if (gov === 'tertua')
        return eldestOf(adults);
    if (gov === 'dewan') {
        var council = adults.filter(function (c) {
            return hasTrait(c, 'bijak') || c.job === 'cendekia' || c.role === 'pendeta' || c.role === 'penasihat' || c.role === 'pujangga';
        });
        return eldestOf(council) || legacy;
    }
    if (gov === 'duel' || gov === 'alfa') {
        var bestD = null, bestScore = -1;
        adults.forEach(function (c) {
            var d = roleDefOf(c.role);
            var s = c.maxHp * raceAttackMult(c.sp) + c.roleTier * 10 + (d && d.kelas === 'militer' ? 15 : 0) + (isRulerRole(c.role) ? 5 : 0);
            if (s > bestScore || (s === bestScore && bestD && c.age > bestD.age)) {
                bestScore = s;
                bestD = c;
            }
        });
        return bestD;
    }
    if (gov === 'pemilihan') {
        var bestP = null, bestW = -1;
        adults.forEach(function (c) {
            var w = 1 + (hasTrait(c, 'saleh') ? 2 : 0) + (hasTrait(c, 'bijak') ? 2 : 0) + Math.max(0, c.roleTier - 1);
            if (w > bestW || (w === bestW && bestP && c.age > bestP.age)) {
                bestW = w;
                bestP = c;
            }
        });
        return bestP;
    }
    if (gov === 'terlicik') {
        var sneaky = adults.filter(function (c) {
            return c.role === 'pembunuh' || c.role === 'bayangan' || c.role === 'pencuri' || c.role === 'pencuriUlung' || c.role === 'matamata';
        });
        if (sneaky.length) {
            var bestS = null;
            sneaky.forEach(function (c) { if (!bestS || c.roleTier > bestS.roleTier || (c.roleTier === bestS.roleTier && c.age > bestS.age))
                bestS = c; });
            return bestS;
        }
        var agile = adults.filter(function (c) { return hasTrait(c, 'lincah'); });
        return eldestOf(agile) || legacy;
    }
    return legacy; // turun-temurun
}
/* ---------- Dekrit raja (spek 7.5) ---------- */
function avgKingdomLoyalty(k) {
    var mine = kingdomSettlements(k);
    if (!mine.length)
        return 50;
    var s = 0;
    mine.forEach(function (v) { s += v.loyalty; });
    return s / mine.length;
}
function countRoleInKingdom(kid, ids) {
    var n = 0;
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (!e.dead && e.role && ids.indexOf(e.role) >= 0 && roleKingdomIdOf(e) === kid)
            n++;
    }
    return n;
}
function issueDecree(k) {
    var ruler = rulerEntityOf(k);
    var atWar = kingdomAtWar(k.id);
    var cap = villageById(k.capitalId);
    // 1) damai: kelelahan perang tinggi → dekrit perdamaian
    if (atWar && k.warExhaustion >= 70 && rngChance(0.5)) {
        for (var i = 0; i < kingdoms.length; i++) {
            var o = kingdoms[i];
            if (o.id === k.id)
                continue;
            var r = getRelation(k.id, o.id);
            if (r && r.status === 'perang') {
                makePeaceByDecree(k, o, 'dekrit ' + (ruler ? ruler.name : 'penguasa') + '');
                societyMetrics.dekrit++;
                return true;
            }
        }
    }
    // 2) pajak naik: kas menipis
    if (k.treasury < 50 && k.taxRate <= 0.4 - WORLD_RULES.decreeTaxStep) {
        k.taxRate = Math.min(0.4, k.taxRate + WORLD_RULES.decreeTaxStep);
        if (k.taxRate >= WORLD_RULES.tyrantTaxThreshold)
            tyrannyScore.set(k.id, (tyrannyScore.get(k.id) || 0) + 1);
        addLog('📜 Dekrit <b>' + k.name + '</b>: pajak dinaikkan ke ' + Math.round(k.taxRate * 100) + '% demi mengisi kas.', 'kerajaan');
        societyMetrics.dekrit++;
        return true;
    }
    // 3) pajak turun: rakyat gelisah
    if (avgKingdomLoyalty(k) < 45 && k.taxRate > 0.05) {
        k.taxRate = Math.max(0.02, k.taxRate - WORLD_RULES.decreeTaxStep);
        addLog('📜 Dekrit <b>' + k.name + '</b>: pajak diturunkan ke ' + Math.round(k.taxRate * 100) + '% untuk menenangkan rakyat.', 'kerajaan');
        societyMetrics.dekrit++;
        return true;
    }
    // 4) perang: penguasa agresif menantang tetangga yang dibenci & lebih lemah
    if (!atWar && WORLD_LAWS.war && !WORLD_LAWS.peacefulWorld && WORLD_LAWS.diplomacy && (k.leaderTrait === 'Agresif' || (ruler && ruler.role === 'tiran'))) {
        var myStr = kingdomStrength(k);
        for (var j = 0; j < kingdoms.length; j++) {
            var t = kingdoms[j];
            if (t.id === k.id)
                continue;
            var rel = getRelation(k.id, t.id);
            if (!rel || rel.status === 'perang' || rel.status === 'gencatan')
                continue;
            if (rel.opinion < -20 && myStr >= kingdomStrength(t) * 1.2) {
                declareWarByDecree(k, t, 'dekrit penguasa ' + k.name);
                societyMetrics.dekrit++;
                return true;
            }
        }
    }
    // 5) perburuan penyihir: ada penyihir hitam & (penguasa saleh atau inkuisitor berjaga)
    var dark = countRoleInKingdom(k.id, ['penyihirHitam', 'pemintalKutukan']);
    if (dark > 0 && (k.leaderTrait === 'Saleh' || countRoleInKingdom(k.id, ['inkuistor']) > 0) && rngChance(0.4)) {
        var stripped = 0;
        for (var di = 0; di < entities.length; di++) {
            var de = entities[di];
            if (!de.dead && (de.role === 'penyihirHitam' || de.role === 'pemintalKutukan') && roleKingdomIdOf(de) === k.id) {
                stripRole(de);
                addDeed(de, '🔥 Perannya dicabut dalam perburuan penyihir kerajaan');
                stripped++;
            }
        }
        if (stripped > 0) {
            tyrannyScore.set(k.id, (tyrannyScore.get(k.id) || 0) + 1);
            societyMetrics.perburuanPenyihir += stripped;
            societyMetrics.dekrit++;
            addLog('🔥 Dekrit <b>' + k.name + '</b>: <b>perburuan penyihir</b>! ' + stripped + ' penyihir hitam dicabut perannya.', 'intrik');
            return true;
        }
    }
    // 6) pembangunan: kas berlebih → bangun di ibu kota (uang PINDAH ke dompet ibu kota, seperti upah)
    if (cap && k.currencyId >= 0 && k.treasury >= WORLD_RULES.decreeBuildCost + 100) {
        k.treasury -= WORLD_RULES.decreeBuildCost;
        cap.wallet += WORLD_RULES.decreeBuildCost;
        var built = '';
        if (!cap.flags.barracks && cap.tier >= 2) {
            cap.flags.barracks = true;
            built = 'barak';
        }
        else if (!cap.flags.temple && cap.tier >= 2) {
            cap.flags.temple = true;
            built = 'kuil';
        }
        else {
            var hp = findLandNear(cap.x, cap.y, [GRASS, FOREST, SAND, SNOW]);
            if (hp && !houseAt(hp.x, hp.y) && dist2(hp.x, hp.y, cap.x, cap.y) < 110) {
                cap.houses.push(hp);
                built = 'rumah baru';
            }
        }
        if (built) {
            addLog('📜 Dekrit <b>' + k.name + '</b>: pembangunan ' + built + ' di ' + cap.name + ' dibiayai kas kerajaan.', 'kerajaan');
            societyMetrics.dekrit++;
            return true;
        }
        k.treasury += WORLD_RULES.decreeBuildCost;
        cap.wallet -= WORLD_RULES.decreeBuildCost; // batal — kembalikan persis
    }
    // 7) nasihat penasihat: riset budaya (pelan, tanpa kronik agar tidak bising)
    var court = courtOf(k);
    if (court.penasihat && rngChance(0.3)) {
        var cult = cultureById(k.cultureId);
        if (cult) {
            cult.researchPoints += 25;
            societyMetrics.dekrit++;
            return true;
        }
    }
    return false;
}
/* ---------- Tiran (spek 6.2 & 7.5) ---------- */
function tickTyranny(k) {
    var score = tyrannyScore.get(k.id) || 0;
    if (k.taxRate >= WORLD_RULES.tyrantTaxThreshold)
        score += 1;
    else if (score > 0)
        score -= 1; // penguasa melunak → skor pulih pelan
    tyrannyScore.set(k.id, score);
    if (!WORLD_LAWS.heroesTyrants)
        return;
    if (score < WORLD_RULES.tyrantScoreThreshold)
        return;
    var ruler = rulerEntityOf(k);
    if (ruler && isRulerRole(ruler.role)) {
        grantRole(ruler, 'tiran');
        addDeed(ruler, '💀 Kekejamannya mengubahnya menjadi TIRAN');
        addLog('💀 Penguasa <b>' + k.name + '</b>, <b>' + ruler.name + '</b>, kini ditakuti sebagai <b>TIRAN</b> — pajak mencekik & teror merajalela. Loyalitas rakyat anjlok.', 'peran');
        societyMetrics.tiranLahir++;
        tyrannyScore.set(k.id, Math.floor(WORLD_RULES.tyrantScoreThreshold / 2)); // jangan memicu ulang tiap tahun
    }
}
/* ---------- Kekosongan takhta (krisis suksesi, spek 12.6) ---------- */
function tickVacancy(k) {
    var ruler = rulerEntityOf(k);
    if (ruler) {
        rulerVacancySince.delete(k.id);
        return;
    }
    // suksesi biasa di kingdoms.ts sudah mencoba tiap tahun; di sini hanya
    // kekosongan yang BERKEPANJANGAN yang dipaksa selesai.
    if (!rulerVacancySince.has(k.id)) {
        rulerVacancySince.set(k.id, Math.floor(yearFloat));
        return;
    }
    var since = rulerVacancySince.get(k.id);
    if (Math.floor(yearFloat) - since < WORLD_RULES.rulerVacancyMaxYears)
        return;
    // paksa: angkat warga tertua yang hampir dewasa sebagai pemangku takhta
    var best = null;
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || e.village < 0 || e.age < SPECIES[e.sp].adultAge * 0.6)
            continue;
        var v = villageById(e.village);
        if (v && v.kingdomId === k.id && (!best || e.age > best.age))
            best = e;
    }
    if (best) {
        var b = best;
        k.rulerName = b.name || 'Pemangku Takhta';
        if (b.clanId >= 0)
            k.clanId = b.clanId;
        k.leaderTrait = LEADER_TRAITS[irand(0, LEADER_TRAITS.length - 1)];
        rulerVacancySince.delete(k.id);
        societyMetrics.krisisSuksesi++;
        addLog('⚠️ Krisis suksesi <b>' + k.name + '</b> berakhir darurat: <b>' + k.rulerName + '</b> diangkat sebagai pemangku takhta.', 'kerajaan');
    }
    else {
        // tak ada warga yang bisa memimpin sama sekali → kerajaan bubar
        kingdomSettlements(k).forEach(function (v) { setKingdom(v, -1); v.loyalty = 50; });
        rulerVacancySince.delete(k.id);
        societyMetrics.krisisSuksesi++;
        addLog('⚠️ Krisis suksesi <b>' + k.name + '</b>: tak ada pewaris — kerajaan bubar, permukimannya merdeka.', 'kerajaan');
    }
}
/* ---------- Kontrak pembunuhan (spek 7.4) ---------- */
function activeContractsOf(kid) {
    var n = 0;
    for (var i = 0; i < contracts.length; i++)
        if (contracts[i].clientK === kid)
            n++;
    return n;
}
/** Dipakai roles.ts trimRolesToQuota: pembunuh yang sedang menjalankan
 *  kontrak aktif tidak dicabut perannya oleh kuota di tengah perjalanan —
 *  kontrak beresolusi dulu (sukses/gagal/gugur), sesudah itu kuota
 *  berlaku lagi seperti biasa. */
function isActiveContractAssassin(e) {
    if (e.role !== 'pembunuh' && e.role !== 'bayangan')
        return false;
    var kid = roleKingdomIdOf(e);
    if (kid < 0)
        return false;
    for (var i = 0; i < contracts.length; i++) {
        if (contracts[i].clientK === kid && contracts[i].assassinName === e.name)
            return true;
    }
    return false;
}
function findAssassin(kid) {
    var best = null;
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || (e.role !== 'pembunuh' && e.role !== 'bayangan'))
            continue;
        if (roleKingdomIdOf(e) !== kid)
            continue;
        if (!best || e.roleTier > best.roleTier)
            best = e;
    }
    return best;
}
/** Target kontrak paling berharga di kerajaan sasaran: penguasa →
   panglima → penyihir agung → santo → bangsawan. */
function findContractTarget(tk) {
    var ruler = rulerEntityOf(tk);
    if (ruler)
        return ruler;
    var prio = ['panglima', 'panglimaPerang', 'penyihirAgung', 'santo', 'bangsawan'];
    for (var p = 0; p < prio.length; p++) {
        for (var i = 0; i < entities.length; i++) {
            var e = entities[i];
            if (!e.dead && e.role === prio[p] && roleKingdomIdOf(e) === tk.id)
                return e;
        }
    }
    return null;
}
/** Pesan kontrak. Dipakai AI tahunan & alat uji/debug — aturan batas
   (maks aktif, jeda, bayaran dari kas) berlaku untuk keduanya. */
function orderContract(client, targetK, charge) {
    if (!WORLD_LAWS.intrigue || !WORLD_LAWS.roles)
        return false;
    if (client.id === targetK.id)
        return false;
    if (activeContractsOf(client.id) >= WORLD_RULES.contractMaxActive)
        return false;
    var last = lastContractYear.get(client.id);
    if (typeof last === 'number' && Math.floor(yearFloat) - last < WORLD_RULES.contractMinGapYears)
        return false;
    var assassin = findAssassin(client.id);
    if (!assassin)
        return false;
    var target = findContractTarget(targetK);
    if (!target)
        return false;
    if (charge) {
        if (client.currencyId < 0 || client.treasury < WORLD_RULES.contractCost)
            return false;
        client.treasury -= WORLD_RULES.contractCost; // bayaran: kas → dompet desa asal pembunuh (PINDAH uang)
        var av = assassin.village >= 0 ? villageById(assassin.village) : null;
        if (av)
            av.wallet += WORLD_RULES.contractCost;
        else
            client.treasury += WORLD_RULES.contractCost; // pembunuh tanpa desa — batalkan pembayaran
    }
    var capA = villageById(client.capitalId), capB = villageById(targetK.capitalId);
    var travel = 0.5;
    if (capA && capB)
        travel = clamp(Math.sqrt(dist2(capA.x, capA.y, capB.x, capB.y)) / 60, 0.25, 2);
    contracts.push({
        id: nextContractId++, clientK: client.id, targetK: targetK.id,
        targetName: target.name, targetRole: target.role,
        assassinName: assassin.name, assassinTier: assassin.roleTier,
        assassinSneaky: hasTrait(assassin, 'lincah'),
        resolveYear: yearFloat + travel
    });
    societyMetrics.kontrakDipesan++;
    return true;
}
/** Pintu uji & (nanti) alat dewa: pesan kontrak tanpa undian motif AI. */
function debugOrderContract(clientId, targetId) {
    var a = kingdomById(clientId), b = kingdomById(targetId);
    if (!a || !b)
        return false;
    return orderContract(a, b, false);
}
function resolveContract(c) {
    var client = kingdomById(c.clientK), targetK = kingdomById(c.targetK);
    lastContractYear.set(c.clientK, Math.floor(yearFloat));
    if (!client || !targetK)
        return;
    var assassin = entityInKingdomByName(c.clientK, c.assassinName);
    if (!assassin || (assassin.role !== 'pembunuh' && assassin.role !== 'bayangan'))
        return; // pembunuh gugur / kehilangan peran di perjalanan — kontrak gugur diam-diam
    var target = null;
    if (isRulerRole(c.targetRole))
        target = rulerEntityOf(targetK);
    if (!target) {
        var named = entityInKingdomByName(c.targetK, c.targetName);
        if (named && named.role === c.targetRole)
            target = named;
        else if (named && !c.targetRole)
            target = named;
    }
    if (!target || target.dead)
        return; // sasaran sudah tiada — kontrak selesai tanpa kejadian
    var t = target;
    // siluman vs deteksi: penjaga di sekitar sasaran (pengawal/prajurit/role militer)
    var guards = guardsNear(t.x, t.y, WORLD_RULES.contractDetectRadius);
    var p = WORLD_RULES.contractBaseChance
        + WORLD_RULES.contractPerTier * (Math.max(1, c.assassinTier) - 1)
        + (c.assassinSneaky ? 0.08 : 0)
        + (assassin.role === 'bayangan' ? 0.10 : 0)
        - WORLD_RULES.contractGuardPenalty * guards
        - (isRulerRole(t.role) ? 0.05 : 0);
    p = clamp(p, 0.05, 0.95);
    var exposed = rngChance(WORLD_RULES.contractExposeChance);
    if (rngChance(p)) {
        // SUKSES — kematian diproses jalur normal stepWorld; bila penguasa,
        // krisis suksesinya dijalankan kingdoms.ts (bukan jalur baru).
        t.dead = true;
        societyMetrics.kontrakSukses++;
        addDeed(assassin, '🗡️ Menyelesaikan kontrak: ' + (t.name || 'sasaran') + ' tewas');
        if (isRulerRole(t.role))
            addGrievance(c.targetK, c.clientK, Math.round(WORLD_RULES.grievanceAssassination * 0.5)); // kecurigaan walau tak terbukti
        if (exposed) {
            societyMetrics.pemesanTerbongkar++;
            addGrievance(c.targetK, c.clientK, WORLD_RULES.grievanceAssassination);
            addLog('🗡️ <b>' + (t.name || 'Tokoh') + '</b> dari ' + targetK.name + ' ditemukan tewas dibunuh — jejak mengarah ke <b>' + client.name + '</b>! Dendam membara (casus belli).', 'intrik');
        }
        else {
            addLog('🗡️ <b>' + (t.name || 'Tokoh') + '</b> dari ' + targetK.name + ' ditemukan tewas — pembunuhnya lenyap tanpa jejak.', 'intrik');
        }
    }
    else {
        // GAGAL — pembunuh dieksekusi; pemesan mungkin terbongkar
        assassin.dead = true;
        societyMetrics.kontrakGagal++;
        if (exposed) {
            societyMetrics.pemesanTerbongkar++;
            addGrievance(c.targetK, c.clientK, WORLD_RULES.grievanceAssassination);
            addLog('🗡️ Pembunuh bayaran dari <b>' + client.name + '</b> tertangkap & dieksekusi saat mencoba membunuh tokoh ' + targetK.name + ' — pemesannya terbongkar! Opini anjlok.', 'intrik');
        }
        else {
            addLog('🗡️ Seorang pembunuh bayaran tertangkap & dieksekusi di ' + targetK.name + ' — pemesannya tetap misteri.', 'intrik');
        }
    }
}
function tickContractsYearly() {
    if (!WORLD_LAWS.intrigue) {
        contracts.length = 0;
        return;
    } // saklar intrik mati: kontrak aktif dibatalkan, tak ada resolusi
    // eksekusi kontrak yang jatuh tempo (perjalanan selesai)
    for (var i = contracts.length - 1; i >= 0; i--) {
        if (contracts[i].resolveYear <= yearFloat) {
            var c = contracts[i];
            contracts.splice(i, 1);
            resolveContract(c);
        }
    }
    // AI memesan kontrak: kerajaan berperang / penguasa agresif / serakah
    for (var ki = 0; ki < kingdoms.length; ki++) {
        var k = kingdoms[ki];
        if (k.currencyId < 0 || k.treasury < WORLD_RULES.contractCost)
            continue;
        var atWar = kingdomAtWar(k.id);
        if (!atWar && k.leaderTrait !== 'Agresif' && k.leaderTrait !== 'Serakah')
            continue;
        if (!rngChance(WORLD_RULES.contractAiChance))
            continue;
        // sasaran: musuh perang yang paling dibenci; selain itu tetangga beropini terendah
        var targetK = null, worstOp = 999;
        for (var j = 0; j < kingdoms.length; j++) {
            var o = kingdoms[j];
            if (o.id === k.id)
                continue;
            var r = getRelation(k.id, o.id);
            if (!r)
                continue;
            var score = r.status === 'perang' ? r.opinion - 100 : r.opinion;
            if (score < worstOp) {
                worstOp = score;
                targetK = o;
            }
        }
        if (targetK && (atWar || worstOp < -10))
            orderContract(k, targetK, true);
    }
}
/* ---------- Mata-mata (spek 7.4) ---------- */
/** Intel aktif: kerajaan a punya intel segar tentang kerajaan b. */
function spyIntelOn(a, b) {
    var exp = spyIntel.get(a + '>' + b);
    return typeof exp === 'number' && yearFloat < exp;
}
function tickSpiesYearly() {
    if (!WORLD_LAWS.intrigue)
        return;
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || e.role !== 'matamata')
            continue;
        if ((i + Math.floor(yearFloat)) % 2 !== 0)
            continue; // di-stagger: tiap mata-mata bertugas 2 tahun sekali
        var myK = roleKingdomOf(e);
        if (!myK)
            continue;
        // sasaran: kerajaan lain terdekat dari ibu kotanya
        var cap = villageById(myK.capitalId);
        var targetK = null, bd = Infinity;
        for (var j = 0; j < kingdoms.length; j++) {
            var o = kingdoms[j];
            if (o.id === myK.id)
                continue;
            var oc = villageById(o.capitalId);
            var d = cap && oc ? dist2(cap.x, cap.y, oc.x, oc.y) : 9999;
            if (d < bd) {
                bd = d;
                targetK = o;
            }
        }
        if (!targetK)
            continue;
        var tk = targetK;
        if (rngChance(WORLD_RULES.spyCaughtChance)) {
            e.dead = true; // tertangkap & dieksekusi di negeri asing
            societyMetrics.mataMataTertangkap++;
            addGrievance(tk.id, myK.id, Math.round(WORLD_RULES.grievanceSpy * 1.5));
            addLog('👁️ Mata-mata <b>' + myK.name + '</b> tertangkap di ' + tk.name + ' dan dieksekusi — insiden diplomatik!', 'intrik');
            continue;
        }
        spyIntel.set(myK.id + '>' + tk.id, yearFloat + WORLD_RULES.spyIntelYears);
        e.roleXp += 6;
        if (rngChance(WORLD_RULES.spyIncidentChance)) {
            societyMetrics.insidenMataMata++;
            addGrievance(tk.id, myK.id, WORLD_RULES.grievanceSpy);
            addLog('👁️ Aktivitas mata-mata <b>' + myK.name + '</b> di ' + tk.name + ' memicu insiden diplomatik — opini memburuk.', 'intrik');
        }
    }
}
/* ---------- Isi posisi istana yang kosong (promosi bertahap) ---------- */
function fillCourtGaps() {
    for (var ki = 0; ki < kingdoms.length; ki++) {
        var k = kingdoms[ki];
        if (!kingdomAtWar(k.id))
            continue;
        var court = courtOf(k);
        if (court.panglima)
            continue;
        // promosikan militer tingkat tertinggi (ksatria/prajurit senior)
        var best = null;
        for (var i = 0; i < entities.length; i++) {
            var e = entities[i];
            if (e.dead || roleKingdomIdOf(e) !== k.id)
                continue;
            if (e.role !== 'ksatria' && e.role !== 'prajurit')
                continue;
            if (!best || e.roleTier > best.roleTier)
                best = e;
        }
        if (!best || best.roleTier < 3)
            continue;
        var agg = buildRoleAgg();
        var def = roleDefOf(k.sp === 'orc' ? 'panglimaPerang' : 'panglima');
        if (!roleQuotaOk(agg, best, def))
            continue;
        var keepTier = clamp(best.roleTier - 2, 1, WORLD_RULES.roleTierMax);
        grantRole(best, def.id);
        best.roleTier = keepTier;
        addDeed(best, '🎖️ Diangkat memimpin pasukan oleh istana ' + k.name);
        addLog('🎖️ Istana <b>' + k.name + '</b> mengangkat <b>' + (best.name || def.nama) + '</b> sebagai ' + def.nama + ' di tengah perang.', 'peran');
    }
}
/* ---------- Tick tahunan istana & intrik ---------- */
function tickCourtYearly() {
    if (!WORLD_LAWS.roles)
        return; // saklar role MATI: istana & intrik membeku bersama sistem role
    for (var ki = 0; ki < kingdoms.length; ki++) {
        var k = kingdoms[ki];
        tickVacancy(k);
        tickTyranny(k);
        var last = lastDecreeYear.get(k.id);
        if (typeof last !== 'number' || Math.floor(yearFloat) - last >= WORLD_RULES.decreeGapYears) {
            if (issueDecree(k))
                lastDecreeYear.set(k.id, Math.floor(yearFloat));
        }
    }
    fillCourtGaps();
    tickContractsYearly();
    tickSpiesYearly();
}
