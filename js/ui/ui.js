"use strict";
// ============================================================
//  WorldBox Mini — modul: js/ui/ui.js  (HASIL COMPILE — jangan edit langsung)
//  Inspeksi, kronik dunia (log), audio beep, input pointer & wiring tombol panel kontrol.
//  Edit file TypeScript-nya di src/ui/ui.ts lalu compile ulang:
//  tsc -p tsconfig.json   (dari folder root project ini)
//  Classic script: semua modul berbagi scope global, dimuat berurutan.
// ============================================================
// ============================================================
//  WorldBox Mini — modul: src/ui/ui.ts
//  Inspeksi, kronik dunia (log), audio beep, input pointer & wiring tombol panel kontrol.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
const inspectBox = document.getElementById('inspectBox');
function inspect(cx, cy) {
    var t = tileAt(cx, cy);
    var counts = {}, total = 0, nearVillage = null;
    entities.forEach(function (e) {
        if (Math.abs(e.x - cx) <= 2 && Math.abs(e.y - cy) <= 2) {
            counts[e.sp] = (counts[e.sp] || 0) + 1;
            total++;
        }
    });
    villages.forEach(function (v) { if (dist2(v.x, v.y, cx, cy) < 120)
        nearVillage = v; });
    var parts = [];
    Object.keys(counts).forEach(function (k) { var kk = k; parts.push(SPECIES[kk].icon + ' ' + SPECIES[kk].name + ' × ' + counts[kk]); });
    inspectBox.innerHTML =
        '📍 Koordinat <b>' + cx + ', ' + cy + '</b><br>' +
            '🌍 Tanah: <b>' + TILE_NAME[t] + '</b>' + (fireT[idx(cx, cy)] > 0 ? ' — <b style="color:#e0483e">SEDANG TERBAKAR!</b>' : '') + '<br>' +
            '🐾 Makhluk di sekitar: ' + (total ? '<b>' + total + '</b> (' + parts.join(', ') + ')' : '<b>kosong</b>') + '<br>' +
            (nearVillage !== null ? '🏘️ Wilayah desa <b>' + nearVillage.name + '</b> (' + SPECIES[nearVillage.sp].name + ', populasi ' + villagePop(nearVillage) + ', berdiri tahun ' + nearVillage.foundedYear + ')' : '🏳️ Bukan wilayah desa mana pun.');
}
const logList = document.getElementById('logList');
function addLog(html) {
    var li = document.createElement('li');
    li.innerHTML = '<b>Tahun ' + Math.floor(yearFloat) + '</b> — ' + html;
    logList.insertBefore(li, logList.firstChild);
    while (logList.children.length > 9 && logList.lastChild)
        logList.removeChild(logList.lastChild);
}
let audioCtx = null;
function beep(freq, dur, type) {
    try {
        if (!audioCtx)
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended')
            audioCtx.resume();
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = type || 'sine';
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.06, audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start();
        o.stop(audioCtx.currentTime + dur);
    }
    catch (err) { /* audio optional */ }
}
let painting = false;
function canvasPos(ev) {
    var r = canvas.getBoundingClientRect();
    var x = Math.floor((ev.clientX - r.left) / r.width * TW);
    var y = Math.floor((ev.clientY - r.top) / r.height * TH);
    return { x: clamp(x, 0, TW - 1), y: clamp(y, 0, TH - 1) };
}
canvas.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    canvas.setPointerCapture(ev.pointerId);
    painting = true;
    var p = canvasPos(ev);
    applyTool(p.x, p.y, false);
});
canvas.addEventListener('pointermove', function (ev) {
    if (!painting)
        return;
    var p = canvasPos(ev);
    applyTool(p.x, p.y, true);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(function (name) {
    canvas.addEventListener(name, function () { painting = false; });
});
canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
let paused = false, speed = 1;
const statYear = document.getElementById('statYear'), statPop = document.getElementById('statPop'), statVillage = document.getElementById('statVillage'), statSpeed = document.getElementById('statSpeed');
const btnPause = document.getElementById('btnPause');
function setPaused(p) {
    paused = p;
    btnPause.textContent = paused ? '▶️ Lanjut' : '⏸️ Jeda';
    btnPause.classList.toggle('active', paused);
    statSpeed.textContent = paused ? 'Jeda' : 'Jalan ' + speed + '×';
}
btnPause.addEventListener('click', function () { setPaused(!paused); });
document.querySelectorAll('.speed-btn').forEach(function (b) {
    b.addEventListener('click', function () {
        speed = parseInt(b.dataset.speed || '1', 10);
        document.querySelectorAll('.speed-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
        setPaused(false);
    });
});
document.querySelectorAll('#brushSeg button').forEach(function (b) {
    b.addEventListener('click', function () {
        brushR = parseInt(b.dataset.brush || '1', 10);
        document.querySelectorAll('#brushSeg button').forEach(function (x) { x.classList.toggle('active', x === b); });
    });
});
document.querySelectorAll('[data-gen]').forEach(function (b) {
    b.addEventListener('click', function () {
        generateWorld(b.dataset.gen);
        seedCivilization();
    });
});
document.getElementById('btnRegen').addEventListener('click', function () {
    generateWorld(lastPreset);
    seedCivilization();
});
document.getElementById('btnWipe').addEventListener('click', function () {
    entities.length = 0;
    villages.length = 0;
    addLog('☠️ Semua makhluk <b>dimusnahkan</b> oleh tangan dewa. Dunia kembali sunyi.');
});
document.getElementById('btnCiv').addEventListener('click', function () { seedCivilization(true); });
document.getElementById('btnShot').addEventListener('click', function () {
    var a = document.createElement('a');
    a.download = 'worldbox-mini-tahun-' + Math.floor(yearFloat) + '.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
    addLog('📸 Gambar dunia tahun ' + Math.floor(yearFloat) + ' disimpan.');
});
document.addEventListener('keydown', function (ev) {
    if (ev.code === 'Space' && ev.target === document.body) {
        ev.preventDefault();
        setPaused(!paused);
    }
});
function seedCivilization(announce) {
    var spots = [];
    function place(sp, n, prefs) {
        for (var tries = 0; tries < 40; tries++) {
            var cx = irand(14, TW - 15), cy = irand(12, TH - 13);
            var ok = true;
            for (var i = 0; i < spots.length; i++)
                if (dist2(cx, cy, spots[i].x, spots[i].y) < 380)
                    ok = false;
            if (!ok)
                continue;
            var p = findLandNear(cx, cy, prefs);
            if (p) {
                spawnCluster(sp, p.x, p.y, n);
                spots.push(p);
                return true;
            }
        }
        return false;
    }
    place('manusia', 14, [GRASS, FOREST]);
    place('elf', 12, [FOREST, GRASS]);
    place('orc', 12, [GRASS, SAND]);
    place('dwarf', 12, [MOUNT, GRASS, SAND]);
    var s1 = findLandNear(irand(10, TW - 11), irand(10, TH - 11), [GRASS]);
    if (s1)
        spawnCluster('domba', s1.x, s1.y, 16);
    var s2 = findLandNear(irand(10, TW - 11), irand(10, TH - 11), [GRASS, FOREST]);
    if (s2)
        spawnCluster('serigala', s2.x, s2.y, 5);
    if (announce)
        addLog('🏛️ Dewa menurunkan <b>peradaban awal</b>: manusia, elf, orc, dan dwarf menyebar ke dunia!');
}
