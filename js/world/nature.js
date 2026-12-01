"use strict";
// ============================================================
//  WorldBox Mini — modul: src/world/nature.ts  (FASE 2)
//  Alam & sumber daya (Bagian 8): evaluasi alam 1× per tahun per
//  tile (bebas FPS), bijih di gunung, ladang, abu vulkanik/bekas
//  bakar, kemunculan kembali hewan yang punah.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
/** Sebar deposit bijih: besi 5% tile gunung (100), emas 3% (50). */
function genOres() {
    oreType.fill(0);
    oreAmt.fill(0);
    for (var i = 0; i < tiles.length; i++) {
        if (tiles[i] === MOUNT) {
            var r = rngNext();
            if (r < 0.03) {
                oreType[i] = 2;
                oreAmt[i] = 50;
            }
            else if (r < 0.08) {
                oreType[i] = 1;
                oreAmt[i] = 100;
            }
        }
    }
}
/** Tebang 1 tile hutan → rumput, hasil 10 kayu. Return kayu didapat. */
function harvestForest(x, y) {
    if (!inB(x, y) || tiles[idx(x, y)] !== FOREST)
        return 0;
    tiles[idx(x, y)] = GRASS;
    refreshTile(x, y);
    return 10;
}
/** Evaluasi alam tahunan — tiap tile kira-kira 1× per tahun (Bagian 8). */
function tickNatureYearly() {
    // abu menipis 1 tahun sekali; habis → hilang
    for (var a = 0; a < ashLayer.length; a++)
        if (ashLayer[a] > 0)
            ashLayer[a]--;
    farmYear.fill(0);
    if (!WORLD_LAWS.natureRegrowth)
        return;
    var mult = seasonGrowthMult() * eraRegrowthMult();
    var land = 0, forest = 0;
    for (var i = 0; i < tiles.length; i++)
        if (tiles[i] >= SAND) {
            land++;
            if (tiles[i] === FOREST)
                forest++;
        }
    var forestRatio = land > 0 ? forest / land : 0;
    for (var y = 0; y < TH; y++) {
        for (var x = 0; x < TW; x++) {
            var id = idx(x, y), t = tiles[id];
            if (t === SAND) {
                if ((tileAt(x + 1, y) === GRASS || tileAt(x - 1, y) === GRASS || tileAt(x, y + 1) === GRASS || tileAt(x, y - 1) === GRASS)
                    && rngChance(0.08 * mult)) {
                    tiles[id] = GRASS;
                    refreshTile(x, y);
                }
            }
            else if (t === GRASS && forestRatio < WORLD_RULES.forestMaxRatio) {
                var fn = 0;
                if (tileAt(x + 1, y) === FOREST)
                    fn++;
                if (tileAt(x - 1, y) === FOREST)
                    fn++;
                if (tileAt(x, y + 1) === FOREST)
                    fn++;
                if (tileAt(x, y - 1) === FOREST)
                    fn++;
                // tuning Fase 7: laju lama (1,5%) kalah lawan penebangan + api —
                // uji 200 tahun menyisakan hutan 0,9%. Tepi hutan kini jauh lebih agresif,
                // dan biji jarak jauh (fn=0) bisa menumbuhkan kantong hutan baru di padang.
                var p = fn >= 2 ? 0.07 : (fn === 1 ? 0.03 : 0.004);
                if (rngChance(p * mult)) {
                    tiles[id] = FOREST;
                    forest++;
                    forestRatio = land > 0 ? forest / land : 0;
                    refreshTile(x, y);
                }
            }
        }
    }
    // hewan punah bisa muncul lagi: 5%/tahun sepasang di habitatnya —
    // HANYA bila spesies itu pernah hidup di dunia ini (pernah diturunkan
    // pemain). Dunia yang belum pernah disentuh dewa tetap kosong.
    var per = {};
    entities.forEach(function (e) { per[e.sp] = (per[e.sp] || 0) + 1; });
    ['domba', 'serigala'].forEach(function (sp) {
        if (!per[sp] && everLivedSpecies.has(sp) && rngChance(0.10)) {
            var p = findLandNear(irand(10, TW - 11), irand(10, TH - 11), SPECIES[sp].pref);
            // kelompok kecil, bukan sepasang — uji: sepasang selalu musnah sebelum berkembang biak
            if (p) {
                spawnCluster(sp, p.x, p.y, sp === 'domba' ? 6 : 4);
                addLog('🐾 Sekelompok <b>' + SPECIES[sp].name + '</b> muncul kembali di habitatnya setelah sempat punah.', 'alam');
            }
        }
    });
}
/** Ladang tumbuh 1 tahap per bulan (tidak di musim Dingin), matang di tahap 5. */
const farmYear = new Uint8Array(TW * TH); // panen tahun ini per tile (maks 2)
function tickFarmsMonthly() {
    if (currentSeason() === 'dingin')
        return;
    for (var i = 0; i < farmLayer.length; i++) {
        if (farmLayer[i] >= 1 && farmLayer[i] < 5)
            farmLayer[i]++;
    }
}
/** Panen 1 ladang matang → 3 makanan. Return makanan didapat. */
function harvestFarm(x, y) {
    var id = idx(x, y);
    if (farmLayer[id] !== 5 || farmYear[id] >= 2)
        return 0;
    farmLayer[id] = 1;
    farmYear[id]++;
    refreshTile(x, y);
    return 3;
}
