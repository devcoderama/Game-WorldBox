"use strict";
// ============================================================
//  WorldBox Mini — modul: js/main.js  (HASIL COMPILE — jangan edit langsung)
//  Entry point: main loop (requestAnimationFrame) + inisialisasi dunia pertama.
//  Edit file TypeScript-nya di src/main.ts lalu compile ulang:
//  tsc -p tsconfig.json   (dari folder root project ini)
//  Classic script: semua modul berbagi scope global, dimuat berurutan.
// ============================================================
// ============================================================
//  WorldBox Mini — modul: src/main.ts
//  Entry point: main loop (requestAnimationFrame) + inisialisasi dunia pertama.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
let lastTs = 0;
function loop(ts) {
    requestAnimationFrame(loop);
    if (!lastTs)
        lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (!paused && dt > 0) {
        var sdt = dt * speed;
        // sub-step for stability at high speed
        var steps = speed >= 4 ? 2 : 1;
        for (var i = 0; i < steps; i++)
            stepWorld(sdt / steps);
    }
    render();
    statTimer -= dt;
    if (statTimer <= 0) {
        statTimer = 0.3;
        updateStats();
    }
}
buildToolButtons();
selectTool('manusia');
generateWorld('kepulauan');
seedCivilization();
addLog('👋 Selamat datang, Dewa. Dunia ini milikmu — bentuk, isi, dan awasi peradaban tumbuh.');
addLog('🔍 Coba <b>zoom peta</b> (scroll / cubit / tombol +) sampai dekat — dunia berubah jadi <b>blok ala Minecraft</b> dan toolbar dewa muncul di bawah peta!');
refreshZoomUI();
updateStats();
requestAnimationFrame(loop);
