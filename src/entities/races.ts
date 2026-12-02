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
    afinitas: { elf: 10, dwarf: 10, orc: -40, halfling: 20, goblin: -15, elfkelam: -10, lupin: 5, drakon: 0 },
    bakatSifat: {}
  },
  elf: {
    id: 'elf', nama: 'Elf', warna: '#37b06a',
    // hp 30/34, kecepatan 8,5/7,5, umur tengah 125/72,5.
    // Kalibrasi reproduksi: siklus lahir 4,5 → 3,5 (kesuburan 0,5 → 0,64) —
    // punah di 3/3 seed baseline; naik sedikit saja karena sihir 1,4
    // dihitung sebagai kekuatan (tetap di bawah ras lemah ±1,2).
    pengali: { hp: 0.88, serang: 1.0, kecepatan: 1.13, umur: 1.72, kesuburan: 0.64, sihir: 1.4 },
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
    afinitas: { manusia: 5, dwarf: -10, orc: -50, halfling: 20, goblin: -25, elfkelam: -35, lupin: 10, drakon: 5 },
    bakatSifat: { bijak: 1.5, saleh: 1.2 }
  },
  orc: {
    id: 'orc', nama: 'Orc', warna: '#c8402e',
    // hp 48/34, kecepatan 7/7,5, umur tengah 55/72,5, damage ×1,35.
    // Kalibrasi reproduksi: siklus lahir 1,6 → 2,5 (kesuburan 1,41 → 0,90) —
    // ras terkuat ke-2 tidak boleh juga paling subur ke-2 (prinsip
    // kuat → reproduksi rendah); orc tetap viable lewat berburu.
    pengali: { hp: 1.41, serang: 1.35, kecepatan: 0.93, umur: 0.76, kesuburan: 0.9, sihir: 0.6 },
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
    afinitas: { manusia: -40, elf: -50, dwarf: -30, halfling: -10, goblin: 15, elfkelam: 5, lupin: -10, drakon: -5 },
    bakatSifat: { kuat: 1.5, pemberani: 1.3 }
  },
  dwarf: {
    id: 'dwarf', nama: 'Dwarf', warna: '#e07f2e',
    // hp 44/34, kecepatan 6,5/7,5, umur tengah 110/72,5.
    // Kalibrasi reproduksi: siklus lahir 3,5 → 3,4 (kesuburan 0,64 → 0,66) —
    // punah ±tahun 100 di 3/3 seed baseline (perdarahan lambat, jadi
    // mangsa target orc). Kenaikan sengaja KECIL: penyelamat utama
    // dwarf adalah orc yang diturunkan (1,41 → 0,90), bukan kesuburan
    // dwarf sendiri — iterasi ukur 2,9/0,78 dan 3,15/0,71 membuat
    // dwarf justru dominan 51–66% (ceruk makanan gunung + mortalitas
    // rendah = daya tahan elite), jadi angka akhir dekat baseline.
    // KOREKSI FASE 9: serang 1,1 → 1,0. Angka Fase 8 tidak cocok dengan
    // kode tempur lama — hanya orc yang punya pengali damage (1,35);
    // dwarf dulu 1,0. Selama simulation.ts belum membaca tabel ini
    // selisihnya tak terlihat; begitu Fase 9 menyambungkannya, dwarf
    // jadi lebih kuat dan hash dunia lama berubah (terukur di uji
    // ekuivalensi Fase 9) — jadi data yang dikoreksi, bukan perilakunya.
    pengali: { hp: 1.29, serang: 1.0, kecepatan: 0.87, umur: 1.52, kesuburan: 0.66, sihir: 0.7 },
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
    afinitas: { manusia: 10, elf: -10, orc: -30, halfling: 15, goblin: -20, elfkelam: -10, lupin: 0, drakon: 10 },
    bakatSifat: { kuat: 1.3, tahanpenyakit: 1.2 }
  },
  /* ================= FASE 9 — 5 ras baru =================
     Pengali persis tabel desain 5.1 (terhadap Manusia = 1,0) —
     KECUALI kesuburan, yang dikalibrasi ulang pasca Fase 13 dari
     ukur baseline 3 seed × 200 thn (lihat catatan per ras di bawah
     & README): prinsip kuat → reproduksi rendah, lemah → ±1,2.
     Stat turunan di SPECIES (species.ts) dihitung dari pengali ini;
     kecepatanMedan dibaca life.ts; serang dibaca simulation.ts;
     afinitas dibaca diplomacy.ts (hanya untuk pasangan yang
     melibatkan ras baru, dan hanya bila saklar raceRelations nyala). */
  halfling: {
    id: 'halfling', nama: 'Halfling', warna: '#dfa32e',
    // Kalibrasi reproduksi: siklus efektif 1,7 → 2,0 (kesuburan 1,32 → 1,13,
    // tetap di atas Manusia 1,0 sesuai target ras lemah ±1,2) — output
    // seumur hidup tertinggi (±25 anak/betina dari umur 1,3×) penyebab
    // dominasi 45–61% di baseline & 86% di satu seed ukur iterasi 2.
    pengali: { hp: 0.7, serang: 0.6, kecepatan: 0.85, umur: 1.3, kesuburan: 1.13, sihir: 0.8 },
    habitat: { suka: [GRASS, SAND], hindari: [DEEP, WATER], kecepatanMedan: { [Tile.Grass]: 1.05 } },
    pemerintahan: 'pemilihan', gelarPenguasa: 'Wali',
    bobotRole: {
      raja: 1, prajurit: 1, pemanah: 2, ksatria: 0, berserker: 0, penyihir: 1, druid: 2,
      penyihirHitam: 0, alkemis: 2, pendeta: 2, inkuistor: 0, pembunuh: 1, pencuri: 3,
      matamata: 2, pujangga: 3, pandaiBesi: 1
    },
    roleKhas: ['juruMasak', 'pencuriUlung'],
    gayaBahasa: 0,
    gayaNama: ['pi', 'po', 'bi', 'lo', 'mi', 'to', 'wi', 'lo', 'ba', 'ri', 'do', 'fu'],
    afinitas: { manusia: 25, elf: 20, dwarf: 20, orc: -10, goblin: 10, elfkelam: -5, lupin: 15, drakon: 5 },
    bakatSifat: { subur: 1.3, saleh: 1.1 }
  },
  goblin: {
    id: 'goblin', nama: 'Goblin', warna: '#8ac926',
    // Kalibrasi reproduksi: siklus efektif 1,4 → 1,75 (kesuburan 1,61 → 1,29) —
    // ledakan cap 61–74% di baseline dari generasi tercepat (dewasa usia 8);
    // tetap di atas Manusia: identitas lemah & bergerombol dipertahankan.
    pengali: { hp: 0.6, serang: 0.8, kecepatan: 1.1, umur: 0.6, kesuburan: 1.29, sihir: 0.7 },
    habitat: { suka: [FOREST, MOUNT], hindari: [DEEP, WATER], kecepatanMedan: { [Tile.Forest]: 1.0, [Tile.Mountain]: 0.7 } },
    pemerintahan: 'terlicik', gelarPenguasa: 'Raja Goblin',
    bobotRole: {
      raja: 2, prajurit: 2, pemanah: 2, ksatria: 0, berserker: 1, penyihir: 1, druid: 0,
      penyihirHitam: 2, alkemis: 3, pendeta: 1, inkuistor: 0, pembunuh: 2, pencuri: 3,
      matamata: 2, pujangga: 0, pandaiBesi: 2
    },
    roleKhas: ['peledak', 'dukunGoblin', 'rajaGoblin'],
    gayaBahasa: 2,
    gayaNama: ['gi', 'za', 'ki', 'ro', 'gu', 'ska', 'bri', 'to', 'na', 'ug', 'zi', 'go'],
    afinitas: { manusia: -10, elf: -20, dwarf: -15, orc: 20, halfling: 5, elfkelam: 10, lupin: -5, drakon: 0 },
    bakatSifat: { lincah: 1.4 }
  },
  elfkelam: {
    id: 'elfkelam', nama: 'Elf Kelam', warna: '#6d4c9f',
    // Kalibrasi reproduksi: siklus 4,5 → 3,9 (kesuburan 0,5 → 0,58) — sihir 1,5
    // dihitung kekuatan (kuat-menengah): tetap rendah-menengah, SENGAJA tidak
    // dibuff besar walau punah di 3/3 seed baseline.
    pengali: { hp: 0.8, serang: 1.0, kecepatan: 1.15, umur: 2.5, kesuburan: 0.58, sihir: 1.5 },
    habitat: { suka: [FOREST, MOUNT], hindari: [DEEP, WATER], kecepatanMedan: { [Tile.Forest]: 1.05, [Tile.Mountain]: 0.65 } },
    pemerintahan: 'dewan', gelarPenguasa: 'Ratu Bayangan',
    bobotRole: {
      raja: 2, prajurit: 1, pemanah: 2, ksatria: 0, berserker: 0, penyihir: 3, druid: 0,
      penyihirHitam: 3, alkemis: 1, pendeta: 1, inkuistor: 0, pembunuh: 3, pencuri: 2,
      matamata: 3, pujangga: 1, pandaiBesi: 0
    },
    roleKhas: ['bayangan', 'pemintalKutukan'],
    gayaBahasa: 1,
    gayaNama: ['zi', 'tha', 'ri', 've', 'sha', 'ae', 'lo', 'mi', 'na', 'fi', 'el', 'aa'],
    afinitas: { manusia: -10, elf: -35, dwarf: -15, orc: 5, halfling: -5, goblin: 10, lupin: 0, drakon: 10 },
    bakatSifat: { bijak: 1.4 }
  },
  lupin: {
    id: 'lupin', nama: 'Lupin', warna: '#9c6644',
    // Kalibrasi reproduksi: siklus 2,5 → 2,65 (kesuburan 0,9 → 0,85) — predator
    // kuat (hp 1,3 × serang 1,3) yang dominan 42% di seed 999 baseline, tapi
    // rapuh di 2 seed lain (pemulihan dari predasi awal butuh angka kawanan);
    // potongan sengaja tipis saja.
    pengali: { hp: 1.3, serang: 1.3, kecepatan: 1.25, umur: 0.9, kesuburan: 0.85, sihir: 0.4 },
    habitat: { suka: [FOREST, SNOW], hindari: [DEEP, WATER], kecepatanMedan: { [Tile.Snow]: 0.95, [Tile.Forest]: 0.95 } },
    pemerintahan: 'alfa', gelarPenguasa: 'Alfa',
    bobotRole: {
      raja: 2, prajurit: 3, pemanah: 1, ksatria: 1, berserker: 3, penyihir: 0, druid: 1,
      penyihirHitam: 0, alkemis: 0, pendeta: 1, inkuistor: 0, pembunuh: 1, pencuri: 0,
      matamata: 0, pujangga: 1, pandaiBesi: 0
    },
    roleKhas: ['alfa', 'pemburuKawanan'],
    gayaBahasa: 4,
    gayaNama: ['ru', 'lo', 'ka', 'au', 'ra', 'ni', 'gu', 'ma', 'wo', 'ri', 'ul', 'fa'],
    afinitas: { manusia: 5, elf: 10, dwarf: 0, orc: -15, halfling: 15, goblin: -5, elfkelam: 0, drakon: -5 },
    bakatSifat: { kuat: 1.4, pemberani: 1.3 }
  },
  drakon: {
    id: 'drakon', nama: 'Drakon', warna: '#a4133c',
    // Kalibrasi reproduksi: siklus 7,5 → 7,0 (kesuburan 0,30 → 0,32) + kembar
    // 0 → 0,05 — tetap fertilitas TERENDAH (terkuat = paling langka); hanya
    // bantuan kelangsungan minimal karena punah di 3/3 seed baseline.
    pengali: { hp: 1.8, serang: 1.5, kecepatan: 0.8, umur: 3.0, kesuburan: 0.32, sihir: 1.2 },
    habitat: { suka: [MOUNT, SAND], hindari: [DEEP, WATER], kecepatanMedan: { [Tile.Mountain]: 0.8, [Tile.Sand]: 0.95 } },
    pemerintahan: 'tertua', gelarPenguasa: 'Naga Agung',
    bobotRole: {
      raja: 3, prajurit: 3, pemanah: 0, ksatria: 2, berserker: 1, penyihir: 2, druid: 0,
      penyihirHitam: 1, alkemis: 0, pendeta: 1, inkuistor: 0, pembunuh: 0, pencuri: 0,
      matamata: 0, pujangga: 1, pandaiBesi: 1
    },
    roleKhas: ['pawangApi', 'tetuaNaga'],
    gayaBahasa: 4,
    gayaNama: ['dra', 'ka', 'za', 'ro', 'tha', 'si', 'va', 'gor', 'ri', 'xa', 'do', 'ash'],
    afinitas: { manusia: 0, elf: 5, dwarf: 10, orc: -5, halfling: 5, goblin: 0, elfkelam: 10, lupin: -5 },
    bakatSifat: { kuat: 1.3, bijak: 1.2, tahanpenyakit: 1.2 }
  }
};

/* FASE 9: id ras yang ditambahkan Fase 9 — dipakai untuk menyalakan
   saklar "Ras baru aktif", gerbang Lahirkan Peradaban, dan syarat
   opini afinitas (pasangan dua ras lama tidak pernah berubah). */
const NEW_RACE_IDS: SpeciesId[] = ['halfling', 'goblin', 'elfkelam', 'lupin', 'drakon'];
function isNewRace(sp: SpeciesId): boolean { return NEW_RACE_IDS.indexOf(sp) >= 0; }
/** Pengali serang tempur dari RACE_DEFS (hewan = 1). Orc 1,35 di sini
    menggantikan angka hard-code lama di simulation.ts — nilai sama. */
function raceAttackMult(sp: SpeciesId): number {
  var d = raceDefOf(sp);
  return d ? d.pengali.serang : 1;
}
/** Opini dasar dua arah antara dua ras (rata-rata afinitas timbal balik). */
function raceAffinityBetween(a: SpeciesId, b: SpeciesId): number {
  var da = raceDefOf(a), db = raceDefOf(b);
  var x = da && typeof da.afinitas[b] === 'number' ? (da.afinitas[b] as number) : 0;
  var y = db && typeof db.afinitas[a] === 'number' ? (db.afinitas[a] as number) : 0;
  return (x + y) / 2;
}

/** Definisi ras dari id spesies; null untuk hewan / id tak dikenal. */
function raceDefOf(sp: SpeciesId): RaceDef | null {
  return RACE_DEFS[sp as string] || null;
}
