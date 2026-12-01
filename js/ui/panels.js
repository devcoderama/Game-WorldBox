"use strict";
// ============================================================
//  WorldBox Mini — modul: src/ui/panels.ts  (FASE 6/7)
//  Panel Hukum Dunia (saklar), Kerajaan, Ekonomi, Bahasa, Agama,
//  Diplomasi. Logika simulasi tidak menyentuh DOM — panel ini
//  hanya membaca state & mengubah saklar WORLD_LAWS / era.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const lawsPanel = document.getElementById('lawsPanel');
const kingdomPanel = document.getElementById('kingdomPanel');
const economyPanel = document.getElementById('economyPanel');
const languagePanel = document.getElementById('languagePanel');
const religionPanel = document.getElementById('religionPanel');
const diplomacyPanel = document.getElementById('diplomacyPanel');
const LAW_DEFS = [
    { key: 'aging', label: 'Penuaan' },
    { key: 'hunger', label: 'Kelaparan' },
    { key: 'reproduction', label: 'Reproduksi' },
    { key: 'natureRegrowth', label: 'Regrowth alam' },
    { key: 'fireSpread', label: 'Penyebaran api' },
    { key: 'disasters', label: 'Bencana alam' },
    { key: 'disease', label: 'Penyakit' },
    { key: 'war', label: 'Perang' },
    { key: 'rebellion', label: 'Pemberontakan' },
    { key: 'diplomacy', label: 'Diplomasi & aliansi' },
    { key: 'colonization', label: 'Kolonisasi' },
    { key: 'religion', label: 'Agama' },
    { key: 'languageShift', label: 'Pergeseran bahasa' },
    { key: 'economy', label: 'Ekonomi & pajak' },
    { key: 'eraChange', label: 'Pergantian era' },
    { key: 'drowning', label: 'Bisa tenggelam' },
    { key: 'peacefulWorld', label: 'Dunia damai' }
];
let lawsBuilt = false;
function buildLawsPanel() {
    if (!lawsPanel || lawsBuilt)
        return;
    lawsBuilt = true;
    var html = '';
    LAW_DEFS.forEach(function (d) {
        html += '<button type="button" class="law-btn" data-law="' + d.key + '">' + d.label + '</button>';
    });
    html += '<button type="button" class="law-btn" data-law="__intensity">Bencana: Normal</button>';
    html += '<button type="button" class="law-btn" data-law="__eralock">Kunci Era</button>';
    html += '<div class="law-era"><span class="lbl">Era:</span> ' + ERA_IDS.map(function (id) {
        return '<button type="button" class="law-btn era-btn" data-era="' + id + '">' + ERA_NAME[id] + '</button>';
    }).join('') + '</div>';
    lawsPanel.innerHTML = html;
    lawsPanel.querySelectorAll('.law-btn').forEach(function (b) {
        b.addEventListener('click', function () {
            var key = b.dataset.law;
            if (key === '__intensity') {
                var order = [0.5, 1, 2.5, 0];
                var cur = order.indexOf(WORLD_LAWS.disasterIntensity);
                WORLD_LAWS.disasterIntensity = order[(cur + 1) % order.length];
                if (WORLD_LAWS.disasterIntensity === 0)
                    WORLD_LAWS.disasters = false;
                else
                    WORLD_LAWS.disasters = true;
            }
            else if (key === '__eralock') {
                eraLocked = !eraLocked;
            }
            else if (key && key in WORLD_LAWS) {
                var k = key;
                WORLD_LAWS[k] = !WORLD_LAWS[k];
                if (k === 'war' && !WORLD_LAWS.war) {
                    relations.forEach(function (r, rk) {
                        if (r.status === 'perang') {
                            var parts = rk.split(':').map(function (s) { return parseInt(s, 10); });
                            var ka = kingdomById(parts[0]), kb = kingdomById(parts[1]);
                            if (ka && kb)
                                endWar(r, ka, kb, false);
                        }
                    });
                }
                if (k === 'peacefulWorld' && WORLD_LAWS.peacefulWorld)
                    entities.forEach(function (e) { e.preyRef = null; });
            }
            renderPanels();
        });
    });
    lawsPanel.querySelectorAll('.era-btn').forEach(function (b) {
        b.addEventListener('click', function () { setEra(b.dataset.era); renderPanels(); });
    });
}
function refreshLawsPanel() {
    if (!lawsPanel)
        return;
    buildLawsPanel();
    lawsPanel.querySelectorAll('.law-btn').forEach(function (b) {
        var key = b.dataset.law;
        if (key === '__intensity') {
            var label = WORLD_LAWS.disasterIntensity === 0 ? 'Mati' : WORLD_LAWS.disasterIntensity === 0.5 ? 'Jarang' : WORLD_LAWS.disasterIntensity === 2.5 ? 'Brutal' : 'Normal';
            b.textContent = 'Bencana: ' + label;
            b.classList.toggle('active', WORLD_LAWS.disasters);
        }
        else if (key === '__eralock') {
            b.textContent = eraLocked ? 'Era Terkunci: ' + ERA_NAME[eraNow] : 'Kunci Era';
            b.classList.toggle('active', eraLocked);
        }
        else if (key) {
            b.classList.toggle('active', !!WORLD_LAWS[key]);
        }
    });
    lawsPanel.querySelectorAll('.era-btn').forEach(function (b) {
        b.classList.toggle('active', b.dataset.era === eraNow);
    });
}
function renderPanels() {
    refreshLawsPanel();
    if (kingdomPanel) {
        kingdomPanel.innerHTML = kingdoms.length ? kingdoms.map(function (k) {
            var mine = kingdomSettlements(k);
            var cap = villageById(k.capitalId);
            var cur = k.currencyId >= 0 ? currencyById(k.currencyId) : null;
            return '<div class="panel-row"><b>' + k.name + '</b> · ' + SPECIES[k.sp].icon + ' ' + SPECIES[k.sp].name +
                '<br><span>Ibu kota: ' + (cap ? cap.name : '—') + ' · Pemimpin: ' + k.rulerName + ' (' + k.leaderTrait + ')' +
                '<br>Permukiman: ' + mine.length + ' · Pajak: ' + Math.round(k.taxRate * 100) + '%' +
                (cur ? '<br>Mata uang: ' + cur.symbol + ' ' + cur.name + ' · Kas: ' + Math.round(k.treasury) : '<br>Masih barter') +
                (kingdomAtWar(k.id) ? '<br><b style="color:var(--red)">⚔️ Sedang perang</b> · kelelahan ' + Math.round(k.warExhaustion) : '') +
                '</span></div>';
        }).join('') : '<div class="empty">Belum ada kerajaan. Kerajaan lahir saat permukiman mencapai Kota kecil.</div>';
    }
    if (economyPanel) {
        var prices = ['food', 'wood', 'stone', 'iron', 'gold'].map(function (g) {
            var nm = { food: 'Makanan', wood: 'Kayu', stone: 'Batu', iron: 'Besi', gold: 'Bijih emas' }[g];
            return nm + ' <b>' + getPrice(g).toFixed(1) + '</b>';
        }).join(' · ');
        var curs = currencies.length ? currencies.map(function (c) {
            return '<div class="panel-row"><b>' + c.symbol + ' ' + c.name + '</b> — nilai <b>' + coinValue(c).toFixed(2) + '</b> · beredar ' + Math.round(c.circulating) + ' · cadangan emas ' + Math.round(c.goldReserve) + (c.dead ? ' · <span style="color:var(--red)">penerbit runtuh, menyusut</span>' : '') + '</div>';
        }).join('') : '<div class="empty">Belum ada mata uang — kerajaan menerbitkannya setelah punya Ibu kota & budaya Besi.</div>';
        economyPanel.innerHTML = '<div class="panel-row">Harga (nilai emas): ' + prices + '</div>' + curs +
            '<div class="panel-row">Invarian uang: selisih <b>' + checkMoneyInvariant().toFixed(2) + '</b> (harus ≈ 0)</div>';
    }
    if (languagePanel) {
        languagePanel.innerHTML = languages.length ? languages.map(function (l) {
            var speakers = 0;
            villages.forEach(function (v) { if (!v.ruin && v.languageId === l.id)
                speakers++; });
            var parent = l.parentId >= 0 ? languageById(l.parentId) : null;
            return '<div class="panel-row"><b>' + l.name + '</b> · ' + SPECIES[l.sp].name +
                (parent ? ' · turunan ' + parent.name : ' · proto') +
                ' · penutur: ' + speakers + ' permukiman' + (l.extinct && speakers === 0 ? ' · <span style="color:var(--red)">punah (arsip)</span>' : '') + '</div>';
        }).join('') : '<div class="empty">Bahasa tercatat saat permukiman pertama berdiri.</div>';
    }
    if (religionPanel) {
        religionPanel.innerHTML = religions.length ? religions.map(function (r) {
            var homes = 0;
            villages.forEach(function (v) { if (!v.ruin && v.religionId === r.id)
                homes++; });
            return '<div class="panel-row">' + r.symbol + ' <b>' + r.name + '</b> · ' + r.domain +
                '<br><span>Ajaran: ' + r.tenets.join(', ') + ' · ' + homes + ' permukiman' + (r.parentId >= 0 ? ' · skisma' : '') + (r.extinct && homes === 0 ? ' · <span style="color:var(--red)">punah</span>' : '') + '</span></div>';
        }).join('') : '<div class="empty">Belum ada agama. Agama lahir dari peristiwa besar — coba Berkah, Petir, atau Wahyu di dekat permukiman besar.</div>';
    }
    if (diplomacyPanel) {
        var rows = [];
        for (var i = 0; i < kingdoms.length; i++)
            for (var j = i + 1; j < kingdoms.length; j++) {
                var a = kingdoms[i], b = kingdoms[j];
                var r = getRelation(a.id, b.id);
                if (!r)
                    continue;
                var st = r.status === 'perang' ? '<b style="color:var(--red)">⚔️ Perang</b>' : r.status === 'aliansi' ? '🤝 Aliansi' : r.status === 'gencatan' ? '🏳️ Gencatan' : 'Damai';
                rows.push('<div class="panel-row"><b>' + a.name + '</b> ↔ <b>' + b.name + '</b> · opini ' + Math.round(r.opinion) + ' · ' + st + '</div>');
            }
        diplomacyPanel.innerHTML = rows.length ? rows.join('') : '<div class="empty">Belum ada dua kerajaan untuk berdiplomasi.</div>';
    }
}
