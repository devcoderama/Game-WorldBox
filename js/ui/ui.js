"use strict";
// ============================================================
//  WorldBox Mini — modul: src/ui/ui.ts
//  Inspeksi, kronik dunia (log), audio beep, input pointer & wiring tombol panel kontrol.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
const inspectBox = document.getElementById('inspectBox');
function inspect(cx, cy) {
    inspectPtX = cx * CELL + 4;
    inspectPtY = cy * CELL + 4; // TAHAP 4: pohon menutupi titik ini jadi transparan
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
    // detail individu terdekat (Bagian 19): nama, usia, sifat, bahasa, iman, penyakit
    var detail = '';
    var nearest = null, nbd = 1e9;
    entities.forEach(function (e) {
        if (Math.abs(e.x - cx) <= 2 && Math.abs(e.y - cy) <= 2) {
            var d = dist2(e.x, e.y, cx, cy);
            if (d < nbd) {
                nbd = d;
                nearest = e;
            }
        }
    });
    if (nearest !== null) {
        var ne = nearest;
        var nv = ne.village >= 0 ? villageById(ne.village) : null;
        var lang = nv && nv.languageId >= 0 ? languageById(nv.languageId) : null;
        var rel = nv && nv.religionId >= 0 ? religionById(nv.religionId) : null;
        detail = '<br>👤 <b>' + (ne.name || SPECIES[ne.sp].name) + '</b> (' + SPECIES[ne.sp].icon + ' ' + SPECIES[ne.sp].name + ', ' + (ne.sex === 1 ? 'jantan' : 'betina') + ')' +
            '<br>&nbsp;&nbsp;Usia ' + Math.floor(ne.age) + ' th (' + ageStage(ne) + ') · HP ' + Math.ceil(ne.hp) + '/' + ne.maxHp + ' · lapar ' + Math.round(ne.hunger) +
            (ne.traits.length ? '<br>&nbsp;&nbsp;Sifat: ' + ne.traits.map(function (tr) { return TRAIT_NAME[tr]; }).join(', ') : '') +
            (ne.job !== 'takada' ? '<br>&nbsp;&nbsp;Pekerjaan: ' + ne.job : '') +
            (ne.role ? roleInspectHtml(ne) : '') +
            (lang ? '<br>&nbsp;&nbsp;Bahasa: ' + lang.name : '') +
            (rel ? '<br>&nbsp;&nbsp;Iman: ' + rel.symbol + ' ' + rel.name : '') +
            (ne.sickId > 0 ? '<br>&nbsp;&nbsp;<b style="color:#e0483e">🦠 Sakit: ' + DISEASES[ne.sickId].name + '</b>' : '') +
            (ne.preg > 0 ? '<br>&nbsp;&nbsp;🤰 Sedang hamil' : '');
    }
    var nvInfo = '';
    if (nearVillage !== null) {
        var nvv = nearVillage;
        var kk2 = nvv.kingdomId >= 0 ? kingdomById(nvv.kingdomId) : null;
        nvInfo = '🏘️ Wilayah <b>' + nvv.name + '</b> (' + TIER_NAME[nvv.tier] + ' ' + SPECIES[nvv.sp].name + ', populasi ' + villagePop(nvv) + ', berdiri tahun ' + nvv.foundedYear + ')' +
            '<br>&nbsp;&nbsp;Stok: 🍞 ' + Math.floor(nvv.stock.food) + ' · 🪵 ' + Math.floor(nvv.stock.wood) + ' · 🪨 ' + Math.floor(nvv.stock.stone) + ' · ⛏️ besi ' + Math.floor(nvv.stock.iron) + ' · emas ' + Math.floor(nvv.stock.gold) +
            (kk2 ? '<br>&nbsp;&nbsp;Kerajaan: <b>' + kk2.name + '</b> · loyalitas ' + Math.round(nvv.loyalty) : '');
    }
    inspectBox.innerHTML =
        '📍 Koordinat <b>' + cx + ', ' + cy + '</b><br>' +
            '🌍 Tanah: <b>' + TILE_NAME[t] + '</b>' + (fireT[idx(cx, cy)] > 0 ? ' — <b style="color:#e0483e">SEDANG TERBAKAR!</b>' : '') + (floodLayer[idx(cx, cy)] > 0 ? ' — <b style="color:#57b7e8">TERGENANG BANJIR</b>' : '') + '<br>' +
            '🐾 Makhluk di sekitar: ' + (total ? '<b>' + total + '</b> (' + parts.join(', ') + ')' : '<b>kosong</b>') + detail + '<br>' +
            (nearVillage !== null ? nvInfo : '🏳️ Bukan wilayah desa mana pun.');
}
const logList = document.getElementById('logList');
/* Kronik (Bagian 19): simpan 200 entri berkategori, tampilkan dengan filter. */
const logEntries = [];
let logFilter = 'all';
function addLog(html, cat) {
    logEntries.unshift({ year: Math.floor(yearFloat), html: html, cat: cat || 'umum' });
    if (logEntries.length > 200)
        logEntries.pop();
    renderLog();
}
function renderLog() {
    while (logList.firstChild)
        logList.removeChild(logList.firstChild);
    var shown = 0;
    for (var i = 0; i < logEntries.length && shown < 12; i++) {
        var e = logEntries[i];
        if (logFilter !== 'all' && e.cat !== logFilter)
            continue;
        var li = document.createElement('li');
        li.innerHTML = '<b>Tahun ' + e.year + '</b> — ' + e.html;
        logList.appendChild(li);
        shown++;
    }
}
document.querySelectorAll('[data-logcat]').forEach(function (b) {
    b.addEventListener('click', function () {
        logFilter = b.dataset.logcat || 'all';
        document.querySelectorAll('[data-logcat]').forEach(function (x) { x.classList.toggle('active', x === b); });
        renderLog();
    });
});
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
// ---------- Kamera: zoom & geser peta ----------
// Koordinat layar -> dunia harus melewati kamera (tengah + zoom), bukan lagi rasio polos.
let panMode = false, panning = false, lastPanPt = null;
const activePointers = new Map();
let pinchInfo = null;
const stageBox = document.getElementById('stageBox');
const zoomDock = document.getElementById('zoomDock');
const zoomPct = document.getElementById('zoomPct');
const zoomRange = document.getElementById('zoomRange');
const zoomModeChip = document.getElementById('zoomModeChip');
const statZoom = document.getElementById('statZoom');
// ---------- Layar penuh: peta memenuhi layar ala WorldBox, toolbar dewa tetap di bawah ----------
// Pakai Fullscreen API kalau browser mengizinkan; kalau ditolak (mis. iframe tanpa izin),
// jatuh ke mode CSS: peta dipasang fixed menutupi seluruh jendela. Canvas di-resize
// mengikuti layar supaya peta benar-benar mengisi layar tanpa distorsi (kamera memotong dunia).
const btnFullscreen = document.getElementById('btnFullscreen');
const btnFullscreen2 = document.getElementById('btnFullscreen2');
let fsFallback = false;
function isFullscreenActive() {
    return !!document.fullscreenElement || fsFallback;
}
function refreshFullscreenUI() {
    var on = isFullscreenActive();
    stageBox.classList.toggle('is-fullscreen', on);
    document.body.classList.toggle('fs-lock', fsFallback);
    if (btnFullscreen)
        btnFullscreen.textContent = on ? '✕ Keluar' : '⛶ Layar Penuh';
    if (btnFullscreen2)
        btnFullscreen2.textContent = on ? '✕ Keluar Layar Penuh' : '⛶ Layar Penuh';
    zoomDock.setAttribute('aria-hidden', 'false'); // dock dewa sekarang permanen di bawah peta
}
function fitCanvasToStage() {
    // Tata letak ala WorldBox: peta SELALU memenuhi area tampil (bukan cuma saat
    // fullscreen), jadi canvas selalu di-resize mengikuti ukuran tampilnya —
    // kamera memotong dunia seperti di mode layar penuh, tanpa distorsi.
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (w > 10 && h > 10) {
        var scale = Math.min(window.devicePixelRatio || 1, 2);
        var bw = Math.round(w * scale), bh = Math.round(h * scale);
        var cap = 2048 / Math.max(bw, bh);
        if (cap < 1) {
            bw = Math.round(bw * cap);
            bh = Math.round(bh * cap);
        }
        if (canvas.width !== bw || canvas.height !== bh) {
            canvas.width = bw;
            canvas.height = bh;
        }
    }
    clampCam();
    refreshZoomUI();
}
function enterFallbackFullscreen() {
    fsFallback = true;
    refreshFullscreenUI();
    requestAnimationFrame(fitCanvasToStage);
}
function exitFallbackFullscreen() {
    fsFallback = false;
    refreshFullscreenUI();
    requestAnimationFrame(fitCanvasToStage);
}
function toggleFullscreen() {
    if (isFullscreenActive()) {
        if (document.fullscreenElement) {
            var xp = document.exitFullscreen();
            if (xp && xp.catch)
                xp.catch(function () { });
        }
        else
            exitFallbackFullscreen();
        return;
    }
    var req = stageBox.requestFullscreen || stageBox.webkitRequestFullscreen;
    if (req) {
        try {
            var p = req.call(stageBox, { navigationUI: 'hide' });
            if (p && p.catch)
                p.catch(function () { enterFallbackFullscreen(); });
        }
        catch (err) {
            enterFallbackFullscreen();
        }
    }
    else
        enterFallbackFullscreen();
}
function clientToCanvasPx(cx, cy) {
    var r = canvas.getBoundingClientRect();
    return { x: (cx - r.left) / r.width * canvas.width, y: (cy - r.top) / r.height * canvas.height };
}
function canvasPxToWorld(px, py) {
    return { x: camCX + (px - canvas.width / 2) / camZoom, y: camCY + (py - canvas.height / 2) / camZoom };
}
function clientToWorld(cx, cy) {
    var p = clientToCanvasPx(cx, cy);
    return canvasPxToWorld(p.x, p.y);
}
function canvasPos(ev) {
    var w = clientToWorld(ev.clientX, ev.clientY);
    return { x: clamp(Math.floor(w.x / CELL), 0, TW - 1), y: clamp(Math.floor(w.y / CELL), 0, TH - 1) };
}
function zoomLabel() {
    if (camZoom < 1.6)
        return 'Peta';
    if (camZoom < 2)
        return 'Dekat';
    return 'Blok ⛏️';
}
function refreshZoomUI() {
    var pct = Math.round(camZoom * 100);
    zoomPct.textContent = pct + '%';
    if (document.activeElement !== zoomRange)
        zoomRange.value = String(pct);
    var zoomed = camZoom >= 1.6, detail = isDetailZoom();
    stageBox.classList.toggle('is-zoomed', zoomed);
    stageBox.classList.toggle('is-detail', detail);
    stageBox.classList.toggle('is-panning', panning);
    zoomDock.setAttribute('aria-hidden', 'false'); // dock dewa sekarang permanen di bawah peta
    zoomModeChip.innerHTML = detail
        ? '⛏️ <b>Mode Blok Minecraft</b> — ' + pct + '% · toolbar dewa ada di bawah peta'
        : (zoomed ? '🔍 <b>Zoom ' + pct + '%</b> — zoom lebih dekat lagi buat mode blok' : (isFullscreenActive() ? '⛶ <b>Layar Penuh</b> — ✕ Keluar / Esc buat kembali' : '🗺️ <b>Peta Jauh</b> — scroll / cubit buat zoom'));
    statZoom.textContent = pct + '% · ' + zoomLabel();
}
function setZoom(z) {
    camZoom = clamp(z, 1, 7);
    if (camZoom <= 1.001) {
        camCX = TW * CELL / 2;
        camCY = TH * CELL / 2;
    }
    clampCam();
    refreshZoomUI();
}
function zoomStep(factor, clientX, clientY) {
    var focus = (clientX !== undefined && clientY !== undefined) ? clientToWorld(clientX, clientY) : null;
    var anchorPx = (clientX !== undefined && clientY !== undefined) ? clientToCanvasPx(clientX, clientY) : { x: canvas.width / 2, y: canvas.height / 2 };
    camZoom = clamp(camZoom * factor, 1, 7);
    if (focus) {
        camCX = focus.x - (anchorPx.x - canvas.width / 2) / camZoom;
        camCY = focus.y - (anchorPx.y - canvas.height / 2) / camZoom;
    }
    if (camZoom <= 1.001) {
        camCX = TW * CELL / 2;
        camCY = TH * CELL / 2;
    }
    clampCam();
    refreshZoomUI();
}
function setPanMode(on) {
    panMode = on;
    document.querySelectorAll('.mode-btn').forEach(function (b) { b.classList.toggle('active', (b.dataset.mode === 'pan') === on); });
    canvas.style.cursor = on ? 'grab' : '';
}
document.querySelectorAll('.mode-btn').forEach(function (b) {
    b.addEventListener('click', function () { setPanMode(b.dataset.mode === 'pan'); });
});
function bindZoomButton(id, factor) {
    var el = document.getElementById(id);
    if (el)
        el.addEventListener('click', function () { zoomStep(factor); });
}
bindZoomButton('btnZoomIn', 1.45);
bindZoomButton('btnZoomIn2', 1.45);
bindZoomButton('btnZoomOut', 1 / 1.45);
bindZoomButton('btnZoomOut2', 1 / 1.45);
function resetZoom() {
    camZoom = 1;
    camCX = TW * CELL / 2;
    camCY = TH * CELL / 2;
    clampCam();
    refreshZoomUI();
}
document.getElementById('btnZoomReset').addEventListener('click', resetZoom);
document.getElementById('btnExitZoom').addEventListener('click', resetZoom);
if (btnFullscreen)
    btnFullscreen.addEventListener('click', toggleFullscreen);
if (btnFullscreen2)
    btnFullscreen2.addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', function () {
    refreshFullscreenUI();
    requestAnimationFrame(fitCanvasToStage);
    setTimeout(fitCanvasToStage, 120);
});
window.addEventListener('resize', function () { fitCanvasToStage(); });
zoomRange.addEventListener('input', function () {
    var target = parseInt(zoomRange.value, 10) / 100;
    var c = { x: camCX, y: camCY };
    camZoom = clamp(target, 1, 7);
    camCX = c.x;
    camCY = c.y;
    if (camZoom <= 1.001) {
        camCX = TW * CELL / 2;
        camCY = TH * CELL / 2;
    }
    clampCam();
    refreshZoomUI();
});
canvas.addEventListener('wheel', function (ev) {
    ev.preventDefault();
    zoomStep(Math.exp(-ev.deltaY * 0.0016), ev.clientX, ev.clientY);
}, { passive: false });
canvas.addEventListener('dblclick', function (ev) {
    ev.preventDefault();
    zoomStep(ev.shiftKey ? 1 / 1.8 : 1.8, ev.clientX, ev.clientY);
});
// ---------- Input pointer: lukis / geser / cubit ----------
canvas.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    try {
        canvas.setPointerCapture(ev.pointerId);
    }
    catch (err) { }
    activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (activePointers.size === 2) {
        painting = false;
        panning = false;
        var pts = Array.from(activePointers.values());
        pinchInfo = {
            dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
            midWorld: clientToWorld((pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2),
            zoom: camZoom
        };
        return;
    }
    if (panMode || ev.button === 1) {
        panning = true;
        lastPanPt = { x: ev.clientX, y: ev.clientY };
        refreshZoomUI();
        return;
    }
    painting = true;
    var p = canvasPos(ev);
    applyTool(p.x, p.y, false);
});
canvas.addEventListener('pointermove', function (ev) {
    if (!activePointers.has(ev.pointerId))
        return;
    activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pinchInfo && activePointers.size === 2) {
        var pts = Array.from(activePointers.values());
        var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        var midClient = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        var midPx = clientToCanvasPx(midClient.x, midClient.y);
        camZoom = clamp(pinchInfo.zoom * (dist / Math.max(20, pinchInfo.dist)), 1, 7);
        camCX = pinchInfo.midWorld.x - (midPx.x - canvas.width / 2) / camZoom;
        camCY = pinchInfo.midWorld.y - (midPx.y - canvas.height / 2) / camZoom;
        if (camZoom <= 1.001) {
            camCX = TW * CELL / 2;
            camCY = TH * CELL / 2;
        }
        clampCam();
        refreshZoomUI();
        return;
    }
    if (panning && lastPanPt) {
        var r = canvas.getBoundingClientRect();
        var dx = (ev.clientX - lastPanPt.x) / r.width * canvas.width / camZoom;
        var dy = (ev.clientY - lastPanPt.y) / r.height * canvas.height / camZoom;
        camCX -= dx;
        camCY -= dy;
        lastPanPt = { x: ev.clientX, y: ev.clientY };
        clampCam();
        return;
    }
    if (!painting)
        return;
    var p = canvasPos(ev);
    applyTool(p.x, p.y, true);
});
function endPointer(ev) {
    activePointers.delete(ev.pointerId);
    if (activePointers.size < 2)
        pinchInfo = null;
    if (activePointers.size === 0) {
        painting = false;
        panning = false;
        lastPanPt = null;
        refreshZoomUI();
    }
}
['pointerup', 'pointercancel', 'pointerleave'].forEach(function (name) {
    canvas.addEventListener(name, endPointer);
});
canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
// tab kategori di toolbar bawah: Semua / Alam / Kehidupan / Kekuatan Dewa
document.querySelectorAll('.dock-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
        document.querySelectorAll('.dock-tab').forEach(function (x) { x.classList.toggle('active', x === tab); });
        var cat = tab.dataset.dockcat;
        document.querySelectorAll('.dock-tool').forEach(function (d) {
            d.hidden = !(cat === 'all' || d.dataset.cat === cat);
        });
    });
});
// kuas: panel kiri & toolbar bawah selalu sinkron
function setBrush(r) {
    brushR = r;
    document.querySelectorAll('#brushSeg button, .dock-brush').forEach(function (x) {
        x.classList.toggle('active', parseInt(x.dataset.brush || '1', 10) === r);
    });
}
document.querySelectorAll('.dock-brush').forEach(function (b) {
    b.addEventListener('click', function () { setBrush(parseInt(b.dataset.brush || '1', 10)); });
});
/* Dunia SELALU mulai dalam keadaan JEDA — waktu tidak berjalan sampai
   pemain menekan ▶ Lanjut / tombol kecepatan. Status aktif selalu jelas:
   dijeda → tombol Jeda menyala & semua tombol kecepatan padam; jalan →
   hanya tombol kecepatan terpilih yang menyala. HUD ikut menampilkan
   "⏸️ Jeda" selama dijeda. */
let paused = true, speed = 1;
const statYear = document.getElementById('statYear'), statPop = document.getElementById('statPop'), statVillage = document.getElementById('statVillage'), statSpeed = document.getElementById('statSpeed');
const btnPause = document.getElementById('btnPause');
function refreshSpeedUI() {
    btnPause.textContent = paused ? '▶️ Lanjut' : '⏸️ Jeda';
    btnPause.classList.toggle('active', paused);
    document.querySelectorAll('.speed-btn').forEach(function (x) {
        x.classList.toggle('active', !paused && parseInt(x.dataset.speed || '1', 10) === speed);
    });
    statSpeed.textContent = paused ? '⏸️ Jeda' : 'Jalan ' + speed + '×';
}
function setPaused(p) {
    paused = p;
    refreshSpeedUI();
}
btnPause.addEventListener('click', function () { setPaused(!paused); });
document.querySelectorAll('.speed-btn').forEach(function (b) {
    b.addEventListener('click', function () {
        speed = parseInt(b.dataset.speed || '1', 10);
        setPaused(false);
    });
});
document.querySelectorAll('#brushSeg button').forEach(function (b) {
    b.addEventListener('click', function () { setBrush(parseInt(b.dataset.brush || '1', 10)); });
});
document.querySelectorAll('[data-gen]').forEach(function (b) {
    b.addEventListener('click', function () {
        generateWorld(b.dataset.gen);
        setPaused(true); // dunia baru selalu mulai dijeda
        resetZoom();
    });
});
document.getElementById('btnRegen').addEventListener('click', function () {
    generateWorld(lastPreset);
    setPaused(true); // dunia baru selalu mulai dijeda
    resetZoom();
});
document.getElementById('btnWipe').addEventListener('click', function () {
    entities.length = 0;
    villages.length = 0;
    villageMap.clear();
    markSpatialDirty();
    markVillagePopDirty();
    addLog('☠️ Semua makhluk <b>dimusnahkan</b> oleh tangan dewa. Dunia kembali sunyi.');
});
// FASE 0: dunia dari seed — seed yang sama selalu menghasilkan dunia yang sama.
const seedInput = document.getElementById('seedInput');
const btnSeedWorld = document.getElementById('btnSeedWorld');
if (seedInput && btnSeedWorld) {
    btnSeedWorld.addEventListener('click', function () {
        var v = parseInt(seedInput.value, 10);
        if (isNaN(v)) {
            addLog('⚠️ Seed harus berupa angka.');
            return;
        }
        generateWorld(lastPreset, v);
        setPaused(true); // dunia baru selalu mulai dijeda
        resetZoom();
        updateStats();
        addLog('🌱 Dunia dibuat ulang dari <b>seed ' + v + '</b> — seed yang sama, dunia yang sama.');
    });
}
document.getElementById('btnCiv').addEventListener('click', function () { seedCivilization(true); });
// Simpan/muat (Fase 7): ekspor file, impor file, slot cepat di memori
const btnSaveFile = document.getElementById('btnSaveFile');
if (btnSaveFile)
    btnSaveFile.addEventListener('click', function () { downloadSave(); updateStats(); });
const importFile = document.getElementById('importFile');
if (importFile)
    importFile.addEventListener('change', function () {
        var f = importFile.files && importFile.files[0];
        if (!f)
            return;
        var reader = new FileReader();
        reader.onload = function () {
            if (applySave(String(reader.result || ''))) {
                setPaused(true);
                resetZoom();
                updateStats();
            }
            importFile.value = '';
        };
        reader.readAsText(f);
    });
const btnQuickSave = document.getElementById('btnQuickSave');
if (btnQuickSave)
    btnQuickSave.addEventListener('click', function () {
        quickSave = serializeWorld();
        addLog('💾 <b>Simpan cepat</b> tersimpan di sesi ini (tahun ' + Math.floor(yearFloat) + ').', 'umum');
    });
const btnQuickLoad = document.getElementById('btnQuickLoad');
if (btnQuickLoad)
    btnQuickLoad.addEventListener('click', function () {
        if (!quickSave) {
            addLog('⚠️ Belum ada simpan cepat di sesi ini.', 'umum');
            return;
        }
        if (applySave(quickSave)) {
            setPaused(true);
            resetZoom();
            updateStats();
        }
    });
document.getElementById('btnShot').addEventListener('click', function () {
    var a = document.createElement('a');
    a.download = 'worldbox-mini-tahun-' + Math.floor(yearFloat) + '.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
    addLog('📸 Gambar dunia tahun ' + Math.floor(yearFloat) + ' disimpan.');
});
document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && fsFallback) {
        exitFallbackFullscreen();
        return;
    }
    if ((ev.key === 'f' || ev.key === 'F') && ev.target === document.body) {
        toggleFullscreen();
        return;
    }
    if (ev.code === 'Space' && ev.target === document.body) {
        ev.preventDefault();
        setPaused(!paused);
    }
    if (ev.target !== document.body)
        return;
    if (ev.key === '+' || ev.key === '=')
        zoomStep(1.3);
    else if (ev.key === '-')
        zoomStep(1 / 1.3);
    else if (ev.key === '0')
        resetZoom();
    else if (ev.key === 'ArrowLeft') {
        camCX -= 40 / camZoom;
        clampCam();
    }
    else if (ev.key === 'ArrowRight') {
        camCX += 40 / camZoom;
        clampCam();
    }
    else if (ev.key === 'ArrowUp') {
        camCY -= 40 / camZoom;
        clampCam();
    }
    else if (ev.key === 'ArrowDown') {
        camCY += 40 / camZoom;
        clampCam();
    }
});
function seedCivilization(announce) {
    var spots = [];
    /* HANYA dipanggil dari tombol "🏛️ Lahirkan Peradaban" (aksi pemain) —
       dunia baru TIDAK pernah diisi otomatis. Semua spesies diturunkan
       berkelompok di medan aman — rumput / hutan / pasir. TIDAK di laut,
       gunung, atau salju (pusat kelompok & sebaran klaster sama-sama
       disaring ke medan aman ini). */
    var SAFE = [GRASS, FOREST, SAND];
    function place(sp, n, prefs) {
        for (var tries = 0; tries < 60; tries++) {
            var cx = irand(14, TW - 15), cy = irand(12, TH - 13);
            var ok = true;
            for (var i = 0; i < spots.length; i++)
                if (dist2(cx, cy, spots[i].x, spots[i].y) < 380)
                    ok = false;
            if (!ok)
                continue;
            var p = findLandNear(cx, cy, prefs);
            if (p && SAFE.indexOf(tileAt(p.x, p.y)) >= 0) {
                spawnCluster(sp, p.x, p.y, n, SAFE);
                spots.push(p);
                return true;
            }
        }
        // Cadangan: abaikan jarak antar kelompok — yang penting kelompoknya
        // tetap lahir di medan aman, jangan sampai spesies hilang diam-diam.
        var p2 = findLandNear(irand(10, TW - 11), irand(10, TH - 11), prefs);
        if (p2 && SAFE.indexOf(tileAt(p2.x, p2.y)) >= 0) {
            spawnCluster(sp, p2.x, p2.y, n, SAFE);
            spots.push(p2);
            return true;
        }
        return false;
    }
    place('manusia', 14, [GRASS, FOREST]);
    place('elf', 12, [FOREST, GRASS]);
    place('orc', 12, [GRASS, SAND]);
    place('dwarf', 12, [GRASS, SAND]);
    // FASE 9: ras baru ikut lahir dari tombol ini — hanya bila saklar
    // "Ras baru aktif" menyala; mati = peradaban persis seperti sebelumnya.
    if (WORLD_LAWS.newRaces) {
        place('halfling', 12, [GRASS, SAND]);
        place('goblin', 14, [FOREST, GRASS]);
        place('elfkelam', 10, [FOREST, GRASS]);
        place('lupin', 10, [FOREST, GRASS]);
        place('drakon', 8, [GRASS, SAND]);
    }
    place('domba', 24, [GRASS, FOREST]);
    place('serigala', 7, [GRASS, FOREST]);
    if (announce)
        addLog(WORLD_LAWS.newRaces
            ? '🏛️ Dewa menurunkan <b>peradaban awal</b>: manusia, elf, orc, dwarf, halfling, goblin, elf kelam, lupin, dan drakon menyebar ke dunia!'
            : '🏛️ Dewa menurunkan <b>peradaban awal</b>: manusia, elf, orc, dan dwarf menyebar ke dunia!');
}
