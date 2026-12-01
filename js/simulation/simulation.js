"use strict";
// ============================================================
//  WorldBox Mini — modul: src/simulation/simulation.ts
//  Loop simulasi: AI makhluk (makan, berburu, kawin), api menjalar, regrowth alam.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
function nearestPrey(e, range) {
    // FASE 0: pencarian mangsa lewat spatial hash — hanya sel di sekitar, bukan O(n).
    // Predator mengutamakan mangsa lemah (domba) daripada melawan spesies yang membalas.
    var cfg = SPECIES[e.sp], best = null, bd = range * range;
    var weak = null, wd = range * range;
    forEachNear(e.x, e.y, range, function (o) {
        if (o === e)
            return;
        var isPrey = (o.sp === 'domba') || cfg.hostile.indexOf(o.sp) >= 0 || (cfg.diet === 'meat' && o.sp !== 'serigala' && o.sp !== e.sp);
        if (e.sp === 'serigala' && o.sp === 'serigala')
            isPrey = false;
        if (!isPrey)
            return;
        var d = dist2(e.x, e.y, o.x, o.y);
        if (o.sp === 'domba' && d < wd) {
            wd = d;
            weak = o;
        }
        if (d < bd) {
            bd = d;
            best = o;
        }
    });
    return (cfg.diet === 'meat' && weak) ? weak : best;
}
function foodTileNear(e, range) {
    var cfg = SPECIES[e.sp];
    for (var i = 0; i < 10; i++) {
        var x = clamp(Math.round(e.x + rand(-range, range)), 0, TW - 1);
        var y = clamp(Math.round(e.y + rand(-range, range)), 0, TH - 1);
        var t = tileAt(x, y);
        if (t === GRASS || t === FOREST)
            return { x: x, y: y };
        if (cfg.pref.indexOf(t) >= 0 && isLandT(t) && (e.sp === 'dwarf' || e.sp === 'drakon'))
            return { x: x, y: y }; // drakon (FASE 9) berburu makan di gunung seperti dwarf
    }
    return null;
}
function stepEntity(e, dt) {
    var cfg = SPECIES[e.sp];
    var dtYear = dt / YEAR_SEC;
    if (WORLD_LAWS.aging)
        e.age += dtYear;
    if (WORLD_LAWS.hunger)
        e.hunger -= dtYear * 9 * (hasTrait(e, 'rakus') ? 1.25 : 1) * (e.preg > 0 ? 1.3 : 1);
    e.atkCd -= dt;
    e.think -= dt;
    e.reproCd -= dtYear; // Fase 1: cooldown reproduksi dalam TAHUN (Bagian 5)
    if (e.immuneT > 0)
        e.immuneT -= dtYear;
    if (e.poison > 0) {
        e.poison -= dt;
        e.hp -= dt * 2.2;
    }
    if (WORLD_LAWS.aging && e.age >= e.maxAge) {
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
    if (isWaterT(myTile) && WORLD_LAWS.drowning) {
        e.hp -= dt * 4;
    } // tenggelam
    if (inB(Math.round(e.x), Math.round(e.y)) && floodLayer[idx(Math.round(e.x), Math.round(e.y))] > 0 && WORLD_LAWS.drowning) {
        e.hp -= dt * 3;
    } // tergenang banjir
    // eating on the spot — faktor kerumunan (grazeMult) dihitung di blok pikir
    if (cfg.diet === 'plant' && (myTile === GRASS || myTile === FOREST) && e.hunger < 92) {
        e.hunger = Math.min(100, e.hunger + dt * 16 * e.grazeMult);
        if (e.hp < e.maxHp)
            e.hp = Math.min(e.maxHp, e.hp + dt * 1.2);
    }
    if ((e.sp === 'dwarf' || e.sp === 'drakon') && myTile === MOUNT && e.hunger < 92) {
        e.hunger = Math.min(100, e.hunger + dt * 10); // menambang jamur batu, katanya (drakon: mengais di lereng vulkanik)
    }
    // think
    if (e.think <= 0) {
        e.think = rand(0.25, 0.55);
        // daya dukung padang: kerumunan sejenis di sel yang sama menipiskan rumput
        if (cfg.diet === 'plant' && !cfg.build) {
            if (spatialDirty)
                rebuildSpatial();
            var cellB = spatialGrid[clamp(Math.floor(e.y / SPATIAL_CELL), 0, SPATIAL_H - 1) * SPATIAL_W + clamp(Math.floor(e.x / SPATIAL_CELL), 0, SPATIAL_W - 1)];
            var crowd = 0;
            for (var cb = 0; cb < cellB.length; cb++)
                if (cellB[cb].sp === e.sp)
                    crowd++;
            e.grazeMult = crowd > 12 ? 0.45 : 1;
        }
        // warga permukiman makan dari lumbung saat lapar < 55 (Bagian 7)
        if (e.village >= 0 && e.hunger < 55) {
            var home = villageById(e.village);
            if (home && home.stock.food >= 1) {
                var need = Math.ceil((55 - e.hunger) / 20);
                var take = Math.min(need, Math.floor(home.stock.food));
                if (take > 0) {
                    home.stock.food -= take;
                    e.hunger = Math.min(100, e.hunger + take * 20);
                }
            }
        }
        var prey = null;
        // prioritas perilaku (Bagian 7): bahaya → melawan/lari → lapar → tugas → pulang → santai
        if (!WORLD_LAWS.peacefulWorld && e.job === 'prajurit' && ageStage(e) === 'dewasa')
            prey = warTarget(e, 10);
        if (!prey && !WORLD_LAWS.peacefulWorld && (cfg.diet === 'meat' || cfg.hostile.length))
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
            if (v && rngChance(0.6)) {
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
    if (WORLD_LAWS.peacefulWorld) {
        e.preyRef = null;
        target = null;
    }
    if (target && !target.dead && dist2(e.x, e.y, target.x, target.y) < 1.7) {
        // anak & penakut lari, tidak menyerang (Bagian 7)
        if (ageStage(e) === 'bayi' || ageStage(e) === 'anak' || hasTrait(e, 'penakut')) {
            e.tx = e.x + (e.x - target.x) * 3;
            e.ty = e.y + (e.y - target.y) * 3;
            e.tx = clamp(e.tx, 1, TW - 2);
            e.ty = clamp(e.ty, 1, TH - 2);
        }
        else if (e.atkCd <= 0) {
            e.atkCd = rand(0.5, 0.9);
            var dmg = rand(4, 9) * raceAttackMult(e.sp) * combatDamageMult(e, target); // FASE 9: pengali serang dari RACE_DEFS (orc tetap 1,35)
            target.hp -= dmg;
            spawnParticles(target.x, target.y, 3, '#e0483e');
            // Semua spesies cerdas membalas (Bagian 7); herbivora liar membalas sejak Fase 0.
            if (target.hp > 0 && !target.dead && target.atkCd <= 0
                && ageStage(target) === 'dewasa' && !hasTrait(target, 'penakut')
                && (SPECIES[target.sp].build || WORLD_LAWS.herbivoreRetaliation)) {
                target.atkCd = rand(0.6, 1.0);
                e.hp -= rand(WORLD_RULES.retaliateDamageMin, WORLD_RULES.retaliateDamageMax) * combatDamageMult(target, e);
                target.preyRef = e;
                spawnParticles(e.x, e.y, 2, '#e0483e');
                if (e.hp <= 0)
                    e.dead = true;
                // pertahanan kelompok: warga permukiman spesies cerdas di sekitar ikut
                // membalas — memangsa penghuni permukiman jadi berbahaya bagi predator.
                // (Hewan ternak tidak ikut berkelompok — serigala tetap bisa memangsa domba.)
                if (!e.dead && SPECIES[target.sp].build) {
                    var tgt = target;
                    var helpers = 0;
                    forEachNear(tgt.x, tgt.y, 4, function (h) {
                        if (helpers >= 3 || h === tgt || h === e || h.dead)
                            return;
                        if (ageStage(h) !== 'dewasa' || hasTrait(h, 'penakut'))
                            return;
                        if (h.sp === tgt.sp || (tgt.village >= 0 && h.village === tgt.village)) {
                            h.preyRef = e;
                            helpers++;
                        }
                    });
                }
            }
            if (target.hp <= 0 && !target.dead) {
                target.dead = true;
                // FASE 10: perbuatan nyata — pemegang role yang menumbangkan musuh dapat XP role
                // FASE 12: argumen korban untuk pencatatan heroDeeds (pahlawan)
                if (WORLD_LAWS.roles)
                    onRoleKillCredit(e, target);
                // catat korban perang untuk kelelahan & moral (Fase 5)
                if (e.village >= 0 && target.village >= 0) {
                    var ev2 = villageById(e.village), tv2 = villageById(target.village);
                    if (ev2 && tv2 && ev2.kingdomId >= 0 && tv2.kingdomId >= 0 && ev2.kingdomId !== tv2.kingdomId) {
                        var rel3 = getRelation(ev2.kingdomId, tv2.kingdomId);
                        if (rel3 && rel3.status === 'perang') {
                            if (ev2.kingdomId < tv2.kingdomId)
                                rel3.casualtiesB++;
                            else
                                rel3.casualtiesA++;
                            var loser = kingdomById(tv2.kingdomId);
                            if (loser)
                                loser.warExhaustion = clamp(loser.warExhaustion + 1, 0, 100);
                        }
                    }
                }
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
    // movement — Fase 1: kecepatan dari tabel medan/musim/usia/kondisi (speedFor, Bagian 6)
    var dx = e.tx - e.x, dy = e.ty - e.y;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len > 0.25) {
        var sp = speedFor(e);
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
    // reproduksi — FASE 2 (Bagian 7): betina dewasa hamil dari pasangan beda
    // kelamin dalam radius 3; subur sampai 60% umur maksimum; peluang
    // konsepsi 60%; kelahiran berhenti saat permukiman kelaparan.
    if (e.preg > 0) {
        e.preg -= dtYear;
        if (e.preg <= 0) {
            var litter = 1;
            if (e.sp === 'serigala')
                litter = irand(2, 4);
            else if (rngChance(cfg.twinChance))
                litter = 2;
            for (var li = 0; li < litter; li++) {
                var baby = spawnCritter(e.sp, e.x, e.y, 0);
                if (baby) {
                    baby.village = e.village;
                    baby.hunger = 80;
                    baby.traits = rollTraits([e]);
                    baby.clanId = e.clanId;
                    if (cfg.build) {
                        var bv = e.village >= 0 ? villageById(e.village) : null;
                        baby.name = genPersonName(e.sp, bv ? bv.languageId : -1);
                    }
                }
            }
            markVillagePopDirty();
        }
    }
    if (WORLD_LAWS.reproduction && e.sex === 0 && e.preg <= 0 && e.reproCd <= 0
        && e.age >= cfg.adultAge && e.age < e.maxAge * 0.6 && e.hunger > 58 && entities.length < POP_CAP) {
        var starving = false;
        if (e.village >= 0) {
            var hv = villageById(e.village);
            if (hv && hv.starveMonths >= 3)
                starving = true;
        }
        if (!starving) {
            var mate = null;
            forEachNear(e.x, e.y, 3, function (o) {
                if (o !== e && o.sp === e.sp && o.sex === 1 && o.age >= cfg.adultAge && o.reproCd <= 0) {
                    mate = o;
                    return true;
                }
            });
            if (mate !== null) {
                var partner = mate;
                e.reproCd = cfg.gapYears;
                partner.reproCd = cfg.gapYears * 0.5;
                var conception = 0.6 * eraBirthMult() * (hasTrait(e, 'subur') || hasTrait(partner, 'subur') ? 1.2 : 1);
                if (rngChance(conception))
                    e.preg = cfg.gestYears;
            }
            else if (e.reproCd <= 0)
                e.reproCd = 0.2;
        }
    }
}
let fireTimer = 0, villageTimer = 0, statTimer = 0;
let lastMonthIdx = -1, lastYearIdx = -1;
/** Dipanggil tiap pergantian bulan sim — sistem bulanan mendaftar di sini. */
function onMonthTick() {
    rollWeather();
    updateSeasonalSnow();
    tickFarmsMonthly();
    tickSettlementsMonthly();
    tickDiseaseMonthly();
    tickDiplomacyMonthly();
    tickDisastersMonthly();
    tickAbilitiesMonthly(); // FASE 11: kemampuan role aktif (mantra, sembuh, curi) — berbasis cooldown & stagger
    tickSaintMonthly(); // FASE 12: aura santo & pahlawan (pemegangnya langka — murah)
}
/** Dipanggil tiap pergantian tahun sim — sistem tahunan mendaftar di sini. */
function onYearTick() {
    tickNatureYearly();
    tickEconomyYearly();
    tickKingdomsYearly();
    tickRolesYearly(); // FASE 10: sesudah suksesi & ekonomi — penguasa baru langsung berperan, gaji dibayar dari kas terkini
    tickAbilitiesYearly(); // FASE 11: riset penyihir, persepuluhan, sebar agama pendeta, Menara Penyihir
    tickCourtYearly(); // FASE 12: istana, dekrit, tiran, kekosongan takhta, kontrak & mata-mata
    tickSaintYearly(); // FASE 12: pengesahan santo, relik & peziarah, nabi, pahlawan
    tickLanguagesYearly();
    tickReligionYearly();
    tickCultureYearly();
    tickDiplomacyYearly();
    tickDisastersYearly();
    tickEraYearly();
}
function stepWorld(dt) {
    yearFloat += dt / YEAR_SEC;
    refreshStepMults();
    markSpatialDirty(); // posisi berubah tiap step — grid dibangun ulang malas saat pertama dipakai
    for (var i = 0; i < entities.length; i++)
        if (!entities[i].dead)
            stepEntity(entities[i], dt);
    // deaths cleanup (keep a few corpses out — instant cleanup, tile may sprout grass)
    for (var j = entities.length - 1; j >= 0; j--) {
        if (entities[j].dead) {
            var d = entities[j];
            if (rngChance(0.10))
                addLog('💀 Seekor ' + SPECIES[d.sp].name.toLowerCase() + ' mati ' + (d.age >= d.maxAge ? 'karena usia tua' : 'di alam liar') + '.');
            if (d.stash > 0)
                returnStash(d); // FASE 11: rampasan bandit yang mati kembali ke kas penerbit (invarian uang)
            onSocietyEntityDeath(d); // FASE 12: relik santo & kandidat martir — HARUS sebelum role dicabut di bawah
            cleanupRoleOnDeath(d); // FASE 10: pemegang role yang mati dibersihkan (tanpa RNG)
            entities.splice(j, 1);
            markVillagePopDirty();
        }
    }
    villageTimer -= dt;
    if (villageTimer <= 0) {
        villageTimer = 1;
        updateVillages(1);
    }
    // Kalender (Fase 1): deteksi pergantian bulan & tahun untuk sistem berkala.
    var mi = monthIndex();
    if (mi !== lastMonthIdx) {
        lastMonthIdx = mi;
        onMonthTick();
    }
    var yi = Math.floor(yearFloat);
    if (yi !== lastYearIdx) {
        lastYearIdx = yi;
        onYearTick();
    }
    // fire spread — angka dari WORLD_RULES; kerusakan api via spatial hash (FASE 0);
    // iterasi hanya tile terbakar (burningTiles), bukan seluruh peta.
    fireTimer -= dt;
    if (fireTimer <= 0) {
        fireTimer = WORLD_RULES.fireSpreadSec;
        var changed = [];
        var burning = Array.from(burningTiles);
        for (var bi = 0; bi < burning.length; bi++) {
            var id = burning[bi];
            if (fireT[id] <= 0) {
                burningTiles.delete(id);
                continue;
            }
            var x = id % TW, y = Math.floor(id / TW);
            fireT[id] -= WORLD_RULES.fireSpreadSec * (weatherNow === 'cerah' ? 1 : 2.2); // hujan memadamkan lebih cepat
            // hurt critters standing here — hanya entity di sekitar tile ini
            forEachNear(x, y, 1.2, function (en) {
                if (Math.round(en.x) === x && Math.round(en.y) === y)
                    en.hp -= WORLD_RULES.fireDamage;
            });
            // spread
            var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            for (var q = 0; q < 4; q++) {
                var nx2 = x + dirs[q][0], ny2 = y + dirs[q][1];
                var seasonFire = currentSeason() === 'panas' ? 1.5 : currentSeason() === 'dingin' ? 0.4 : 0.7;
                var spreadP = WORLD_RULES.fireSpreadChance * seasonFire * weatherFireMult() * eraFireMult() * (droughtActive() ? 2 : 1);
                if (WORLD_LAWS.fireSpread && inB(nx2, ny2) && flammable(tileAt(nx2, ny2)) && fireT[idx(nx2, ny2)] <= 0 && rngChance(spreadP)) {
                    setFire(nx2, ny2, rand(WORLD_RULES.fireDurationMin, WORLD_RULES.fireDurationMax));
                    changed.push([nx2, ny2]);
                }
            }
            if (fireT[id] <= 0) {
                var t = tiles[id];
                tiles[id] = (t === FOREST ? GRASS : SAND);
                ashLayer[id] = 2; // bekas bakar jadi tanah abu subur 2 tahun (Bagian 8)
                burningTiles.delete(id);
                changed.push([x, y]);
            }
            else
                changed.push([x, y]);
        }
        changed.forEach(function (p) { refreshTile(p[0], p[1]); });
    }
    // Regrowth alam: sejak Fase 2 memakai evaluasi tahunan per tile di
    // world/nature.ts (tickNatureYearly) sesuai Bagian 8 — bebas FPS,
    // peluang per tahun, dan hutan dibatasi forestMaxRatio (masalah #1 & #2
    // tetap tertutup: tidak ada lagi laju per-frame seperti versi awal).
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
        // FASE 13: hitung juga populasi per ras cerdas (satu lintasan O(n)
        // setahun sekali, tanpa RNG) untuk garis statistik per ras di stats.ts.
        var perRace = {};
        for (var pe = 0; pe < entities.length; pe++) {
            var esp = entities[pe].sp;
            if (raceDefOf(esp))
                perRace[esp] = (perRace[esp] || 0) + 1;
        }
        popHistory.push({ year: yr, pop: entities.length, per: perRace });
        if (popHistory.length > 60)
            popHistory.shift();
    }
}
function spawnParticles(x, y, n, color) {
    for (var i = 0; i < n; i++) {
        particles.push({ x: x, y: y, vx: rand(-3, 3), vy: rand(-5, -1), t: 0, max: rand(0.3, 0.7), color: color, size: rand(1, 2.4) });
    }
}
