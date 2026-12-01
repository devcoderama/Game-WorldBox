// ============================================================
//  WorldBox Mini — modul: src/render/quality.ts
//  VISUAL ZOOM TAHAP 1 — panel performa (tombol P) + statistik render.
//  Mengumpulkan waktu frame & waktu render() ke ring buffer yang
//  dialokasikan SEKALI di awal (tanpa alokasi di jalur per-frame),
//  lalu menulis ringkasannya ke panel DOM paling sering 4× per detik.
//  (LOD & kualitas otomatis menyusul di Tahap 6; file ini rumahnya.)
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================

/* prefers-reduced-motion dibaca sekali: tahap berikutnya memakai ini
   untuk mengurangi goyang/getar/partikel. */
const REDUCED_MOTION: boolean =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

const PERF_N: number = 240;
const perfFrameBuf: Float32Array = new Float32Array(PERF_N);
const perfRenderBuf: Float32Array = new Float32Array(PERF_N);
const perfSortBuf: Float32Array = new Float32Array(PERF_N);
let perfHead: number = 0, perfCount: number = 0;
let perfLastPanelMs: number = 0;
let perfPanelOn: boolean = false;
/* Penghitung per-frame yang ditulis renderer.ts (culling) & ground.ts. */
let perfEntDrawn: number = 0, perfEntCulled: number = 0;

const fpsPanel = document.getElementById('fpsPanel') as HTMLElement | null;
function perfP95(buf: Float32Array, n: number): number {
  if (n <= 0) return 0;
  for (var i = 0; i < n; i++) perfSortBuf[i] = buf[i];
  var part = Array.prototype.slice.call(perfSortBuf, 0, n) as number[];
  part.sort(function (a, b) { return a - b; });
  return part[Math.min(n - 1, Math.floor(0.95 * n))];
}
function perfAvg(buf: Float32Array, n: number): number {
  if (n <= 0) return 0;
  var s = 0;
  for (var i = 0; i < n; i++) s += buf[i];
  return s / n;
}
/* Dipanggil main.ts tiap frame: frameMs = jarak antar frame,
   renderMs = lama render() frame ini. */
function perfRecordFrame(frameMs: number, renderMs: number): void {
  perfFrameBuf[perfHead] = frameMs;
  perfRenderBuf[perfHead] = renderMs;
  perfHead = (perfHead + 1) % PERF_N;
  if (perfCount < PERF_N) perfCount++;
  qAutoObserve(frameMs, renderMs);
  if (!perfPanelOn || !fpsPanel) return;
  var now = performance.now();
  if (now - perfLastPanelMs < 250) return;
  perfLastPanelMs = now;
  var frameAvg = perfAvg(perfFrameBuf, perfCount);
  var vr = visibleRange();
  var tilesSeen = (vr.x1 - vr.x0 + 1) * (vr.y1 - vr.y0 + 1);
  fpsPanel.textContent =
    '⚙️ PERFORMA — tombol P untuk tutup\n' +
    'FPS ' + (frameAvg > 0 ? Math.round(1000 / frameAvg) : 0) +
    ' · frame ' + frameAvg.toFixed(1) + ' ms (p95 ' + perfP95(perfFrameBuf, perfCount).toFixed(1) + ')\n' +
    'Render ' + perfAvg(perfRenderBuf, perfCount).toFixed(2) + ' ms · p95 ' + perfP95(perfRenderBuf, perfCount).toFixed(2) + ' ms\n' +
    'Zoom ' + Math.round(camZoom * 100) + '% · ' + (isDetailZoom() ? 'Mode Blok' : 'Peta Jauh') +
    ' · tile terlihat ' + tilesSeen + '\n' +
    'LOD tanah ' + lodLevel + (lodFadeT0 ? ' (crossfade dari ' + lodPrevLevel + ')' : '') +
    ' · sprite atlas ' + spriteCount + ' · partikel ' + particles.length + '\n' +
    'Air frame ' + (waterFrameNow + 1) + '/' + WATER_FRAMES + (paused ? ' (jeda: gerak pelan)' : '') +
    ' · partikel air ' + waterFxActive + '/' + WATER_FX_MAX + ' · chunk air ikut bake kotor\n' +
    'Objek ' + (objModeNow === 2 ? 'DINAMIS y-sort' : objModeNow === 1 ? 'STATIS ter-bake' : 'peta jauh') +
    ' · sprite dinamis ' + objDynSprites + '/800 · partikel suasana ' + ambActiveCount + '/' + AMB_MAX +
    ' · atlas objek ' + objSpriteCount + ' sprite\n' +
    'Makhluk sprite ' + creDrawn + ' digambar · set sprite ' + creSpriteSets + ' · hantu ' + ghostActive +
    ' · gelembung status ' + bubActive + '/' + BUB_MAX + '\n' +
    'Api terlihat ' + fireTilesDrawn + ' · partikel fx ' + fxActiveCount + '/' + FX_MAX +
    ' · bekas bakar memudar ' + scorchDrawn + ' · frame api ' + (fireFrameNow + 1) + '/4\n' +
    'Kualitas ' + qMode + ' → efektif ' + Q_LEVEL_NAME[qLevelNow] +
    ' · partikel suasana ×' + qParticleScale() + ' · air ' + (qLevelNow <= 0 ? '2' : WATER_FRAMES) + ' frame' +
    ' · awan ' + (qLevelNow >= 2 ? 'nyala' : 'mati') + ' · rumput ' + (qLevelNow <= 1 ? 'diam' : 'bergoyang') + '\n' +
    'Atmosfer: cuaca ' + wxActive + '/' + WX_MAX + ' · kupu/kunang ' + critActive + '/' + CRIT_MAX +
    ' · gelap ' + Math.round(dayDarknessAt(now) * 100) + '%' + (dayNightOn ? '' : ' (siklus mati)') +
    ' · cuaca dunia: ' + weatherNow + ' · musim ' + currentSeason() + ' · era ' + eraNow + '\n' +
    'Entitas digambar ' + perfEntDrawn + ' · dilewati (culling) ' + perfEntCulled + '\n' +
    'Chunk kotor ' + dirtyChunkCount() + ' · bake frame ini ' + chunksBakedLastFrame +
    ' · total bake ' + chunksBakedTotal + '\n' +
    'Lapisan dunia 8 canvas (3 tanah + 4 air + 1 objek) + 4 atlas ≈ ' + ((8 * TW * CELL * TH * CELL + atlasCanvas.width * atlasCanvas.height + objAtlas.width * objAtlas.height + creAtlas.width * creAtlas.height + fireAtlas.width * fireAtlas.height) * 4 / 1048576).toFixed(1) + ' MB' +
    (REDUCED_MOTION ? '\nGerak dikurangi (sistem): AKTIF' : '');
}
function toggleFpsPanel(): void {
  perfPanelOn = !perfPanelOn;
  if (fpsPanel) fpsPanel.hidden = !perfPanelOn;
  perfLastPanelMs = 0;
}
document.addEventListener('keydown', function (ev) {
  if ((ev.key === 'p' || ev.key === 'P') && !(ev.target instanceof HTMLInputElement) && !(ev.target instanceof HTMLTextAreaElement)) {
    toggleFpsPanel();
  }
});

/* ================================================================
   TAHAP 6 — KUALITAS OTOMATIS & SAKLAR KUALITAS.
   Pilihan: Otomatis / Rendah / Sedang / Tinggi (tersimpan di
   localStorage dalam try/catch — gagal simpan tidak fatal).
   - Tinggi: semua efek (awan, partikel penuh, air 4 frame,
     pohon dinamis y-sort, rumput bergoyang).
   - Sedang: partikel suasana 50%, tanpa bayangan awan, rumput diam.
   - Rendah: air 2 frame, pohon statis di semua zoom, partikel
     hanya untuk efek dewa (suasana & cuaca mati).
   Otomatis: rata-rata 90 frame — turun satu level bila interval
   frame > 24 ms ATAU render > anggaran 8 ms; naik satu level bila
   interval ≤ 18 ms DAN render < 60% anggaran bertahan 10 detik.
   Efek saklar diterapkan di renderer.ts (pohon dinamis), water.ts
   (jumlah frame), objects.ts (spawn partikel & goyang rumput),
   ambient.ts (awan & cuaca). prefers-reduced-motion mengurangi
   goyang/getar/partikel di semua level (REDUCED_MOTION di atas).
   ================================================================ */
type QMode = 'otomatis' | 'rendah' | 'sedang' | 'tinggi';
const Q_LEVEL_NAME: string[] = ['Rendah', 'Sedang', 'Tinggi'];
const Q_RENDER_BUDGET_MS: number = 8;
let qMode: QMode = 'otomatis';
let qAutoLevel: number = 2;
let qLevelNow: number = 2;
const Q_STORE_KEY: string = 'wbmini.quality.v1';
function qLoadMode(): void {
  try {
    var s = localStorage.getItem(Q_STORE_KEY);
    if (s === 'rendah' || s === 'sedang' || s === 'tinggi' || s === 'otomatis') qMode = s;
  } catch (e) { /* penyimpanan tidak tersedia: pakai bawaan */ }
}
function qSaveMode(): void {
  try { localStorage.setItem(Q_STORE_KEY, qMode); } catch (e) { /* abaikan */ }
}
function qApplyMode(): void {
  qLevelNow = qMode === 'otomatis' ? qAutoLevel : qMode === 'tinggi' ? 2 : qMode === 'sedang' ? 1 : 0;
}
/* Skala spawn partikel suasana & cuaca (efek dewa tidak diskala). */
function qParticleScale(): number {
  return qLevelNow >= 2 ? 1 : qLevelNow === 1 ? 0.5 : 0;
}
/* Pengamat kualitas otomatis: diakumulasi dari perfRecordFrame. */
let qObsN: number = 0, qObsFrameSum: number = 0, qObsRenderSum: number = 0, qGoodMs: number = 0;
function qAutoObserve(frameMs: number, renderMs: number): void {
  if (qMode !== 'otomatis') return;
  if (!(frameMs > 0) || frameMs > 250) return; // abaikan frame pertama / hitching tab
  qObsN++;
  qObsFrameSum += frameMs;
  qObsRenderSum += renderMs;
  if (qObsN < 90) return;
  var avgF = qObsFrameSum / qObsN, avgR = qObsRenderSum / qObsN;
  qObsN = 0; qObsFrameSum = 0; qObsRenderSum = 0;
  if (avgF > 24 || avgR > Q_RENDER_BUDGET_MS) {
    if (qAutoLevel > 0) { qAutoLevel--; qApplyMode(); }
    qGoodMs = 0;
  } else if (avgF <= 18 && avgR < Q_RENDER_BUDGET_MS * 0.6) {
    qGoodMs += avgF * 90;
    if (qGoodMs >= 10000 && qAutoLevel < 2) { qAutoLevel++; qApplyMode(); qGoodMs = 0; }
  } else {
    qGoodMs = 0;
  }
}
qLoadMode();
qApplyMode();
/* Pilihan kualitas di bar kontrol (index.html). */
const qualitySel = document.getElementById('qualitySel') as HTMLSelectElement | null;
if (qualitySel) {
  qualitySel.value = qMode;
  qualitySel.addEventListener('change', function () {
    var v = qualitySel.value;
    if (v === 'rendah' || v === 'sedang' || v === 'tinggi' || v === 'otomatis') {
      qMode = v;
      qSaveMode();
      qApplyMode();
    }
  });
}
