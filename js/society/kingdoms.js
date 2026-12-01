"use strict";
// ============================================================
//  WorldBox Mini — modul: src/society/kingdoms.ts  (FASE 4)
//  Kerajaan, klan, pemimpin, suksesi, loyalitas (Bagian 11).
//  Relasi antar kerajaan disimpan di sini, dipakai diplomacy.ts.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const kingdoms = [];
const clans = [];
let nextKingdomId = 1;
let nextClanId = 1;
const relations = new Map();
const LEADER_TRAITS = ['Adil', 'Serakah', 'Agresif', 'Diplomatis', 'Saleh', 'Cendekia'];
const FLAG_SYMBOLS = ['⚜️', '🦁', '🌙', '☀️', '🦅', '🐉', '🌿', '⚔️', '🏵️', '🐺'];
function kingdomById(id) {
    for (var i = 0; i < kingdoms.length; i++)
        if (kingdoms[i].id === id)
            return kingdoms[i];
    return null;
}
function clanById(id) {
    for (var i = 0; i < clans.length; i++)
        if (clans[i].id === id)
            return clans[i];
    return null;
}
function relKey(a, b) { return a < b ? a + ':' + b : b + ':' + a; }
function getRelation(a, b) {
    if (a < 0 || b < 0 || a === b)
        return null;
    var key = relKey(a, b);
    var r = relations.get(key);
    if (!r) {
        r = { opinion: 0, status: 'damai', truceUntil: 0, warYears: 0, casualtiesA: 0, casualtiesB: 0, tradeYears: 0, pastWar: 0, grievance: 0 };
        relations.set(key, r);
    }
    return r;
}
function kingdomAtWar(kid) {
    var atWar = false;
    relations.forEach(function (r, key) {
        if (r.status !== 'perang')
            return;
        var parts = key.split(':');
        if (parseInt(parts[0], 10) === kid || parseInt(parts[1], 10) === kid)
            atWar = true;
    });
    return atWar;
}
function kingdomSettlements(k) {
    return villages.filter(function (v) { return !v.ruin && v.kingdomId === k.id; });
}
function kingdomStrength(k) {
    var n = 0;
    entities.forEach(function (e) {
        if (e.dead || e.village < 0)
            return;
        var v = villageById(e.village);
        if (v && v.kingdomId === k.id && e.age >= SPECIES[e.sp].adultAge)
            n += e.job === 'prajurit' ? 3 : 1;
    });
    return n;
}
/** Pindahkan permukiman ke kerajaan lain — dompet dikonversi ke simpanan
   koin asing mata uang lama agar invarian uang tetap benar. */
function setKingdom(v, kid) {
    var oldK = v.kingdomId >= 0 ? kingdomById(v.kingdomId) : null;
    var newK = kid >= 0 ? kingdomById(kid) : null;
    var oldCur = oldK ? oldK.currencyId : -1;
    var newCur = newK ? newK.currencyId : -1;
    if (oldCur >= 0 && oldCur !== newCur && v.wallet !== 0) {
        v.foreign[oldCur] = (v.foreign[oldCur] || 0) + v.wallet;
        v.wallet = 0;
    }
    v.kingdomId = kid;
    markVillagePopDirty();
}
function formKingdom(v) {
    var lang = languageById(v.languageId) || protoLanguage(v.sp);
    var name = genWord(lang, irand(2, 3));
    // cari pemimpin: dewasa tertua di permukiman pendiri
    var ruler = null;
    entities.forEach(function (e) {
        if (e.village === v.id && !e.dead && e.age >= SPECIES[e.sp].adultAge) {
            if (!ruler || e.age > ruler.age)
                ruler = e;
        }
    });
    var clan = { id: nextClanId++, name: ruler && ruler.name ? ruler.name : genWord(lang, 2), sp: v.sp };
    clans.push(clan);
    var k = {
        id: nextKingdomId++, name: name, sp: v.sp, capitalId: v.id,
        rulerId: -1, rulerName: ruler ? ruler.name : 'Tetua',
        clanId: clan.id, currencyId: -1, treasury: 0,
        taxRate: 0.10, religionId: v.religionId, languageId: v.languageId,
        cultureId: v.cultureId, leaderTrait: LEADER_TRAITS[irand(0, LEADER_TRAITS.length - 1)],
        warExhaustion: 0, foundedYear: Math.floor(yearFloat)
    };
    if (k.leaderTrait === 'Serakah')
        k.taxRate = 0.18;
    if (k.leaderTrait === 'Adil')
        k.taxRate = 0.08;
    kingdoms.push(k);
    setKingdom(v, k.id);
    v.tier = 4; // ibu kota
    v.flags.palace = true;
    if (ruler)
        ruler.clanId = clan.id;
    // FASE 10: pendiri kerajaan langsung memegang role penguasanya
    // (sinkronisasi tahunan di roles.ts menjaganya tetap tepat satu).
    if (ruler && WORLD_LAWS.roles)
        grantRole(ruler, rulerRoleFor(ruler.sp));
    // permukiman sejenis merdeka di sekitar ikut bergabung
    villages.forEach(function (o) {
        if (o !== v && !o.ruin && o.kingdomId < 0 && o.sp === v.sp && dist2(o.x, o.y, v.x, v.y) < 900) {
            setKingdom(o, k.id);
            o.loyalty = 70;
        }
    });
    addLog('👑 Kerajaan <b>' + k.name + '</b> berdiri! Ibu kota ' + v.name + ', dipimpin <b>' + k.rulerName + '</b> (' + k.leaderTrait + ').', 'kerajaan');
    return k;
}
function tickKingdomsYearly() {
    // loyalitas bergerak 5 poin/tahun menuju target (Bagian 11)
    for (var i = 0; i < villages.length; i++) {
        var v = villages[i];
        if (v.ruin || v.kingdomId < 0)
            continue;
        var k = kingdomById(v.kingdomId);
        if (!k) {
            setKingdom(v, -1);
            continue;
        }
        var cap = villageById(k.capitalId);
        var target = 60
            + (cap && v.languageId === k.languageId ? 10 : 0)
            + (k.religionId >= 0 && v.religionId === k.religionId ? 10 : 0)
            + (v.cultureId === k.cultureId ? 5 : 0)
            - (cap ? Math.sqrt(dist2(v.x, v.y, cap.x, cap.y)) / 4 : 0)
            - Math.max(0, k.taxRate * 100 - 10)
            - (v.starveMonths >= 3 ? 20 : 0)
            - k.warExhaustion / 5
            + eraLoyaltyFlat()
            // FASE 12: istana (tiran menekan, raja adil menenangkan — court.ts,
            // 0 bila saklar role mati) & loyalitas dasar ras minoritas di
            // kerajaan multi-ras (spek 8.1; ketidakpuasan berat mengalir ke
            // jalur pemberontakan yang sudah ada di bawah).
            + courtLoyaltyMod(k)
            - (WORLD_LAWS.raceRelations && v.sp !== k.sp ? WORLD_RULES.minorityLoyaltyPenalty : 0);
        v.loyalty = clamp(v.loyalty + clamp(target - v.loyalty, -5, 5), 0, 100);
        spreadOfficialLanguage(v, k);
        // pemberontakan: loyalitas < 25 selama 2 tahun → 20%/tahun memisahkan diri
        if (WORLD_LAWS.rebellion && v.loyalty < 25 && v.id !== k.capitalId) {
            v.loyaltyLowYears++;
            if (v.loyaltyLowYears >= 2 && rngChance(0.2 * (eraNow === 'kekacauan' ? 2 : 1))) {
                setKingdom(v, -1);
                v.loyalty = 50;
                v.loyaltyLowYears = 0;
                addLog('🔥 <b>' + v.name + '</b> memberontak dan memisahkan diri dari ' + k.name + '!', 'kerajaan');
            }
        }
        else
            v.loyaltyLowYears = 0;
    }
    // suksesi & kerajaan runtuh
    for (var ki = kingdoms.length - 1; ki >= 0; ki--) {
        var kk = kingdoms[ki];
        var mine = kingdomSettlements(kk);
        if (mine.length === 0) {
            // FASE 12: lepaskan SEMUA permukiman yang masih menunjuk kerajaan
            // ini — termasuk reruntuhan (kingdomSettlements menyaringnya) —
            // SEBELUM kerajaan dihapus. Tanpa ini dompet reruntuhan menggantung
            // pada kingdomId yang hilang: setKingdom sesudahnya tak bisa lagi
            // mengonversi dompetnya ke simpanan asing, dan koinnya terhitung
            // ke mata uang yang salah (sumber penyimpangan invarian per mata uang).
            villages.forEach(function (v) { if (v.kingdomId === kk.id)
                setKingdom(v, -1); });
            // kerajaan runtuh: kas mata uangnya hangus (dicatat agar invarian benar)
            if (kk.currencyId >= 0) {
                var cur = currencyById(kk.currencyId);
                if (cur && kk.treasury !== 0) {
                    cur.circulating -= kk.treasury;
                    kk.treasury = 0;
                }
            }
            addLog('🏳️ Kerajaan <b>' + kk.name + '</b> runtuh dan hilang dari peta.', 'kerajaan');
            kingdoms.splice(ki, 1);
            continue;
        }
        if (!villageById(kk.capitalId) || villageById(kk.capitalId).kingdomId !== kk.id) {
            kk.capitalId = mine[0].id;
        }
        // pemimpin masih hidup?
        var alive = false;
        entities.forEach(function (e) { if (!e.dead && e.name === kk.rulerName && e.village >= 0) {
            var vv = villageById(e.village);
            if (vv && vv.kingdomId === kk.id)
                alive = true;
        } });
        if (!alive) {
            // suksesi: FASE 12 — bila sistem role menyala, pewaris dipilih per
            // tipe pemerintahan ras penguasa (court.ts pickHeirForKingdom:
            // turun-temurun/dewan/duel/pemilihan/tertua/alfa/terlicik);
            // 'turun-temurun' di sana mereplikasi pilihan lama di bawah ini,
            // yang tetap berjalan persis sama bila saklar role MATI.
            var heir = null;
            if (WORLD_LAWS.roles) {
                heir = pickHeirForKingdom(kk);
            }
            else {
                // jalur lama: tetua klan penguasa → kalau tidak ada, perebutan takhta (tetua kerajaan)
                entities.forEach(function (e) {
                    if (e.dead || e.village < 0 || e.age < SPECIES[e.sp].adultAge)
                        return;
                    var vv = villageById(e.village);
                    if (!vv || vv.kingdomId !== kk.id)
                        return;
                    if (e.clanId === kk.clanId && (!heir || e.age > heir.age))
                        heir = e;
                });
                if (!heir) {
                    entities.forEach(function (e) {
                        if (e.dead || e.village < 0 || e.age < SPECIES[e.sp].adultAge)
                            return;
                        var vv = villageById(e.village);
                        if (vv && vv.kingdomId === kk.id && (!heir || e.age > heir.age))
                            heir = e;
                    });
                }
            }
            if (heir) {
                var oldName = kk.rulerName;
                kk.rulerName = heir.name || 'Tetua';
                if (heir.clanId >= 0)
                    kk.clanId = heir.clanId;
                kk.leaderTrait = LEADER_TRAITS[irand(0, LEADER_TRAITS.length - 1)];
                addLog('👑 Takhta <b>' + kk.name + '</b>: ' + oldName + ' mangkat, digantikan <b>' + kk.rulerName + '</b> (' + kk.leaderTrait + ').', 'kerajaan');
            }
        }
        // kelelahan perang pulih saat damai
        if (!kingdomAtWar(kk.id) && kk.warExhaustion > 0)
            kk.warExhaustion = Math.max(0, kk.warExhaustion - 5);
    }
}
