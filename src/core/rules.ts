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
  retaliateDamageMax: 5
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
  peacefulWorld: false
};
