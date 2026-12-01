"use strict";
// ============================================================
//  WorldBox Mini — modul: js/ui/ui.js  (HASIL COMPILE — jangan edit langsung)
//  Inspeksi, kronik dunia (log), audio beep, input pointer & wiring tombol panel kontrol.
//  Edit file TypeScript-nya di src/ui/ui.ts lalu compile ulang:
//  tsc -p tsconfig.json   (dari folder root project ini)
//  Classic script: semua modul berbagi scope global, dimuat berurutan.
// ============================================================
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
    zoomDock.setAttribute('aria-hidden', (on || camZoom >= 1.6) ? 'false' : 'true');
}
function fitCanvasToStage() {
    if (isFullscreenActive()) {
        var w = stageBox.clientWidth, h = stageBox.clientHeight;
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
    }
    else if (canvas.width !== 1152 || canvas.height !== 768) {
        canvas.width = 1152;
        canvas.height = 768;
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
    zoomDock.setAttribute('aria-hidden', (zoomed || isFullscreenActive()) ? 'false' : 'true');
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
window.addEventListener('resize', function () { if (isFullscreenActive())
    fitCanvasToStage(); });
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
    b.addEventListener('click', function () { setBrush(parseInt(b.dataset.brush || '1', 10)); });
});
document.querySelectorAll('[data-gen]').forEach(function (b) {
    b.addEventListener('click', function () {
        generateWorld(b.dataset.gen);
        seedCivilization();
        resetZoom();
    });
});
document.getElementById('btnRegen').addEventListener('click', function () {
    generateWorld(lastPreset);
    seedCivilization();
    resetZoom();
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
