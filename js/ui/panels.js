"use strict";
// ============================================================
//  WorldBox Mini — modul: src/ui/panels.ts  (FASE 6/7)
//  Panel Hukum Dunia (saklar), Kerajaan, Ekonomi, Bahasa, Agama,
//  Diplomasi. Logika simulasi tidak menyentuh DOM — panel ini
//  hanya membaca state & mengubah saklar WORLD_LAWS / era.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const lawsPanel = document.getElementById('lawsPanel');
const lawsDesc = document.getElementById('lawsDesc');
const kingdomPanel = document.getElementById('kingdomPanel');
const economyPanel = document.getElementById('economyPanel');
const languagePanel = document.getElementById('languagePanel');
const religionPanel = document.getElementById('religionPanel');
const diplomacyPanel = document.getElementById('diplomacyPanel');
const racesPanel = document.getElementById('racesPanel');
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
    { key: 'peacefulWorld', label: 'Dunia damai' },
    // FASE 13: 10 saklar Ras & Role (Fase 8) kini tampil di panel — tiap
    // saklar benar-benar mematikan sistemnya di modul terkait.
    { key: 'newRaces', label: 'Ras baru aktif', desc: 'MATI: alat spawn Halfling/Goblin/Elf Kelam/Lupin/Drakon nonaktif & mereka tak ikut “Lahirkan Peradaban” (yang sudah hidup tetap hidup).' },
    { key: 'roles', label: 'Role aktif', desc: 'MATI: tidak ada pemberian, promosi, gaji, istana, intrik, atau peristiwa role; peran yang ada membeku sebagai label.' },
    { key: 'roleAbilities', label: 'Kemampuan role', desc: 'MATI: role hanya label — tanpa mantra, formasi, aura, pencurian, dan efek aktif lain.' },
    { key: 'spellBurn', label: 'Mantra membakar hutan', desc: 'MATI: mantra Api penyihir tidak lagi menyulut api di peta.' },
    { key: 'intrigue', label: 'Intrik & kontrak maut', desc: 'MATI: tidak ada kontrak pembunuhan, mata-mata, atau insiden intrik; kontrak aktif dibatalkan.' },
    { key: 'sainthood', label: 'Santo, relik & mukjizat', desc: 'MATI: tidak ada pengesahan santo, mukjizat, relik baru, atau nabi (Pendeta tetap berfungsi).' },
    { key: 'heroesTyrants', label: 'Pahlawan & Tiran', desc: 'MATI: tidak ada pengangkatan Pahlawan baru dan penguasa tidak berubah menjadi Tiran.' },
    { key: 'raceRelations', label: 'Hubungan antar ras', desc: 'MATI: afinitas antar ras dan penalti loyalitas ras minoritas tidak berlaku (semua netral).' },
    { key: 'roleWages', label: 'Gaji role', desc: 'MATI: peran tidak digaji dari kas kerajaan — role gratis, tanpa desersi karena gaji.' },
    { key: 'godBreaksQuota', label: 'Dewa langgar kuota', desc: 'NYALA: alat dewa 🎖️ Anugerahi Peran & 😇 Sucikan boleh melanggar syarat & kuota role. Default MATI.' }
];
let lawsBuilt = false;
function buildLawsPanel() {
    if (!lawsPanel || lawsBuilt)
        return;
    lawsBuilt = true;
    var html = '';
    LAW_DEFS.forEach(function (d) {
        html += '<button type="button" class="law-btn" data-law="' + d.key + '"' + (d.desc ? ' title="' + d.desc.replace(/"/g, '&quot;') + '"' : '') + '>' + d.label + '</button>';
    });
    if (lawsDesc && !lawsDesc.innerHTML) {
        lawsDesc.innerHTML = LAW_DEFS.filter(function (d) { return !!d.desc; }).map(function (d) {
            return '<div class="law-desc"><b>' + d.label + '</b> — ' + d.desc + '</div>';
        }).join('');
    }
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
const GOV_LABEL = {
    'turun-temurun': 'Turun-temurun', 'dewan': 'Dewan tetua', 'duel': 'Duel kekuatan',
    'pemilihan': 'Pemilihan warga', 'tertua': 'Yang tertua', 'alfa': 'Tantangan alfa', 'terlicik': 'Yang terlicik'
};
function renderPanels() {
    refreshLawsPanel();
    if (kingdomPanel) {
        kingdomPanel.innerHTML = kingdoms.length ? kingdoms.map(function (k) {
            var mine = kingdomSettlements(k);
            var cap = villageById(k.capitalId);
            var cur = k.currencyId >= 0 ? currencyById(k.currencyId) : null;
            // FASE 13: komposisi ras warga + istana + pewaris (pratinjau tanpa RNG)
            var comp = {};
            entities.forEach(function (e) {
                if (e.dead || e.village < 0)
                    return;
                var ev = villageById(e.village);
                if (ev && ev.kingdomId === k.id && SPECIES[e.sp].build)
                    comp[e.sp] = (comp[e.sp] || 0) + 1;
            });
            var compTxt = Object.keys(comp).map(function (sp) { return SPECIES[sp].icon + ' ' + (comp[sp] || 0); }).join(' · ');
            var rd = raceDefOf(k.sp);
            var court = courtOf(k);
            var courtNames = [];
            if (court.penasihat)
                courtNames.push('Penasihat: ' + court.penasihat.name);
            if (court.panglima)
                courtNames.push('Panglima: ' + court.panglima.name);
            if (court.kepalaPendeta)
                courtNames.push('Kepala pendeta: ' + court.kepalaPendeta.name);
            if (court.bangsawan.length)
                courtNames.push('Bangsawan: ' + court.bangsawan.map(function (b) { return b.name; }).join(', '));
            var heir = previewHeirForKingdom(k);
            var lastDec = lastDecreeYear.get(k.id);
            return '<div class="panel-row"><b>' + k.name + '</b> · ' + SPECIES[k.sp].icon + ' ' + SPECIES[k.sp].name +
                '<br><span>Ibu kota: ' + (cap ? cap.name : '—') + ' · Pemimpin: ' + k.rulerName + ' (' + k.leaderTrait + ')' +
                '<br>Permukiman: ' + mine.length + ' · Pajak: ' + Math.round(k.taxRate * 100) + '%' +
                (cur ? '<br>Mata uang: ' + cur.symbol + ' ' + cur.name + ' · Kas: ' + Math.round(k.treasury) : '<br>Masih barter') +
                (kingdomAtWar(k.id) ? '<br><b style="color:var(--red)">⚔️ Sedang perang</b> · kelelahan ' + Math.round(k.warExhaustion) : '') +
                '<br>🏛️ Pemerintahan: ' + (rd ? GOV_LABEL[rd.pemerintahan] : '—') + ' · gelar: ' + (rd ? rd.gelarPenguasa : 'Penguasa') +
                (compTxt ? '<br>👥 Komposisi warga: ' + compTxt : '') +
                '<br>🏰 Istana: ' + (courtNames.length ? courtNames.join(' · ') : 'belum terisi') +
                '<br>📜 Dekrit terakhir: ' + (typeof lastDec === 'number' ? 'tahun ' + lastDec : 'belum ada') + ' · 🌿 Pewaris berikutnya (pratinjau): ' + (heir && heir.name !== k.rulerName ? heir.name : '—') +
                '</span></div>';
        }).join('') : '<div class="empty">Belum ada kerajaan. Kerajaan lahir saat permukiman mencapai Kota kecil.</div>';
    }
    if (racesPanel)
        renderRacesPanel();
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
                // FASE 12: intel mata-mata membuka kondisi kerajaan lawan (kas & kekuatan)
                var intel = '';
                if (typeof spyIntelOn === 'function') {
                    if (spyIntelOn(a.id, b.id))
                        intel += '<br><span>👁️ Intel mata-mata atas ' + b.name + ': kas ' + Math.round(b.treasury) + ' · kekuatan ' + kingdomStrength(b) + (r.grievance ? ' · dendam ' + Math.round(r.grievance) : '') + '</span>';
                    if (spyIntelOn(b.id, a.id))
                        intel += '<br><span>👁️ Intel mata-mata atas ' + a.name + ': kas ' + Math.round(a.treasury) + ' · kekuatan ' + kingdomStrength(a) + '</span>';
                }
                rows.push('<div class="panel-row"><b>' + a.name + '</b> ↔ <b>' + b.name + '</b> · opini ' + Math.round(r.opinion) + ' · ' + st + intel + '</div>');
            }
        diplomacyPanel.innerHTML = rows.length ? rows.join('') : '<div class="empty">Belum ada dua kerajaan untuk berdiplomasi.</div>';
    }
}
/* ---------- FASE 13: panel 🎭 Ras & Peran ----------
   Ringkasan per ras, jumlah pemegang per role, tokoh penting, santo &
   relik aktif, dan kontrak aktif. Semua dihitung ulang dari entity
   hidup (satu-dua lintasan O(n) saat panel dirender) — tidak ada
   registry terpisah yang bisa menggantung. */
let godRoleSelectBuilt = false;
function buildGodRoleSelect() {
    if (godRoleSelectBuilt)
        return;
    var sel = document.getElementById('godRoleSelect');
    if (!sel)
        return;
    godRoleSelectBuilt = true;
    var html = '';
    Object.keys(ROLE_DEFS).forEach(function (id) {
        if (isRulerRole(id) || ROLE_EVENT_ONLY.indexOf(id) >= 0)
            return; // penguasa lewat Angkat Penguasa; legenda lahir dari peristiwa
        var d = ROLE_DEFS[id];
        html += '<option value="' + id + '"' + (id === godRolePick ? ' selected' : '') + '>' + d.ikon + ' ' + d.nama + '</option>';
    });
    sel.innerHTML = html;
    var selEl = sel;
    selEl.addEventListener('change', function () { godRolePick = selEl.value; });
}
function renderRacesPanel() {
    if (!racesPanel)
        return;
    buildGodRoleSelect();
    var raceIds = Object.keys(RACE_DEFS);
    // agregat per ras & per role (satu lintasan)
    var popR = {}, holdR = {}, roleCnt = {};
    var totalHolders = 0;
    entities.forEach(function (e) {
        if (e.dead || !SPECIES[e.sp].build)
            return;
        popR[e.sp] = (popR[e.sp] || 0) + 1;
        if (e.role) {
            holdR[e.sp] = (holdR[e.sp] || 0) + 1;
            roleCnt[e.role] = (roleCnt[e.role] || 0) + 1;
            totalHolders++;
        }
    });
    var html = '<h2>🧬 Ras di Dunia</h2>';
    html += raceIds.map(function (sp) {
        var rd = RACE_DEFS[sp];
        var nVil = 0;
        villages.forEach(function (v) { if (!v.ruin && v.sp === sp)
            nVil++; });
        var nK = 0;
        kingdoms.forEach(function (k) { if (k.sp === sp)
            nK++; });
        return '<div class="species-row"><span class="dot" style="background:' + rd.warna + '"></span>' + SPECIES[sp].icon + ' ' + rd.nama +
            '<span style="color:var(--muted); font-size:11.5px; font-weight:600;">pop ' + (popR[sp] || 0) + ' · desa ' + nVil + ' · kerajaan ' + nK + ' · pemegang peran ' + (holdR[sp] || 0) + '</span>' +
            '<span class="n">' + (popR[sp] || 0) + '</span></div>';
    }).join('');
    html += '<h2>🎭 Peran &amp; Pemegangnya (' + totalHolders + ')</h2>';
    var roleRows = Object.keys(ROLE_DEFS).filter(function (id) { return (roleCnt[id] || 0) > 0; })
        .sort(function (a, b) { return (roleCnt[b] || 0) - (roleCnt[a] || 0); })
        .map(function (id) {
        var d = ROLE_DEFS[id];
        return '<div class="panel-row">' + d.ikon + ' <b>' + d.nama + '</b> <span>(' + d.kelas + ')</span><span class="n" style="float:right;">' + (roleCnt[id] || 0) + '</span></div>';
    }).join('');
    html += roleRows || '<div class="empty">Belum ada pemegang peran. Peran lahir dari kehidupan kerajaan — atau anugerahkan lewat alat 🎖️ Anugerahi Peran.</div>';
    html += '<h2>🌟 Tokoh Penting</h2>';
    var figures = [];
    kingdoms.forEach(function (k) { figures.push('👑 <b>' + k.rulerName + '</b> — penguasa ' + k.name + ' (' + SPECIES[k.sp].name + ')'); });
    entities.forEach(function (e) {
        if (e.dead || !e.role)
            return;
        if (e.role === 'santo')
            figures.push('😇 <b>' + e.name + '</b> — Santo tingkat ' + e.roleTier);
        else if (e.role === 'nabi')
            figures.push('📯 <b>' + e.name + '</b> — Nabi');
        else if (e.role === 'pahlawan')
            figures.push('⭐ <b>' + e.name + '</b> — Pahlawan');
        else if (e.role === 'tiran')
            figures.push('💀 <b>' + e.name + '</b> — TIRAN');
        else if (e.role === 'penyihirAgung')
            figures.push('🌟 <b>' + e.name + '</b> — Penyihir Agung tingkat ' + e.roleTier);
    });
    html += figures.length ? figures.map(function (f) { return '<div class="panel-row">' + f + '</div>'; }).join('') : '<div class="empty">Belum ada tokoh penting.</div>';
    html += '<h2>✨ Santo &amp; Relik Aktif</h2>';
    var saintRows = [];
    entities.forEach(function (e) { if (!e.dead && e.role === 'santo')
        saintRows.push('😇 <b>' + e.name + '</b> masih hidup — aura suci aktif di sekitarnya.'); });
    relics.forEach(function (r) {
        var rv = r.villageId >= 0 ? villageById(r.villageId) : null;
        var rel = religionById(r.religionId);
        saintRows.push('✨ Relik <b>' + r.saintName + '</b>' + (rv ? ' di ' + rv.name : '') + (rel ? ' · ' + rel.name : '') + ' · sejak tahun ' + r.bornYear);
    });
    html += saintRows.length ? saintRows.map(function (s) { return '<div class="panel-row">' + s + '</div>'; }).join('') : '<div class="empty">Belum ada santo atau relik. Santo lahir dari pendeta penuh perbuatan baik — atau paksa lewat alat 😇 Sucikan.</div>';
    html += '<h2>🗡️ Kontrak Aktif</h2>';
    html += contracts.length ? contracts.map(function (c) {
        var ck = kingdomById(c.clientK), tk = kingdomById(c.targetK);
        return '<div class="panel-row">🗡️ <b>' + (ck ? ck.name : '?') + '</b> mengincar <b>' + c.targetName + '</b>' + (c.targetRole ? ' (' + c.targetRole + ')' : '') + ' dari ' + (tk ? tk.name : '?') + ' · eksekusi ± tahun ' + Math.ceil(c.resolveYear) + '</div>';
    }).join('') : '<div class="empty">Tidak ada kontrak pembunuhan aktif.</div>';
    racesPanel.innerHTML = html;
}
