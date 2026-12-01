"use strict";
// ============================================================
//  WorldBox Mini — modul: src/entities/roles.ts  (FASE 8 — Ras & Role)
//  Tabel data ROLE_DEFS: definisi semua role (peran khusus di atas
//  pekerjaan sipil life.ts — BUKAN pengganti pekerjaan). Di Fase 8
//  tabel ini SENGAJA KOSONG: strukturnya (RoleDef) sudah final,
//  isinya diisi satu per satu di Fase 10 bersama logika pemberian,
//  kuota, dan promosinya — supaya Fase 8 murni fondasi data tanpa
//  perilaku baru. Angka keseimbangan role hidup di WORLD_RULES
//  (core/rules.ts), bukan di sini.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
/** Kosong di Fase 8 — diisi di Fase 10. Jangan beri perilaku yang
    membaca tabel ini sebelum saklar WORLD_LAWS.roles dihormati. */
const ROLE_DEFS = {};
/** Definisi role dari id; null bila belum terdefinisi / tanpa role. */
function roleDefOf(id) {
    if (!id)
        return null;
    return ROLE_DEFS[id] || null;
}
