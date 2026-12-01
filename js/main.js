"use strict";
// ============================================================
//  WorldBox Mini — modul: src/main.ts
//  Entry point: main loop (requestAnimationFrame) + inisialisasi dunia pertama.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
// FASE 0: FIXED TIMESTEP — simulasi selalu maju per SIM_STEP detik sim
// (WORLD_RULES.simStep = 0,05). Akumulator diisi dt × kecepatan; sisa
// pecahan disimpan untuk frame berikut; kalau tab lag berat, maksimal
// WORLD_RULES.maxStepsPerFrame step per frame dan sisanya dibuang —
// kecepatan dunia tidak lagi tergantung FPS layar.
let lastTs = 0;
let simAcc = 0;
function loop(ts) {
    requestAnimationFrame(loop);
    if (!lastTs)
        lastTs = ts;
    var frameMs = ts - lastTs;
    var dt = Math.min(0.1, frameMs / 1000);
    lastTs = ts;
    if (!paused && dt > 0) {
        simAcc += dt * speed;
        var steps = 0;
        while (simAcc >= WORLD_RULES.simStep && steps < WORLD_RULES.maxStepsPerFrame) {
            stepWorld(WORLD_RULES.simStep);
            simAcc -= WORLD_RULES.simStep;
            steps++;
        }
        if (steps >= WORLD_RULES.maxStepsPerFrame)
            simAcc = 0; // buang sisa agar tidak spiral
    }
    var renderT0 = performance.now();
    render();
    perfRecordFrame(frameMs, performance.now() - renderT0);
    statTimer -= dt;
    if (statTimer <= 0) {
        statTimer = 0.3;
        updateStats();
    }
}
buildToolButtons();
selectTool('manusia');
generateWorld('kepulauan');
setPaused(true); // dunia dibuka dalam keadaan JEDA — waktu jalan hanya atas perintah pemain
addLog('👋 Selamat datang, Dewa. Dunia ini milikmu — bentuk, isi, dan awasi peradaban tumbuh.');
addLog('⏸️ Waktu mulai dalam keadaan <b>Jeda</b>, dan dunia masih <b>kosong dari kehidupan</b> — hanya ada tanah, tanaman, dan batu. Turunkan makhluk pertamamu pakai alat <b>Kehidupan</b> (Manusia, Elf, Orc, Dwarf, Domba, Serigala) di toolbar dewa, lalu tekan <b>▶️ Lanjut</b> atau kecepatan <b>1×–16×</b> di dock bawah buat menjalankan waktu.');
addLog('🔍 Coba <b>zoom peta</b> (scroll / cubit / tombol +) sampai dekat — dunia berubah jadi <b>blok ala Minecraft</b> dan toolbar dewa muncul di bawah peta!');
addLog('🧪 <b>Aturan Dunia lengkap (Fase 0–7)</b> aktif: RNG ber-seed <b>' + seed + '</b> (seed sama = dunia sama persis), musim, kerajaan, mata uang, bahasa, agama, perang, penyakit, bencana, dan era. Atur semuanya di panel ⚖️ Hukum Dunia!');
refreshZoomUI();
updateStats();
requestAnimationFrame(loop);
