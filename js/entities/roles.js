"use strict";
// ============================================================
//  WorldBox Mini — modul: src/entities/roles.ts  (FASE 8 fondasi, FASE 10 isi)
//  Tabel data ROLE_DEFS + SISTEM ROLE: penetapan deterministik
//  (bobot ras × sifat × kebutuhan × kuota), promosi tingkat &
//  promosi jalur (naikDari), gaji dari kas kerajaan, pembersihan
//  saat mati, dan sinkronisasi role penguasa dengan suksesi
//  kingdoms.ts. Role adalah LAPISAN di atas pekerjaan sipil
//  (life.ts/economy.ts) — pekerjaan tidak diduplikasi di sini.
//  Prinsip Fase 10:
//  - Semua state role hidup di Entity (role/roleTier/roleXp/mana/
//    abilityCd/deeds) — tidak ada registry terpisah, jadi pemegang
//    yang mati otomatis hilang dari semua hitungan (dihitung ulang
//    dari daftar entity hidup tiap tick tahunan). Nol referensi mati.
//  - Semua keputusan acak lewat RNG ber-seed; iterasi selalu urut
//    array entities/kingdoms (stabil), tidak pernah urutan Map/Set.
//  - Saklar WORLD_LAWS.roles MATI → tick ini keluar di baris
//    pertama: tidak ada pemberian, promosi, gaji, atau efek tempur;
//    role yang termuat dari simpanan membeku sebagai label.
//  - Kemampuan AKTIF (mantra, formasi, kontrak, dst.) adalah
//    Fase 11 — kolom `kemampuan` di sini baru daftar id-nya.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
/* Warna penanda per kelas role — dipakai glyph piksel di atas kepala
   (render/creatures.ts) & titik penanda zoom menengah (renderer.ts). */
const ROLE_CLASS_COLOR = {
    penguasa: '#ffd94d', militer: '#e8edf2', gaib: '#c9a7ff', religi: '#fff0a0',
    bayangan: '#aab2bd', legenda: '#ffb26b', budaya: '#6be0d2'
};
/* Role penguasa kerajaan: tepat SATU pemegang per kerajaan hidup,
   disinkronkan dengan rulerName kingdoms.ts (bukan diundi). Ras
   tertentu memakai role khasnya sebagai role penguasa. */
const RULER_ROLES = ['raja', 'rajaGoblin', 'alfa', 'tetuaNaga'];
function isRulerRole(id) { return id !== '' && RULER_ROLES.indexOf(id) >= 0; }
function rulerRoleFor(sp) {
    if (sp === 'goblin')
        return 'rajaGoblin';
    if (sp === 'lupin')
        return 'alfa';
    if (sp === 'drakon')
        return 'tetuaNaga';
    return 'raja';
}
/* Role yang TIDAK pernah diberikan undian penetapan: penguasa (lewat
   suksesi) & legenda/peristiwa (santo, nabi, pahlawan, tiran lahir
   dari perbuatan — sistem peristiwanya Fase 12). Definisinya tetap
   ada di ROLE_DEFS supaya kuota & tampilannya siap. */
const ROLE_EVENT_ONLY = ['santo', 'nabi', 'pahlawan', 'tiran'];
/* Sumber promosi tambahan di luar kolom naikDari tunggal. */
const ROLE_PROMO_EXTRA = {
    panglima: ['prajurit'], // panglima bisa naik dari prajurit senior juga, bukan hanya ksatria
    dukunGoblin: ['penyihirHitam'] // dukun goblin bisa lahir dari penyihir hitam goblin
};
/* Bobot penetapan untuk role yang tidak ada di matriks bobotRole
   RACE_DEFS (matriks spek 6.3 hanya memuat 16 role umum). */
const ROLE_DEFAULT_WEIGHT = {
    bangsawan: 1, penasihat: 1, pengawal: 1.5, bandit: 1,
    juruMasak: 2.5, penjagaHutan: 2, pemburuKawanan: 2.5, pawangApi: 2
};
const ROLE_DEFS = {
    /* ---------------- Penguasa ---------------- */
    raja: { id: 'raja', nama: 'Raja', kelas: 'penguasa', syarat: { umurMin: 0 }, kuota: { maksPerKerajaan: 1 },
        statMod: { hp: 1.15, serang: 1.15, kecepatan: 1 }, gajiPerTahun: 30, kemampuan: ['dekrit'], ikon: '👑' },
    bangsawan: { id: 'bangsawan', nama: 'Bangsawan', kelas: 'penguasa', syarat: { umurMin: 0 }, kuota: { rasioPopulasi: 0.03 },
        statMod: { hp: 1.05, serang: 1.05, kecepatan: 1 }, gajiPerTahun: 12, kemampuan: [], ikon: '🏰' },
    penasihat: { id: 'penasihat', nama: 'Penasihat', kelas: 'penguasa', syarat: { umurMin: 15, sifatCocok: ['bijak'] }, kuota: { maksPerKerajaan: 2 },
        statMod: { hp: 1, serang: 1, kecepatan: 1 }, gajiPerTahun: 10, kemampuan: ['nasihat'], ikon: '📜' },
    panglima: { id: 'panglima', nama: 'Panglima', kelas: 'penguasa', syarat: { umurMin: 0, sifatCocok: ['pemberani', 'bijak'] }, kuota: {},
        statMod: { hp: 1.25, serang: 1.3, kecepatan: 1 }, gajiPerTahun: 20, naikDari: 'ksatria', kemampuan: ['auraPanglima'], ikon: '🎖️' },
    /* ---------------- Militer ---------------- */
    prajurit: { id: 'prajurit', nama: 'Prajurit', kelas: 'militer', syarat: { umurMin: 0, sifatCocok: ['pemberani', 'kuat'] }, kuota: { rasioPopulasi: 0.15 },
        statMod: { hp: 1.15, serang: 1.15, kecepatan: 1 }, gajiPerTahun: 6, kemampuan: ['formasi'], ikon: '⚔️' },
    pemanah: { id: 'pemanah', nama: 'Pemanah', kelas: 'militer', syarat: { umurMin: 0, sifatCocok: ['lincah'] }, kuota: { rasioPopulasi: 0.06 },
        statMod: { hp: 0.9, serang: 1.15, kecepatan: 1.05 }, gajiPerTahun: 6, kemampuan: ['tembakJauh'], ikon: '🏹' },
    ksatria: { id: 'ksatria', nama: 'Ksatria', kelas: 'militer', syarat: { umurMin: 0, teknologiMin: 2, sifatCocok: ['pemberani'] }, kuota: { rasioPopulasi: 0.02 },
        statMod: { hp: 1.5, serang: 1.4, kecepatan: 0.95 }, gajiPerTahun: 16, naikDari: 'prajurit', kemampuan: ['zirahBerat'], ikon: '🛡️' },
    berserker: { id: 'berserker', nama: 'Berserker', kelas: 'militer', syarat: { umurMin: 0, sifatCocok: ['pemberani', 'kuat'] }, kuota: { rasioPopulasi: 0.03 },
        statMod: { hp: 1.1, serang: 1.5, kecepatan: 1.05 }, gajiPerTahun: 7, kemampuan: ['mengamuk'], ikon: '🪓' },
    pengawal: { id: 'pengawal', nama: 'Pengawal', kelas: 'militer', syarat: { umurMin: 0, sifatCocok: ['kuat'] }, kuota: { maksPerKerajaan: 4 },
        statMod: { hp: 1.3, serang: 1.2, kecepatan: 1 }, gajiPerTahun: 8, kemampuan: ['jagaTokoh'], ikon: '💂' },
    /* ---------------- Gaib ---------------- */
    penyihir: { id: 'penyihir', nama: 'Penyihir', kelas: 'gaib', syarat: { umurMin: 0, sifatCocok: ['bijak'] }, kuota: { rasioPopulasi: 0.02 },
        statMod: { hp: 0.95, serang: 1, kecepatan: 1, sihir: 1 }, gajiPerTahun: 9, kemampuan: ['mantraApi', 'mantraPetir', 'mantraCahaya'], ikon: '🔮' },
    penyihirAgung: { id: 'penyihirAgung', nama: 'Penyihir Agung', kelas: 'gaib', syarat: { umurMin: 0, teknologiMin: 2, permukimanMin: 'Kota', sifatCocok: ['bijak'] }, kuota: { maksPerKerajaan: 1 },
        statMod: { hp: 1.1, serang: 1.2, kecepatan: 1, sihir: 1.6 }, gajiPerTahun: 24, naikDari: 'penyihir', promosiTierMin: 5, kemampuan: ['mantraBesar'], ikon: '🌟' },
    druid: { id: 'druid', nama: 'Druid', kelas: 'gaib', syarat: { umurMin: 0, sifatCocok: ['saleh', 'bijak'] }, kuota: { rasioPopulasi: 0.015 },
        statMod: { hp: 1, serang: 1, kecepatan: 1, sihir: 0.9 }, gajiPerTahun: 7, kemampuan: ['mantraAlam'], ikon: '🌿' },
    penyihirHitam: { id: 'penyihirHitam', nama: 'Penyihir Hitam', kelas: 'gaib', syarat: { umurMin: 0, sifatCocok: ['bijak'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1, serang: 1.1, kecepatan: 1, sihir: 1.2 }, gajiPerTahun: 8, kemampuan: ['kutukan', 'drain'], ikon: '🌑' },
    alkemis: { id: 'alkemis', nama: 'Alkemis', kelas: 'gaib', syarat: { umurMin: 0, teknologiMin: 1, sifatCocok: ['bijak'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1, serang: 1, kecepatan: 1, sihir: 0.4 }, gajiPerTahun: 8, kemampuan: ['ramuan', 'bomKecil'], ikon: '⚗️' },
    /* ---------------- Religi ---------------- */
    pendeta: { id: 'pendeta', nama: 'Pendeta', kelas: 'religi', syarat: { umurMin: 0, sifatCocok: ['saleh'] }, kuota: { rasioPopulasi: 0.03, maksPerDesa: 1 },
        statMod: { hp: 1, serang: 1, kecepatan: 1, sihir: 0.3 }, gajiPerTahun: 0, kemampuan: ['sembuh', 'berkat'], ikon: '✝️' },
    santo: { id: 'santo', nama: 'Santo/Santa', kelas: 'religi', syarat: { umurMin: 0, sifatCocok: ['saleh'] }, kuota: { maksPerAgama: 1 },
        statMod: { hp: 1.2, serang: 1, kecepatan: 1, sihir: 0.8 }, gajiPerTahun: 0, kemampuan: ['auraSuci', 'mukjizat'], ikon: '😇' },
    nabi: { id: 'nabi', nama: 'Nabi', kelas: 'religi', syarat: { umurMin: 0, sifatCocok: ['saleh', 'bijak'] }, kuota: { maksPerAgama: 1 },
        statMod: { hp: 1, serang: 1, kecepatan: 1, sihir: 0.8 }, gajiPerTahun: 0, kemampuan: ['wahyu'], ikon: '📯' },
    inkuistor: { id: 'inkuistor', nama: 'Inkuisitor', kelas: 'religi', syarat: { umurMin: 0, sifatCocok: ['saleh', 'pemberani'] }, kuota: { rasioPopulasi: 0.005 },
        statMod: { hp: 1.15, serang: 1.2, kecepatan: 1 }, gajiPerTahun: 9, kemampuan: ['buruBidah'], ikon: '🔥' },
    /* ---------------- Bayangan ---------------- */
    pembunuh: { id: 'pembunuh', nama: 'Pembunuh Bayaran', kelas: 'bayangan', syarat: { umurMin: 0, sifatCocok: ['lincah'] }, kuota: { maksPerKerajaan: 2 },
        statMod: { hp: 1, serang: 1.3, kecepatan: 1.1 }, gajiPerTahun: 0, kemampuan: ['siluman', 'kontrakMaut'], ikon: '🗡️' },
    pencuri: { id: 'pencuri', nama: 'Pencuri', kelas: 'bayangan', syarat: { umurMin: 0, sifatCocok: ['lincah'] }, kuota: { rasioPopulasi: 0.02 },
        statMod: { hp: 0.95, serang: 1, kecepatan: 1.15 }, gajiPerTahun: 0, kemampuan: ['mencuri'], ikon: '🦹' },
    matamata: { id: 'matamata', nama: 'Mata-mata', kelas: 'bayangan', syarat: { umurMin: 0, sifatCocok: ['bijak', 'lincah'] }, kuota: { maksPerKerajaan: 2 },
        statMod: { hp: 1, serang: 1, kecepatan: 1.1 }, gajiPerTahun: 0, kemampuan: ['intip'], ikon: '👁️' },
    bandit: { id: 'bandit', nama: 'Bandit', kelas: 'bayangan', syarat: { umurMin: 0 }, kuota: { rasioPopulasi: 0.02 },
        statMod: { hp: 1.05, serang: 1.15, kecepatan: 1.05 }, gajiPerTahun: 0, kemampuan: ['rampok'], ikon: '🏴' },
    /* ---------------- Legenda (peristiwa — Fase 12) ---------------- */
    pahlawan: { id: 'pahlawan', nama: 'Pahlawan', kelas: 'legenda', syarat: { umurMin: 0 }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1.4, serang: 1.4, kecepatan: 1.05 }, gajiPerTahun: 0, kemampuan: ['auraPahlawan'], ikon: '⭐' },
    tiran: { id: 'tiran', nama: 'Tiran', kelas: 'legenda', syarat: { umurMin: 0 }, kuota: { maksPerKerajaan: 1 },
        statMod: { hp: 1.3, serang: 1.3, kecepatan: 1 }, gajiPerTahun: 0, kemampuan: ['teror'], ikon: '💀' },
    /* ---------------- Budaya ---------------- */
    pujangga: { id: 'pujangga', nama: 'Pujangga', kelas: 'budaya', syarat: { umurMin: 0, sifatCocok: ['bijak'] }, kuota: { rasioPopulasi: 0.02 },
        statMod: { hp: 1, serang: 1, kecepatan: 1 }, gajiPerTahun: 0, kemampuan: ['laguMoral'], ikon: '🎵' },
    pandaiBesi: { id: 'pandaiBesi', nama: 'Pandai Besi', kelas: 'budaya', syarat: { umurMin: 0, sifatCocok: ['kuat'] }, kuota: { rasioPopulasi: 0.02 },
        statMod: { hp: 1.1, serang: 1.05, kecepatan: 0.95 }, gajiPerTahun: 0, kemampuan: ['tempa'], ikon: '🔨' },
    /* ---------------- Khas per ras (spek 6.4) ---------------- */
    paladin: { id: 'paladin', nama: 'Paladin', kelas: 'militer', syarat: { umurMin: 0, teknologiMin: 2, sifatCocok: ['saleh', 'pemberani'], ras: ['manusia'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1.5, serang: 1.4, kecepatan: 1, sihir: 0.5 }, gajiPerTahun: 18, naikDari: 'ksatria', kemampuan: ['sembuh', 'perisaiCahaya'], ikon: '⚜️' },
    pemanahAgung: { id: 'pemanahAgung', nama: 'Pemanah Agung', kelas: 'militer', syarat: { umurMin: 0, sifatCocok: ['lincah'], ras: ['elf'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1.1, serang: 1.5, kecepatan: 1.1 }, gajiPerTahun: 14, naikDari: 'pemanah', kemampuan: ['tembakJauh'], ikon: '🎯' },
    penjagaHutan: { id: 'penjagaHutan', nama: 'Penjaga Hutan', kelas: 'militer', syarat: { umurMin: 0, sifatCocok: ['bijak'], ras: ['elf'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1.15, serang: 1.2, kecepatan: 1.05 }, gajiPerTahun: 8, kemampuan: ['mantraAlam'], ikon: '🌲' },
    penambangAgung: { id: 'penambangAgung', nama: 'Penambang Agung', kelas: 'budaya', syarat: { umurMin: 0, teknologiMin: 1, sifatCocok: ['kuat'], ras: ['dwarf'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1.2, serang: 1.1, kecepatan: 0.95 }, gajiPerTahun: 0, naikDari: 'pandaiBesi', kemampuan: ['galiDalam'], ikon: '⛏️' },
    pandaiBesiAgung: { id: 'pandaiBesiAgung', nama: 'Pandai Besi Agung', kelas: 'budaya', syarat: { umurMin: 0, teknologiMin: 2, sifatCocok: ['kuat'], ras: ['dwarf'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1.2, serang: 1.1, kecepatan: 0.95 }, gajiPerTahun: 0, naikDari: 'pandaiBesi', kemampuan: ['tempaAgung'], ikon: '🔨' },
    panglimaPerang: { id: 'panglimaPerang', nama: 'Panglima Perang', kelas: 'militer', syarat: { umurMin: 0, sifatCocok: ['pemberani', 'kuat'], ras: ['orc'] }, kuota: { maksPerKerajaan: 1 },
        statMod: { hp: 1.35, serang: 1.45, kecepatan: 1 }, gajiPerTahun: 24, naikDari: 'panglima', kemampuan: ['auraPanglima'], ikon: '🪓' },
    dukunOrc: { id: 'dukunOrc', nama: 'Dukun Orc', kelas: 'gaib', syarat: { umurMin: 0, sifatCocok: ['bijak'], ras: ['orc'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1.05, serang: 1.1, kecepatan: 1, sihir: 1 }, gajiPerTahun: 8, naikDari: 'penyihir', kemampuan: ['kutukan', 'pacuAmarah'], ikon: '🌀' },
    juruMasak: { id: 'juruMasak', nama: 'Juru Masak', kelas: 'budaya', syarat: { umurMin: 0, ras: ['halfling'] }, kuota: { rasioPopulasi: 0.02 },
        statMod: { hp: 1, serang: 1, kecepatan: 1 }, gajiPerTahun: 0, kemampuan: ['masakBesar'], ikon: '🍳' },
    pencuriUlung: { id: 'pencuriUlung', nama: 'Pencuri Ulung', kelas: 'bayangan', syarat: { umurMin: 0, sifatCocok: ['lincah'], ras: ['halfling'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1, serang: 1.25, kecepatan: 1.2 }, gajiPerTahun: 0, naikDari: 'pencuri', kemampuan: ['mencuri'], ikon: '🦹' },
    peledak: { id: 'peledak', nama: 'Peledak', kelas: 'gaib', syarat: { umurMin: 0, teknologiMin: 1, sifatCocok: ['bijak'], ras: ['goblin'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1, serang: 1.2, kecepatan: 1, sihir: 0.6 }, gajiPerTahun: 8, naikDari: 'alkemis', kemampuan: ['bomBesar'], ikon: '💣' },
    dukunGoblin: { id: 'dukunGoblin', nama: 'Dukun Goblin', kelas: 'gaib', syarat: { umurMin: 0, sifatCocok: ['bijak'], ras: ['goblin'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1, serang: 1.1, kecepatan: 1, sihir: 1 }, gajiPerTahun: 8, naikDari: 'penyihir', kemampuan: ['kutukan'], ikon: '🌀' },
    rajaGoblin: { id: 'rajaGoblin', nama: 'Raja Goblin', kelas: 'penguasa', syarat: { umurMin: 0, ras: ['goblin'] }, kuota: { maksPerKerajaan: 1 },
        statMod: { hp: 1.15, serang: 1.2, kecepatan: 1 }, gajiPerTahun: 30, kemampuan: ['dekrit'], ikon: '👑' },
    bayangan: { id: 'bayangan', nama: 'Bayangan', kelas: 'bayangan', syarat: { umurMin: 0, sifatCocok: ['lincah'], ras: ['elfkelam'] }, kuota: { maksPerKerajaan: 2 },
        statMod: { hp: 1.05, serang: 1.45, kecepatan: 1.15 }, gajiPerTahun: 0, naikDari: 'pembunuh', kemampuan: ['siluman', 'kontrakMaut'], ikon: '🌘' },
    pemintalKutukan: { id: 'pemintalKutukan', nama: 'Pemintal Kutukan', kelas: 'gaib', syarat: { umurMin: 0, sifatCocok: ['bijak'], ras: ['elfkelam'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1, serang: 1.15, kecepatan: 1, sihir: 1.4 }, gajiPerTahun: 10, naikDari: 'penyihirHitam', kemampuan: ['kutukan'], ikon: '🕸️' },
    alfa: { id: 'alfa', nama: 'Alfa', kelas: 'penguasa', syarat: { umurMin: 0, ras: ['lupin'] }, kuota: { maksPerKerajaan: 1 },
        statMod: { hp: 1.3, serang: 1.35, kecepatan: 1.1 }, gajiPerTahun: 30, kemampuan: ['auraKawanan'], ikon: '🐺' },
    pemburuKawanan: { id: 'pemburuKawanan', nama: 'Pemburu Kawanan', kelas: 'militer', syarat: { umurMin: 0, sifatCocok: ['kuat', 'lincah'], ras: ['lupin'] }, kuota: { rasioPopulasi: 0.03 },
        statMod: { hp: 1.2, serang: 1.3, kecepatan: 1.15 }, gajiPerTahun: 6, kemampuan: ['lacak'], ikon: '🏹' },
    pawangApi: { id: 'pawangApi', nama: 'Pawang Api', kelas: 'gaib', syarat: { umurMin: 0, sifatCocok: ['kuat', 'bijak'], ras: ['drakon'] }, kuota: { rasioPopulasi: 0.01 },
        statMod: { hp: 1.2, serang: 1.3, kecepatan: 0.95, sihir: 1.2 }, gajiPerTahun: 10, kemampuan: ['napasApi'], ikon: '🔥' },
    tetuaNaga: { id: 'tetuaNaga', nama: 'Tetua Naga', kelas: 'penguasa', syarat: { umurMin: 0, ras: ['drakon'] }, kuota: { maksPerKerajaan: 1 },
        statMod: { hp: 1.4, serang: 1.4, kecepatan: 0.9, sihir: 1 }, gajiPerTahun: 30, kemampuan: ['napasApi'], ikon: '🐲' }
};
/** Definisi role dari id; null bila belum terdefinisi / tanpa role. */
function roleDefOf(id) {
    if (!id)
        return null;
    return ROLE_DEFS[id] || null;
}
/* Daftar id role yang bisa DIUNDI pada penetapan tahunan: semua def
   tanpa jalur naikDari (itu promosi), bukan penguasa suksesi, bukan
   role peristiwa. Urutan = urutan definisi di atas (stabil). */
const ROLE_ASSIGNABLE = (function () {
    var out = [];
    Object.keys(ROLE_DEFS).forEach(function (id) {
        var d = ROLE_DEFS[id];
        if (d.naikDari)
            return;
        if (isRulerRole(id))
            return;
        if (ROLE_EVENT_ONLY.indexOf(id) >= 0)
            return;
        out.push(id);
    });
    return out;
})();
/* ---------- Util kecil role ---------- */
function roleKingdomOf(e) {
    if (e.village < 0)
        return null;
    var v = villageById(e.village);
    return v && v.kingdomId >= 0 ? kingdomById(v.kingdomId) : null;
}
function roleKingdomIdOf(e) {
    var k = roleKingdomOf(e);
    return k ? k.id : -1;
}
/** Nama tampil role pemegang: role 'raja' memakai gelar rasnya. */
function roleDisplayName(e) {
    var d = roleDefOf(e.role);
    if (!d)
        return '';
    if (e.role === 'raja') {
        if (e.sp === 'manusia' && e.sex === 0)
            return 'Ratu';
        var rd = raceDefOf(e.sp);
        if (rd)
            return rd.gelarPenguasa;
    }
    return d.nama;
}
/** Catat perbuatan ke riwayat entity (maks 3, terbaru di depan). Tanpa RNG. */
function addDeed(e, text) {
    if (!e.deeds)
        e.deeds = [];
    e.deeds.unshift(text + ' · Thn ' + Math.floor(yearFloat));
    if (e.deeds.length > 3)
        e.deeds.length = 3;
}
/** Gaji efektif per tahun (koin): gaji dasar × bonus tingkat. */
function roleWageOf(e) {
    var d = roleDefOf(e.role);
    if (!d || d.gajiPerTahun <= 0)
        return 0;
    return d.gajiPerTahun * (1 + 0.25 * (Math.max(1, e.roleTier) - 1));
}
function roleManaMaxFor(e, tier) {
    var rd = raceDefOf(e.sp);
    var sihir = rd ? rd.pengali.sihir : 1;
    // FASE 11: pengali sihir dari statMod role ikut menentukan mana maksimum
    var d = roleDefOf(e.role);
    if (d && typeof d.statMod.sihir === 'number')
        sihir *= d.statMod.sihir;
    return Math.round((WORLD_RULES.manaBase + WORLD_RULES.manaPerTier * (tier - 1)) * sihir);
}
/** FASE 11: terapkan perubahan pengali HP role (statMod.hp) ke
   maxHp & hp secara proporsional — deterministik, tanpa RNG.
   Dipanggil grantRole (mod lama → mod baru) & stripRole (mod → 1). */
function applyRoleHpMod(e, fromMod, toMod) {
    if (fromMod === toMod || fromMod <= 0 || toMod <= 0)
        return;
    var newMax = Math.max(1, Math.round(e.maxHp / fromMod * toMod));
    e.hp = clamp(e.hp / fromMod * toMod, e.hp > 0 ? 1 : e.hp, newMax);
    e.maxHp = newMax;
}
/** Beri role ke entity (menimpa role lama — satu makhluk satu role). */
function grantRole(e, id) {
    var d = roleDefOf(id);
    if (!d)
        return;
    var oldDef = roleDefOf(e.role);
    applyRoleHpMod(e, oldDef ? oldDef.statMod.hp : 1, d.statMod.hp); // FASE 11: statMod.hp kini diterapkan
    e.role = id;
    e.roleTier = 1;
    e.roleXp = 0;
    if (d.kelas === 'gaib' || (d.statMod.sihir || 0) > 0) {
        e.manaMax = roleManaMaxFor(e, 1);
        e.mana = e.manaMax;
        e.school = pickSchool(e); // FASE 11: aliran sihir deterministik (abilities.ts)
    }
    else {
        e.manaMax = 0;
        e.mana = 0;
        e.school = '';
    }
    addDeed(e, d.ikon + ' Diangkat menjadi ' + (id === 'raja' ? roleDisplayName(e) : d.nama));
}
/** Cabut role entity (desersi, lepas takhta, mati). */
function stripRole(e) {
    var oldDef = roleDefOf(e.role);
    if (oldDef)
        applyRoleHpMod(e, oldDef.statMod.hp, 1); // FASE 11: kembalikan HP dasar
    e.role = '';
    e.roleTier = 0;
    e.roleXp = 0;
    e.mana = 0;
    e.manaMax = 0;
    e.school = '';
}
/** Dipanggil dari loop pembersihan kematian simulation.ts: pemegang
   role yang mati tidak meninggalkan pendaftaran apa pun (semua
   hitungan role diturunkan dari entity hidup), tapi kematiannya
   tokoh penting masuk kronik dan field-nya dibersihkan supaya
   referensi visual yang masih memegang objek ini tak menggambar
   penanda role hantu. Tanpa RNG. */
function cleanupRoleOnDeath(e) {
    if (!e.role)
        return;
    // FASE 11: panglima gugur memicu krisis moral pasukan (abilities.ts)
    // — dipanggil SEBELUM role dicabut agar kerajaannya masih terbaca.
    if (e.role === 'panglima' || e.role === 'panglimaPerang')
        onCommanderDeath(e);
    var d = roleDefOf(e.role);
    if (d && WORLD_LAWS.roles && (d.kelas === 'penguasa' || d.kelas === 'legenda')) {
        addLog('⚰️ ' + d.ikon + ' <b>' + (e.name || d.nama) + '</b>, ' + roleDisplayName(e) + ' tingkat ' + e.roleTier + ', gugur.', 'peran');
    }
    stripRole(e);
}
/** Kredit perbuatan tempur dari simulation.ts: pembunuh musuh yang
   memegang role dapat XP (militer penuh, kelas lain sepertiga).
   FASE 12: juga mencatat heroDeeds — menumbangkan musuh kuat
   (serigala, bandit, pemegang role, bernyawa besar) bernilai 3,
   musuh biasa 1; ambangnya dibaca tickHeroesYearly (sainthood.ts). */
function onRoleKillCredit(killer, victim) {
    if (WORLD_LAWS.heroesTyrants) {
        killer.heroDeeds += (victim && (victim.sp === 'serigala' || victim.role === 'bandit' || isRulerRole(victim.role) || victim.maxHp >= 60)) ? 3 : 1;
    }
    if (!killer.role)
        return;
    var d = roleDefOf(killer.role);
    if (!d)
        return;
    killer.roleXp += d.kelas === 'militer' ? WORLD_RULES.roleXpBunuh : Math.floor(WORLD_RULES.roleXpBunuh / 3);
    addDeed(killer, '⚔️ Menumbangkan musuh dalam pertempuran');
}
function buildRoleAgg() {
    var agg = { popK: new Map(), cntK: new Map(), popV: new Map(), cntV: new Map(), popGlobal: 0, cntGlobal: {} };
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || !SPECIES[e.sp].build)
            continue;
        agg.popGlobal++;
        var kid = roleKingdomIdOf(e);
        agg.popK.set(kid, (agg.popK.get(kid) || 0) + 1);
        if (e.village >= 0)
            agg.popV.set(e.village, (agg.popV.get(e.village) || 0) + 1);
        if (e.role) {
            var rk = agg.cntK.get(kid);
            if (!rk) {
                rk = {};
                agg.cntK.set(kid, rk);
            }
            rk[e.role] = (rk[e.role] || 0) + 1;
            agg.cntGlobal[e.role] = (agg.cntGlobal[e.role] || 0) + 1;
            if (e.village >= 0) {
                var rv = agg.cntV.get(e.village);
                if (!rv) {
                    rv = {};
                    agg.cntV.set(e.village, rv);
                }
                rv[e.role] = (rv[e.role] || 0) + 1;
            }
        }
    }
    return agg;
}
function roleCountScope(agg, kid, id) {
    if (kid < 0)
        return agg.cntGlobal[id] || 0;
    var rk = agg.cntK.get(kid);
    return rk ? (rk[id] || 0) : 0;
}
function roleMilitaryCount(agg, kid) {
    var n = 0;
    Object.keys(ROLE_DEFS).forEach(function (id) {
        var d = ROLE_DEFS[id];
        if (d.kelas === 'militer')
            n += roleCountScope(agg, kid, id);
    });
    return n;
}
/** Batas kuota efektif sebuah role pada cakupan entity ini
   (kerajaan pemegang, atau global untuk yang tanpa kerajaan). */
function roleQuotaLimit(agg, e, def) {
    var kid = roleKingdomIdOf(e);
    var limit = Infinity;
    if (typeof def.kuota.rasioPopulasi === 'number') {
        var rasio = def.kuota.rasioPopulasi;
        if (def.id === 'prajurit' && kid >= 0 && kingdomAtWar(kid))
            rasio = WORLD_RULES.prajuritRasioPerang;
        var pop = kid >= 0 ? (agg.popK.get(kid) || 0) : agg.popGlobal;
        limit = Math.min(limit, Math.floor(rasio * pop));
    }
    if (typeof def.kuota.maksPerKerajaan === 'number') {
        if (kid < 0)
            return 0;
        limit = Math.min(limit, def.kuota.maksPerKerajaan);
    }
    if (def.id === 'panglima') {
        if (kid < 0)
            return 0;
        limit = Math.min(limit, Math.floor(roleMilitaryCount(agg, kid) / 40)); // 1 panglima per ±40 militer
    }
    return limit;
}
function roleQuotaOk(agg, e, def) {
    var kid = roleKingdomIdOf(e);
    if (roleCountScope(agg, kid, def.id) >= roleQuotaLimit(agg, e, def))
        return false;
    if (typeof def.kuota.maksPerDesa === 'number') {
        if (e.village < 0)
            return false;
        var rv = agg.cntV.get(e.village);
        if ((rv ? (rv[def.id] || 0) : 0) >= def.kuota.maksPerDesa)
            return false;
    }
    return true;
}
/** Syarat statis sebuah role untuk entity ini (ras, umur, teknologi,
   tingkat permukiman, agama untuk kelas religi). Kuota dicek terpisah. */
function roleSyaratOk(e, def) {
    if (def.syarat.ras && def.syarat.ras.indexOf(e.sp) < 0)
        return false;
    if (e.age < def.syarat.umurMin)
        return false;
    var st = ageStage(e);
    if (def.kelas === 'militer' || def.kelas === 'bayangan') {
        if (st !== 'dewasa')
            return false;
    }
    else if (st !== 'dewasa' && st !== 'tua')
        return false;
    var v = e.village >= 0 ? villageById(e.village) : null;
    if (typeof def.syarat.teknologiMin === 'number') {
        var cult = v ? cultureById(v.cultureId) : null;
        if (!cult || cult.techTier < def.syarat.teknologiMin)
            return false;
    }
    if (def.syarat.permukimanMin) {
        if (!v || v.tier < TIER_NAME.indexOf(def.syarat.permukimanMin))
            return false;
    }
    if (def.kelas === 'religi') {
        var k = roleKingdomOf(e);
        if ((!v || v.religionId < 0) && (!k || k.religionId < 0))
            return false;
    }
    return true;
}
/* ---------- Sinkronisasi penguasa (tepat 1 per kerajaan) ---------- */
function syncRulerRoles() {
    // 1) role penguasa basi: pemegangnya bukan lagi penguasa tercatat
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead)
            continue;
        // FASE 12: Tiran adalah wajah penguasa yang berkuasa — dicabut
        // hanya bila pemegangnya bukan lagi penguasa tercatat kerajaannya.
        if (e.role === 'tiran') {
            var kt = roleKingdomOf(e);
            if (!kt || kt.rulerName !== e.name)
                stripRole(e);
            continue;
        }
        if (!isRulerRole(e.role))
            continue;
        var k = roleKingdomOf(e);
        if (!k || k.rulerName !== e.name)
            stripRole(e);
    }
    // 2) tiap kerajaan: penguasa tercatat (nama di kingdoms.ts, dipilih
    //    sistem suksesi yang sudah ada) memegang role penguasanya
    for (var ki = 0; ki < kingdoms.length; ki++) {
        var kk = kingdoms[ki];
        var ruler = null;
        for (var j = 0; j < entities.length; j++) {
            var c = entities[j];
            if (c.dead || c.village < 0 || c.age < SPECIES[c.sp].adultAge)
                continue;
            if (c.name !== kk.rulerName)
                continue;
            var cv = villageById(c.village);
            if (!cv || cv.kingdomId !== kk.id)
                continue;
            if (!ruler || c.age > ruler.age)
                ruler = c;
        }
        if (!ruler)
            continue; // kekosongan takhta diurus suksesi kingdoms.ts; role menyusul tahun berikutnya
        var want = rulerRoleFor(ruler.sp);
        if (ruler.role !== want && ruler.role !== 'tiran') { // FASE 12: Tiran yang berkuasa mempertahankan wajahnya
            grantRole(ruler, want);
            addDeed(ruler, '👑 Memegang takhta ' + kk.name);
        }
    }
}
/* ---------- Gaji role (kas kerajaan → dompet desa asal) ---------- */
function payRoleWages() {
    if (!WORLD_LAWS.roleWages)
        return; // saklar gaji MATI = role gratis
    for (var ki = 0; ki < kingdoms.length; ki++) {
        var k = kingdoms[ki];
        if (k.currencyId < 0)
            continue; // masih barter: belum ada uang untuk gaji (sama seperti upah pekerjaan di economy.ts)
        var bill = 0;
        var due = [];
        for (var i = 0; i < entities.length; i++) {
            var e = entities[i];
            if (e.dead || !e.role)
                continue;
            var w = roleWageOf(e);
            if (w <= 0)
                continue;
            if (roleKingdomIdOf(e) !== k.id)
                continue;
            due.push({ e: e, amt: w });
            bill += w;
        }
        if (bill <= 0)
            continue;
        var scale = 1;
        var unpaid = false;
        if (k.treasury >= bill)
            scale = 1;
        else {
            scale = k.treasury > 0 ? k.treasury / bill : 0;
            unpaid = true;
        }
        if (scale > 0) {
            var perVillage = new Map();
            var paid = 0;
            due.forEach(function (d) {
                var amt = d.amt * scale;
                paid += amt;
                if (d.e.village >= 0)
                    perVillage.set(d.e.village, (perVillage.get(d.e.village) || 0) + amt);
            });
            k.treasury -= paid; // PINDAH uang: kas → dompet rakyat (invarian economy.ts tetap pas)
            perVillage.forEach(function (amt, vid) {
                var v = villageById(vid);
                if (v)
                    v.wallet += amt;
            });
        }
        if (unpaid) {
            // kas habis → loyalitas turun (memicu jalur pemberontakan yang
            // sudah ada) + desersi sebagian militer yang tak terbayar
            villages.forEach(function (v) {
                if (!v.ruin && v.kingdomId === k.id)
                    v.loyalty = clamp(v.loyalty - WORLD_RULES.roleLoyalitasKasKosong, 0, 100);
            });
            var deserted = 0;
            due.forEach(function (d) {
                var dd = roleDefOf(d.e.role);
                if (dd && dd.kelas === 'militer' && rngChance(WORLD_RULES.roleDesersiPeluang)) {
                    stripRole(d.e);
                    addDeed(d.e, '🏃 Desersi — gaji tak dibayar kas kerajaan');
                    deserted++;
                }
            });
            addLog('💸 Kas <b>' + k.name + '</b> tak mampu membayar gaji peran — loyalitas turun' + (deserted ? ', ' + deserted + ' militer desersi' : '') + '.', 'ekonomi');
        }
    }
}
/* ---------- Pengalaman, naik tingkat, promosi jalur ---------- */
function roleSuccessorsOf(id) {
    var out = [];
    Object.keys(ROLE_DEFS).forEach(function (tid) {
        var d = ROLE_DEFS[tid];
        if (d.naikDari === id) {
            out.push(tid);
            return;
        }
        var extra = ROLE_PROMO_EXTRA[tid];
        if (extra && extra.indexOf(id) >= 0)
            out.push(tid);
    });
    // pandai besi penambang → Penambang Agung didahulukan dari Pandai Besi Agung
    out.sort(function (a, b) {
        var am = a === 'penambangAgung' ? 0 : 1, bm = b === 'penambangAgung' ? 0 : 1;
        return am - bm;
    });
    return out;
}
function progressRoles(agg) {
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || !e.role)
            continue;
        var def = roleDefOf(e.role);
        if (!def) {
            stripRole(e);
            continue;
        }
        // FASE 11: regenerasi mana & penuaan cooldown kemampuan PINDAH ke
        // tick bulanan abilities.ts (tickAbilitiesMonthly) — resolusi
        // tahunan terlalu kasar untuk cooldown < 1 tahun, dan di sana
        // bonus Menara Penyihir bisa diterapkan. Di sini tidak lagi.
        // XP tugas tahunan → naik tingkat (penguasa & legenda tidak naik tingkat dari tugas)
        if (def.kelas !== 'legenda')
            e.roleXp += WORLD_RULES.roleXpTugas;
        var tierBefore = e.roleTier;
        while (e.roleXp >= WORLD_RULES.roleXpPerTier && e.roleTier < WORLD_RULES.roleTierMax) {
            e.roleXp -= WORLD_RULES.roleXpPerTier;
            e.roleTier++;
        }
        if (e.roleTier > tierBefore) {
            addDeed(e, '⬆️ Naik ke tingkat ' + e.roleTier + ' sebagai ' + def.nama);
            if (e.manaMax > 0) {
                var nm = roleManaMaxFor(e, e.roleTier);
                e.mana += Math.max(0, nm - e.manaMax);
                e.manaMax = nm;
            }
            if (e.roleTier >= WORLD_RULES.roleTierMax && def.kelas !== 'militer') {
                addLog('🌟 <b>' + (e.name || def.nama) + '</b> mencapai tingkat tertinggi sebagai ' + def.nama + ' (tingkat 5).', 'peran');
            }
        }
        // promosi jalur: tingkat cukup + kuota penerus longgar + undian lulus
        if (isRulerRole(e.role) || ROLE_EVENT_ONLY.indexOf(e.role) >= 0)
            continue;
        var targets = roleSuccessorsOf(e.role);
        for (var ti = 0; ti < targets.length; ti++) {
            var td = roleDefOf(targets[ti]);
            if (!td)
                continue;
            if (e.roleTier < (td.promosiTierMin || 4))
                continue;
            if (targets[ti] === 'penambangAgung' && e.job !== 'penambang')
                continue;
            if (targets[ti] === 'pandaiBesiAgung' && e.job === 'penambang')
                continue;
            if (targets[ti] === 'paladin' && !hasTrait(e, 'saleh'))
                continue; // paladin wajib saleh
            if (!roleSyaratOk(e, td))
                continue;
            if (!roleQuotaOk(agg, e, td))
                continue;
            if (!rngChance(WORLD_RULES.rolePromosiPeluang))
                continue;
            var oldId = e.role;
            var kid = roleKingdomIdOf(e);
            var rk = agg.cntK.get(kid);
            if (rk) {
                rk[oldId] = Math.max(0, (rk[oldId] || 0) - 1);
                rk[td.id] = (rk[td.id] || 0) + 1;
            }
            agg.cntGlobal[oldId] = Math.max(0, (agg.cntGlobal[oldId] || 0) - 1);
            agg.cntGlobal[td.id] = (agg.cntGlobal[td.id] || 0) + 1;
            var keepTier = clamp(e.roleTier - 2, 1, WORLD_RULES.roleTierMax);
            grantRole(e, td.id);
            e.roleTier = keepTier;
            if (e.manaMax > 0) {
                e.manaMax = roleManaMaxFor(e, keepTier);
                e.mana = Math.min(e.mana, e.manaMax);
            }
            addDeed(e, td.ikon + ' Dipromosikan menjadi ' + td.nama);
            addLog('🎖️ <b>' + (e.name || td.nama) + '</b> dipromosikan: ' + roleDefOf(oldId).nama + ' → <b>' + td.nama + '</b>.', 'peran');
            break;
        }
    }
}
/* ---------- Penetapan role baru (undian berbobot, kuota keras) ---------- */
function assignRoles(agg) {
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || e.role || !SPECIES[e.sp].build)
            continue; // hewan tak pernah punya role; satu makhluk satu role
        if (ageStage(e) === 'bayi' || ageStage(e) === 'anak')
            continue;
        var kid = roleKingdomIdOf(e);
        var atWar = kid >= 0 && kingdomAtWar(kid);
        var race = raceDefOf(e.sp);
        var weights = [];
        var total = WORLD_RULES.roleBobotNihil; // bobot "tahun ini tetap tanpa role"
        for (var ri = 0; ri < ROLE_ASSIGNABLE.length; ri++) {
            var id = ROLE_ASSIGNABLE[ri];
            var def = ROLE_DEFS[id];
            if (kid < 0 && id !== 'bandit' && id !== 'pendeta')
                continue; // tanpa kerajaan: hanya bandit & pendeta desa
            if (id === 'bandit' && kid >= 0)
                continue; // bandit hanya di luar kerajaan
            if (!roleSyaratOk(e, def))
                continue;
            if (id === 'pendeta' && (agg.popV.get(e.village) || 0) < 12)
                continue; // pendeta: 1 per desa ≥ 12 warga
            if (!roleQuotaOk(agg, e, def))
                continue;
            var w = race && typeof race.bobotRole[id] === 'number' ? race.bobotRole[id] : (ROLE_DEFAULT_WEIGHT[id] || 0);
            if (w <= 0)
                continue;
            if (def.syarat.sifatCocok) {
                for (var si = 0; si < def.syarat.sifatCocok.length; si++) {
                    if (hasTrait(e, def.syarat.sifatCocok[si])) {
                        w *= 1.8;
                        break;
                    }
                }
            }
            if (hasTrait(e, 'penakut') && def.kelas === 'militer')
                w *= 0.3;
            if (atWar && def.kelas === 'militer')
                w *= 2; // kebutuhan perang
            weights.push({ id: id, w: w });
            total += w;
        }
        if (!weights.length)
            continue;
        var roll = rngNext() * total;
        if (roll < WORLD_RULES.roleBobotNihil)
            continue; // jatuh ke "tanpa role"
        roll -= WORLD_RULES.roleBobotNihil;
        for (var wi = 0; wi < weights.length; wi++) {
            roll -= weights[wi].w;
            if (roll <= 0) {
                var gid = weights[wi].id;
                grantRole(e, gid);
                // perbarui agregat supaya kuota tetap keras di lintasan yang sama
                var rk = agg.cntK.get(kid);
                if (!rk) {
                    rk = {};
                    agg.cntK.set(kid, rk);
                }
                rk[gid] = (rk[gid] || 0) + 1;
                agg.cntGlobal[gid] = (agg.cntGlobal[gid] || 0) + 1;
                if (e.village >= 0) {
                    var rv = agg.cntV.get(e.village);
                    if (!rv) {
                        rv = {};
                        agg.cntV.set(e.village, rv);
                    }
                    rv[gid] = (rv[gid] || 0) + 1;
                }
                var gd = ROLE_DEFS[gid];
                if (gd.kelas === 'penguasa' || gd.kelas === 'gaib') {
                    addLog('🎭 <b>' + (e.name || gd.nama) + '</b> diangkat menjadi <b>' + gd.nama + '</b>' + (kid >= 0 ? ' di ' + kingdomById(kid).name : '') + '.', 'peran');
                }
                break;
            }
        }
    }
}
/* ---------- Pemangkasan kuota (akibat perpindahan tangan) ----------
   Penetapan & promosi tidak pernah melampaui kuota, tetapi
   permukiman bisa berpindah kerajaan (penaklukan) atau kerajaannya
   runtuh di tengah tahun — pemegang role ikut berpindah dan jumlah
   per kerajaan bisa melewati batas tanpa ada penetapan baru. Sekali
   setahun kelebihan itu dipangkas (demobilisasi): yang dicabut
   tingkat terendah dulu, urutan entity terakhir dulu — deterministik. */
function trimRolesToQuota(agg) {
    var scopes = [-1];
    kingdoms.forEach(function (k) { scopes.push(k.id); });
    scopes.forEach(function (kid) {
        Object.keys(ROLE_DEFS).forEach(function (rid) {
            if (isRulerRole(rid))
                return; // penguasa diurus syncRulerRoles
            if (ROLE_EVENT_ONLY.indexOf(rid) >= 0)
                return; // FASE 12: role peristiwa (santo/nabi/pahlawan/tiran) diatur sistem peristiwanya sendiri (sainthood.ts/court.ts), bukan kuota penetapan
            var def = ROLE_DEFS[rid];
            var holders = [];
            for (var i = 0; i < entities.length; i++) {
                var e = entities[i];
                // FASE 12: pembunuh yang sedang menjalankan kontrak aktif tidak
                // dicabut kuota di tengah perjalanan (court.ts isActiveContractAssassin)
                if (!e.dead && e.role === rid && roleKingdomIdOf(e) === kid && !isActiveContractAssassin(e))
                    holders.push({ e: e, idx: i });
            }
            if (!holders.length)
                return;
            var lim = roleQuotaLimit(agg, holders[0].e, def);
            if (!isFinite(lim) || holders.length <= lim)
                return;
            holders.sort(function (a, b) { return (a.e.roleTier - b.e.roleTier) || (b.idx - a.idx); });
            var excess = holders.length - lim;
            for (var j = 0; j < excess; j++) {
                stripRole(holders[j].e);
                addDeed(holders[j].e, '🎭 Peran dicabut — menyesuaikan kuota kerajaan');
            }
        });
    });
    // pendeta: maks 1 per desa (maksPerDesa) — jaga yang tingkatnya tertinggi
    villages.forEach(function (v) {
        if (v.ruin)
            return;
        var def = ROLE_DEFS['pendeta'];
        var lim = typeof def.kuota.maksPerDesa === 'number' ? def.kuota.maksPerDesa : 1;
        var holders = [];
        for (var i = 0; i < entities.length; i++) {
            var e = entities[i];
            if (!e.dead && e.role === 'pendeta' && e.village === v.id)
                holders.push({ e: e, idx: i });
        }
        if (holders.length <= lim)
            return;
        holders.sort(function (a, b) { return (a.e.roleTier - b.e.roleTier) || (b.idx - a.idx); });
        for (var j = 0; j < holders.length - lim; j++) {
            stripRole(holders[j].e);
            addDeed(holders[j].e, '🎭 Peran dicabut — menyesuaikan kuota desa');
        }
    });
}
/* ---------- Tick tahunan sistem role (dipanggil onYearTick) ---------- */
function tickRolesYearly() {
    if (!WORLD_LAWS.roles)
        return; // saklar MATI: tidak ada pemberian/promosi/gaji/efek — role membeku
    syncRulerRoles();
    payRoleWages();
    var agg = buildRoleAgg();
    trimRolesToQuota(agg);
    agg = buildRoleAgg(); // agregat segar sesudah pemangkasan
    progressRoles(agg);
    assignRoles(agg);
}
/* ---------- Tampilan: cincin peta jauh & blok inspeksi ---------- */
/** Warna cincin peta jauh untuk role penting; '' = tanpa cincin. */
function roleRingColor(e) {
    if (!e.role)
        return '';
    if (isRulerRole(e.role) || e.role === 'tiran')
        return '#ffd94d'; // emas = penguasa (termasuk Tiran yang berkuasa)
    if (e.role === 'santo')
        return '#ffffff'; // putih = santo
    if (e.role === 'panglima' || e.role === 'panglimaPerang')
        return '#e0483e'; // merah = panglima
    return '';
}
/** Baris atasan/pasukan untuk inspeksi (diturunkan, tanpa menyimpan
   referensi entity lain — nol risiko referensi mati). */
function roleSuperiorText(e) {
    var k = roleKingdomOf(e);
    if (e.role === 'bandit')
        return 'Tanpa kerajaan — merampok di luar hukum';
    if (!k)
        return 'Tanpa kerajaan';
    if (isRulerRole(e.role)) {
        var agg = buildRoleAgg();
        return 'Penguasa <b>' + k.name + '</b> · pasukan peran militer: ' + roleMilitaryCount(agg, k.id) + ' pemegang';
    }
    if (e.role === 'panglima' || e.role === 'panglimaPerang') {
        var agg2 = buildRoleAgg();
        return 'Memimpin ' + roleMilitaryCount(agg2, k.id) + ' pemegang peran militer ' + k.name;
    }
    if (e.role === 'pengawal')
        return 'Mengawal penguasa ' + k.name + ': <b>' + k.rulerName + '</b>';
    return 'Atasan: <b>' + k.rulerName + '</b>, penguasa ' + k.name;
}
/** Blok HTML role untuk panel inspeksi (ui.ts). */
function roleInspectHtml(e) {
    var d = roleDefOf(e.role);
    if (!d)
        return '';
    var k = roleKingdomOf(e);
    var html = '<br>&nbsp;&nbsp;' + d.ikon + ' Peran: <b>' + roleDisplayName(e) + '</b> (' + d.kelas + ') · tingkat <b>' + e.roleTier + '</b> · pengalaman ' + Math.floor(e.roleXp) + '/' + WORLD_RULES.roleXpPerTier;
    if (e.manaMax > 0)
        html += '<br>&nbsp;&nbsp;🔮 Mana: ' + Math.floor(e.mana) + '/' + e.manaMax + (e.school ? ' · aliran <b>' + (SCHOOL_NAME[e.school] || e.school) + '</b>' : '');
    if (d.kemampuan.length) {
        var cds = d.kemampuan.map(function (ab) {
            var left = e.abilityCd[ab] || 0;
            return ab + (left > 0 ? ' (siap dalam ' + Math.ceil(left) + ' thn)' : ' (siap)');
        });
        html += '<br>&nbsp;&nbsp;✨ Kemampuan: ' + cds.join(', ');
    }
    if (d.gajiPerTahun > 0) {
        if (!WORLD_LAWS.roleWages)
            html += '<br>&nbsp;&nbsp;💰 Gaji: dimatikan oleh Hukum Dunia';
        else if (!k)
            html += '<br>&nbsp;&nbsp;💰 Gaji: — (tanpa kerajaan)';
        else if (k.currencyId < 0)
            html += '<br>&nbsp;&nbsp;💰 Gaji: ' + Math.round(roleWageOf(e)) + ' koin/thn (kerajaan masih barter — belum dibayar)';
        else
            html += '<br>&nbsp;&nbsp;💰 Gaji: ' + Math.round(roleWageOf(e)) + ' koin/thn dari kas ' + k.name;
    }
    html += '<br>&nbsp;&nbsp;🧭 ' + roleSuperiorText(e);
    if (e.deeds && e.deeds.length) {
        html += '<br>&nbsp;&nbsp;📜 Perbuatan terakhir:';
        e.deeds.forEach(function (dd) { html += '<br>&nbsp;&nbsp;&nbsp;&nbsp;· ' + dd; });
    }
    return html;
}
