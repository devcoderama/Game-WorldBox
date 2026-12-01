"use strict";
// ============================================================
//  WorldBox Mini — modul: js/tools/tools.js  (HASIL COMPILE — jangan edit langsung)
//  Definisi 20 alat dewa + logika kuas, ledakan, petir, dan penerapan alat ke dunia.
//  Edit file TypeScript-nya di src/tools/tools.ts lalu compile ulang:
//  tsc -p tsconfig.json   (dari folder root project ini)
//  Classic script: semua modul berbagi scope global, dimuat berurutan.
// ============================================================
// ============================================================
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
    { id: 'domba', cat: 'life', icon: '🐑', name: 'Domba', desc: '<b>Domba</b> — hewan jinak pemakan rumput. Makanan berjalan bagi orc &amp; serigala.' },
    { id: 'serigala', cat: 'life', icon: '🐺', name: 'Serigala', desc: '<b>Serigala</b> — predator cepat yang memangsa domba dan makhluk lemah.' },
    { id: 'rain', cat: 'power', icon: '🌧️', name: 'Hujan', desc: '<b>Hujan</b> — padamkan api, hijaukan pasir, dan tumbuhkan hutan baru.' },
    { id: 'lightning', cat: 'power', icon: '⚡', name: 'Petir', desc: '<b>Petir</b> — sambar satu titik! Membunuh makhluk di dekatnya dan bisa memicu kebakaran.' },
    { id: 'fire', cat: 'power', icon: '🔥', name: 'Api', desc: '<b>Api</b> — bakar hutan &amp; padang. Api menjalar sendiri — hati-hati desamu ikut hangus.' },
    { id: 'meteor', cat: 'power', icon: '☄️', name: 'Meteor', desc: '<b>Meteor</b> — jatuhkan batu angkasa: kawah besar, semua di sekitarnya musnah.' },
    { id: 'bomb', cat: 'power', icon: '💣', name: 'Bom', desc: '<b>Bom</b> — ledakan raksasa yang meratakan tanah, gunung, dan peradaban.' },
    { id: 'bless', cat: 'power', icon: '✨', name: 'Berkah', desc: '<b>Berkah</b> — sembuhkan, kenyangkan, dan suburkan tanah di area yang dipilih.' },
    { id: 'plague', cat: 'power', icon: '☠️', name: 'Wabah', desc: '<b>Wabah</b> — sebarkan penyakit mematikan ke makhluk di area sasaran.' },
    { id: 'inspect', cat: 'power', icon: '🔍', name: 'Inspeksi', desc: '<b>Inspeksi</b> — klik titik mana pun untuk melihat jenis tanah, makhluk, dan desa di sana.' }
];
let currentTool = 'manusia';
let brushR = 1;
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
    if (dockToolName)
        dockToolName.textContent = t.icon + ' ' + t.name;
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
    entities.forEach(function (e) {
        if (dist2(e.x, e.y, cx, cy) <= r * r)
            e.hp -= dmg;
    });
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
    var t = tileAt(cx, cy);
    if (flammable(t)) {
        fireT[idx(cx, cy)] = rand(1.4, 2.4);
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
                if (t === SAND && Math.random() < 0.4) {
                    tiles[idx(x, y)] = GRASS;
                }
                else if (t === GRASS && Math.random() < 0.10) {
                    tiles[idx(x, y)] = FOREST;
                }
                refreshTile(x, y);
            });
            if (Math.random() < 0.25)
                spawnParticles(cx, cy, 2, '#7ec3f2');
            break;
        case 'fire':
            forBrush(cx, cy, function (x, y) { if (flammable(tileAt(x, y))) {
                fireT[idx(x, y)] = rand(1.4, 2.6);
                refreshTile(x, y);
            } });
            break;
        case 'bless':
            forBrush(cx, cy, function (x, y) {
                fireT[idx(x, y)] = 0;
                var t2 = tileAt(x, y);
                if (t2 === SAND) {
                    tiles[idx(x, y)] = GRASS;
                }
                else if (t2 === GRASS && Math.random() < 0.25) {
                    tiles[idx(x, y)] = FOREST;
                }
                refreshTile(x, y);
            });
            entities.forEach(function (e) { if (dist2(e.x, e.y, cx, cy) <= (brushR + 2) * (brushR + 2)) {
                e.hp = e.maxHp;
                e.hunger = 100;
                e.poison = 0;
            } });
            spawnParticles(cx, cy, 10, '#ffe98a');
            break;
        case 'plague':
            if (isDrag && now - discreteCd < 300)
                return;
            discreteCd = now;
            var hit = 0;
            entities.forEach(function (e) { if (dist2(e.x, e.y, cx, cy) <= (brushR + 2.5) * (brushR + 2.5)) {
                e.poison = 9;
                hit++;
            } });
            spawnParticles(cx, cy, 12, '#8cdc50');
            if (hit)
                addLog('☠️ <b>Wabah</b> menyebar dan menginfeksi ' + hit + ' makhluk!');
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
    }
}
