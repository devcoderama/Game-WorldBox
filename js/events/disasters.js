"use strict";
// ============================================================
//  WorldBox Mini — modul: src/events/disasters.ts  (FASE 6)
//  Bencana alam (Bagian 17): dicek 1×/tahun setelah tahun 20,
//  maksimal 1 bencana besar aktif, jeda 10 tahun setelahnya.
//  Efek memakai fungsi yang SAMA dengan alat dewa (explode,
//  strikeLightning, igniteArea, floodArea, quakeEffect).
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const activeEvents = [];
let bigCooldownUntil = 0; // tahun
let droughtUntil = 0; // tahun
let stormMonthsLeft = 0; // badai salju aktif
function droughtActive() { return Math.floor(yearFloat) < droughtUntil; }
function disasterSpeedMult() { return stormMonthsLeft > 0 ? 0.6 : 1; }
function igniteArea(x, y) {
    if (inB(x, y) && flammable(tileAt(x, y))) {
        setFire(x, y, rand(WORLD_RULES.fireDurationMin, WORLD_RULES.fireDurationMax));
        refreshTile(x, y);
    }
}
function floodArea(cx, cy, radius, months) {
    for (var y = cy - radius; y <= cy + radius; y++)
        for (var x = cx - radius; x <= cx + radius; x++) {
            if (!inB(x, y))
                continue;
            var t = tileAt(x, y);
            if (isLandT(t) && t !== MOUNT && t !== SNOW && dist2(x, y, cx, cy) <= radius * radius) {
                floodLayer[idx(x, y)] = months;
                refreshTile(x, y);
            }
        }
}
function quakeEffect(cx, cy, radius) {
    effects.push({ kind: 'boom', x: cx, y: cy, r: radius, t: 0, max: 0.5 });
    shakeT = 1;
    villages.forEach(function (v) {
        if (v.ruin)
            return;
        if (dist2(v.x, v.y, cx, cy) <= radius * radius) {
            var before = v.houses.length;
            v.houses = v.houses.filter(function () { return !rngChance(0.4); });
            if (v.houses.length < before)
                addLog('🏚️ Gempa merobohkan ' + (before - v.houses.length) + ' rumah di <b>' + v.name + '</b>.', 'bencana');
        }
    });
    forEachNear(cx, cy, radius, function (e) { e.hp -= rand(5, 15); });
    beep(60, 0.3, 'sawtooth');
}
function tornadoSpawn(x, y) {
    activeEvents.push({ kind: 'tornado', x: x, y: y, radius: 3, monthsLeft: irand(2, 4), scheduled: false });
    addLog('🌪️ <b>Tornado</b> terbentuk dan bergerak merusak!', 'bencana');
}
function tornadoStep(ev) {
    ev.x = clamp(ev.x + rand(-4, 4), 1, TW - 2);
    ev.y = clamp(ev.y + rand(-3, 3), 1, TH - 2);
    forEachNear(ev.x, ev.y, 3, function (e) { e.hp -= rand(4, 10); e.tx = e.x + rand(-6, 6); e.ty = e.y + rand(-6, 6); });
    villages.forEach(function (v) {
        if (!v.ruin && dist2(v.x, v.y, ev.x, ev.y) < 36 && v.houses.length && rngChance(0.4)) {
            v.houses.splice(irand(0, v.houses.length - 1), 1);
        }
    });
}
const DISASTERS = [
    { kind: 'kebakaran', name: 'Kebakaran liar', prob: 0.08, big: false, seasons: ['panas'] },
    { kind: 'badai-petir', name: 'Badai petir', prob: 0.20, big: false, seasons: ['semi', 'gugur'] },
    { kind: 'badai-salju', name: 'Badai salju', prob: 0.10, big: false, seasons: ['dingin'] },
    { kind: 'belalang', name: 'Hama belalang', prob: 0.03, big: false, seasons: ['panas', 'gugur'] },
    { kind: 'kekeringan', name: 'Kekeringan', prob: 0.04, big: true, seasons: ['panas'] },
    { kind: 'banjir', name: 'Banjir', prob: 0.04, big: true, seasons: ['semi'] },
    { kind: 'tornado', name: 'Tornado', prob: 0.03, big: false, seasons: ['semi', 'panas'] },
    { kind: 'gempa', name: 'Gempa', prob: 0.02, big: true, seasons: ['semi', 'panas', 'gugur', 'dingin'] },
    { kind: 'letusan', name: 'Gunung meletus', prob: 0.01, big: true, seasons: ['semi', 'panas', 'gugur', 'dingin'] },
    { kind: 'meteor', name: 'Meteor jatuh', prob: 0.005, big: true, seasons: ['semi', 'panas', 'gugur', 'dingin'] },
    { kind: 'hujan-asam', name: 'Hujan asam', prob: 0.005, big: false, seasons: ['semi', 'panas', 'gugur', 'dingin'] },
    { kind: 'monster', name: 'Serbuan monster', prob: 0.02, big: true, seasons: ['semi', 'panas', 'gugur', 'dingin'] }
];
function monthsUntilSeason(s) {
    var cur = monthIndex() % 12;
    var start = s === 'semi' ? 0 : s === 'panas' ? 3 : s === 'gugur' ? 6 : 9;
    var d = start - cur;
    return d <= 0 ? d + 12 : d;
}
function randomLandPoint(want) {
    for (var i = 0; i < 60; i++) {
        var x = irand(2, TW - 3), y = irand(2, TH - 3);
        var t = tileAt(x, y);
        if (want ? t === want : isLandT(t))
            return { x: x, y: y };
    }
    return { x: TW >> 1, y: TH >> 1 };
}
function scheduleDisaster(def) {
    var p = randomLandPoint(def.kind === 'kebakaran' ? FOREST : def.kind === 'letusan' || def.kind === 'gempa' ? MOUNT : undefined);
    var wait = Math.max(1, monthsUntilSeason(def.seasons[irand(0, def.seasons.length - 1)]));
    activeEvents.push({ kind: def.kind, x: p.x, y: p.y, radius: 10, monthsLeft: wait, scheduled: true });
    if (def.kind === 'gempa' || def.kind === 'letusan' || def.kind === 'banjir') {
        addLog('⚠️ Pertanda alam: <b>' + def.name + '</b> mungkin segera terjadi — warga bersiap mengungsi.', 'bencana');
    }
}
function executeDisaster(ev) {
    var yr = Math.floor(yearFloat);
    switch (ev.kind) {
        case 'kebakaran':
            for (var i = 0; i < 3; i++) {
                var f = randomLandPoint(FOREST);
                igniteArea(f.x, f.y);
            }
            addLog('🔥 <b>Kebakaran liar</b> menyala di hutan!', 'bencana');
            break;
        case 'badai-petir': {
            var n = irand(5, 12);
            for (var s = 0; s < n; s++) {
                var lp = randomLandPoint();
                strikeLightning(lp.x, lp.y);
            }
            addLog('⛈️ <b>Badai petir</b> — ' + n + ' sambaran menghantam dunia.', 'bencana');
            break;
        }
        case 'badai-salju':
            stormMonthsLeft = 4;
            addLog('🌨️ <b>Badai salju</b> melumpuhkan gerak dan mematikan ladang.', 'bencana');
            farmLayer.fill(0);
            break;
        case 'belalang':
            for (var y = ev.y - 12; y <= ev.y + 12; y++)
                for (var x = ev.x - 12; x <= ev.x + 12; x++) {
                    if (inB(x, y) && dist2(x, y, ev.x, ev.y) <= 144 && farmLayer[idx(x, y)] > 0) {
                        farmLayer[idx(x, y)] = 0;
                        refreshTile(x, y);
                    }
                }
            addLog('🦗 <b>Hama belalang</b> menghancurkan ladang di satu wilayah!', 'bencana');
            break;
        case 'kekeringan':
            droughtUntil = yr + irand(1, 2);
            addLog('☀️ <b>Kekeringan</b> melanda — panen anjlok dan api mudah menjalar.', 'bencana');
            break;
        case 'banjir':
            floodArea(ev.x, ev.y, 10, 3);
            addLog('🌊 <b>Banjir</b> merendam dataran rendah!', 'bencana');
            break;
        case 'tornado':
            tornadoSpawn(ev.x, ev.y);
            break;
        case 'gempa': {
            quakeEffect(ev.x, ev.y, 14);
            addLog('🫨 <b>Gempa besar</b> mengguncang wilayah pegunungan!', 'bencana');
            // tsunami susulan bila dekat pesisir
            var coastal = false;
            for (var a = 0; a < 20 && !coastal; a++) {
                var cp = { x: clamp(ev.x + irand(-10, 10), 0, TW - 1), y: clamp(ev.y + irand(-10, 10), 0, TH - 1) };
                if (isWaterT(tileAt(cp.x, cp.y)))
                    coastal = true;
            }
            if (coastal && rngChance(0.3)) {
                floodArea(ev.x, ev.y, 8, 2);
                forEachNear(ev.x, ev.y, 8, function (e) { e.hp -= rand(10, 25); });
                addLog('🌊 <b>Tsunami</b> menyapu pantai setelah gempa!', 'bencana');
            }
            break;
        }
        case 'letusan': {
            explode(ev.x, ev.y, 6, 'Letusan');
            for (var ay = ev.y - 10; ay <= ev.y + 10; ay++)
                for (var ax = ev.x - 10; ax <= ev.x + 10; ax++) {
                    if (inB(ax, ay) && dist2(ax, ay, ev.x, ev.y) <= 100)
                        ashLayer[idx(ax, ay)] = 2;
                }
            addLog('🌋 <b>Gunung meletus!</b> Abu menutupi wilayah sekitar — panen terganggu 2 tahun.', 'bencana');
            break;
        }
        case 'meteor': {
            var mp2 = randomLandPoint();
            explode(mp2.x, mp2.y, 4, 'Meteor');
            break;
        }
        case 'hujan-asam': {
            if (eraNow !== 'abu' && eraNow !== 'kekacauan')
                break;
            for (var hy2 = ev.y - 8; hy2 <= ev.y + 8; hy2++)
                for (var hx2 = ev.x - 8; hx2 <= ev.x + 8; hx2++) {
                    if (!inB(hx2, hy2))
                        continue;
                    if (farmLayer[idx(hx2, hy2)] > 0)
                        farmLayer[idx(hx2, hy2)] = 0;
                    if (tiles[idx(hx2, hy2)] === FOREST && rngChance(0.3)) {
                        tiles[idx(hx2, hy2)] = GRASS;
                        refreshTile(hx2, hy2);
                    }
                }
            addLog('🌧️ <b>Hujan asam</b> merusak hutan dan ladang.', 'bencana');
            break;
        }
        case 'monster': {
            if (eraNow !== 'kekacauan')
                break;
            if (!anyLifeEverLived())
                break; // dunia yang belum pernah disentuh dewa tetap kosong
            var edge = randomLandPoint();
            var n2 = irand(6, 12);
            spawnCluster('serigala', edge.x, edge.y, n2);
            addLog('👹 <b>Serbuan monster!</b> ' + n2 + ' makhluk buas muncul dari tepi peta.', 'bencana');
            break;
        }
    }
    // pemicu agama oleh bencana besar
    if (ev.kind === 'letusan' || ev.kind === 'meteor' || ev.kind === 'gempa')
        triggerReligion(ev.x, ev.y, 'Dewa Langit');
    // FASE 12: bencana besar juga pemicu Nabi (sainthood.ts menilai peluangnya)
    if (ev.kind === 'letusan' || ev.kind === 'meteor' || ev.kind === 'gempa' || ev.kind === 'banjir' || ev.kind === 'kekeringan')
        noteCrisisEvent(ev.x, ev.y);
}
function tickDisastersYearly() {
    if (!WORLD_LAWS.disasters || Math.floor(yearFloat) < 20)
        return;
    var intensity = WORLD_LAWS.disasterIntensity;
    if (intensity <= 0)
        return;
    var bigActive = activeEvents.some(function (e) { return e.scheduled; }) || Math.floor(yearFloat) < bigCooldownUntil;
    for (var i = 0; i < DISASTERS.length; i++) {
        var def = DISASTERS[i];
        if (def.big && bigActive)
            continue;
        if (def.kind === 'hujan-asam' && eraNow !== 'abu' && eraNow !== 'kekacauan')
            continue;
        if (def.kind === 'monster' && eraNow !== 'kekacauan')
            continue;
        if (rngChance(def.prob * intensity)) {
            scheduleDisaster(def);
            if (def.big) {
                bigActive = true;
                bigCooldownUntil = Math.floor(yearFloat) + 10;
            }
        }
    }
}
function tickDisastersMonthly() {
    if (stormMonthsLeft > 0)
        stormMonthsLeft--;
    // banjir surut
    var anyFlood = false;
    for (var i = 0; i < floodLayer.length; i++)
        if (floodLayer[i] > 0) {
            floodLayer[i]--;
            anyFlood = true;
        }
    if (anyFlood)
        redrawTiles();
    for (var ei = activeEvents.length - 1; ei >= 0; ei--) {
        var ev = activeEvents[ei];
        if (ev.kind === 'tornado' && !ev.scheduled) {
            tornadoStep(ev);
            ev.monthsLeft--;
            if (ev.monthsLeft <= 0)
                activeEvents.splice(ei, 1);
            continue;
        }
        if (ev.scheduled) {
            ev.monthsLeft--;
            if (ev.monthsLeft <= 0) {
                executeDisaster(ev);
                activeEvents.splice(ei, 1);
            }
        }
    }
}
