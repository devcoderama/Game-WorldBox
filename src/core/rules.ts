// ============================================================
//  WorldBox Mini — modul: src/core/rules.ts  (FASE 0 — Aturan Dunia)
//  SATU tempat untuk semua angka & saklar Aturan Dunia (WORLD_RULES
//  + WORLD_LAWS). Semua nilai di sini adalah NILAI AWAL dari dokumen
//  PROMPT_ATURAN_DUNIA.md — kalau hasil uji tidak seimbang, ubah di
//  sini saja dan catat angka lama → baru + alasannya di laporan fase.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================

interface WorldRules {
  yearSec: number;            // 1 tahun game = berapa detik sim pada 1× (Bagian 5: 12 = 12 bulan × 1 detik)
  speedScale: number;         // pengali kecepatan gerak global (Bagian 6)
  monthsPerYear: number;
  popCap: number;             // batas populasi global
  simStep: number;            // fixed timestep simulasi (detik sim)
  maxStepsPerFrame: number;   // batas step per frame; sisa akumulator dibuang
  fireSpreadSec: number;      // interval penjalaran api (detik sim)
  fireSpreadChance: number;   // peluang api menjalar ke 1 tile tetangga
  fireDamage: number;         // damage api ke makhluk di tile terbakar, per interval
  fireDurationMin: number;    // lama bakar minimum (detik sim)
  fireDurationMax: number;    // lama bakar maksimum (detik sim)
  regrowPerSec: number;       // percobaan regrowth alam per DETIK sim (bukan per frame!)
  sandGreenChance: number;    // peluang pasir di samping rumput menghijau per percobaan
  grassForestChance: number;  // peluang rumput jadi hutan per percobaan
  forestMaxRatio: number;     // hutan maks. sekian bagian dari daratan (0..1)
  villageFoundNeighbors: number; // tetangga sejenis dalam radius desa agar desa berdiri (total 6 termasuk pendiri)
  villageJoinRadius2: number; // jarak² pengembara boleh gabung desa
  villageMaxHouses: number;   // rumah maksimum per desa
  retaliateDamageMin: number; // damage balasan spesies pemakan tumbuhan
  retaliateDamageMax: number;
  // ----- FASE 8: angka Ras & Role (fondasi — perilaku menyusul Fase 9–12) -----
  roleXpPerTier: number;      // pengalaman role yang dibutuhkan untuk naik 1 tingkat
  roleTierMax: number;        // tingkat role maksimum (1–5)
  manaBase: number;           // mana maksimum dasar role gaib sebelum pengali bakat sihir ras
  manaPerTier: number;        // tambahan mana maksimum per tingkat role
  manaRegenPerYear: number;   // regenerasi mana per tahun (× bakat sihir ras pemegang)
  abilityStaggerYears: number; // jeda antar pemeriksaan kemampuan per entitas (di-stagger, bukan tiap step)
  contractMinGapYears: number; // jeda minimum antar kontrak pembunuhan per kerajaan
  contractMaxActive: number;  // kontrak pembunuhan aktif maksimum per kerajaan
  saintMinFollowers: number;  // pengikut minimum agama agar kandidat santo bisa disahkan
  saintMiracleGapYears: number; // jeda antar mukjizat santo (±10 tahun dunia)
  heroPerPop: number;         // maksimum 1 pahlawan per sekian populasi global
  rulerVacancyMaxYears: number; // batas tahun kerajaan boleh tanpa penguasa sebelum krisis memaksa suksesi
  minorityLoyaltyPenalty: number; // penalti loyalitas dasar permukiman ras minoritas di kerajaan multi-ras
  // ----- FASE 10: angka sistem role (penetapan, promosi, gaji) -----
  prajuritRasioPerang: number; // kuota prajurit saat kerajaan berperang (menggantikan rasio damai 0,15 di ROLE_DEFS)
  roleBobotNihil: number;      // bobot "tetap tanpa role" pada undian penetapan tahunan (menahan laju pengangkatan)
  roleXpBunuh: number;         // XP role dari menumbangkan musuh dalam pertempuran (perbuatan nyata)
  roleXpTugas: number;         // XP role per tahun menjalankan tugas (pikulan dasar promosi)
  rolePromosiPeluang: number;  // peluang per tahun pemegang tingkat cukup DIPROMOSIKAN ke role penerus (naikDari)
  roleDesersiPeluang: number;  // peluang pemegang role militer desersi per tahun saat gajinya tak terbayar
  roleLoyalitasKasKosong: number; // poin loyalitas yang hilang per permukiman per tahun saat kas tak mampu membayar gaji role
}

const WORLD_RULES: WorldRules = {
  yearSec: 12,
  speedScale: 0.5,
  monthsPerYear: 12,
  popCap: 850,
  simStep: 0.05,
  maxStepsPerFrame: 16,
  fireSpreadSec: 0.35,
  fireSpreadChance: 0.06, // tuning Fase 7: 0,30 membuat api superkritis (1 tile ≈ 8× peluang × 4 tetangga) — satu sambaran menghanguskan hutan se-peta; uji 200 tahun menyisakan hutan <1%
  fireDamage: 2.4,
  fireDurationMin: 1.2,
  fireDurationMax: 2.4,
  // Dulu: 14 tile per pemanggilan stepWorld (≈14×FPS percobaan/detik, tergantung FPS).
  // Sekarang per detik sim: 840 ≈ perilaku lama pada 60 FPS di kecepatan 1×.
  regrowPerSec: 840,
  sandGreenChance: 0.3,
  grassForestChance: 0.05,
  forestMaxRatio: 0.40,
  villageFoundNeighbors: 5,
  villageJoinRadius2: 120,
  villageMaxHouses: 40,
  retaliateDamageMin: 2,
  retaliateDamageMax: 5,
  // FASE 8: nilai awal Ras & Role — kalibrasi lewat uji keseimbangan fase berikutnya, ubah di sini saja
  roleXpPerTier: 100,
  roleTierMax: 5,
  manaBase: 20,
  manaPerTier: 10,
  manaRegenPerYear: 6,
  abilityStaggerYears: 0.25,
  contractMinGapYears: 3,
  contractMaxActive: 1,
  saintMinFollowers: 100,
  saintMiracleGapYears: 10,
  heroPerPop: 100,
  rulerVacancyMaxYears: 2,
  minorityLoyaltyPenalty: 10,
  // FASE 10: nilai awal sistem role — kalibrasi lewat uji rasio role, ubah di sini saja
  prajuritRasioPerang: 0.30,
  roleBobotNihil: 6,
  roleXpBunuh: 25,
  roleXpTugas: 6,
  rolePromosiPeluang: 0.5,
  roleDesersiPeluang: 0.25,
  roleLoyalitasKasKosong: 6
};

/** Saklar Hukum Dunia (Bagian 19) — semua default nyala kecuali duniaDamai.
   Tiap saklar benar-benar mematikan sistemnya (diuji di Fase 6). */
interface WorldLaws {
  aging: boolean;               // penuaan & kematian usia
  hunger: boolean;              // rasa lapar
  reproduction: boolean;        // reproduksi
  natureRegrowth: boolean;      // regrowth alam jalan / mati
  fireSpread: boolean;          // api boleh menjalar / tidak
  herbivoreRetaliation: boolean; // pemakan tumbuhan membalas saat diserang
  disasters: boolean;           // bencana alam
  disasterIntensity: number;    // 0 mati, 0.5 jarang, 1 normal, 2.5 brutal
  disease: boolean;             // penyakit
  war: boolean;                 // perang antar kerajaan
  rebellion: boolean;           // pemberontakan permukiman
  diplomacy: boolean;           // diplomasi & aliansi
  colonization: boolean;        // kolonisasi
  religion: boolean;            // agama lahir & menyebar
  languageShift: boolean;       // pergeseran bahasa
  economy: boolean;             // ekonomi & pajak
  eraChange: boolean;           // pergantian era
  drowning: boolean;            // makhluk bisa tenggelam
  peacefulWorld: boolean;       // dunia damai: tidak ada tempur sama sekali
  // ----- FASE 8: saklar Ras & Role (panel Hukum Dunia menyusul di Fase 13) -----
  newRaces: boolean;            // ras baru aktif (alat spawn ras baru; ras yang sudah hidup tetap hidup)
  roles: boolean;               // role aktif (pemberian & promosi role)
  roleAbilities: boolean;       // kemampuan role aktif (mantra & efek aktif; mati = role hanya label)
  spellBurn: boolean;           // mantra Api boleh menyulut hutan
  intrigue: boolean;            // pembunuhan bayaran & intrik (kontrak, mata-mata, insiden)
  sainthood: boolean;           // santo, relik & mukjizat (Pendeta tetap berfungsi bila mati)
  heroesTyrants: boolean;       // pahlawan & tiran (kenaikan role legenda)
  raceRelations: boolean;       // hubungan antar ras (afinitas & loyalitas minoritas)
  roleWages: boolean;           // gaji & biaya role dari kas kerajaan (mati = role gratis)
  godBreaksQuota: boolean;      // dewa boleh melanggar kuota role (alat dewa saja; default MATI)
}
const WORLD_LAWS: WorldLaws = {
  aging: true,
  hunger: true,
  reproduction: true,
  natureRegrowth: true,
  fireSpread: true,
  herbivoreRetaliation: true,
  disasters: true,
  disasterIntensity: 1,
  disease: true,
  war: true,
  rebellion: true,
  diplomacy: true,
  colonization: true,
  religion: true,
  languageShift: true,
  economy: true,
  eraChange: true,
  drowning: true,
  peacefulWorld: false,
  newRaces: true,
  roles: true,
  roleAbilities: true,
  spellBurn: true,
  intrigue: true,
  sainthood: true,
  heroesTyrants: true,
  raceRelations: true,
  roleWages: true,
  godBreaksQuota: false
};
