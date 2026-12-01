"use strict";
// ============================================================
//  WorldBox Mini — modul: src/tools/tools.ts
//  Definisi 20 alat dewa + logika kuas, ledakan, petir, dan penerapan alat ke dunia.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
const TOOLS = [
    { id: 'land', cat: 'terrain', icon: '🌱', name: 'Daratan', desc: '<b>Daratan</b> — ubah laut jadi tanah subur tempat makhluk bisa hidup.' },
    { id: 'ocean', cat: 'terrain', icon: '🌊', name: 'Laut', desc: '<b>Laut</b> — tenggelamkan tanah jadi lautan. Makhluk di dalamnya bisa tenggelam!' },
    { id: 'sand', cat: 'terrain', icon: '🏖️', name: 'Pasir', desc: '<b>Pasir</b> — hamparkan pantai / gurun pasir.' },
    { id: 'forest', cat: 'terrain', icon: '🌲', name: 'Hutan', desc: '<b>Hutan</b> — tanam hutan lebat, sumber makanan &amp; rumah favorit elf.' },
    { id: 'mountain', cat: 'terrain', icon: '⛰️', name: 'Gunung', desc: '<b>Gunung</b> — angkat pegunungan tinggi, kampung halaman para dwarf.' },
    { id: 'snow', cat: 'terrain', icon: '❄️', name: 'Salju', desc: '<b>Salju</b> — bekukan tanah jadi tundra bersalju.' },
    { id: 'manusia', cat: 'life', icon: '🧑', name: 'Manusia', desc: '<b>Manusia</b> — serba bisa, cepat beranak, rajin mendirikan desa.' },
    { id: 'elf', cat: 'life', icon: '🧝', name: 'Elf', desc: '<b>Elf</b> — berumur sangat panjang, cinta hutan, hidup damai.' },
    { id: 'orc', cat: 'life', icon: '👹', name: 'Orc', desc: '<b>Orc</b> — kuat &amp; agresif. Berburu daging dan menyerang manusia, elf, dan dwarf.' },
    { id: 'dwarf', cat: 'life', icon: '🧔', name: 'Dwarf', desc: '<b>Dwarf</b> — tangguh, berumur panjang, betah di sekitar gunung.' },
    { id: 'halfling', cat: 'life', icon: '🧑‍🌾', name: 'Halfling', desc: '<b>Halfling</b> — kecil, ramah, subur &amp; pandai bertani. Betah di padang &amp; dataran subur. (Fase 9)' },
    { id: 'goblin', cat: 'life', icon: '👺', name: 'Goblin', desc: '<b>Goblin</b> — rapuh tapi licik dan berbiak sangat cepat. Suka hutan lebat, rawa &amp; kaki gunung. (Fase 9)' },
    { id: 'elfkelam', cat: 'life', icon: '🌑', name: 'Elf Kelam', desc: '<b>Elf Kelam</b> — berumur sangat panjang, sedikit anak, bakat sihir besar. Hutan gelap &amp; pegunungan. (Fase 9)' },
    { id: 'lupin', cat: 'life', icon: '🐺', name: 'Lupin', desc: '<b>Lupin</b> — manusia-serigala: kuat, cepat, setia pada kawanan, berburu daging. Hutan, salju &amp; tundra. (Fase 9)' },
    { id: 'drakon', cat: 'life', icon: '🐲', name: 'Drakon', desc: '<b>Drakon</b> — manusia-naga: sangat tangguh &amp; berumur ratusan tahun, tapi nyaris tak beranak. Gunung, vulkanik &amp; gurun. (Fase 9)' },
    { id: 'domba', cat: 'life', icon: '🐑', name: 'Domba', desc: '<b>Domba</b> — hewan jinak pemakan rumput. Makanan berjalan bagi orc &amp; serigala.' },
    { id: 'serigala', cat: 'life', icon: '🐺', name: 'Serigala', desc: '<b>Serigala</b> — predator cepat yang memangsa domba dan makhluk lemah.' },
    { id: 'rain', cat: 'power', icon: '🌧️', name: 'Hujan', desc: '<b>Hujan</b> — padamkan api, hijaukan pasir, dan tumbuhkan hutan baru.' },
    { id: 'lightning', cat: 'power', icon: '⚡', name: 'Petir', desc: '<b>Petir</b> — sambar satu titik! Membunuh makhluk di dekatnya dan bisa memicu kebakaran.' },
    { id: 'fire', cat: 'power', icon: '🔥', name: 'Api', desc: '<b>Api</b> — bakar hutan &amp; padang. Api menjalar sendiri — hati-hati desamu ikut hangus.' },
    { id: 'meteor', cat: 'power', icon: '☄️', name: 'Meteor', desc: '<b>Meteor</b> — jatuhkan batu angkasa: kawah besar, semua di sekitarnya musnah.' },
    { id: 'bomb', cat: 'power', icon: '💣', name: 'Bom', desc: '<b>Bom</b> — ledakan raksasa yang meratakan tanah, gunung, dan peradaban.' },
    { id: 'bless', cat: 'power', icon: '✨', name: 'Berkah', desc: '<b>Berkah</b> — sembuhkan, kenyangkan, dan suburkan tanah di area yang dipilih.' },
    { id: 'plague', cat: 'power', icon: '☠️', name: 'Wabah', desc: '<b>Wabah</b> — sebarkan penyakit mematikan ke makhluk di area sasaran.' },
    { id: 'inspect', cat: 'power', icon: '🔍', name: 'Inspeksi', desc: '<b>Inspeksi</b> — klik titik mana pun untuk melihat jenis tanah, makhluk, dan desa di sana.' },
    { id: 'gempa', cat: 'power', icon: '🫨', name: 'Gempa', desc: '<b>Gempa</b> — guncang wilayah: rumah rubuh, makhluk terluka. (Fase 6)' },
    { id: 'tornado', cat: 'power', icon: '🌪️', name: 'Tornado', desc: '<b>Tornado</b> — lepaskan angin puting beliung yang bergerak merusak. (Fase 6)' },
    { id: 'banjir', cat: 'power', icon: '🌊', name: 'Banjir', desc: '<b>Banjir</b> — rendam dataran di area sasaran selama beberapa bulan. (Fase 6)' },
    { id: 'benih', cat: 'power', icon: '🌱', name: 'Benih', desc: '<b>Benih</b> — suburkan tanah: pasir jadi rumput, rumput jadi hutan, dan kehidupan kecil muncul. (Fase 6)' },
    { id: 'ilham', cat: 'power', icon: '💡', name: 'Ilham', desc: '<b>Ilham</b> — beri +100 poin riset ke budaya permukiman di area sasaran. (Fase 6)' },
    { id: 'wahyu', cat: 'power', icon: '📜', name: 'Wahyu', desc: '<b>Wahyu</b> — turunkan wahyu: picu lahirnya agama di permukiman terdekat. (Fase 6)' },
    { id: 'damaikan', cat: 'power', icon: '🕊️', name: 'Damaikan', desc: '<b>Damaikan</b> — akhiri perang kerajaan-kerajaan di area sasaran (gencatan senjata). (Fase 6)' },
    { id: 'adu', cat: 'power', icon: '😈', name: 'Adu Domba', desc: '<b>Adu Domba</b> — hasut dua kerajaan terdekat: opini mereka anjlok dan bisa pecah perang. (Fase 6)' },
    { id: 'era', cat: 'power', icon: '🕰️', name: 'Pilih Era', desc: '<b>Pilih Era</b> — klik untuk memajukan dunia ke era berikutnya sekarang juga. (Fase 6)' },
    { id: 'angkatRaja', cat: 'power', icon: '👑', name: 'Angkat Penguasa', desc: '<b>Angkat Penguasa</b> — klik makhluk cerdas berkerajaan: ia menjadi penguasa kerajaannya, menggantikan penguasa lama lewat jalur suksesi yang sama. (Fase 13)' },
    { id: 'anugerahi', cat: 'power', icon: '🎖️', name: 'Anugerahi Peran', desc: '<b>Anugerahi Peran</b> — klik makhluk cerdas untuk memberinya peran yang dipilih di panel 🎭 Ras &amp; Peran. Syarat &amp; kuota berlaku, kecuali saklar “Dewa langgar kuota” menyala. (Fase 13)' },
    { id: 'sucikan', cat: 'power', icon: '😇', name: 'Sucikan', desc: '<b>Sucikan</b> — klik makhluk beragama untuk memaksa pengesahan Santo bagi agamanya (pengikut harus cukup &amp; belum ada santo hidup, kecuali “Dewa langgar kuota” menyala). (Fase 13)' },
    { id: 'kontrakMaut', cat: 'power', icon: '🗡️', name: 'Kontrak Maut', desc: '<b>Kontrak Maut</b> — klik pertama memilih kerajaan SASARAN, klik kedua memilih kerajaan PEMESAN: kontrak pembunuhan dipesan lewat jalur intrik biasa (perlu pembunuh bayaran di kerajaan pemesan). (Fase 13)' },
    { id: 'cabutPeran', cat: 'power', icon: '🚫', name: 'Cabut Peran', desc: '<b>Cabut Peran</b> — klik pemegang peran untuk mencabut perannya. Bila sasarannya penguasa, takhtanya kosong dan suksesi berjalan seperti biasa. (Fase 13)' }
];
let currentTool = 'manusia';
let brushR = 1;
/* FASE 13: state alat dewa Ras & Role. godRolePick dipilih lewat
   <select> di panel 🎭 Ras & Peran (ui/panels.ts); contractPickKid =
   id kerajaan sasaran Kontrak Maut (klik pertama), -1 = belum dipilih.
   Keduanya murni state UI — tidak disimpan & tidak menyentuh RNG. */
let godRolePick = 'prajurit';
let contractPickKid = -1;
const toolById = {};
TOOLS.forEach(function (t) { toolById[t.id] = t; });
const toolDesc = document.getElementById('toolDesc');
const badge = document.getElementById('stageBadge');
const dockToolName = document.getElementById('dockToolName');
function selectTool(id) {
    currentTool = id;
    document.querySelectorAll('.tool, .dock-tool').forEach(function (b) { b.classList.toggle('active', b.dataset.tool === id); });
    var t = toolById[id];
    toolDesc.innerHTML = t.desc;
    badge.innerHTML = 'Alat aktif: <b>' + t.icon + ' ' + t.name + '</b> — klik / seret di dunia.';
    if (isNewRace(id) && !WORLD_LAWS.newRaces)
        badge.innerHTML = 'Alat aktif: <b>' + t.icon + ' ' + t.name + '</b> — dinonaktifkan oleh Hukum Dunia “Ras baru aktif”.';
    if (dockToolName)
        dockToolName.textContent = t.icon + ' ' + t.name;
    // FASE 13: catatan saklar untuk alat dewa Ras & Role
    if ((id === 'anugerahi' || id === 'cabutPeran' || id === 'angkatRaja') && !WORLD_LAWS.roles)
        badge.innerHTML = 'Alat aktif: <b>' + t.icon + ' ' + t.name + '</b> — sistem peran sedang dimatikan oleh Hukum Dunia.';
    if (id === 'sucikan' && !WORLD_LAWS.sainthood)
        badge.innerHTML = 'Alat aktif: <b>' + t.icon + ' ' + t.name + '</b> — dinonaktifkan oleh Hukum Dunia Santo & Relik.';
    if (id === 'kontrakMaut' && !WORLD_LAWS.intrigue)
        badge.innerHTML = 'Alat aktif: <b>' + t.icon + ' ' + t.name + '</b> — dinonaktifkan oleh Hukum Dunia Intrik.';
}
function buildToolButtons() {
    var hosts = { terrain: document.getElementById('toolsTerrain'), life: document.getElementById('toolsLife'), power: document.getElementById('toolsPower') };
    var dockHost = document.getElementById('dockTools');
    TOOLS.forEach(function (t) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'tool';
        b.dataset.tool = t.id;
        b.innerHTML = '<span class="ic">' + t.icon + '</span><span>' + t.name + '</span>';
        b.addEventListener('click', function () { selectTool(t.id); });
        hosts[t.cat].appendChild(b);
        // tombol kembar di toolbar bawah (muncul saat peta di-zoom)
        if (dockHost) {
            var d = document.createElement('button');
            d.type = 'button';
            d.className = 'dock-tool';
            d.dataset.tool = t.id;
            d.dataset.cat = t.cat;
            d.title = t.name;
            d.innerHTML = '<span class="ic">' + t.icon + '</span><span>' + t.name + '</span>';
            d.addEventListener('click', function () { selectTool(t.id); });
            dockHost.appendChild(d);
        }
    });
}
function forBrush(cx, cy, fn) {
    for (var y = cy - brushR; y <= cy + brushR; y++) {
        for (var x = cx - brushR; x <= cx + brushR; x++) {
            if (!inB(x, y))
                continue;
            if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= brushR * brushR + brushR)
                fn(x, y);
        }
    }
}
function killRadius(cx, cy, r, dmg) {
    // FASE 0: lewat spatial hash — hanya entity di sekitar titik ledakan/sambar.
    forEachNear(cx, cy, r, function (e) { e.hp -= dmg; });
}
function explode(cx, cy, r, label) {
    forBrush(cx, cy, function () { });
    for (var y = cy - r; y <= cy + r; y++)
        for (var x = cx - r; x <= cx + r; x++) {
            if (!inB(x, y))
                continue;
            if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) {
                var t = tileAt(x, y);
                if (!isWaterT(t)) {
                    tiles[idx(x, y)] = SAND;
                }
                fireT[idx(x, y)] = 0;
                refreshTile(x, y);
            }
        }
    // remove houses caught in blast
    villages.forEach(function (v) {
        v.houses = v.houses.filter(function (h) { return dist2(h.x, h.y, cx, cy) > r * r; });
    });
    killRadius(cx, cy, r + 0.5, 999);
    effects.push({ kind: 'boom', x: cx, y: cy, r: r, t: 0, max: 0.55 });
    for (var i = 0; i < 26; i++)
        particles.push({ x: cx + rand(-1, 1), y: cy + rand(-1, 1), vx: rand(-7, 7), vy: rand(-9, -2), t: 0, max: rand(0.4, 0.9), color: i % 3 ? '#ff9a3c' : '#5a4632', size: rand(1.5, 3.4) });
    shakeT = 1;
    if (label === 'Meteor')
        triggerReligion(cx, cy, 'Dewa Langit');
    beep(label === 'Meteor' ? 90 : 70, 0.25, 'sawtooth');
    addLog(label === 'Meteor' ? '☄️ <b>Meteor</b> menghantam dunia dan meninggalkan kawah!' : '💣 <b>Bom</b> meledak dan meratakan segalanya di sekitarnya!');
}
function strikeLightning(cx, cy) {
    var topY = Math.min(0, camCY - canvas.height / 2 / camZoom - 12); // petir turun dari atas layar walau lagi zoom
    var pts = [];
    var px = cx * CELL + 4, py = topY;
    pts.push([px + rand(-6, 6), topY]);
    var steps = 6;
    for (var i = 1; i <= steps; i++) {
        pts.push([cx * CELL + 4 + rand(-7, 7) * (1 - i / steps * 0.5), topY + (cy * CELL - topY) / steps * i]);
    }
    pts.push([cx * CELL + 4, cy * CELL + 4]);
    effects.push({ kind: 'bolt', pts: pts, t: 0, max: 0.28 });
    killRadius(cx, cy, 1.6, 999);
    triggerReligion(cx, cy, 'Dewa Langit'); // sambaran bisa melahirkan agama Dewa Langit
    var t = tileAt(cx, cy);
    if (flammable(t)) {
        setFire(cx, cy, rand(1.4, 2.4));
        refreshTile(cx, cy);
    }
    if (t === FOREST) {
        tiles[idx(cx, cy)] = GRASS;
        refreshTile(cx, cy);
    }
    spawnParticles(cx, cy, 8, '#ffe98a');
    beep(1400, 0.08, 'square');
}
let discreteCd = 0;
/* FASE 13: makhluk cerdas terdekat dari titik klik untuk alat dewa
   Ras & Role — lewat spatial hash, tanpa undian RNG. */
function nearestIntelligent(cx, cy) {
    var best = null, bd = Infinity;
    forEachNear(cx, cy, brushR + 3, function (e) {
        if (e.dead || !SPECIES[e.sp].build)
            return;
        var d = dist2(e.x, e.y, cx, cy);
        if (d < bd) {
            bd = d;
            best = e;
        }
    });
    return best;
}
function applyTool(cx, cy, isDrag) {
    var now = performance.now();
    switch (currentTool) {
        case 'land':
            forBrush(cx, cy, function (x, y) { if (isWaterT(tileAt(x, y)) || tileAt(x, y) === SAND) {
                tiles[idx(x, y)] = GRASS;
                refreshTile(x, y);
            } });
            break;
        case 'ocean':
            forBrush(cx, cy, function (x, y) { tiles[idx(x, y)] = WATER; fireT[idx(x, y)] = 0; refreshTile(x, y); });
            killRadius(cx, cy, brushR, 2);
            break;
        case 'sand':
            forBrush(cx, cy, function (x, y) { if (!isWaterT(tileAt(x, y))) {
                tiles[idx(x, y)] = SAND;
                refreshTile(x, y);
            } });
            break;
        case 'forest':
            forBrush(cx, cy, function (x, y) { var t = tileAt(x, y); if (t === GRASS || t === SAND) {
                tiles[idx(x, y)] = FOREST;
                refreshTile(x, y);
            } });
            break;
        case 'mountain':
            forBrush(cx, cy, function (x, y) { if (isLandT(tileAt(x, y))) {
                tiles[idx(x, y)] = MOUNT;
                refreshTile(x, y);
            } });
            break;
        case 'snow':
            forBrush(cx, cy, function (x, y) { if (isLandT(tileAt(x, y))) {
                tiles[idx(x, y)] = SNOW;
                refreshTile(x, y);
            } });
            break;
        case 'manusia':
        case 'elf':
        case 'orc':
        case 'dwarf':
        case 'domba':
        case 'serigala':
        case 'halfling':
        case 'goblin':
        case 'elfkelam':
        case 'lupin':
        case 'drakon':
            // FASE 9: saklar Hukum Dunia "Ras baru aktif" MATI → alat spawn
            // ras baru dinonaktifkan (ras baru yang sudah hidup tetap hidup).
            if (isNewRace(currentTool) && !WORLD_LAWS.newRaces)
                return;
            if (isDrag && now - discreteCd < 260)
                return;
            discreteCd = now;
            if (isLandT(tileAt(cx, cy))) {
                var n = 3 + brushR * 2;
                for (var i = 0; i < n; i++) {
                    var sx = clamp(cx + irand(-brushR, brushR), 1, TW - 2), sy = clamp(cy + irand(-brushR, brushR), 1, TH - 2);
                    if (isLandT(tileAt(sx, sy)))
                        spawnCritter(currentTool, sx, sy);
                }
            }
            break;
        case 'rain':
            forBrush(cx, cy, function (x, y) {
                fireT[idx(x, y)] = 0;
                var t = tileAt(x, y);
                if (t === SAND && rngChance(0.4)) {
                    tiles[idx(x, y)] = GRASS;
                }
                else if (t === GRASS && rngChance(0.10)) {
                    tiles[idx(x, y)] = FOREST;
                }
                refreshTile(x, y);
            });
            if (rngChance(0.25))
                spawnParticles(cx, cy, 2, '#7ec3f2');
            if (rngChance(0.2))
                triggerReligion(cx, cy, 'Dewa Panen');
            break;
        case 'fire':
            forBrush(cx, cy, function (x, y) { if (flammable(tileAt(x, y))) {
                setFire(x, y, rand(1.4, 2.6));
                refreshTile(x, y);
            } });
            if (rngChance(0.15))
                triggerReligion(cx, cy, 'Dewa Api');
            break;
        case 'bless':
            forBrush(cx, cy, function (x, y) {
                fireT[idx(x, y)] = 0;
                var t2 = tileAt(x, y);
                if (t2 === SAND) {
                    tiles[idx(x, y)] = GRASS;
                }
                else if (t2 === GRASS && rngChance(0.25)) {
                    tiles[idx(x, y)] = FOREST;
                }
                refreshTile(x, y);
            });
            entities.forEach(function (e) { if (dist2(e.x, e.y, cx, cy) <= (brushR + 2) * (brushR + 2)) {
                e.hp = e.maxHp;
                e.hunger = 100;
                e.poison = 0;
                cure(e);
            } });
            spawnParticles(cx, cy, 10, '#ffe98a');
            triggerReligion(cx, cy, 'Dewa Kasih'); // berkah bisa melahirkan agama (Bagian 13)
            break;
        case 'plague':
            if (isDrag && now - discreteCd < 300)
                return;
            discreteCd = now;
            var hit = 0;
            // Fase 5: Wabah sekarang penyakit sungguhan (inkubasi → sakit → sembuh/mati)
            forEachNear(cx, cy, brushR + 2.5, function (e) { infect(e, 2); hit++; });
            spawnParticles(cx, cy, 12, '#8cdc50');
            if (hit)
                addLog('☠️ <b>Wabah</b> menyebar dan menginfeksi ' + hit + ' makhluk!', 'penyakit');
            triggerReligion(cx, cy, 'Dewa Kematian');
            break;
        case 'lightning':
            if (isDrag && now - discreteCd < 200)
                return;
            discreteCd = now;
            strikeLightning(cx, cy);
            break;
        case 'meteor':
            if (isDrag && now - discreteCd < 350)
                return;
            discreteCd = now;
            explode(cx, cy, 4, 'Meteor');
            break;
        case 'bomb':
            if (isDrag && now - discreteCd < 450)
                return;
            discreteCd = now;
            explode(cx, cy, 7, 'Bom');
            break;
        case 'inspect':
            inspect(cx, cy);
            break;
        // ----- Alat dewa Fase 6 (Bagian 19) — memakai fungsi efek yang sama dengan bencana -----
        case 'gempa':
            if (isDrag && now - discreteCd < 400)
                return;
            discreteCd = now;
            quakeEffect(cx, cy, 6 + brushR * 2);
            addLog('🫨 Dewa mengguncang bumi — <b>gempa</b> buatan melanda!', 'bencana');
            break;
        case 'tornado':
            if (isDrag && now - discreteCd < 400)
                return;
            discreteCd = now;
            tornadoSpawn(cx, cy);
            break;
        case 'banjir':
            floodArea(cx, cy, 4 + brushR * 2, 3);
            addLog('🌊 Dewa mendatangkan <b>banjir</b> ke wilayah itu.', 'bencana');
            break;
        case 'benih':
            forBrush(cx, cy, function (x, y) {
                var t3 = tileAt(x, y);
                if (t3 === SAND) {
                    tiles[idx(x, y)] = GRASS;
                    refreshTile(x, y);
                }
                else if (t3 === GRASS && rngChance(0.3)) {
                    tiles[idx(x, y)] = FOREST;
                    refreshTile(x, y);
                }
            });
            if (isLandT(tileAt(cx, cy)) && rngChance(0.5))
                spawnCluster('domba', cx, cy, 2);
            spawnParticles(cx, cy, 8, '#8cdc50');
            break;
        case 'ilham': {
            if (isDrag && now - discreteCd < 300)
                return;
            discreteCd = now;
            var touched = new Set();
            villages.forEach(function (v) { if (!v.ruin && dist2(v.x, v.y, cx, cy) <= (brushR + 8) * (brushR + 8))
                touched.add(v.cultureId); });
            touched.forEach(function (cid) { var c2 = cultureById(cid); if (c2)
                c2.researchPoints += 100; });
            spawnParticles(cx, cy, 10, '#ffe98a');
            if (touched.size)
                addLog('💡 <b>Ilham</b> turun — budaya di area itu melonjak risetnya.', 'budaya');
            break;
        }
        case 'wahyu': {
            if (isDrag && now - discreteCd < 300)
                return;
            discreteCd = now;
            var bestV = null, bdV = 1e9;
            villages.forEach(function (v) { if (!v.ruin && v.religionId < 0) {
                var d = dist2(v.x, v.y, cx, cy);
                if (d < bdV) {
                    bdV = d;
                    bestV = v;
                }
            } });
            if (bestV) {
                var domains = ['Dewa Kasih', 'Dewa Langit', 'Dewa Panen', 'Dewa Api', 'Dewa Laut'];
                foundReligion(bestV, domains[irand(0, domains.length - 1)]);
            }
            else
                addLog('📜 Tidak ada permukiman tanpa agama di dekat titik itu.', 'agama');
            break;
        }
        case 'damaikan': {
            if (isDrag && now - discreteCd < 300)
                return;
            discreteCd = now;
            var kids = new Set();
            forEachNear(cx, cy, brushR + 8, function (e) { if (e.village >= 0) {
                var vv = villageById(e.village);
                if (vv && vv.kingdomId >= 0)
                    kids.add(vv.kingdomId);
            } });
            var ended = 0;
            relations.forEach(function (r, key) {
                if (r.status !== 'perang')
                    return;
                var parts = key.split(':').map(function (s) { return parseInt(s, 10); });
                if (kids.has(parts[0]) || kids.has(parts[1])) {
                    var ka = kingdomById(parts[0]), kb = kingdomById(parts[1]);
                    if (ka && kb) {
                        endWar(r, ka, kb, false);
                        ended++;
                    }
                }
            });
            entities.forEach(function (e) { e.preyRef = null; });
            if (ended)
                addLog('🕊️ Dewa <b>mendamaikan</b> ' + ended + ' perang di area itu.', 'perang');
            break;
        }
        case 'adu': {
            if (isDrag && now - discreteCd < 300)
                return;
            discreteCd = now;
            var near = [];
            kingdoms.forEach(function (k) {
                var cap = villageById(k.capitalId);
                if (cap && dist2(cap.x, cap.y, cx, cy) <= 2500)
                    near.push(k);
            });
            if (near.length >= 2) {
                var r9 = getRelation(near[0].id, near[1].id);
                if (r9) {
                    r9.opinion = clamp(r9.opinion - 40, -100, 100);
                    addLog('😈 Dewa <b>mengadu domba</b> ' + near[0].name + ' dan ' + near[1].name + ' — hubungan mereka memburuk.', 'perang');
                }
            }
            else {
                forEachNear(cx, cy, brushR + 3, function (e) { if (rngChance(0.5)) {
                    var t9 = nearestPrey(e, 6);
                    if (t9)
                        e.preyRef = t9;
                } });
            }
            break;
        }
        case 'era':
            if (isDrag && now - discreteCd < 300)
                return;
            discreteCd = now;
            setEra(pickNextEra());
            refreshZoomUI();
            break;
        // ----- FASE 13: alat dewa Ras & Role — semua lewat jalur yang sudah
        // ada (roles.ts grantRole/stripRole, court.ts orderContract,
        // sainthood.ts pengesahan) dan menghormati saklar Hukum Dunia. -----
        case 'angkatRaja': {
            if (isDrag && now - discreteCd < 300)
                return;
            discreteCd = now;
            var ra = nearestIntelligent(cx, cy);
            if (!ra) {
                addLog('👑 <b>Angkat Penguasa</b>: tidak ada makhluk cerdas di titik itu.', 'peran');
                break;
            }
            var ka = roleKingdomOf(ra);
            if (!ka) {
                addLog('👑 <b>Angkat Penguasa</b>: <b>' + (ra.name || 'makhluk itu') + '</b> belum berkerajaan.', 'peran');
                break;
            }
            if (ka.rulerName === ra.name) {
                addLog('👑 <b>' + ra.name + '</b> sudah menjadi penguasa ' + ka.name + '.', 'peran');
                break;
            }
            var oldRuler = rulerEntityOf(ka);
            var oldName = ka.rulerName;
            ka.rulerName = ra.name || ka.rulerName;
            if (ra.clanId >= 0)
                ka.clanId = ra.clanId;
            tyrannyScore.delete(ka.id); // penguasa baru, skor tiran bersih
            if (WORLD_LAWS.roles) {
                if (oldRuler && oldRuler !== ra && isRulerRole(oldRuler.role))
                    stripRole(oldRuler);
                grantRole(ra, rulerRoleFor(ra.sp));
            }
            spawnParticles(cx, cy, 12, '#ffd94d');
            addLog('👑 Dewa <b>mengangkat ' + ka.rulerName + '</b> sebagai penguasa <b>' + ka.name + '</b>, menggantikan ' + oldName + '.', 'peran');
            break;
        }
        case 'anugerahi': {
            if (isDrag && now - discreteCd < 300)
                return;
            discreteCd = now;
            var an = nearestIntelligent(cx, cy);
            var adef = roleDefOf(godRolePick);
            if (!an || !adef) {
                addLog('🎖️ <b>Anugerahi Peran</b>: tidak ada makhluk cerdas di titik itu.', 'peran');
                break;
            }
            if (!WORLD_LAWS.roles) {
                addLog('🎖️ <b>Anugerahi Peran</b> ditolak — Hukum Dunia “Role aktif” sedang mati.', 'peran');
                break;
            }
            if (isRulerRole(godRolePick)) {
                addLog('🎖️ Peran penguasa diberikan lewat alat <b>👑 Angkat Penguasa</b>, bukan di sini.', 'peran');
                break;
            }
            if (ROLE_EVENT_ONLY.indexOf(godRolePick) >= 0) {
                addLog('🎖️ Peran <b>' + adef.nama + '</b> lahir dari peristiwa (atau alat 😇 Sucikan untuk Santo), tidak bisa dianugerahkan langsung.', 'peran');
                break;
            }
            if (an.role === godRolePick) {
                addLog('🎖️ <b>' + (an.name || 'Makhluk itu') + '</b> sudah memegang peran ' + adef.nama + '.', 'peran');
                break;
            }
            if (!WORLD_LAWS.godBreaksQuota) {
                if (!roleSyaratOk(an, adef)) {
                    addLog('🎖️ <b>' + (an.name || 'Makhluk itu') + '</b> belum memenuhi syarat peran ' + adef.nama + ' (ras/umur/teknologi/permukiman/agama). Nyalakan “Dewa langgar kuota” untuk memaksa.', 'peran');
                    break;
                }
                if (!roleQuotaOk(buildRoleAgg(), an, adef)) {
                    addLog('🎖️ Kuota peran <b>' + adef.nama + '</b> sudah penuh untuk cakupan makhluk itu. Nyalakan “Dewa langgar kuota” untuk memaksa.', 'peran');
                    break;
                }
            }
            grantRole(an, godRolePick);
            spawnParticles(cx, cy, 10, '#c9a7ff');
            addLog('🎖️ Dewa menganugerahkan peran <b>' + adef.nama + '</b> kepada <b>' + (an.name || 'warga') + '</b>' + (WORLD_LAWS.godBreaksQuota ? ' (kuota dilanggar atas izin Hukum Dunia)' : '') + '.', 'peran');
            break;
        }
        case 'sucikan': {
            if (isDrag && now - discreteCd < 300)
                return;
            discreteCd = now;
            var su = nearestIntelligent(cx, cy);
            if (!su) {
                addLog('😇 <b>Sucikan</b>: tidak ada makhluk cerdas di titik itu.', 'agama');
                break;
            }
            if (!WORLD_LAWS.sainthood || !WORLD_LAWS.roles) {
                addLog('😇 <b>Sucikan</b> ditolak — Hukum Dunia kesantoan/role sedang mati.', 'agama');
                break;
            }
            var suRel = religionOfEntity(su);
            if (suRel < 0) {
                addLog('😇 <b>' + (su.name || 'Makhluk itu') + '</b> tidak beragama — tidak bisa disucikan.', 'agama');
                break;
            }
            if (su.role === 'santo') {
                addLog('😇 <b>' + su.name + '</b> sudah menjadi Santo.', 'agama');
                break;
            }
            if (!WORLD_LAWS.godBreaksQuota) {
                if (livingSaintOf(suRel)) {
                    addLog('😇 Agama itu sudah memiliki santo yang masih hidup — kuota santo 1 per agama.', 'agama');
                    break;
                }
                if (religionFollowers(suRel) < WORLD_RULES.saintMinFollowers) {
                    addLog('😇 Pengikut agama itu baru ' + religionFollowers(suRel) + ' jiwa — pengesahan butuh minimal ' + WORLD_RULES.saintMinFollowers + '. Nyalakan “Dewa langgar kuota” untuk memaksa.', 'agama');
                    break;
                }
            }
            var suRelObj = religionById(suRel);
            grantRole(su, 'santo');
            saintLastMiracle.set(su.name, Math.floor(yearFloat));
            addDeed(su, '😇 Disucikan langsung oleh tangan Dewa');
            saintMetrics.canonized++;
            spawnParticles(cx, cy, 14, '#fff0a0');
            addLog('😇 Dewa <b>mensucikan ' + (su.name || 'hamba-Nya') + '</b> — ia kini Santo bagi ' + (suRelObj ? suRelObj.name : 'umatnya') + '!', 'agama');
            break;
        }
        case 'kontrakMaut': {
            if (isDrag && now - discreteCd < 300)
                return;
            discreteCd = now;
            var km = nearestIntelligent(cx, cy);
            if (!km) {
                addLog('🗡️ <b>Kontrak Maut</b>: tidak ada makhluk cerdas di titik itu.', 'intrik');
                break;
            }
            var kk2 = roleKingdomOf(km);
            if (!kk2) {
                addLog('🗡️ <b>Kontrak Maut</b>: makhluk itu belum berkerajaan.', 'intrik');
                break;
            }
            if (contractPickKid < 0 || contractPickKid === kk2.id) {
                contractPickKid = kk2.id;
                badge.innerHTML = '🗡️ Sasaran kontrak: <b>' + kk2.name + '</b> — sekarang klik makhluk dari kerajaan PEMESAN.';
                addLog('🗡️ Sasaran kontrak dipilih: <b>' + kk2.name + '</b>. Klik makhluk kerajaan lain sebagai pemesan.', 'intrik');
                break;
            }
            var targetK = kingdomById(contractPickKid);
            contractPickKid = -1;
            if (!targetK) {
                addLog('🗡️ Kerajaan sasaran kontrak sudah runtuh — kontrak dibatalkan.', 'intrik');
                break;
            }
            if (orderContract(kk2, targetK, false)) {
                addLog('🗡️ Dewa memicu <b>kontrak maut</b>: ' + kk2.name + ' mengincar tokoh penting ' + targetK.name + '. Pembunuh bayarannya sedang dalam perjalanan…', 'intrik');
            }
            else {
                addLog('🗡️ <b>Kontrak Maut</b> gagal dipesan — periksa: Hukum Dunia intrik/role menyala, ' + kk2.name + ' punya pembunuh bayaran, belum ada kontrak aktif, dan jeda antar-kontrak sudah lewat.', 'intrik');
            }
            break;
        }
        case 'cabutPeran': {
            if (isDrag && now - discreteCd < 300)
                return;
            discreteCd = now;
            var cp = nearestIntelligent(cx, cy);
            if (!cp) {
                addLog('🚫 <b>Cabut Peran</b>: tidak ada makhluk cerdas di titik itu.', 'peran');
                break;
            }
            if (!cp.role) {
                addLog('🚫 <b>' + (cp.name || 'Makhluk itu') + '</b> tidak memegang peran apa pun.', 'peran');
                break;
            }
            var cpDef = roleDefOf(cp.role);
            var cpName = roleDisplayName(cp);
            var cpK = roleKingdomOf(cp);
            if (cpK && cpK.rulerName === cp.name && (isRulerRole(cp.role) || cp.role === 'tiran')) {
                // takhta dikosongkan: suksesi kingdoms.ts & krisis takhta court.ts
                // berjalan lewat jalur biasa tahun berikutnya.
                cpK.rulerName = 'Takhta Kosong';
                tyrannyScore.delete(cpK.id);
                addLog('🚫 Dewa <b>menurunkan ' + (cp.name || 'penguasa') + '</b> dari takhta ' + cpK.name + ' — takhta kosong, suksesi akan berjalan.', 'peran');
            }
            else {
                addLog('🚫 Dewa mencabut peran <b>' + (cpDef ? cpDef.nama : cp.role) + '</b> dari <b>' + (cp.name || 'warga') + '</b>.', 'peran');
            }
            addDeed(cp, '🚫 Perannya (' + cpName + ') dicabut oleh Dewa');
            stripRole(cp);
            spawnParticles(cx, cy, 8, '#aab2bd');
            break;
        }
    }
}
