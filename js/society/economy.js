"use strict";
// ============================================================
//  WorldBox Mini — modul: src/society/economy.ts  (FASE 3)
//  Permukiman (tingkat, pekerjaan, produksi, kolonisasi, runtuh),
//  mata uang & invarian uang, harga, dan dagang (Bagian 9 & 10).
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const currencies = [];
let nextCurrencyId = 1;
const tradedThisYear = new Set();
const colonizeCd = new Map(); // settlement id -> tahun boleh kolonisasi lagi
const BASE_PRICE = { food: 2, wood: 3, stone: 4, iron: 8, gold: 10 };
const CURRENCY_SYMBOLS = ['◉', '⬢', '✦', '₡', '₽', '¥', '£', '¤'];
const TIER_NAME = ['Kemah', 'Desa', 'Kota kecil', 'Kota', 'Ibu kota'];
function currencyById(id) {
    for (var i = 0; i < currencies.length; i++)
        if (currencies[i].id === id)
            return currencies[i];
    return null;
}
function coinValue(c) {
    return clamp(c.goldReserve * 10 / Math.max(1, c.circulating), 0.25, 2.0);
}
/** Harga barang dalam nilai emas: dasar × clamp(permintaan/pasokan) (Bagian 10). */
function getPrice(good) {
    var supply = 0, demand = 10;
    villages.forEach(function (v) {
        if (v.ruin)
            return;
        supply += v.stock[good] || 0;
    });
    if (good === 'food')
        demand = Math.max(10, entities.length);
    else if (good === 'wood')
        demand = villages.length * 30;
    else
        demand = villages.length * 8;
    return BASE_PRICE[good] * clamp(demand / Math.max(1, supply), 0.5, 3.0);
}
/** Invarian uang (Bagian 10): beredar = kas penerbit + dompet rakyat penerbit + simpanan asing.
   Return selisih terbesar dari semua mata uang (harus ≈ 0). */
function checkMoneyInvariant() {
    var worst = 0;
    currencies.forEach(function (c) {
        var total = 0;
        var issuer = kingdomById(c.issuerId);
        if (issuer && issuer.currencyId === c.id)
            total += issuer.treasury;
        villages.forEach(function (v) {
            // FASE 12: reruntuhan IKUT dihitung — koin di dompet & simpanan
            // asing reruntuhan tetap uang beredar (desa yang dihuni kembali
            // membelanjakannya lagi). Melewatkannya adalah sumber utama
            // "penyimpangan invarian" lama (terukur: selisih fisik total
            // selalu 0, yang bocor hanya penghitungan per mata uang).
            var vk = v.kingdomId >= 0 ? kingdomById(v.kingdomId) : null;
            if (vk && vk.currencyId === c.id)
                total += v.wallet;
            total += v.foreign[c.id] || 0;
        });
        // FASE 11: rampasan yang dibawa bandit (stash) adalah uang beredar juga
        entities.forEach(function (e) { if (e.stashCur === c.id)
            total += e.stash; });
        var diff = Math.abs(total - c.circulating);
        if (diff > worst)
            worst = diff;
    });
    return worst;
}
/* ---------- Permukiman: bulanan ---------- */
function settlementPop(v) { return villagePop(v); }
/** Cache daftar dewasa per permukiman — dibangun 1× per tick bulanan. */
let adultsCache = null;
function buildAdultsCache() {
    adultsCache = new Map();
    entities.forEach(function (e) {
        if (e.village >= 0 && !e.dead && e.age >= SPECIES[e.sp].adultAge) {
            var arr = adultsCache.get(e.village);
            if (!arr) {
                arr = [];
                adultsCache.set(e.village, arr);
            }
            arr.push(e);
        }
    });
}
function settlementAdults(v) {
    if (adultsCache)
        return adultsCache.get(v.id) || [];
    var out = [];
    entities.forEach(function (e) {
        if (e.village === v.id && !e.dead && e.age >= SPECIES[e.sp].adultAge)
            out.push(e);
    });
    return out;
}
function settlementCapacity(v) { return v.houses.length * 4; }
function assignJobs(v) {
    var adults = settlementAdults(v);
    var atWar = v.kingdomId >= 0 && kingdomAtWar(v.kingdomId);
    var cult = cultureById(v.cultureId);
    var soldierShare = atWar ? (cult && cult.traits.indexOf('Pejuang') >= 0 ? 0.30 : 0.15) : 0.05;
    adults.forEach(function (e, i) {
        var f = adults.length > 0 ? i / adults.length : 0;
        if (f < soldierShare)
            e.job = 'prajurit';
        else if (f < soldierShare + 0.40)
            e.job = 'petani';
        else if (f < soldierShare + 0.60)
            e.job = 'penebang';
        else if (f < soldierShare + 0.75)
            e.job = 'penambang';
        else if (f < soldierShare + 0.85)
            e.job = 'pembangun';
        else if (v.flags.market && f < soldierShare + 0.92)
            e.job = 'pedagang';
        else if (v.flags.temple && f < soldierShare + 0.96)
            e.job = 'pendeta';
        else if (v.flags.library)
            e.job = 'cendekia';
        else
            e.job = 'takada';
    });
}
function nearTile(v, want, radius) {
    for (var i = 0; i < 12; i++) {
        var x = clamp(Math.round(v.x + rand(-radius, radius)), 1, TW - 2);
        var y = clamp(Math.round(v.y + rand(-radius, radius)), 1, TH - 2);
        if (tileAt(x, y) === want)
            return { x: x, y: y };
    }
    return null;
}
function tickSettlementsMonthly() {
    buildAdultsCache();
    for (var vi = villages.length - 1; vi >= 0; vi--) {
        var v = villages[vi];
        var pop = settlementPop(v);
        if (pop === 0) {
            if (!v.ruin) {
                v.ruin = true;
                addLog('🏚️ <b>' + v.name + '</b> menjadi reruntuhan — tak ada lagi penghuninya.', 'desa');
            }
            continue;
        }
        if (v.ruin) {
            v.ruin = false;
            addLog('🏘️ Reruntuhan <b>' + v.name + '</b> dihuni kembali.', 'desa');
        }
        // pengembara sejenis di sekitar bergabung
        forEachNear(v.x, v.y, Math.sqrt(WORLD_RULES.villageJoinRadius2), function (e2) {
            if (e2.sp === v.sp && e2.village < 0) {
                e2.village = v.id;
                markVillagePopDirty();
            }
        });
        assignJobs(v);
        var adults = settlementAdults(v);
        var byJob = {};
        adults.forEach(function (e) { byJob[e.job] = (byJob[e.job] || 0) + 1; });
        // --- produksi ---
        var rel = v.religionId >= 0 ? religionById(v.religionId) : null;
        // petani: rawat ladang (±1 ladang per 10 dewasa) & panen
        var farmers = byJob['petani'] || 0;
        if (farmers > 0) {
            var wantFarms = Math.ceil(adults.length / 10);
            var farms = 0;
            for (var fy = Math.max(0, Math.floor(v.y) - 9); fy <= Math.min(TH - 1, Math.floor(v.y) + 9); fy++)
                for (var fx = Math.max(0, Math.floor(v.x) - 9); fx <= Math.min(TW - 1, Math.floor(v.x) + 9); fx++)
                    if (farmLayer[idx(fx, fy)] > 0)
                        farms++;
            if (farms < wantFarms) {
                var fp = nearTile(v, GRASS, 9);
                if (fp && farmLayer[idx(fp.x, fp.y)] === 0) {
                    farmLayer[idx(fp.x, fp.y)] = 1;
                    refreshTile(fp.x, fp.y);
                }
            }
            // panen ladang matang di sekitar
            var harvested = 0;
            for (var hy = Math.max(0, Math.floor(v.y) - 9); hy <= Math.min(TH - 1, Math.floor(v.y) + 9) && harvested < farmers * 2; hy++)
                for (var hx = Math.max(0, Math.floor(v.x) - 9); hx <= Math.min(TW - 1, Math.floor(v.x) + 9) && harvested < farmers * 2; hx++) {
                    var got = harvestFarm(hx, hy);
                    if (got > 0) {
                        var foodMult = eraHarvestMult() * (rel && rel.tenets.indexOf('Panen Suci') >= 0 ? 1.1 : 1) * (droughtActive() ? 0.4 : 1);
                        v.stock.food += got * foodMult;
                        harvested++;
                    }
                }
        }
        // penebang: tebang hutan terdekat → kayu, hanya sesuai kebutuhan stok
        // (maks 1 tile/bulan/permukiman — laju lama 2/bulan memusnahkan hutan peta)
        var cutters = byJob['penebang'] || 0;
        if (cutters > 0 && v.stock.wood < 25 && rngChance(0.5) && !(rel && rel.tenets.indexOf('Penjaga Hutan') >= 0 && rngChance(0.5))) {
            var tp = nearTile(v, FOREST, 11);
            if (tp)
                v.stock.wood += harvestForest(tp.x, tp.y);
        }
        // penambang: batu selalu dapat; bijih dari deposit
        var miners = byJob['penambang'] || 0;
        if (miners > 0) {
            v.stock.stone += Math.min(3, miners) * 0.5;
            for (var mi2 = 0; mi2 < Math.min(2, miners); mi2++) {
                var mp = nearTile(v, MOUNT, 12);
                if (mp) {
                    var mid = idx(mp.x, mp.y);
                    if (oreType[mid] > 0 && oreAmt[mid] > 0) {
                        oreAmt[mid]--;
                        if (oreType[mid] === 1)
                            v.stock.iron += 1;
                        else
                            v.stock.gold += 1;
                        if (oreAmt[mid] <= 0)
                            oreType[mid] = 0;
                    }
                }
            }
        }
        // pembangun: rumah baru bila kayu cukup & populasi menekan
        var builders = byJob['pembangun'] || 0;
        if (builders > 0 && v.stock.wood >= 20 && pop > v.houses.length * 4 - 2 && v.houses.length < WORLD_RULES.villageMaxHouses) {
            var hp2 = findLandNear(v.x, v.y, [GRASS, FOREST, SAND, SNOW]);
            if (hp2 && !houseAt(hp2.x, hp2.y) && dist2(hp2.x, hp2.y, v.x, v.y) < 110) {
                v.houses.push(hp2);
                v.stock.wood -= 20;
            }
        }
        // --- tingkat & bangunan ---
        var newTier = v.tier;
        if (v.houses.length >= 20 && v.flags.market)
            newTier = 3;
        else if (v.houses.length >= 8)
            newTier = 2;
        else if (v.houses.length >= 3)
            newTier = 1;
        if (v.kingdomId >= 0) {
            var kk = kingdomById(v.kingdomId);
            if (kk && kk.capitalId === v.id)
                newTier = 4;
        }
        if (newTier > v.tier) {
            v.tier = newTier;
            if (newTier >= 2 && !v.flags.market) {
                v.flags.market = true;
                addLog('🏪 <b>' + v.name + '</b> kini ' + TIER_NAME[newTier] + ' — pasar dibuka.', 'desa');
            }
            if (newTier >= 2 && !v.flags.temple && rngChance(0.7))
                v.flags.temple = true;
            if (newTier >= 3) {
                v.flags.library = true;
                v.flags.walls = true;
                v.flags.barracks = true;
            }
            if (newTier >= 4)
                v.flags.palace = true;
            if (newTier === 1)
                addLog('🏘️ <b>' + v.name + '</b> tumbuh menjadi Desa.', 'desa');
        }
        // kerajaan lahir dari kota kecil (Bagian 11)
        if (v.tier >= 2 && v.kingdomId < 0)
            formKingdom(v);
        // --- kelaparan ---
        if (v.stock.food <= 0) {
            v.starveMonths++;
            if (v.starveMonths === 3)
                addLog('🍂 <b>' + v.name + '</b> kelaparan — lumbung kosong 3 bulan.', 'desa');
            if (v.starveMonths >= 3 && rngChance(0.3)) {
                // sebagian warga migrasi pergi
                var leavers = 0;
                entities.forEach(function (e) {
                    if (e.village === v.id && leavers < 2 && rngChance(0.3)) {
                        e.village = -1;
                        e.job = 'takada';
                        leavers++;
                    }
                });
                if (leavers)
                    markVillagePopDirty();
            }
        }
        else
            v.starveMonths = 0;
        // --- kolonisasi ---
        var cd = colonizeCd.get(v.id) || 0;
        if (WORLD_LAWS.colonization && Math.floor(yearFloat) >= cd && pop > settlementCapacity(v) * 0.9 && v.stock.food > pop * 2 && pop >= 12) {
            colonize(v);
            colonizeCd.set(v.id, Math.floor(yearFloat) + 5);
        }
    }
    if (WORLD_LAWS.economy)
        tradeMonthly();
}
function colonize(v) {
    var dirx = rand(-1, 1), diry = rand(-1, 1);
    var dist = rand(20, 40);
    var cx = clamp(Math.round(v.x + dirx * dist), 4, TW - 5);
    var cy = clamp(Math.round(v.y + diry * dist), 4, TH - 5);
    var site0 = findLandNear(cx, cy, SPECIES[v.sp].pref);
    if (!site0)
        return;
    var site = site0;
    var settlers = [];
    entities.forEach(function (e) {
        if (e.village === v.id && !e.dead && e.age >= SPECIES[e.sp].adultAge && settlers.length < irand(6, 8))
            settlers.push(e);
    });
    if (settlers.length < 6)
        return;
    settlers.forEach(function (e) { e.x = site.x + rand(-2, 2); e.y = site.y + rand(-2, 2); e.village = -1; });
    markSpatialDirty();
    var nv = foundVillage(settlers[0]);
    settlers.forEach(function (e) { e.village = nv.id; });
    nv.kingdomId = v.kingdomId;
    nv.languageId = v.languageId;
    nv.cultureId = v.cultureId;
    nv.religionId = v.religionId;
    nv.stock.food = Math.min(30, v.stock.food * 0.3);
    v.stock.food -= nv.stock.food;
    markVillagePopDirty();
    addLog('⛵ <b>' + v.name + '</b> mengirim pemukim — permukiman baru <b>' + nv.name + '</b> berdiri.', 'desa');
}
/* ---------- Dagang ---------- */
function markRoad(x0, y0, x1, y1) {
    var steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (var i = 0; i <= steps; i++) {
        var x = Math.round(x0 + (x1 - x0) * i / steps), y = Math.round(y0 + (y1 - y0) * i / steps);
        if (inB(x, y) && isLandT(tileAt(x, y)) && roadLayer[idx(x, y)] === 0) {
            roadLayer[idx(x, y)] = 1;
            refreshTile(x, y);
        }
    }
}
function tradeMonthly() {
    for (var i = 0; i < villages.length; i++) {
        var a = villages[i];
        if (a.ruin)
            continue;
        var popA = settlementPop(a);
        if (a.stock.food < popA * 1.5)
            continue; // hanya yang surplus menjual
        // cari pembeli kekurangan terdekat
        var best = null, bd = 3600;
        for (var j = 0; j < villages.length; j++) {
            var b = villages[j];
            if (b === a || b.ruin)
                continue;
            if (a.kingdomId >= 0 && b.kingdomId >= 0 && a.kingdomId !== b.kingdomId) {
                var rel2 = getRelation(a.kingdomId, b.kingdomId);
                if (rel2 && rel2.status === 'perang')
                    continue;
            }
            var popB = settlementPop(b);
            if (b.stock.food >= popB * 0.5)
                continue;
            var d = dist2(a.x, a.y, b.x, b.y);
            if (d < bd) {
                bd = d;
                best = b;
            }
        }
        if (!best)
            continue;
        var buyer = best;
        var amount = Math.min(a.stock.food - popA, settlementPop(buyer) * 0.5 - buyer.stock.food, 24);
        if (amount <= 0)
            continue;
        a.stock.food -= amount;
        buyer.stock.food += amount;
        tradedThisYear.add(a.id);
        tradedThisYear.add(buyer.id);
        // pembayaran: koin bila pembeli berkerajaan bermata uang, selain itu barter kayu
        var bk = buyer.kingdomId >= 0 ? kingdomById(buyer.kingdomId) : null;
        var price = getPrice('food');
        if (bk && bk.currencyId >= 0) {
            var cur = currencyById(bk.currencyId);
            if (cur && buyer.wallet > 0) {
                var pay = Math.min(buyer.wallet, amount * price / Math.max(0.25, coinValue(cur)));
                buyer.wallet -= pay;
                if (a.kingdomId === buyer.kingdomId)
                    a.wallet += pay; // sesama kerajaan: dompet ke dompet
                else
                    a.foreign[cur.id] = (a.foreign[cur.id] || 0) + pay; // asing: disimpan sebagai koin asing
            }
        }
        else if (buyer.stock.wood >= 3) {
            var woodPay = Math.min(buyer.stock.wood, amount * 0.5);
            buyer.stock.wood -= woodPay;
            a.stock.wood += woodPay;
        }
        // jalan terbentuk di jalur dagang yang dilewati (butuh Perunggu)
        var cultA = cultureById(a.cultureId);
        if (cultA && cultA.techTier >= 1)
            markRoad(Math.round(a.x), Math.round(a.y), Math.round(buyer.x), Math.round(buyer.y));
        diseaseTradeSpread(a, buyer);
    }
}
/* ---------- Tahunan: pajak, cetak koin, upah ---------- */
function tickEconomyYearly() {
    tradedThisYear.clear();
    if (!WORLD_LAWS.economy)
        return;
    kingdoms.forEach(function (k) {
        var cult = cultureById(k.cultureId);
        var cap = villageById(k.capitalId);
        // terbitkan mata uang: ibu kota + budaya Besi (Bagian 10)
        if (k.currencyId < 0 && cap && cap.tier >= 4 && cult && cult.techTier >= 2) {
            var lang = languageById(k.languageId);
            var cname = lang ? genWord(lang, 2) : 'Koin';
            var cur = {
                id: nextCurrencyId++, name: cname, symbol: CURRENCY_SYMBOLS[irand(0, CURRENCY_SYMBOLS.length - 1)],
                color: VILLAGE_COLORS[irand(0, VILLAGE_COLORS.length - 1)], issuerId: k.id,
                circulating: 0, goldReserve: 0, dead: false
            };
            currencies.push(cur);
            k.currencyId = cur.id;
            addLog('🪙 Kerajaan <b>' + k.name + '</b> menerbitkan mata uang <b>' + cur.name + ' (' + cur.symbol + ')</b>.', 'ekonomi');
        }
        var cur2 = k.currencyId >= 0 ? currencyById(k.currencyId) : null;
        if (!cur2 || !cap)
            return;
        // cetak koin: setor bijih emas ibu kota ke cadangan → 10 koin per bijih
        var mintGold = Math.min(Math.floor(cap.stock.gold), 5);
        if (mintGold > 0) {
            cap.stock.gold -= mintGold;
            cur2.goldReserve += mintGold;
            cur2.circulating += mintGold * 10;
            k.treasury += mintGold * 10;
        }
        // pajak tahunan dari dompet rakyat
        var relK = k.religionId >= 0 ? religionById(k.religionId) : null;
        var taxMult = relK && relK.tenets.indexOf('Dagang Berkah') >= 0 ? 1.1 : 1;
        villages.forEach(function (v) {
            if (v.ruin || v.kingdomId !== k.id)
                return;
            var tax = v.wallet * k.taxRate * taxMult;
            v.wallet -= tax;
            k.treasury += tax;
        });
        // upah prajurit & pembangun dari kas → kembali ke dompet rakyat
        var wageBill = 0;
        entities.forEach(function (e) {
            if (e.dead || e.village < 0)
                return;
            var v2 = villageById(e.village);
            if (!v2 || v2.kingdomId !== k.id)
                return;
            if (e.job === 'prajurit' || e.job === 'pembangun')
                wageBill += 4;
        });
        if (wageBill > 0) {
            if (k.treasury >= wageBill) {
                k.treasury -= wageBill;
                // bagi rata ke permukiman asal para pekerja (agregat per permukiman)
                villages.forEach(function (v) {
                    if (v.ruin || v.kingdomId !== k.id)
                        return;
                    var n = 0;
                    entities.forEach(function (e) { if (!e.dead && e.village === v.id && (e.job === 'prajurit' || e.job === 'pembangun'))
                        n++; });
                    if (n > 0)
                        v.wallet += n * 4;
                });
            }
            else {
                // kas kosong: prajurit bubar, loyalitas turun (Bagian 10)
                entities.forEach(function (e) { if (!e.dead && e.job === 'prajurit' && e.village >= 0) {
                    var v3 = villageById(e.village);
                    if (v3 && v3.kingdomId === k.id)
                        e.job = 'takada';
                } });
                villages.forEach(function (v) { if (!v.ruin && v.kingdomId === k.id)
                    v.loyalty = clamp(v.loyalty - 10, 0, 100); });
                // cetak darurat tanpa emas → inflasi (nilai koin turun lewat rumus nilai)
                if (rngChance(0.5)) {
                    cur2.circulating += 50;
                    k.treasury += 50;
                    addLog('📉 Kas <b>' + k.name + '</b> kosong — raja mencetak koin tanpa emas. Inflasi mengintai.', 'ekonomi');
                }
            }
        }
    });
    // mata uang kerajaan runtuh: semua simpanan menyusut 5%/tahun sampai hilang.
    // Jumlah yang dipotong dari simpanan = jumlah pengurang 'beredar' (invarian tetap pas).
    currencies.forEach(function (c) {
        var issuer = kingdomById(c.issuerId);
        if (issuer)
            return;
        c.dead = true;
        var removed = 0;
        villages.forEach(function (v) {
            var f = v.foreign[c.id] || 0;
            if (f > 0) {
                var cut = f * 0.05;
                v.foreign[c.id] = f - cut;
                removed += cut;
            }
        });
        c.circulating -= removed;
        if (c.circulating < 0.01)
            c.circulating = 0;
    });
}
