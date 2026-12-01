"use strict";
// ============================================================
//  WorldBox Mini — modul: src/core/rules.ts  (FASE 0 — Aturan Dunia)
//  SATU tempat untuk semua angka & saklar Aturan Dunia (WORLD_RULES
//  + WORLD_LAWS). Semua nilai di sini adalah NILAI AWAL dari dokumen
//  PROMPT_ATURAN_DUNIA.md — kalau hasil uji tidak seimbang, ubah di
//  sini saja dan catat angka lama → baru + alasannya di laporan fase.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const WORLD_RULES = {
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
    tertangkapDasar: 0.30,
    tertangkapPerPenjaga: 0.07,
    inkuistorBuruPeluang: 0.30,
    penyihirKetahuanPeluang: 0.18
};
const WORLD_LAWS = {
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
