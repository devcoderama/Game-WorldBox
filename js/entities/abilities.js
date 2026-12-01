"use strict";
// ============================================================
//  WorldBox Mini — modul: src/entities/abilities.ts  (FASE 8 — Ras & Role)
//  Tabel data ABILITY_DEFS: definisi kemampuan aktif role (cooldown,
//  jangkauan, biaya mana/stamina, syarat). Di Fase 8 tabel ini
//  SENGAJA KOSONG — strukturnya final, efeknya dibangun di Fase 11
//  bersama eksekutor kemampuannya. Semua pencarian target kemampuan
//  WAJIB lewat spatial hash (core/spatial.ts) dan semua undian
//  sukses/gagal lewat RNG ber-seed (core/rng.ts).
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
/** Kosong di Fase 8 — diisi di Fase 11. */
const ABILITY_DEFS = {};
/** Definisi kemampuan dari id; null bila belum terdefinisi. */
function abilityDefOf(id) {
    return ABILITY_DEFS[id] || null;
}
