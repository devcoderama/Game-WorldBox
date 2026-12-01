"use strict";
// ============================================================
//  WorldBox Mini — modul: js/entities/villages.js  (HASIL COMPILE — jangan edit langsung)
//  Sistem desa: pendirian, ekspansi rumah, bergabungnya pengembara, keruntuhan.
//  Edit file TypeScript-nya di src/entities/villages.ts lalu compile ulang:
//  tsc -p tsconfig.json   (dari folder root project ini)
//  Classic script: semua modul berbagi scope global, dimuat berurutan.
// ============================================================
// ============================================================
//  WorldBox Mini — modul: src/entities/villages.ts
//  Sistem desa: pendirian, ekspansi rumah, bergabungnya pengembara, keruntuhan.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
function foundVillage(anchor) {
    var cfg = SPECIES[anchor.sp];
    var name = NAME_A[irand(0, NAME_A.length - 1)] + NAME_B[irand(0, NAME_B.length - 1)];
    var v = {
        id: villages.length ? Math.max.apply(null, villages.map(function (q) { return q.id; })) + 1 : 1,
        name: name, sp: anchor.sp, x: anchor.x, y: anchor.y,
        color: VILLAGE_COLORS[villageColorIdx++ % VILLAGE_COLORS.length],
        houses: [], expandCd: 2, foundedYear: Math.floor(yearFloat)
    };
    // initial houses on nearby land
    for (var i = 0; i < 3; i++) {
        var p = findLandNear(v.x, v.y, [GRASS, FOREST, SAND, SNOW]);
        if (p && !houseAt(p.x, p.y))
            v.houses.push(p);
    }
    villages.push(v);
    entities.forEach(function (e) {
        if (e.sp === v.sp && e.village < 0 && dist2(e.x, e.y, v.x, v.y) < 144)
            e.village = v.id;
    });
    addLog('🏘️ Desa <b>' + name + '</b> didirikan oleh para ' + cfg.name + ' (tahun ' + v.foundedYear + ').');
    return v;
}
function houseAt(x, y) {
    for (var i = 0; i < villages.length; i++) {
        var hs = villages[i].houses;
        for (var j = 0; j < hs.length; j++)
            if (hs[j].x === x && hs[j].y === y)
                return true;
    }
    return false;
}
function villageById(id) { for (var i = 0; i < villages.length; i++)
    if (villages[i].id === id)
        return villages[i]; return null; }
function villagePop(v) { var n = 0; for (var i = 0; i < entities.length; i++)
    if (entities[i].village === v.id)
        n++; return n; }
function updateVillages(dt) {
    // founding check
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead || !SPECIES[e.sp].build || e.village >= 0 || e.age < 4)
            continue;
        var near = 0;
        for (var j = 0; j < entities.length; j++) {
            var o = entities[j];
            if (o !== e && o.sp === e.sp && !o.dead && dist2(o.x, o.y, e.x, e.y) < 36)
                near++;
        }
        if (near >= 5) {
            foundVillage(e);
            break;
        }
    }
    // upkeep / expansion / collapse
    for (var vi = villages.length - 1; vi >= 0; vi--) {
        var v = villages[vi];
        var pop = villagePop(v);
        if (pop === 0) {
            addLog('🏚️ Desa <b>' + v.name + '</b> runtuh dan ditinggalkan penghuninya.');
            villages.splice(vi, 1);
            continue;
        }
        // wanderers join
        entities.forEach(function (e2) {
            if (e2.sp === v.sp && e2.village < 0 && dist2(e2.x, e2.y, v.x, v.y) < 120)
                e2.village = v.id;
        });
        v.expandCd -= dt;
        if (v.expandCd <= 0) {
            v.expandCd = rand(4, 8);
            if (pop > v.houses.length * 4 + 3 && v.houses.length < 26) {
                var p = findLandNear(v.x, v.y, [GRASS, FOREST, SAND, SNOW]);
                if (p && !houseAt(p.x, p.y) && dist2(p.x, p.y, v.x, v.y) < 110) {
                    v.houses.push(p);
                    if (v.houses.length === 8)
                        addLog('🏗️ Desa <b>' + v.name + '</b> berkembang jadi kota kecil para ' + SPECIES[v.sp].name + '.');
                }
            }
        }
    }
}
