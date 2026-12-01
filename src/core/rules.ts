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
  // ----- FASE 11: angka kemampuan role (abilities.ts) -----
  formasiPerKawan: number;     // pengurang damage diterima per kawan militer bersebelahan (formasi)
  formasiMaks: number;         // batas atas pengurang damage formasi (0..1)
  panglimaRadius: number;      // radius pengaruh panglima (tile)
  panglimaBonusSerang: number; // pengali serang pasukan di radius panglima
  panglimaGugurTahun: number;  // lama (tahun) krisis moral sesudah panglima gugur
  panglimaGugurDesersi: number; // peluang desersi militer kerajaan per peristiwa panglima gugur
  berserkerAmbangHp: number;   // pecahan HP maksimum di bawahnya berserker mengamuk
  berserkerBonusSerang: number; // pengali serang berserker mengamuk
  berserkerPenaltiTahan: number; // pengali damage DITERIMA berserker mengamuk (pertahanan turun)
  ksatriaTahanSolo: number;    // pengali damage diterima ksatria bila hanya ≤1 musuh di dekat (sulit dibunuh 1-lawan-1)
  menaraRadius: number;        // radius Menara Penyihir dari pusat permukiman (tile)
  menaraRegenKali: number;     // pengali regenerasi mana di dekat Menara Penyihir
  penyihirRisetPerTier: number; // poin riset per tahun per tingkat untuk role gaib/alkemis/pandai besi ke budaya kerajaannya
  persepuluhanRasio: number;   // bagian dompet desa yang dipindah ke kas kerajaan sebagai persepuluhan per tahun (desa berpendeta)
  kutukTahun: number;          // lama (tahun) kutuk & pacu amarah bertahan
  pencuriMin: number;          // rampasan minimum pencuri per aksi (koin)
  pencuriMaks: number;         // rampasan maksimum pencuri per aksi (koin)
  tertangkapDasar: number;     // peluang dasar pencuri/bandit tertangkap per aksi
  tertangkapPerPenjaga: number; // tambahan peluang tertangkap per penjaga (pengawal/prajurit) di dekat sasaran
  inkuistorBuruPeluang: number; // peluang per pemeriksaan inkuisitor membongkar penyihir hitam di dekatnya
  penyihirKetahuanPeluang: number; // peluang penyihir hitam ketahuan tiap kali melempar mantra gelap
  // ----- FASE 12: angka integrasi masyarakat (court.ts & sainthood.ts) -----
  decreeGapYears: number;     // jeda minimum antar dekrit per kerajaan
  decreeTaxStep: number;      // langkah ubah tarif pajak lewat dekrit (0..1)
  decreeBuildCost: number;    // biaya dekrit pembangunan dari kas (pindah ke dompet ibu kota)
  tyrantTaxThreshold: number; // pajak >= ini menyumbang skor tiran tiap tahun
  tyrantScoreThreshold: number; // skor tiran yang mengubah penguasa menjadi Tiran
  tyrantLoyaltyPenalty: number; // penalti target loyalitas permukiman di bawah Tiran
  justLoyaltyBonus: number;   // bonus target loyalitas di bawah penguasa Adil berpajak rendah
  heroDeedThreshold: number;  // perbuatan luar biasa minimum untuk diangkat jadi Pahlawan
  saintDeedThreshold: number; // perbuatan merawat/menyelamatkan minimum untuk kandidat Santo
  saintCanonizeChanceLiving: number; // peluang pengesahan santo hidup per tahun per kandidat
  saintCanonizeChanceMartyr: number; // peluang pengesahan martir per tahun per kandidat
  saintAuraRadius: number;    // radius aura santo & relik (tile)
  saintAuraHeal: number;      // HP pulih per bulan untuk sekutu terluka di radius aura
  relicPilgrimOffering: number; // koin persembahan per desa peziarah per tahun (PINDAH uang)
  relicPilgrimMax: number;    // desa peziarah maksimum per relik per tahun
  relicDesecrateChance: number; // peluang tahunan relik dinodai kerajaan musuh yang berperang
  contractBaseChance: number; // peluang dasar kontrak pembunuhan berhasil
  contractPerTier: number;    // tambahan peluang sukses per tingkat pembunuh
  contractGuardPenalty: number; // pengurang peluang sukses per penjaga di dekat target
  contractDetectRadius: number; // radius deteksi siluman di sekitar target (tile)
  contractCost: number;       // bayaran kontrak dari kas pemesan (PINDAH uang)
  contractExposeChance: number; // peluang pemesan kontrak terbongkar sesudah eksekusi
  contractAiChance: number;   // peluang tahunan kerajaan bermotif memesan kontrak
  spyIncidentChance: number;  // peluang misi mata-mata memicu insiden diplomatik
  spyCaughtChance: number;    // peluang mata-mata tertangkap per misi
  spyIntelYears: number;      // lama intel mata-mata berlaku (tahun)
  prophetChanceAfterCrisis: number; // peluang nabi muncul sesudah bencana besar / wahyu
  grievanceDecay: number;     // poin dendam diplomatik yang pulih per tahun
  grievanceAssassination: number; // dendam dari pembunuhan tokoh (terbongkar / raja terbunuh)
  grievanceRelic: number;     // dendam dari penodaan relik
  grievanceSpy: number;       // dendam dari insiden mata-mata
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
  roleLoyalitasKasKosong: 6,
  // FASE 11: nilai awal kemampuan role — kalibrasi di sini saja
  formasiPerKawan: 0.06,
  formasiMaks: 0.30,
  panglimaRadius: 9,
  panglimaBonusSerang: 1.15,
  panglimaGugurTahun: 0.5,
  panglimaGugurDesersi: 0.15,
  berserkerAmbangHp: 0.4,
  berserkerBonusSerang: 1.5,
  berserkerPenaltiTahan: 1.25,
  ksatriaTahanSolo: 0.75,
  menaraRadius: 6,
  menaraRegenKali: 3,
  penyihirRisetPerTier: 2,
  persepuluhanRasio: 0.02,
  kutukTahun: 0.5,
  pencuriMin: 2,
  pencuriMaks: 6,
  tertangkapDasar: 0.22, // FASE 12 kalibrasi: 0,30 → 0,22 (Fase 11 tertangkap 366× > curi 258×)
  tertangkapPerPenjaga: 0.05, // FASE 12 kalibrasi: 0,07 → 0,05 (alasan sama)
  inkuistorBuruPeluang: 0.30,
  penyihirKetahuanPeluang: 0.18,
  // FASE 12: nilai awal integrasi masyarakat — kalibrasi di sini saja.
  // KALIBRASI FASE 12: tertangkapDasar 0,30 → 0,22 & tertangkapPerPenjaga
  // 0,07 → 0,05 (Fase 11: pencuri tertangkap 366× vs berhasil 258× —
  // tertangkap lebih sering daripada berhasil); cooldown berkat di
  // ABILITY_DEFS 1 → 2 tahun (Fase 11: berkat 1863×, terlalu sering).
  decreeGapYears: 3,
  decreeTaxStep: 0.03,
  decreeBuildCost: 60,
  tyrantTaxThreshold: 0.30,   // KALIBRASI FASE 13: 0,22 → 0,30 (percobaan 0,25 hanya menurunkan tiran 12 → 11/60 thn: pajak kerajaan merayap ke batas 0,4 dan jarang turun, jadi ambang harus dekat batas atas agar hanya penguasa yang benar-benar mencekik yang terhitung)
  tyrantScoreThreshold: 14,   // KALIBRASI FASE 13: 6 → 14 — Fase 12 melahirkan 12 tiran kumulatif/60 thn (seed 12345), terlalu sering; kini skor harus terkumpul dari ±14 tahun penekanan nyata (pajak ≥ 0,30 / perburuan / dekrit pajak ekstrem) sebelum penguasa jadi Tiran — tetap mungkin, tidak lagi rutin (diukur ulang di harness fase13 skenario tiran)
  tyrantLoyaltyPenalty: 12,
  justLoyaltyBonus: 3,
  heroDeedThreshold: 8,
  saintDeedThreshold: 20,
  saintCanonizeChanceLiving: 0.10,
  saintCanonizeChanceMartyr: 0.25,
  saintAuraRadius: 6,
  saintAuraHeal: 2,
  relicPilgrimOffering: 3,
  relicPilgrimMax: 5,
  relicDesecrateChance: 0.05,
  contractBaseChance: 0.50,   // kalibrasi Fase 12: diukur penguasa tipikal dikelilingi 4–18 penjaga (radius deteksi) — basis & penalti lama membuat peluang selalu mentok di batas bawah 0,05
  contractPerTier: 0.07,
  contractGuardPenalty: 0.04,
  contractDetectRadius: 6,
  contractCost: 40,
  contractExposeChance: 0.35,
  contractAiChance: 0.25,
  spyIncidentChance: 0.08,
  spyCaughtChance: 0.10,
  spyIntelYears: 5,
  prophetChanceAfterCrisis: 0.25,
  grievanceDecay: 2,
  grievanceAssassination: 35,
  grievanceRelic: 30,
  grievanceSpy: 15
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
