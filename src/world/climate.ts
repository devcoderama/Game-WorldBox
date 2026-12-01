// ============================================================
//  WorldBox Mini — modul: src/world/climate.ts  (FASE 1)
//  Kalender: 1 tahun = 12 bulan, 4 musim × 3 bulan (Bagian 5).
//  Cuaca bulanan sederhana + salju musiman sebagai overlay.
//  Era dunia ditambahkan di Fase 6 (masih di file ini).
//  File ini global script TypeScript (tanpa import/export).
// ============================================================

type SeasonId = 'semi' | 'panas' | 'gugur' | 'dingin';
const SEASON_NAME: Record<SeasonId, string> = { semi: 'Semi', panas: 'Panas', gugur: 'Gugur', dingin: 'Dingin' };
const SEASON_GROWTH: Record<SeasonId, number> = { semi: 1.5, panas: 1.0, gugur: 0.6, dingin: 0.1 };
const SEASON_SPEED: Record<SeasonId, number> = { semi: 1.0, panas: 1.0, gugur: 1.0, dingin: 0.85 };

type WeatherId = 'cerah' | 'hujan' | 'badai';
let weatherNow: WeatherId = 'cerah';

/** Indeks bulan absolut sejak awal dunia (bulan 0 = Tahun 1 Bulan 1). */
function monthIndex(): number { return Math.floor((yearFloat - 1) * WORLD_RULES.monthsPerYear); }
function currentMonthOfYear(): number { return (monthIndex() % 12) + 1; }
function currentSeason(): SeasonId {
  var m = monthIndex() % 12;
  return m < 3 ? 'semi' : m < 6 ? 'panas' : m < 9 ? 'gugur' : 'dingin';
}
function seasonGrowthMult(): number { return SEASON_GROWTH[currentSeason()]; }
function seasonSpeedMult(): number { return SEASON_SPEED[currentSeason()]; }

/** Cuaca diganti tiap bulan: musim hujan lebih basah, badai sesekali. */
function rollWeather(): void {
  var s = currentSeason();
  var rainP = (s === 'semi' || s === 'gugur') ? 0.35 : s === 'dingin' ? 0.2 : 0.12;
  var r = rngNext();
  weatherNow = r < rainP * 0.25 ? 'badai' : r < rainP ? 'hujan' : 'cerah';
}
function weatherSpeedMult(): number { return weatherNow === 'cerah' ? 1 : 0.85; }
function weatherFireMult(): number { return weatherNow === 'cerah' ? 1 : 0.4; }

/** Suhu relatif tile 0..1 (lintang + musim + ketinggian) untuk salju musiman. */
function tempAt(x: number, y: number): number {
  var polar = Math.abs(y / TH - 0.5) * 2; // 0 khatulistiwa → 1 kutub
  var seasonAdj = currentSeason() === 'dingin' ? -0.35 : currentSeason() === 'panas' ? 0.2 : 0;
  var alt = tileAt(x, y) === MOUNT ? -0.25 : 0;
  return clamp(0.75 - polar * 0.55 + seasonAdj + alt, 0, 1);
}

/* ---------- Era dunia (Bagian 18, Fase 6) ---------- */
type EraId = 'harapan' | 'matahari' | 'gelap' | 'airmata' | 'bulan' | 'kekacauan' | 'keajaiban' | 'es' | 'abu' | 'keputusasaan';
const ERA_NAME: Record<EraId, string> = {
  harapan: 'Harapan', matahari: 'Matahari', gelap: 'Gelap', airmata: 'Air Mata', bulan: 'Bulan',
  kekacauan: 'Kekacauan', keajaiban: 'Keajaiban', es: 'Es', abu: 'Abu', keputusasaan: 'Keputusasaan'
};
const ERA_IDS: EraId[] = ['harapan', 'matahari', 'gelap', 'airmata', 'bulan', 'kekacauan', 'keajaiban', 'es', 'abu', 'keputusasaan'];
let eraNow: EraId = 'harapan';
let eraYearsLeft: number = 40;
let eraLocked: boolean = false;
function eraDuration(id: EraId): number { return (id === 'es' || id === 'keputusasaan') ? irand(30, 40) : irand(35, 55); }
function pickNextEra(): EraId {
  if (eraNow === 'keputusasaan') return 'harapan'; // selalu diikuti Harapan
  var cand: EraId = eraNow, guard = 0;
  while (cand === eraNow && guard++ < 20) cand = ERA_IDS[irand(0, ERA_IDS.length - 1)];
  return cand;
}
function setEra(id: EraId, silent?: boolean): void {
  eraNow = id;
  eraYearsLeft = eraDuration(id);
  if (!silent) addLog('🌍 Dunia memasuki <b>Era ' + ERA_NAME[id] + '</b>.', 'era');
}
function tickEraYearly(): void {
  if (!WORLD_LAWS.eraChange || eraLocked) return;
  eraYearsLeft--;
  if (eraYearsLeft <= 0) setEra(pickNextEra());
}
function eraBirthMult(): number { return eraNow === 'harapan' ? 1.1 : eraNow === 'abu' ? 0.8 : 1; }
function eraRegrowthMult(): number { return eraNow === 'matahari' ? 0.3 : 1; }
function eraFireMult(): number { return eraNow === 'matahari' ? 2 : eraNow === 'airmata' ? 0.3 : 1; }
function eraResearchMult(): number { return eraNow === 'keajaiban' ? 1.25 : eraNow === 'bulan' ? 1.1 : 1; }
function eraHarvestMult(): number { return eraNow === 'keajaiban' ? 1.2 : eraNow === 'es' ? 0.5 : eraNow === 'keputusasaan' ? 0.4 : 1; }
function eraDiseaseMult(): number { return eraNow === 'abu' ? 1.5 : 1; }
function eraLoyaltyFlat(): number { return eraNow === 'keputusasaan' ? -10 : 0; }
function eraOpinionFlat(): number { return eraNow === 'kekacauan' ? -20 : 0; }

/** Perbarui overlay salju musiman: muncul di musim Dingin, mencair setelahnya. */
function updateSeasonalSnow(): void {
  var winter = currentSeason() === 'dingin';
  for (var y = 0; y < TH; y++) {
    for (var x = 0; x < TW; x++) {
      var id = idx(x, y);
      var t = tiles[id] as Tile;
      if (!isLandT(t) || t === SNOW) { if (snowLayer[id] !== 0) { snowLayer[id] = 0; refreshTile(x, y); } continue; }
      var want = winter && tempAt(x, y) < 0.32 ? 1 : 0;
      if (snowLayer[id] !== want) { snowLayer[id] = want; refreshTile(x, y); }
    }
  }
}
