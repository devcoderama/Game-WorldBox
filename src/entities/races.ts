// ============================================================
//  WorldBox Mini — modul: src/entities/races.ts  (FASE 8 — Ras & Role)
//  Tabel data RACE_DEFS: satu entri per ras, TERMASUK 4 ras cerdas
//  lama, supaya semua ras diperlakukan seragam oleh sistem role,
//  pemerintahan, dan hubungan antar ras (Fase 9–12). Di Fase 8 ini
//  datanya BELUM dibaca perilaku mana pun — fondasi saja.
//  Pengali dihitung terhadap Manusia = 1,0 dari angka SPECIES yang
//  sudah ada (species.ts): hp & kecepatan = rasio langsung; umur =
//  rasio titik tengah rentang life; kesuburan = rasio siklus lahir
//  (gestasi + jeda) terbalik; serang dari pengali damage tempur yang
//  sudah ada (orc ×1,35 di simulation.ts); sihir = bakat relatif baru
//  (belum dipakai sistem lama, aman diisi sekarang).
//  File ini global script TypeScript (tanpa import/export).
// ============================================================

type GovStyle = 'turun-temurun' | 'dewan' | 'duel' | 'pemilihan' | 'tertua' | 'alfa' | 'terlicik';

interface RaceDef {
  id: SpeciesId;              // sama dengan id spesies
  nama: string;               // "Elf Kelam"
  warna: string;              // warna titik di peta jauh & palet sprite
  pengali: { hp: number; serang: number; kecepatan: number; umur: number; kesuburan: number; sihir: number };
  habitat: { suka: Tile[]; hindari: Tile[]; kecepatanMedan?: Partial<Record<Tile, number>> };
  pemerintahan: GovStyle;     // cara suksesi penguasa (menyambung kingdoms.ts di Fase 12)
  gelarPenguasa: string;      // "Raja", "Panglima Perang", "Raja Agung", ...
  bobotRole: Partial<Record<RoleId, number>>;   // matriks preferensi ras × role (0–3)
  roleKhas: RoleId[];         // role yang hanya bisa dipegang ras ini
  gayaBahasa: 0 | 1 | 2 | 3 | 4;  // indeks gaya proto-bahasa (PROTO_PHONEMES di language.ts)
  gayaNama: string[];         // suku kata khas untuk generator nama orang & desa
  afinitas: Partial<Record<string, number>>;   // opini awal terhadap ras lain, -100..+100
  bakatSifat?: Partial<Record<string, number>>; // bias sifat saat lahir (nama sifat dari life.ts)
}

/* gayaBahasa: urutan PROTO_PHONEMES yang ada = manusia 0, elf 1,
   orc 2, dwarf 3 (gaya 4 disiapkan untuk ras baru di Fase 9). */
const RACE_DEFS: Record<string, RaceDef> = {
  manusia: {
    id: 'manusia', nama: 'Manusia', warna: '#3b6fe0',
    pengali: { hp: 1.0, serang: 1.0, kecepatan: 1.0, umur: 1.0, kesuburan: 1.0, sihir: 1.0 },
    habitat: { suka: [GRASS, FOREST, SAND], hindari: [DEEP, WATER] },
    pemerintahan: 'turun-temurun', gelarPenguasa: 'Raja',
    bobotRole: {
      raja: 2, prajurit: 3, pemanah: 2, ksatria: 3, berserker: 0, penyihir: 2, druid: 1,
      penyihirHitam: 0, alkemis: 1, pendeta: 3, inkuistor: 2, pembunuh: 1, pencuri: 1,
      matamata: 2, pujangga: 2, pandaiBesi: 2
    },
    roleKhas: ['paladin'],
    gayaBahasa: 0,
    gayaNama: ['ka', 'ta', 'ma', 'ra', 'sa', 'wa', 'nga', 'ti', 'pu', 'lo', 'nu', 'ba'],
    afinitas: { elf: 10, dwarf: 10, orc: -40 },
    bakatSifat: {}
  },
  elf: {
    id: 'elf', nama: 'Elf', warna: '#37b06a',
    // hp 30/34, kecepatan 8,5/7,5, umur tengah 125/72,5, siklus lahir 4,5/2,25
    pengali: { hp: 0.88, serang: 1.0, kecepatan: 1.13, umur: 1.72, kesuburan: 0.5, sihir: 1.4 },
    habitat: { suka: [FOREST, GRASS], hindari: [DEEP, WATER], kecepatanMedan: { [Tile.Forest]: 1.10 } },
    pemerintahan: 'dewan', gelarPenguasa: 'Raja Agung',
    bobotRole: {
      raja: 2, prajurit: 1, pemanah: 3, ksatria: 2, berserker: 0, penyihir: 3, druid: 3,
      penyihirHitam: 0, alkemis: 1, pendeta: 2, inkuistor: 1, pembunuh: 0, pencuri: 0,
      matamata: 1, pujangga: 3, pandaiBesi: 1
    },
    roleKhas: ['pemanahAgung', 'penjagaHutan'],
    gayaBahasa: 1,
    gayaNama: ['li', 'tha', 'ri', 've', 'sa', 'ae', 'lo', 'mi', 'na', 'fi', 'el', 'aa'],
    afinitas: { manusia: 5, dwarf: -10, orc: -50 },
    bakatSifat: { bijak: 1.5, saleh: 1.2 }
  },
  orc: {
    id: 'orc', nama: 'Orc', warna: '#c8402e',
    // hp 48/34, kecepatan 7/7,5, umur tengah 55/72,5, siklus lahir 1,6/2,25, damage ×1,35
    pengali: { hp: 1.41, serang: 1.35, kecepatan: 0.93, umur: 0.76, kesuburan: 1.41, sihir: 0.6 },
    habitat: { suka: [GRASS, SAND, FOREST], hindari: [DEEP, WATER] },
    pemerintahan: 'duel', gelarPenguasa: 'Panglima Perang',
    bobotRole: {
      raja: 2, prajurit: 3, pemanah: 1, ksatria: 1, berserker: 3, penyihir: 1, druid: 0,
      penyihirHitam: 1, alkemis: 0, pendeta: 1, inkuistor: 0, pembunuh: 1, pencuri: 1,
      matamata: 0, pujangga: 0, pandaiBesi: 1
    },
    roleKhas: ['panglimaPerang', 'dukunOrc'],
    gayaBahasa: 2,
    gayaNama: ['ga', 'ka', 'za', 'ro', 'gu', 'kho', 'bra', 'du', 'ta', 'ug', 'az', 'or'],
    afinitas: { manusia: -40, elf: -50, dwarf: -30 },
    bakatSifat: { kuat: 1.5, pemberani: 1.3 }
  },
  dwarf: {
    id: 'dwarf', nama: 'Dwarf', warna: '#e07f2e',
    // hp 44/34, kecepatan 6,5/7,5, umur tengah 110/72,5, siklus lahir 3,5/2,25
    pengali: { hp: 1.29, serang: 1.1, kecepatan: 0.87, umur: 1.52, kesuburan: 0.64, sihir: 0.7 },
    habitat: { suka: [MOUNT, GRASS, SAND], hindari: [DEEP, WATER], kecepatanMedan: { [Tile.Mountain]: 0.90 } },
    pemerintahan: 'turun-temurun', gelarPenguasa: 'Raja Gunung',
    bobotRole: {
      raja: 2, prajurit: 3, pemanah: 1, ksatria: 2, berserker: 1, penyihir: 1, druid: 0,
      penyihirHitam: 0, alkemis: 2, pendeta: 2, inkuistor: 1, pembunuh: 0, pencuri: 0,
      matamata: 0, pujangga: 1, pandaiBesi: 3
    },
    roleKhas: ['penambangAgung', 'pandaiBesiAgung'],
    gayaBahasa: 3,
    gayaNama: ['da', 'bra', 'do', 'ru', 'ga', 'ka', 'to', 'bu', 'dri', 'ma', 'gor', 'bal'],
    afinitas: { manusia: 10, elf: -10, orc: -30 },
    bakatSifat: { kuat: 1.3, tahanpenyakit: 1.2 }
  }
};

/** Definisi ras dari id spesies; null untuk hewan / id tak dikenal. */
function raceDefOf(sp: SpeciesId): RaceDef | null {
  return RACE_DEFS[sp as string] || null;
}
