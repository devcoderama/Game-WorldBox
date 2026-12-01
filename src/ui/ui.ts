// ============================================================
//  WorldBox Mini — modul: src/ui/ui.ts
//  Inspeksi, kronik dunia (log), audio beep, input pointer & wiring tombol panel kontrol.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================

const inspectBox = document.getElementById('inspectBox') as HTMLElement;
function inspect(cx: number, cy: number): void {
  var t = tileAt(cx,cy);
  var counts: Partial<Record<SpeciesId, number>> = {}, total = 0, nearVillage: Village | null = null;
  entities.forEach(function(e){
    if(Math.abs(e.x-cx)<=2 && Math.abs(e.y-cy)<=2){ counts[e.sp]=(counts[e.sp]||0)+1; total++; }
  });
  villages.forEach(function(v){ if(dist2(v.x,v.y,cx,cy)<120) nearVillage = v; });
  var parts: string[] = [];
  Object.keys(counts).forEach(function(k){ var kk = k as SpeciesId; parts.push(SPECIES[kk].icon + ' ' + SPECIES[kk].name + ' × ' + counts[kk]); });
  inspectBox.innerHTML =
    '📍 Koordinat <b>' + cx + ', ' + cy + '</b><br>' +
    '🌍 Tanah: <b>' + TILE_NAME[t] + '</b>' + (fireT[idx(cx,cy)]>0 ? ' — <b style="color:#e0483e">SEDANG TERBAKAR!</b>' : '') + '<br>' +
    '🐾 Makhluk di sekitar: ' + (total ? '<b>' + total + '</b> (' + parts.join(', ') + ')' : '<b>kosong</b>') + '<br>' +
    (nearVillage !== null ? '🏘️ Wilayah desa <b>' + (nearVillage as Village).name + '</b> (' + SPECIES[(nearVillage as Village).sp].name + ', populasi ' + villagePop(nearVillage as Village) + ', berdiri tahun ' + (nearVillage as Village).foundedYear + ')' : '🏳️ Bukan wilayah desa mana pun.');
}
const logList = document.getElementById('logList') as HTMLElement;
function addLog(html: string): void {
  var li = document.createElement('li');
  li.innerHTML = '<b>Tahun ' + Math.floor(yearFloat) + '</b> — ' + html;
  logList.insertBefore(li, logList.firstChild);
  while(logList.children.length > 9 && logList.lastChild) logList.removeChild(logList.lastChild);
}

let audioCtx: AudioContext | null = null;
function beep(freq: number, dur: number, type?: OscillatorType): void {
  try{
    if(!audioCtx) audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if(audioCtx.state==='suspended') audioCtx.resume();
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type||'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.06, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  }catch(err){ /* audio optional */ }
}

let painting: boolean = false;
function canvasPos(ev: PointerEvent): Point {
  var r = canvas.getBoundingClientRect();
  var x = Math.floor((ev.clientX - r.left) / r.width * TW);
  var y = Math.floor((ev.clientY - r.top) / r.height * TH);
  return { x: clamp(x,0,TW-1), y: clamp(y,0,TH-1) };
}
canvas.addEventListener('pointerdown', function(ev){
  ev.preventDefault();
  canvas.setPointerCapture(ev.pointerId);
  painting = true;
  var p = canvasPos(ev);
  applyTool(p.x, p.y, false);
});
canvas.addEventListener('pointermove', function(ev){
  if(!painting) return;
  var p = canvasPos(ev);
  applyTool(p.x, p.y, true);
});
['pointerup','pointercancel','pointerleave'].forEach(function(name){
  canvas.addEventListener(name, function(){ painting = false; });
});
canvas.addEventListener('contextmenu', function(ev){ ev.preventDefault(); });

let paused: boolean = false, speed: number = 1;
const statYear = document.getElementById('statYear') as HTMLElement, statPop = document.getElementById('statPop') as HTMLElement,
    statVillage = document.getElementById('statVillage') as HTMLElement, statSpeed = document.getElementById('statSpeed') as HTMLElement;
const btnPause = document.getElementById('btnPause') as HTMLElement;
function setPaused(p: boolean): void {
  paused = p;
  btnPause.textContent = paused ? '▶️ Lanjut' : '⏸️ Jeda';
  btnPause.classList.toggle('active', paused);
  statSpeed.textContent = paused ? 'Jeda' : 'Jalan ' + speed + '×';
}
btnPause.addEventListener('click', function(){ setPaused(!paused); });
document.querySelectorAll<HTMLElement>('.speed-btn').forEach(function(b){
  b.addEventListener('click', function(){
    speed = parseInt(b.dataset.speed || '1', 10);
    document.querySelectorAll<HTMLElement>('.speed-btn').forEach(function(x){ x.classList.toggle('active', x===b); });
    setPaused(false);
  });
});
document.querySelectorAll<HTMLElement>('#brushSeg button').forEach(function(b){
  b.addEventListener('click', function(){
    brushR = parseInt(b.dataset.brush || '1', 10);
    document.querySelectorAll<HTMLElement>('#brushSeg button').forEach(function(x){ x.classList.toggle('active', x===b); });
  });
});
document.querySelectorAll<HTMLElement>('[data-gen]').forEach(function(b){
  b.addEventListener('click', function(){
    generateWorld(b.dataset.gen as PresetId);
    seedCivilization();
  });
});
(document.getElementById('btnRegen') as HTMLElement).addEventListener('click', function(){
  generateWorld(lastPreset);
  seedCivilization();
});
(document.getElementById('btnWipe') as HTMLElement).addEventListener('click', function(){
  entities.length = 0; villages.length = 0;
  addLog('☠️ Semua makhluk <b>dimusnahkan</b> oleh tangan dewa. Dunia kembali sunyi.');
});
(document.getElementById('btnCiv') as HTMLElement).addEventListener('click', function(){ seedCivilization(true); });
(document.getElementById('btnShot') as HTMLElement).addEventListener('click', function(){
  var a = document.createElement('a');
  a.download = 'worldbox-mini-tahun-' + Math.floor(yearFloat) + '.png';
  a.href = canvas.toDataURL('image/png');
  a.click();
  addLog('📸 Gambar dunia tahun ' + Math.floor(yearFloat) + ' disimpan.');
});
document.addEventListener('keydown', function(ev){
  if(ev.code==='Space' && ev.target===document.body){ ev.preventDefault(); setPaused(!paused); }
});

function seedCivilization(announce?: boolean): void {
  var spots: Point[] = [];
  function place(sp: SpeciesId, n: number, prefs: Tile[]): boolean {
    for(var tries=0; tries<40; tries++){
      var cx = irand(14, TW-15), cy = irand(12, TH-13);
      var ok = true;
      for(var i=0;i<spots.length;i++) if(dist2(cx,cy,spots[i].x,spots[i].y) < 380) ok=false;
      if(!ok) continue;
      var p = findLandNear(cx, cy, prefs);
      if(p){ spawnCluster(sp, p.x, p.y, n); spots.push(p); return true; }
    }
    return false;
  }
  place('manusia', 14, [GRASS,FOREST]);
  place('elf', 12, [FOREST,GRASS]);
  place('orc', 12, [GRASS,SAND]);
  place('dwarf', 12, [MOUNT,GRASS,SAND]);
  var s1 = findLandNear(irand(10,TW-11), irand(10,TH-11), [GRASS]);
  if(s1) spawnCluster('domba', s1.x, s1.y, 16);
  var s2 = findLandNear(irand(10,TW-11), irand(10,TH-11), [GRASS,FOREST]);
  if(s2) spawnCluster('serigala', s2.x, s2.y, 5);
  if(announce) addLog('🏛️ Dewa menurunkan <b>peradaban awal</b>: manusia, elf, orc, dan dwarf menyebar ke dunia!');
}
