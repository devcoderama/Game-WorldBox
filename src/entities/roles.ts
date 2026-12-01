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

type RoleClass = 'penguasa' | 'militer' | 'gaib' | 'religi' | 'bayangan' | 'legenda' | 'budaya';

interface RoleDef {
  id: RoleId;
  nama: string;                   // "Pendeta"
  kelas: RoleClass;
  syarat: {
    umurMin: number;              // usia minimum (tahun) saat role diberikan
    teknologiMin?: number;        // tingkat teknologi budaya minimum (culture.ts)
    permukimanMin?: string;       // nama tingkat permukiman minimum (economy.ts TIER_NAME)
    sifatCocok?: string[];        // sifat (TraitId) yang menaikkan peluang terpilih
    ras?: string[];               // bila diisi: hanya ras ini yang boleh memegang role
  };
  kuota: {
    rasioPopulasi?: number;       // maks. sekian bagian dari populasi acuan
    maksPerKerajaan?: number;
    maksPerDesa?: number;
    maksPerAgama?: number;
  };
  statMod: { hp: number; serang: number; kecepatan: number; sihir?: number }; // pengali stat pemegang
  gajiPerTahun: number;           // koin dari kas kerajaan (PINDAH uang, bukan cetak — economy.ts)
  naikDari?: RoleId;              // jalur promosi dari role bawahan
  kemampuan: AbilityId[];         // kemampuan aktif (abilities.ts)
  ikon: string;                   // penanda di atas kepala (sprite kecil buatan kode)
}

/** Kosong di Fase 8 — diisi di Fase 10. Jangan beri perilaku yang
    membaca tabel ini sebelum saklar WORLD_LAWS.roles dihormati. */
const ROLE_DEFS: Partial<Record<RoleId, RoleDef>> = {};

/** Definisi role dari id; null bila belum terdefinisi / tanpa role. */
function roleDefOf(id: RoleId | ''): RoleDef | null {
  if (!id) return null;
  return ROLE_DEFS[id as RoleId] || null;
}
