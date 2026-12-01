// ============================================================
//  WorldBox Mini — modul: src/entities/life.ts  (FASE 1: gerak)
//  Tabel kecepatan medan (Bagian 6):
//  kecepatan = dasar × SPEED_SCALE × medan × musim × usia × kondisi,
//  total pengali (di luar dasar & SPEED_SCALE) dibatasi 0.2–1.8.
//  Siklus hidup & sifat ditambahkan di Fase 2 (masih di file ini).
//  File ini global script TypeScript (tanpa import/export).
// ============================================================

/** Medan efektif di posisi entity: jalan & salju musiman mengalahkan tile dasar. */
function effectiveTileAt(x: number, y: number): Tile {
  var xi = Math.round(x), yi = Math.round(y);
  if (!inB(xi, yi)) return WATER;
  var id = idx(xi, yi);
  if (roadLayer[id] === 1) return GRASS; // jalan: pengali sendiri di terrainSpeedMult
  if (snowLayer[id] === 1) return SNOW;
  return tiles[id] as Tile;
}
function onRoad(x: number, y: number): boolean {
  var xi = Math.round(x), yi = Math.round(y);
  return inB(xi, yi) && roadLayer[idx(xi, yi)] === 1;
}

/** Pengali medan sesuai tabel Bagian 6, termasuk pengecualian spesies.
   FASE 9: pengecualian per ras kini dibaca dari RACE_DEFS
   (habitat.kecepatanMedan) — nilai Elf di hutan (1,10) & Dwarf di
   gunung (0,90) yang dulu hard-code di bawah kini datang dari tabel
   ras dengan angka yang sama persis; ras baru membawa pengecualiannya
   sendiri. Serigala/domba bukan ras → jatuh ke tabel umum di bawah. */
function terrainSpeedMult(sp: SpeciesId, t: Tile, road: boolean): number {
  if (road) return 1.35;
  var rd = raceDefOf(sp);
  if (rd && rd.habitat.kecepatanMedan) {
    var km = rd.habitat.kecepatanMedan[t];
    if (typeof km === 'number') return km;
  }
  switch (t) {
    case GRASS: return 1.0;
    case SAND: return 0.85;
    case FOREST: return sp === 'elf' ? 1.10 : sp === 'serigala' ? 1.0 : 0.75;
    case MOUNT: return sp === 'dwarf' ? 0.90 : 0.45;
    case SNOW: return sp === 'serigala' ? 0.90 : 0.65;
    case DEEP: case WATER: return 0.35; // berenang
    default: return 1.0;
  }
}

/** Tahap usia: 'bayi' | 'anak' | 'dewasa' | 'tua' (Bagian 7). */
type AgeStage = 'bayi' | 'anak' | 'dewasa' | 'tua';
function ageStage(e: Entity): AgeStage {
  if (e.age < 2) return 'bayi';
  if (e.age < SPECIES[e.sp].adultAge) return 'anak';
  if (e.age > e.maxAge * 0.75) return 'tua';
  return 'dewasa';
}
function ageSpeedMult(e: Entity): number {
  var st = ageStage(e);
  return st === 'dewasa' ? 1.0 : st === 'tua' ? 0.75 : 0.60;
}

/* ---------- Sifat individu (Bagian 7, Fase 2) ---------- */
const ALL_TRAITS: TraitId[] = ['kuat', 'lincah', 'subur', 'rakus', 'bijak', 'pemberani', 'penakut', 'tahanpenyakit', 'saleh'];
const TRAIT_NAME: Record<TraitId, string> = {
  kuat: 'Kuat', lincah: 'Lincah', subur: 'Subur', rakus: 'Rakus', bijak: 'Bijak',
  pemberani: 'Pemberani', penakut: 'Penakut', tahanpenyakit: 'Tahan Penyakit', saleh: 'Saleh'
};
function hasTrait(e: Entity, t: TraitId): boolean { return e.traits.indexOf(t) >= 0; }
/** Undi sifat bayi: 0–2 sifat; tiap sifat orang tua 40% diwariskan. */
function rollTraits(parents: Entity[] | null): TraitId[] {
  var out: TraitId[] = [];
  if (parents) {
    for (var i = 0; i < parents.length; i++) {
      for (var j = 0; j < parents[i].traits.length; j++) {
        var t = parents[i].traits[j];
        if (out.indexOf(t) < 0 && out.length < 2 && rngChance(0.4)) out.push(t);
      }
    }
  }
  var r = rngNext();
  var want = r < 0.35 ? 0 : r < 0.8 ? 1 : 2;
  while (out.length < want) {
    var cand = ALL_TRAITS[irand(0, ALL_TRAITS.length - 1)];
    if (out.indexOf(cand) < 0) out.push(cand);
  }
  return out;
}

/* Tabel pengali medan precomputed per spesies × tile (termasuk salju
   musiman & renang) — speedFor adalah jalur terpanas simulasi, jadi
   tidak boleh ada rantai function call di dalamnya. */
const TERRAIN_TABLE: Record<SpeciesId, number[]> = (function () {
  var out = {} as Record<SpeciesId, number[]>;
  SPECIES_KEYS.forEach(function (sp) {
    var row: number[] = [];
    for (var t = 0; t <= 6; t++) row.push(terrainSpeedMult(sp, t as Tile, false));
    out[sp] = row;
  });
  return out;
})();
/* Pengali per-step yang sama untuk semua entity — dihitung 1× per step. */
let stepSeasonMult: number = 1, stepWeatherMult: number = 1, stepDisasterMult: number = 1;
function refreshStepMults(): void {
  stepSeasonMult = seasonSpeedMult();
  stepWeatherMult = weatherSpeedMult();
  stepDisasterMult = disasterSpeedMult();
}

/** Kecepatan jalan entity saat ini (tile/detik sim), rumus lengkap Bagian 6. */
function speedFor(e: Entity): number {
  var xi = clamp(Math.round(e.x), 0, TW - 1), yi = clamp(Math.round(e.y), 0, TH - 1);
  var id = yi * TW + xi;
  var mult: number;
  if (roadLayer[id] === 1) mult = 1.35;
  else mult = TERRAIN_TABLE[e.sp][snowLayer[id] === 1 ? SNOW : tiles[id]];
  mult *= stepSeasonMult * stepWeatherMult * stepDisasterMult;
  // usia: bayi/anak 0.6, dewasa 1, tua 0.75
  mult *= e.age < SPECIES[e.sp].adultAge ? 0.6 : e.age > e.maxAge * 0.75 ? 0.75 : 1;
  if (e.hunger <= 0) mult *= 0.6;
  if (e.sickId > 0 && e.sickPhase === 2) mult *= 0.7;
  if (e.traits.indexOf('lincah') >= 0) mult *= 1.15;
  // FASE 11: pengali kecepatan role (statMod.kecepatan ROLE_DEFS) —
  // ditunda dari Fase 10, kini diterapkan; tanpa role / saklar mati = tepat 1.
  if (WORLD_LAWS.roles && e.role) { var sdef = roleDefOf(e.role); if (sdef) mult *= sdef.statMod.kecepatan; }
  if (mult < 0.2) mult = 0.2; else if (mult > 1.8) mult = 1.8;
  return SPECIES[e.sp].speed * WORLD_RULES.speedScale * mult;
}
