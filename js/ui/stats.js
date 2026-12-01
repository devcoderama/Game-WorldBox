"use strict";
// ============================================================
//  WorldBox Mini — modul: js/ui/stats.js  (HASIL COMPILE — jangan edit langsung)
//  Panel statistik: populasi per spesies, daftar desa, grafik populasi (sparkline).
//  Edit file TypeScript-nya di src/ui/stats.ts lalu compile ulang:
//  tsc -p tsconfig.json   (dari folder root project ini)
//  Classic script: semua modul berbagi scope global, dimuat berurutan.
// ============================================================
// ============================================================
//  WorldBox Mini — modul: src/ui/stats.ts
//  Panel statistik: populasi per spesies, daftar desa, grafik populasi (sparkline).
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
const speciesStats = document.getElementById('speciesStats');
const villageList = document.getElementById('villageList');
const villageEmpty = document.getElementById('villageEmpty');
const popChart = document.getElementById('popChart');
function updateStats() {
    statYear.textContent = String(Math.floor(yearFloat));
    statPop.textContent = String(entities.length);
    statVillage.textContent = String(villages.length);
    var counts = {};
    SPECIES_KEYS.forEach(function (k) { counts[k] = 0; });
    entities.forEach(function (e) { counts[e.sp]++; });
    speciesStats.innerHTML = SPECIES_KEYS.map(function (k) {
        var c = SPECIES[k];
        return '<div class="species-row"><span class="dot" style="background:' + c.color + '"></span>' + c.icon + ' ' + c.name + '<span class="n">' + counts[k] + '</span></div>';
    }).join('');
    villageEmpty.style.display = villages.length ? 'none' : 'block';
    villageList.innerHTML = villages.map(function (v) {
        return '<li><span class="dot" style="background:' + v.color + '"></span>' + v.name +
            '<span class="meta">' + SPECIES[v.sp].icon + ' ' + villagePop(v) + ' jiwa · ' + v.houses.length + ' rumah</span></li>';
    }).join('');
    // sparkline
    var g = popChart.getContext('2d');
    g.clearRect(0, 0, popChart.width, popChart.height);
    if (popHistory.length > 1) {
        var max = 10;
        popHistory.forEach(function (p) { if (p.pop > max)
            max = p.pop; });
        g.beginPath();
        popHistory.forEach(function (p, i) {
            var x = i / (popHistory.length - 1) * (popChart.width - 8) + 4;
            var y = popChart.height - 6 - (p.pop / max) * (popChart.height - 14);
            if (i === 0)
                g.moveTo(x, y);
            else
                g.lineTo(x, y);
        });
        g.strokeStyle = '#e9b949';
        g.lineWidth = 2.5;
        g.stroke();
        g.lineTo(popChart.width - 4, popChart.height - 4);
        g.lineTo(4, popChart.height - 4);
        g.closePath();
        g.fillStyle = 'rgba(233,185,73,.18)';
        g.fill();
    }
}
