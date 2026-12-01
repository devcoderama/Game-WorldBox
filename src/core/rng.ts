// ============================================================
//  WorldBox Mini — modul: src/core/rng.ts  (FASE 0 — Aturan Dunia)
//  RNG deterministik mulberry32 ber-seed: SEMUA acak logika simulasi
//  (generator, AI, api, alat dewa) lewat sini supaya dunia bisa
//  direproduksi persis dari seed yang sama. State bisa dibaca &
//  ditulis lagi (rngGetState/rngSetState) untuk save/load Fase 7.
//  Math.random() hanya boleh untuk visual murni (lihat vrand di utils).
//  File ini global script TypeScript (tanpa import/export).
// ============================================================

/** Seed dunia aktif (juga dipakai hash2 untuk pola noise peta). */
let seed: number = 1;
let rngState: number = 1;

/** Pasang seed baru: reset state RNG + seed noise peta sekaligus. */
function seedRng(s: number): void {
  seed = s | 0;
  rngState = (seed >>> 0) || 1;
}

/** Angka acak berikutnya dari RNG ber-seed, rentang [0, 1). */
function rngNext(): number {
  rngState = (rngState + 0x6D2B79F5) | 0;
  var t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** true dengan peluang p (0..1), memakai RNG ber-seed. */
function rngChance(p: number): boolean { return rngNext() < p; }

/** State internal RNG saat ini — disimpan oleh save/load (Fase 7). */
function rngGetState(): number { return rngState; }
function rngSetState(s: number): void { rngState = s | 0; }
