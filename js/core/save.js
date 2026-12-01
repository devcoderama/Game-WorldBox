"use strict";
// ============================================================
//  WorldBox Mini — modul: src/core/save.ts  (FASE 7)
//  Simpan/muat dunia (menutup masalah #6): ekspor & impor file
//  JSON + slot simpan cepat di memori. Memuat versi skema, seed,
//  state RNG, waktu, semua layer, entity, permukiman, kerajaan,
//  bahasa, agama, budaya, mata uang, relasi, era, dan Hukum Dunia —
//  sehingga simpan → muat → lanjut menghasilkan dunia yang identik.
//  Catatan platform: autosave localStorage tidak dipakai di
//  artifact ini (penyimpanan per-perangkat mudah terhapus); ekspor
//  file adalah jalur simpan permanennya.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
/* Versi skema simpanan. v2 (Fase 8): entity membawa field role
   (role, roleTier, roleXp, mana, manaMax, abilityCd). v3 (Fase 10):
   entity membawa deeds (3 perbuatan terakhir pemegang role).
   v4 (Fase 11): entity membawa school, fxAtk, fxDef, fxUntil,
   blessUntil, stash, stashCur; desa membawa flags.mageTower.
   v5 (Fase 12): entity membawa careDeeds & heroDeeds; state
   masyarakat (kontrak, dekrit, tiran, intel, relik, martir, metrik)
   disimpan di kunci society; urutan set tile terbakar (burning)
   disimpan apa adanya — dibangun ulang dari layer api mengubah
   URUTAN pemrosesan api dan menggeser urutan undian RNG sesudah
   muat (salah satu sumber penyimpangan kelanjutan simpan→muat).
   Simpanan v1–v4 tetap diterima — field baru diisi default, dan
   untuk v<4 pengali HP role (statMod.hp) diterapkan sekali saat
   muat karena di versi itu maxHp belum memuat pengali tersebut. */
const SAVE_VERSION = 5;
let quickSave = '';
function serializeWorld() {
    var data = {
        version: SAVE_VERSION,
        seed: seed,
        rngState: rngGetState(),
        yearFloat: yearFloat,
        lastPreset: lastPreset,
        tiles: Array.from(tiles),
        shade: Array.from(shade),
        fireT: Array.from(fireT),
        road: Array.from(roadLayer),
        snow: Array.from(snowLayer),
        ash: Array.from(ashLayer),
        farm: Array.from(farmLayer),
        farmYear: Array.from(farmYear),
        flood: Array.from(floodLayer),
        oreType: Array.from(oreType),
        oreAmt: Array.from(oreAmt),
        entities: entities.map(function (e) {
            return {
                sp: e.sp, x: e.x, y: e.y, tx: e.tx, ty: e.ty, hp: e.hp, maxHp: e.maxHp,
                age: e.age, maxAge: e.maxAge, hunger: e.hunger, think: e.think, atkCd: e.atkCd,
                reproCd: e.reproCd, poison: e.poison, village: e.village, wob: e.wob, dead: e.dead,
                preyIdx: e.preyRef ? entities.indexOf(e.preyRef) : -1,
                sex: e.sex, preg: e.preg, traits: e.traits, name: e.name, clanId: e.clanId, job: e.job,
                sickId: e.sickId, sickPhase: e.sickPhase, sickT: e.sickT, sickWillDie: e.sickWillDie, immuneT: e.immuneT,
                grazeMult: e.grazeMult,
                role: e.role, roleTier: e.roleTier, roleXp: e.roleXp, mana: e.mana, manaMax: e.manaMax, abilityCd: e.abilityCd,
                deeds: e.deeds,
                school: e.school, fxAtk: e.fxAtk, fxDef: e.fxDef, fxUntil: e.fxUntil, blessUntil: e.blessUntil,
                stash: e.stash, stashCur: e.stashCur,
                careDeeds: e.careDeeds, heroDeeds: e.heroDeeds
            };
        }),
        villages: villages,
        kingdoms: kingdoms,
        clans: clans,
        relations: Array.from(relations.entries()),
        currencies: currencies,
        languages: languages,
        religions: religions,
        cultures: cultures,
        counters: {
            nextKingdomId: nextKingdomId, nextClanId: nextClanId, nextCurrencyId: nextCurrencyId,
            nextLanguageId: nextLanguageId, nextReligionId: nextReligionId, nextCultureId: nextCultureId,
            villageColorIdx: villageColorIdx
        },
        usedNames: Array.from(usedNames),
        everLived: Array.from(everLivedSpecies), // FASE 12 (perbaikan 12.5): registry "pernah hidup" disimpan persis — lihat applySave
        burning: Array.from(burningTiles), // FASE 12: urutan penyalaan dipertahankan persis (lihat catatan versi)
        society: { court: serializeCourtState(), saint: serializeSaintState() }, // FASE 12: istana, intrik, kesantoan
        traded: Array.from(tradedThisYear),
        colonizeCd: Array.from(colonizeCd.entries()),
        activeEvents: activeEvents,
        era: { now: eraNow, left: eraYearsLeft, locked: eraLocked },
        misc: { droughtUntil: droughtUntil, stormMonthsLeft: stormMonthsLeft, bigCooldownUntil: bigCooldownUntil, weatherNow: weatherNow,
            fireTimer: fireTimer, villageTimer: villageTimer, lastMonthIdx: lastMonthIdx, lastYearIdx: lastYearIdx,
            // cache dewasa per permukiman ikut disimpan: isinya snapshot tick
            // bulanan terakhir; kalau sesudah muat dibangun ulang segar,
            // keputusan berbasis daftar dewasa bisa menyimpang dari run lurus
            adultsCache: adultsCache ? Array.from(adultsCache.entries()).map(function (en) { return [en[0], en[1].map(function (x) { return entities.indexOf(x); })]; }) : null },
        laws: WORLD_LAWS,
        popHistory: popHistory
    };
    return JSON.stringify(data);
}
/** Escape semua string dalam data simpanan impor. Nama & teks dari file JSON
 *  mengalir ke innerHTML panel/kronik/inspeksi — tanpa escape, file simpanan
 *  bajakan yang dibagikan antar pemain bisa menyuntikkan markup/script ke
 *  peramban siapa pun yang mengimpornya (XSS). Nama sah bawaan game tidak
 *  mengandung karakter <>&"' sehingga escape ini no-op untuk file normal. */
function sanitizeSaveStrings(v, depth) {
    if (depth > 14)
        return v;
    if (typeof v === 'string') {
        return v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    if (Array.isArray(v)) {
        for (var i = 0; i < v.length; i++)
            v[i] = sanitizeSaveStrings(v[i], depth + 1);
        return v;
    }
    if (v && typeof v === 'object') {
        var ks = Object.keys(v);
        for (var j = 0; j < ks.length; j++)
            v[ks[j]] = sanitizeSaveStrings(v[ks[j]], depth + 1);
        return v;
    }
    return v;
}
function applySave(json) {
    var data;
    try {
        data = JSON.parse(json);
    }
    catch (err) {
        addLog('⚠️ File simpanan <b>rusak</b> — bukan JSON yang valid. Muat dibatalkan.', 'umum');
        return false;
    }
    data = sanitizeSaveStrings(data, 0);
    if (!data || (data.version !== SAVE_VERSION && data.version !== 1 && data.version !== 2 && data.version !== 3 && data.version !== 4) || !Array.isArray(data.tiles) || data.tiles.length !== TW * TH || !Array.isArray(data.entities)) {
        addLog('⚠️ File simpanan <b>tidak cocok</b> (versi skema / ukuran dunia berbeda). Muat dibatalkan.', 'umum');
        return false;
    }
    seedRng(data.seed | 0);
    rngSetState(data.rngState | 0);
    yearFloat = data.yearFloat;
    lastPreset = data.lastPreset || 'kepulauan';
    tiles.set(data.tiles);
    shade.set(data.shade);
    fireT.set(data.fireT);
    roadLayer.set(data.road);
    snowLayer.set(data.snow);
    ashLayer.set(data.ash);
    farmLayer.set(data.farm);
    farmYear.set(data.farmYear);
    floodLayer.set(data.flood);
    oreType.set(data.oreType);
    oreAmt.set(data.oreAmt);
    entities.length = 0;
    everLivedSpecies.clear(); // dibangun ulang dari makhluk yang termuat di bawah
    data.entities.forEach(function (raw) {
        var e = raw;
        e.preyRef = null;
        if (typeof e.grazeMult !== 'number')
            e.grazeMult = 1;
        // Simpanan v1 (sebelum Fase 8) tidak punya field role — isi default
        // yang sama persis dengan spawnCritter agar dunia lama tetap termuat.
        if (typeof e.role !== 'string')
            e.role = '';
        if (typeof e.roleTier !== 'number')
            e.roleTier = 0;
        if (typeof e.roleXp !== 'number')
            e.roleXp = 0;
        if (typeof e.mana !== 'number')
            e.mana = 0;
        if (typeof e.manaMax !== 'number')
            e.manaMax = 0;
        if (!e.abilityCd || typeof e.abilityCd !== 'object' || Array.isArray(e.abilityCd))
            e.abilityCd = {};
        // Simpanan v1/v2 (sebelum Fase 10) tidak punya deeds — isi default.
        if (!Array.isArray(e.deeds))
            e.deeds = [];
        else
            e.deeds = e.deeds.filter(function (d) { return typeof d === 'string'; }).slice(0, 3);
        // Simpanan v1–v3 (sebelum Fase 11) tidak punya field kemampuan —
        // isi default netral yang sama persis dengan spawnCritter.
        if (typeof e.school !== 'string')
            e.school = '';
        if (typeof e.fxAtk !== 'number' || !isFinite(e.fxAtk))
            e.fxAtk = 1;
        if (typeof e.fxDef !== 'number' || !isFinite(e.fxDef))
            e.fxDef = 1;
        if (typeof e.fxUntil !== 'number')
            e.fxUntil = 0;
        if (typeof e.blessUntil !== 'number')
            e.blessUntil = 0;
        if (typeof e.stash !== 'number')
            e.stash = 0;
        if (typeof e.stashCur !== 'number')
            e.stashCur = -1;
        // Simpanan v1–v4 (sebelum Fase 12) tidak punya penghitung perbuatan.
        if (typeof e.careDeeds !== 'number')
            e.careDeeds = 0;
        if (typeof e.heroDeeds !== 'number')
            e.heroDeeds = 0;
        // v<4: maxHp pemegang role belum memuat statMod.hp — terapkan
        // sekali di sini (tanpa RNG) agar stripRole sesudahnya simetris.
        if (data.version < 4 && e.role) {
            var rd0 = roleDefOf(e.role);
            if (rd0)
                applyRoleHpMod(e, 1, rd0.statMod.hp);
            if (!e.school && rd0 && (rd0.kelas === 'gaib' || (rd0.statMod.sihir || 0) > 0))
                e.school = pickSchool(e);
        }
        entities.push(e);
        everLivedSpecies.add(e.sp);
    });
    // FASE 12 (perbaikan kriteria 12.5): pulihkan registry spesies yang
    // PERNAH hidup persis seperti saat disimpan. Pembangunan ulang hanya
    // dari makhluk yang masih hidup (perilaku lama di atas) menghilangkan
    // spesies yang sudah punah sebelum penyimpanan — padahal
    // tickNatureYearly menggantungkan undian reintroduksi (rngChance) pada
    // registry ini, jadi registry yang menyusut sesudah muat menggeser
    // seluruh aliran RNG dan kelanjutan run menyimpang dari jalan lurus
    // (akar masalah penyimpangan simpan→muat sejak Fase 8). Simpanan
    // v1–v4 tidak punya field ini; untuk mereka pembangunan ulang dari
    // makhluk hidup di atas tetap dipakai sebagai perkiraan terbaik.
    if (Array.isArray(data.everLived)) {
        data.everLived.forEach(function (sp) { everLivedSpecies.add(sp); });
    }
    data.entities.forEach(function (raw, i) {
        if (raw.preyIdx >= 0 && raw.preyIdx < entities.length)
            entities[i].preyRef = entities[raw.preyIdx];
    });
    villages.length = 0;
    villageMap.clear();
    data.villages.forEach(function (v) {
        if (!v.flags)
            v.flags = { market: false, temple: false, library: false, walls: false, barracks: false, palace: false, mageTower: false };
        if (typeof v.flags.mageTower !== 'boolean')
            v.flags.mageTower = false; // simpanan < v4
        villages.push(v);
        villageMap.set(v.id, v);
    });
    kingdoms.length = 0;
    data.kingdoms.forEach(function (k) { kingdoms.push(k); });
    clans.length = 0;
    data.clans.forEach(function (c) { clans.push(c); });
    relations.clear();
    data.relations.forEach(function (pair) { relations.set(pair[0], pair[1]); });
    currencies.length = 0;
    data.currencies.forEach(function (c) { currencies.push(c); });
    languages.length = 0;
    data.languages.forEach(function (l) { languages.push(l); });
    religions.length = 0;
    data.religions.forEach(function (r) { religions.push(r); });
    cultures.length = 0;
    data.cultures.forEach(function (c) { cultures.push(c); });
    nextKingdomId = data.counters.nextKingdomId;
    nextClanId = data.counters.nextClanId;
    nextCurrencyId = data.counters.nextCurrencyId;
    nextLanguageId = data.counters.nextLanguageId;
    nextReligionId = data.counters.nextReligionId;
    nextCultureId = data.counters.nextCultureId;
    villageColorIdx = data.counters.villageColorIdx;
    usedNames.clear();
    data.usedNames.forEach(function (n) { usedNames.add(n); });
    tradedThisYear.clear();
    data.traded.forEach(function (n) { tradedThisYear.add(n); });
    colonizeCd.clear();
    data.colonizeCd.forEach(function (pair) { colonizeCd.set(pair[0], pair[1]); });
    activeEvents.length = 0;
    data.activeEvents.forEach(function (e) { activeEvents.push(e); });
    eraNow = data.era.now;
    eraYearsLeft = data.era.left;
    eraLocked = data.era.locked;
    droughtUntil = data.misc.droughtUntil;
    stormMonthsLeft = data.misc.stormMonthsLeft;
    bigCooldownUntil = data.misc.bigCooldownUntil;
    weatherNow = data.misc.weatherNow;
    // timer & penanda kalender ikut dipulihkan — kalau tidak, tick bulan/tahun
    // ekstra saat muat akan menggeser urutan RNG dan dunia menyimpang
    fireTimer = data.misc.fireTimer || 0;
    villageTimer = data.misc.villageTimer || 0;
    lastMonthIdx = typeof data.misc.lastMonthIdx === 'number' ? data.misc.lastMonthIdx : -1;
    lastYearIdx = typeof data.misc.lastYearIdx === 'number' ? data.misc.lastYearIdx : -1;
    // set tile terbakar: FASE 12 — pulihkan dengan URUTAN yang disimpan
    // (urutan penyalaan), bukan memindai layer api; urutan ini menentukan
    // urutan undian RNG pemrosesan api di stepWorld. Simpanan lama tanpa
    // kunci burning jatuh ke pemindaian lama.
    burningTiles.clear();
    if (Array.isArray(data.burning)) {
        data.burning.forEach(function (id) { if (typeof id === 'number' && fireT[id] > 0)
            burningTiles.add(id); });
        // tile terbakar yang tidak tercatat (tak boleh terjadi di v5) tetap disertakan
        for (var bi2 = 0; bi2 < fireT.length; bi2++)
            if (fireT[bi2] > 0 && !burningTiles.has(bi2))
                burningTiles.add(bi2);
    }
    else {
        for (var bi = 0; bi < fireT.length; bi++)
            if (fireT[bi] > 0)
                burningTiles.add(bi);
    }
    // FASE 12: state masyarakat (istana/intrik/kesantoan); simpanan lama → kosong
    applyCourtState(data.society ? data.society.court : null);
    applySaintState(data.society ? data.society.saint : null);
    if (data.misc.adultsCache === null) {
        adultsCache = null;
    }
    else if (Array.isArray(data.misc.adultsCache)) {
        var rebuilt = new Map();
        data.misc.adultsCache.forEach(function (en) {
            var arr = [];
            en[1].forEach(function (idx) { var e = entities[idx]; if (e)
                arr.push(e); });
            rebuilt.set(en[0], arr);
        });
        adultsCache = rebuilt;
    }
    Object.assign(WORLD_LAWS, data.laws);
    popHistory.length = 0;
    data.popHistory.forEach(function (p) { popHistory.push(p); });
    markSpatialDirty();
    markVillagePopDirty();
    redrawTiles();
    addLog('💾 Dunia <b>dimuat</b> — tahun ' + Math.floor(yearFloat) + ', seed ' + seed + '.', 'umum');
    return true;
}
function downloadSave() {
    var blob = new Blob([serializeWorld()], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.download = 'worldbox-mini-seed-' + seed + '-tahun-' + Math.floor(yearFloat) + '.json';
    a.href = url;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    addLog('💾 Dunia diekspor ke file JSON (seed ' + seed + ', tahun ' + Math.floor(yearFloat) + ').', 'umum');
}
