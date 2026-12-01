"use strict";
// ============================================================
//  WorldBox Mini — modul: src/society/religion.ts  (FASE 4)
//  Agama fiktif hasil generator (Bagian 13): lahir dari peristiwa
//  pemicu (tindakan dewa!), ajaran, kesalehan, penyebaran, skisma.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const religions = [];
let nextReligionId = 1;
const ALL_TENETS = ['Damai', 'Perang Suci', 'Panen Suci', 'Penjaga Hutan', 'Penyembuh', 'Dagang Berkah', 'Ilmu'];
const DOMAIN_SYMBOL = {
    'Dewa Kasih': '🕊️', 'Dewa Langit': '⚡', 'Dewa Panen': '🌾',
    'Dewa Api': '🔥', 'Dewa Kematian': '💀', 'Dewa Laut': '🌊'
};
function religionById(id) {
    for (var i = 0; i < religions.length; i++)
        if (religions[i].id === id)
            return religions[i];
    return null;
}
function foundReligion(v, domain) {
    var lang = languageById(v.languageId) || protoLanguage(v.sp);
    var tenets = [];
    var pool = ALL_TENETS.slice();
    // ajaran pertama selaras domain
    var first = domain === 'Dewa Kasih' ? 'Damai' : domain === 'Dewa Panen' ? 'Panen Suci'
        : domain === 'Dewa Api' ? 'Perang Suci' : domain === 'Dewa Kematian' ? 'Penyembuh'
            : domain === 'Dewa Langit' ? 'Ilmu' : 'Dagang Berkah';
    tenets.push(first);
    pool.splice(pool.indexOf(first), 1);
    while (tenets.length < irand(2, 3) && pool.length) {
        var t = pool.splice(irand(0, pool.length - 1), 1)[0];
        if (!(t === 'Damai' && tenets.indexOf('Perang Suci') >= 0) && !(t === 'Perang Suci' && tenets.indexOf('Damai') >= 0))
            tenets.push(t);
    }
    var r = {
        id: nextReligionId++, name: 'Jalan ' + genDeityName(v.languageId, v.sp), parentId: -1,
        domain: domain, symbol: DOMAIN_SYMBOL[domain] || '✦', tenets: tenets,
        bornYear: Math.floor(yearFloat), extinct: false
    };
    religions.push(r);
    v.religionId = r.id;
    v.piety = clamp(v.piety + 25, 0, 100);
    addLog(r.symbol + ' Agama baru lahir di <b>' + v.name + '</b>: <b>' + r.name + '</b>, pemuja ' + domain + ' (ajaran: ' + tenets.join(', ') + ').', 'agama');
    return r;
}
/** Pemicu dari tindakan dewa / peristiwa di titik (x, y) — Bagian 13. */
function triggerReligion(x, y, domain) {
    if (!WORLD_LAWS.religion)
        return;
    var best = null, bd = 225;
    villages.forEach(function (v) {
        if (v.ruin)
            return;
        var d = dist2(v.x, v.y, x, y);
        if (d < bd) {
            bd = d;
            best = v;
        }
    });
    if (!best)
        return;
    var v2 = best;
    if (villagePop(v2) < 30 && v2.religionId >= 0)
        return;
    if (v2.religionId < 0 && villagePop(v2) >= 30 && rngChance(0.6))
        foundReligion(v2, domain);
    else if (v2.religionId >= 0 && rngChance(0.1))
        v2.piety = clamp(v2.piety + 8, 0, 100); // peristiwa memperkuat iman yang ada
}
function tickReligionYearly() {
    if (!WORLD_LAWS.religion)
        return;
    // nabi: 0,5%/tahun di permukiman ≥ 30 jiwa tanpa agama
    villages.forEach(function (v) {
        if (v.ruin || v.religionId >= 0)
            return;
        if (villagePop(v) >= 30 && rngChance(0.005)) {
            var domains = ['Dewa Kasih', 'Dewa Panen', 'Dewa Langit', 'Dewa Laut'];
            foundReligion(v, domains[irand(0, domains.length - 1)]);
        }
    });
    // kesalehan: naik oleh kuil & pendeta, turun oleh kekayaan
    villages.forEach(function (v) {
        if (v.ruin || v.religionId < 0)
            return;
        var delta = 0;
        if (v.flags.temple)
            delta += 3;
        var priests = 0;
        entities.forEach(function (e) { if (!e.dead && e.village === v.id && e.job === 'pendeta')
            priests++; });
        delta += Math.min(3, priests);
        if (v.wallet > 200)
            delta -= 2;
        if (eraNow === 'bulan')
            delta += 2;
        v.piety = clamp(v.piety + delta, 0, 100);
    });
    // penyebaran ke tetangga (Bagian 13)
    for (var i = 0; i < villages.length; i++) {
        var src = villages[i];
        if (src.ruin || src.religionId < 0)
            continue;
        for (var j = 0; j < villages.length; j++) {
            var dst = villages[j];
            if (dst === src || dst.ruin || dst.religionId === src.religionId)
                continue;
            if (dist2(src.x, src.y, dst.x, dst.y) > 900)
                continue;
            var p = 0.05 * (src.piety / 100) * (tradedThisYear.has(dst.id) ? 1.5 : 1) * Math.max(0.3, intelligibility(src.languageId, dst.languageId));
            if (dst.religionId < 0) {
                if (rngChance(p)) {
                    dst.religionId = src.religionId;
                    dst.piety = 30;
                }
            }
            else if (rngChance(p * 0.3)) {
                dst.religionId = src.religionId;
                dst.piety = 30;
            }
        }
    }
    // skisma: agama di ≥3 permukiman dengan bahasa berbeda → 1%/tahun
    religions.forEach(function (r) {
        var homes = [];
        villages.forEach(function (v) { if (!v.ruin && v.religionId === r.id)
            homes.push(v); });
        // status punah dievaluasi dua arah SEBELUM cabang punah di-skip:
        r.extinct = homes.length === 0;
        if (r.extinct)
            return;
        if (homes.length >= 3) {
            var langs = new Set();
            homes.forEach(function (v) { langs.add(v.languageId); });
            if (langs.size >= 2 && rngChance(0.01)) {
                var branch = homes[irand(0, homes.length - 1)];
                var child = {
                    id: nextReligionId++, name: r.name + ' Baru', parentId: r.id, domain: r.domain,
                    symbol: r.symbol, tenets: r.tenets.slice(), bornYear: Math.floor(yearFloat), extinct: false
                };
                religions.push(child);
                homes.forEach(function (v) { if (v.languageId === branch.languageId)
                    v.religionId = child.id; });
                addLog('⛪ Skisma! Agama <b>' + r.name + '</b> pecah — lahir <b>' + child.name + '</b>.', 'agama');
            }
        }
    });
    // agama negara mengikuti ibu kota
    kingdoms.forEach(function (k) {
        var cap = villageById(k.capitalId);
        if (cap && cap.religionId >= 0)
            k.religionId = cap.religionId;
    });
}
