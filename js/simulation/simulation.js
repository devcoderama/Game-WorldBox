"use strict";
// ============================================================
//  WorldBox Mini — modul: js/simulation/simulation.js  (HASIL COMPILE — jangan edit langsung)
//  Loop simulasi: AI makhluk (makan, berburu, kawin), api menjalar, regrowth alam.
//  Edit file TypeScript-nya di src/simulation/simulation.ts lalu compile ulang:
//  tsc -p tsconfig.json   (dari folder root project ini)
//  Classic script: semua modul berbagi scope global, dimuat berurutan.
// ============================================================
// ============================================================
//  WorldBox Mini — modul: src/simulation/simulation.ts
//  Loop simulasi: AI makhluk (makan, berburu, kawin), api menjalar, regrowth alam.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
function nearestPrey(e, range) {
    var cfg = SPECIES[e.sp], best = null, bd = range * range;
    for (var i = 0; i < entities.length; i++) {
        var o = entities[i];
        if (o === e || o.dead)
            continue;
        var isPrey = (o.sp === 'domba') || cfg.hostile.indexOf(o.sp) >= 0 || (cfg.diet === 'meat' && o.sp !== 'serigala' && o.sp !== e.sp);
        if (e.sp === 'serigala' && o.sp === 'serigala')
            isPrey = false;
        if (!isPrey)
            continue;
        var d = dist2(e.x, e.y, o.x, o.y);
        if (d < bd) {
            bd = d;
            best = o;
        }
    }
    return best;
}
function foodTileNear(e, range) {
    var cfg = SPECIES[e.sp];
    for (var i = 0; i < 10; i++) {
        var x = clamp(Math.round(e.x + rand(-range, range)), 0, TW - 1);
        var y = clamp(Math.round(e.y + rand(-range, range)), 0, TH - 1);
        var t = tileAt(x, y);
        if (t === GRASS || t === FOREST)
            return { x: x, y: y };
        if (cfg.pref.indexOf(t) >= 0 && isLandT(t) && e.sp === 'dwarf')
            return { x: x, y: y };
    }
    return null;
}
function stepEntity(e, dt) {
    var cfg = SPECIES[e.sp];
    var dtYear = dt / YEAR_SEC;
    e.age += dtYear;
    e.hunger -= dtYear * 9;
    e.atkCd -= dt;
    e.reproCd -= dt;
    e.think -= dt;
    if (e.poison > 0) {
        e.poison -= dt;
        e.hp -= dt * 2.2;
    }
    if (e.age >= e.maxAge) {
        e.dead = true;
        return;
    }
    if (e.hunger <= 0) {
        e.hunger = 0;
        e.hp -= dt * 1.6;
    }
    if (e.hp <= 0) {
        e.dead = true;
        return;
    }
    var myTile = tileAt(Math.round(e.x), Math.round(e.y));
    if (isWaterT(myTile)) {
        e.hp -= dt * 4;
    } // tenggelam
    // eating on the spot
    if (cfg.diet === 'plant' && (myTile === GRASS || myTile === FOREST) && e.hunger < 92) {
        e.hunger = Math.min(100, e.hunger + dt * 16);
        if (e.hp < e.maxHp)
            e.hp = Math.min(e.maxHp, e.hp + dt * 1.2);
    }
    if (e.sp === 'dwarf' && myTile === MOUNT && e.hunger < 92) {
        e.hunger = Math.min(100, e.hunger + dt * 10); // menambang jamur batu, katanya
    }
    // think
    if (e.think <= 0) {
        e.think = rand(0.25, 0.55);
        var prey = null;
        if (cfg.diet === 'meat' || cfg.hostile.length)
            prey = nearestPrey(e, e.hunger < 55 || cfg.hostile.length ? 9 : 5);
        if (prey) {
            e.tx = prey.x;
            e.ty = prey.y;
            e.preyRef = prey;
        }
        else if (e.hunger < 55) {
            var f = foodTileNear(e, 9);
            if (f) {
                e.tx = f.x;
                e.ty = f.y;
            }
        }
        else if (e.village >= 0) {
            var v = villageById(e.village);
            if (v && Math.random() < 0.6) {
                e.tx = v.x + rand(-5, 5);
                e.ty = v.y + rand(-5, 5);
            }
            else {
                e.tx = e.x + rand(-7, 7);
                e.ty = e.y + rand(-7, 7);
            }
        }
        else {
            e.tx = e.x + rand(-8, 8);
            e.ty = e.y + rand(-8, 8);
        }
        e.tx = clamp(e.tx, 1, TW - 2);
        e.ty = clamp(e.ty, 1, TH - 2);
    }
    // combat / hunting contact
    var target = e.preyRef;
    if (target && !target.dead && dist2(e.x, e.y, target.x, target.y) < 1.7) {
        if (e.atkCd <= 0) {
            e.atkCd = rand(0.5, 0.9);
            var dmg = rand(4, 9) * (e.sp === 'orc' ? 1.35 : 1);
            target.hp -= dmg;
            spawnParticles(target.x, target.y, 3, '#e0483e');
            if (target.hp <= 0 && !target.dead) {
                target.dead = true;
                if (cfg.diet === 'meat') {
                    e.hunger = Math.min(100, e.hunger + 45);
                    e.hp = Math.min(e.maxHp, e.hp + 4);
                }
            }
        }
    }
    else if (target && (target.dead || dist2(e.x, e.y, target.x, target.y) > 130)) {
        e.preyRef = null;
    }
    // movement
    var dx = e.tx - e.x, dy = e.ty - e.y;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len > 0.25) {
        var sp = cfg.speed * (e.age < 3 ? 0.55 : 1) * (e.hunger <= 0 ? 0.6 : 1);
        var nx = e.x + dx / len * sp * dt, ny = e.y + dy / len * sp * dt;
        var nt = tileAt(Math.round(nx), Math.round(ny));
        if (isWaterT(nt) && !isWaterT(myTile)) {
            // avoid water: slide sideways
            if (!isWaterT(tileAt(Math.round(nx), Math.round(e.y))))
                e.x = nx;
            else if (!isWaterT(tileAt(Math.round(e.x), Math.round(ny))))
                e.y = ny;
            else
                e.think = 0;
        }
        else {
            e.x = nx;
            e.y = ny;
        }
    }
    e.wob += dt * 7;
    // reproduction
    if (e.reproCd <= 0 && e.age > 4 && e.age < e.maxAge * 0.72 && e.hunger > 58 && entities.length < POP_CAP) {
        for (var i = 0; i < entities.length; i++) {
            var o = entities[i];
            if (o !== e && o.sp === e.sp && !o.dead && o.age > 4 && dist2(o.x, o.y, e.x, e.y) < 9) {
                e.reproCd = rand(5, 10);
                o.reproCd = rand(5, 10);
                if (Math.random() < 0.6) {
                    var baby = spawnCritter(e.sp, e.x, e.y, 0);
                    if (baby) {
                        baby.village = e.village;
                        baby.hunger = 80;
                    }
                }
                break;
            }
        }
        if (e.reproCd <= 0)
            e.reproCd = 2;
    }
}
let fireTimer = 0, villageTimer = 0, statTimer = 0;
function stepWorld(dt) {
    yearFloat += dt / YEAR_SEC;
    for (var i = 0; i < entities.length; i++)
        if (!entities[i].dead)
            stepEntity(entities[i], dt);
    // deaths cleanup (keep a few corpses out — instant cleanup, tile may sprout grass)
    for (var j = entities.length - 1; j >= 0; j--) {
        if (entities[j].dead) {
            var d = entities[j];
            if (Math.random() < 0.10)
                addLog('💀 Seekor ' + SPECIES[d.sp].name.toLowerCase() + ' mati ' + (d.age >= d.maxAge ? 'karena usia tua' : 'di alam liar') + '.');
            entities.splice(j, 1);
        }
    }
    villageTimer -= dt;
    if (villageTimer <= 0) {
        villageTimer = 1;
        updateVillages(1);
    }
    // fire spread
    fireTimer -= dt;
    if (fireTimer <= 0) {
        fireTimer = 0.35;
        var changed = [];
        for (var y = 0; y < TH; y++)
            for (var x = 0; x < TW; x++) {
                var id = idx(x, y);
                if (fireT[id] > 0) {
                    fireT[id] -= 0.35;
                    // hurt critters standing here
                    for (var k = 0; k < entities.length; k++) {
                        var en = entities[k];
                        if (Math.round(en.x) === x && Math.round(en.y) === y)
                            en.hp -= 2.4;
                    }
                    // spread
                    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
                    for (var q = 0; q < 4; q++) {
                        var nx2 = x + dirs[q][0], ny2 = y + dirs[q][1];
                        if (inB(nx2, ny2) && flammable(tileAt(nx2, ny2)) && fireT[idx(nx2, ny2)] <= 0 && Math.random() < 0.30) {
                            fireT[idx(nx2, ny2)] = rand(1.2, 2.4);
                            changed.push([nx2, ny2]);
                        }
                    }
                    if (fireT[id] <= 0) {
                        var t = tiles[id];
                        tiles[id] = (t === FOREST ? GRASS : SAND);
                        changed.push([x, y]);
                    }
                    else
                        changed.push([x, y]);
                }
            }
        changed.forEach(function (p) { refreshTile(p[0], p[1]); });
    }
    // nature regrowth: sand near grass slowly greens, saplings grow
    for (var g = 0; g < 14; g++) {
        var gx = irand(0, TW - 1), gy = irand(0, TH - 1), gt = tileAt(gx, gy);
        if (gt === SAND && Math.random() < 0.3) {
            if (tileAt(gx + 1, gy) === GRASS || tileAt(gx - 1, gy) === GRASS || tileAt(gx, gy + 1) === GRASS || tileAt(gx, gy - 1) === GRASS) {
                tiles[idx(gx, gy)] = GRASS;
                refreshTile(gx, gy);
            }
        }
        else if (gt === GRASS && Math.random() < 0.05) {
            tiles[idx(gx, gy)] = FOREST;
            refreshTile(gx, gy);
        }
    }
    // effects & particles
    for (var ei = effects.length - 1; ei >= 0; ei--) {
        effects[ei].t += dt;
        if (effects[ei].t >= effects[ei].max)
            effects.splice(ei, 1);
    }
    for (var pi = particles.length - 1; pi >= 0; pi--) {
        var p2 = particles[pi];
        p2.t += dt;
        p2.x += p2.vx * dt;
        p2.y += p2.vy * dt;
        p2.vy += dt * 6;
        if (p2.t >= p2.max)
            particles.splice(pi, 1);
    }
    // pop history once per year
    var yr = Math.floor(yearFloat);
    if (popHistory.length === 0 || popHistory[popHistory.length - 1].year !== yr) {
        popHistory.push({ year: yr, pop: entities.length });
        if (popHistory.length > 60)
            popHistory.shift();
    }
}
function spawnParticles(x, y, n, color) {
    for (var i = 0; i < n; i++) {
        particles.push({ x: x, y: y, vx: rand(-3, 3), vy: rand(-5, -1), t: 0, max: rand(0.3, 0.7), color: color, size: rand(1, 2.4) });
    }
}
