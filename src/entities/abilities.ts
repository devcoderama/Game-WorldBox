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

interface AbilityDef {
  id: AbilityId;
  nama: string;                   // "Bola Api"
  cooldownTahun: number;          // jeda pakai ulang, dalam TAHUN game
  jangkauan: number;              // radius pencarian target (tile, lewat spatial hash)
  biayaMana: number;              // mana yang dibakar per pemakaian (0 = tanpa mana)
  biayaStamina?: number;          // cadangan: biaya stamina bila nanti dipakai
  keterangan: string;             // penjelasan singkat Bahasa Indonesia untuk UI
}

/** Kosong di Fase 8 — diisi di Fase 11. */
const ABILITY_DEFS: Record<string, AbilityDef> = {};

/** Definisi kemampuan dari id; null bila belum terdefinisi. */
function abilityDefOf(id: AbilityId): AbilityDef | null {
  return ABILITY_DEFS[id as string] || null;
}
