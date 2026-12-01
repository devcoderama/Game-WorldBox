"use strict";
// ============================================================
//  WorldBox Mini — modul: src/entities/abilities.ts
//  (FASE 8 fondasi data, FASE 11 isi + eksekutor)
//  ABILITY_DEFS: definisi SEMUA kemampuan role (cooldown,
//  jangkauan, biaya mana, damage/sembuh, syarat) — satu-satunya
//  sumber angka kemampuan. Eksekutornya di file ini juga:
//  - Pasif tempur (formasi, aura panglima, mengamuk berserker,
//    zirah ksatria) dibaca combatDamageMult di diplomacy.ts lewat
//    fungsi-fungsi bonus di bawah — BUKAN sistem perang kedua.
//  - Kemampuan aktif jalan di tickAbilitiesMonthly (dipanggil
//    onMonthTick): berbasis cooldown abilityCd, di-stagger
//    (tiap pemegang diperiksa 1× per abilityStaggerYears), semua
//    pencarian target lewat spatial hash (forEachNear), semua
//    undian sukses/gagal lewat RNG ber-seed.
//  - Saklar WORLD_LAWS.roleAbilities MATI → tick keluar di baris
//    pertama & bonus tempur kembali 1: role hanya label.
//  - Uang hanya PINDAH: persepuluhan dompet→kas, pencurian
//    dompet→dompet/simpanan asing, rampasan bandit→stash entity
//    (dihitung checkMoneyInvariant di economy.ts).
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const ABILITY_DEFS = {
    /* ----- Penguasa (dekrit & istana = Fase 12; di sini definisi saja) ----- */
    dekrit: { id: 'dekrit', nama: 'Dekrit', cooldownTahun: 3, jangkauan: 0, biayaMana: 0, keterangan: 'Peristiwa — raja mengeluarkan dekrit (Fase 12).' },
    nasihat: { id: 'nasihat', nama: 'Nasihat', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Pasif — penasihat menambah poin riset kerajaannya tiap tahun.' },
    auraPanglima: { id: 'auraPanglima', nama: 'Aura Panglima', cooldownTahun: 0, jangkauan: 9, biayaMana: 0, keterangan: 'Pasif — serang pasukan sekerajaan dalam radius naik; panglima gugur memicu krisis moral & desersi.' },
    auraKawanan: { id: 'auraKawanan', nama: 'Aura Kawanan', cooldownTahun: 0, jangkauan: 9, biayaMana: 0, keterangan: 'Pasif — aura panglima versi kawanan Lupin (aturan sama seperti Aura Panglima).' },
    /* ----- Militer (pasif tempur) ----- */
    formasi: { id: 'formasi', nama: 'Formasi', cooldownTahun: 0, jangkauan: 2.5, biayaMana: 0, keterangan: 'Pasif — tiap kawan militer bersebelahan mengurangi damage yang diterima.' },
    tembakJauh: { id: 'tembakJauh', nama: 'Tembak Jauh', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Pasif — pengali serang pemanah sudah termasuk di statMod role (Fase 10).' },
    zirahBerat: { id: 'zirahBerat', nama: 'Zirah Berat', cooldownTahun: 0, jangkauan: 3, biayaMana: 0, keterangan: 'Pasif — ksatria sulit dibunuh satu-lawan-satu: damage diterima berkurang bila musuh di dekat ≤ 1.' },
    mengamuk: { id: 'mengamuk', nama: 'Mengamuk', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Pasif — di bawah 40% HP: serang naik besar, pertahanan turun.' },
    jagaTokoh: { id: 'jagaTokoh', nama: 'Jaga Tokoh', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Pasif — pengawal di dekat sasaran menaikkan peluang pencuri & pembunuh tertangkap.' },
    lacak: { id: 'lacak', nama: 'Lacak', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Pasif — pemburu kawanan: pengali serang & kecepatan sudah termasuk di statMod role.' },
    /* ----- Gaib: mantra per aliran ----- */
    mantraApi: { id: 'mantraApi', nama: 'Bola Api', cooldownTahun: 0.5, jangkauan: 7, biayaMana: 8, damageMin: 10, damageMax: 16, keterangan: 'Bola api jarak jauh; menyulut tile sasaran bila Hukum “Mantra membakar” menyala.' },
    mantraPetir: { id: 'mantraPetir', nama: 'Sambaran Petir', cooldownTahun: 0.5, jangkauan: 6, biayaMana: 7, damageMin: 8, damageMax: 13, keterangan: 'Sambaran petir kecil ke satu musuh (efek petir alat dewa, skala kecil).' },
    mantraCahaya: { id: 'mantraCahaya', nama: 'Cahaya Penyembuh', cooldownTahun: 0.5, jangkauan: 4, biayaMana: 8, sembuh: 14, keterangan: 'Menyembuhkan sekutu di radius dan mengusir penyakit ringan (Demam).' },
    mantraAlam: { id: 'mantraAlam', nama: 'Tunas Alam', cooldownTahun: 0.75, jangkauan: 3, biayaMana: 6, keterangan: 'Mempercepat regrowth & pertumbuhan ladang di radius kecil.' },
    kutukan: { id: 'kutukan', nama: 'Kutukan', cooldownTahun: 0.75, jangkauan: 6, biayaMana: 7, keterangan: 'Menurunkan serang & ketahanan musuh sementara. Berisiko ketahuan Inkuisitor.' },
    drain: { id: 'drain', nama: 'Hisap Nyawa', cooldownTahun: 0.5, jangkauan: 5, biayaMana: 5, damageMin: 6, damageMax: 10, keterangan: 'Mencederai musuh dan memulihkan sebagian HP pelempar.' },
    mantraBesar: { id: 'mantraBesar', nama: 'Mantra Agung', cooldownTahun: 5, jangkauan: 9, biayaMana: 60, damageMin: 18, damageMax: 28, sembuh: 25, keterangan: 'Mantra area besar sesuai aliran Penyihir Agung — cooldown 5 tahun dunia.' },
    napasApi: { id: 'napasApi', nama: 'Napas Api', cooldownTahun: 0.75, jangkauan: 3, biayaMana: 14, damageMin: 8, damageMax: 13, keterangan: 'Semburan api area kecil khas Drakon; bisa menyulut tanah bila “Mantra membakar” menyala.' },
    ramuan: { id: 'ramuan', nama: 'Ramuan Obat', cooldownTahun: 0.5, jangkauan: 4, biayaMana: 6, sembuh: 10, keterangan: 'Alkemis meracik obat: memulihkan sekutu yang terluka.' },
    bomKecil: { id: 'bomKecil', nama: 'Bom Kecil', cooldownTahun: 0.75, jangkauan: 6, biayaMana: 8, damageMin: 7, damageMax: 12, keterangan: 'Ledakan ramuan alkemis ke satu musuh.' },
    bomBesar: { id: 'bomBesar', nama: 'Bom Besar', cooldownTahun: 1.5, jangkauan: 6, biayaMana: 16, damageMin: 12, damageMax: 20, keterangan: 'Ledakan area Peledak Goblin (tanpa mengubah medan).' },
    pacuAmarah: { id: 'pacuAmarah', nama: 'Pacu Amarah', cooldownTahun: 1, jangkauan: 4, biayaMana: 8, keterangan: 'Dukun memacu amarah sekutu di radius: serang naik sementara.' },
    /* ----- Religi ----- */
    sembuh: { id: 'sembuh', nama: 'Penyembuhan', cooldownTahun: 0.4, jangkauan: 4, biayaMana: 0, sembuh: 12, keterangan: 'Pendeta/Paladin merawat sekutu yang terluka atau sakit di radius.' },
    berkat: { id: 'berkat', nama: 'Berkat', cooldownTahun: 3, jangkauan: 4, biayaMana: 0, keterangan: 'Berkat sementara: tahan penyakit ringan & moral naik (diwakili ketahanan wabah). Cooldown 3 tahun sejak Fase 12 (Fase 11: 1 tahun → 1863×/60 thn; langkah pertama 2 tahun masih 1587×, jadi dinaikkan lagi ke 3).' },
    perisaiCahaya: { id: 'perisaiCahaya', nama: 'Perisai Cahaya', cooldownTahun: 1, jangkauan: 3, biayaMana: 8, keterangan: 'Paladin melindungi diri & sekutu dekat: damage diterima turun sementara.' },
    auraSuci: { id: 'auraSuci', nama: 'Aura Suci', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Peristiwa — aura santo (sistem kesantoan Fase 12).' },
    mukjizat: { id: 'mukjizat', nama: 'Mukjizat', cooldownTahun: 10, jangkauan: 0, biayaMana: 0, keterangan: 'Peristiwa — mukjizat santo (Fase 12).' },
    wahyu: { id: 'wahyu', nama: 'Wahyu', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Peristiwa — nabi memicu agama baru / skisma lewat religion.ts (Fase 12).' },
    buruBidah: { id: 'buruBidah', nama: 'Buru Bidah', cooldownTahun: 0.5, jangkauan: 12, biayaMana: 0, keterangan: 'Inkuisitor memburu Penyihir Hitam di wilayahnya; yang terbongkar kehilangan peran.' },
    /* ----- Bayangan ----- */
    siluman: { id: 'siluman', nama: 'Siluman', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Peristiwa — siluman pembunuh bayaran (kontrak Fase 12).' },
    kontrakMaut: { id: 'kontrakMaut', nama: 'Kontrak Maut', cooldownTahun: 3, jangkauan: 0, biayaMana: 0, keterangan: 'Peristiwa — kontrak pembunuhan antar kerajaan (Fase 12).' },
    mencuri: { id: 'mencuri', nama: 'Mencuri', cooldownTahun: 0.5, jangkauan: 45, biayaMana: 0, keterangan: 'Memindahkan koin/makanan dari desa atau kas lain. Tertangkap → denda pindah ke kas korban.' },
    intip: { id: 'intip', nama: 'Intip', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Peristiwa — mata-mata & insiden diplomatik (Fase 12).' },
    rampok: { id: 'rampok', nama: 'Rampok', cooldownTahun: 0.5, jangkauan: 22, biayaMana: 0, keterangan: 'Bandit merampok lumbung & dompet desa terdekat; rampasan dibawa sebagai stash sampai tertangkap/ditumpas.' },
    /* ----- Legenda & budaya ----- */
    auraPahlawan: { id: 'auraPahlawan', nama: 'Aura Pahlawan', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Peristiwa — aura moral pahlawan (Fase 12).' },
    teror: { id: 'teror', nama: 'Teror', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Peristiwa — teror tiran (Fase 12).' },
    laguMoral: { id: 'laguMoral', nama: 'Lagu Moral', cooldownTahun: 1, jangkauan: 0, biayaMana: 0, keterangan: 'Pujangga menaikkan loyalitas/moral desanya lewat lagu & cerita.' },
    tempa: { id: 'tempa', nama: 'Tempa', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Pasif — pandai besi menambah poin riset budayanya tiap tahun.' },
    tempaAgung: { id: 'tempaAgung', nama: 'Tempa Agung', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Pasif — seperti Tempa, lebih besar (lewat poin riset tahunan).' },
    galiDalam: { id: 'galiDalam', nama: 'Gali Dalam', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Pasif — penambang agung menambah poin riset budayanya tiap tahun.' },
    masakBesar: { id: 'masakBesar', nama: 'Masak Besar', cooldownTahun: 0, jangkauan: 0, biayaMana: 0, keterangan: 'Pasif — juru masak menambah poin riset & moral budayanya tiap tahun.' }
};
/** Definisi kemampuan dari id; null bila belum terdefinisi. */
function abilityDefOf(id) {
    return ABILITY_DEFS[id] || null;
}
const abilityMetrics = { mantra: 0, apiDariMantra: 0, sembuh: 0, berkat: 0, kutuk: 0, curi: 0, tertangkap: 0, buru: 0, panglimaGugur: 0, lagu: 0, persepuluhan: 0 };
/** Dipanggil resetWorldState (generator.ts) tiap dunia baru. */
function resetAbilityState() {
    abilityMetrics.mantra = 0;
    abilityMetrics.apiDariMantra = 0;
    abilityMetrics.sembuh = 0;
    abilityMetrics.berkat = 0;
    abilityMetrics.kutuk = 0;
    abilityMetrics.curi = 0;
    abilityMetrics.tertangkap = 0;
    abilityMetrics.buru = 0;
    abilityMetrics.panglimaGugur = 0;
    abilityMetrics.lagu = 0;
    abilityMetrics.persepuluhan = 0;
}
/* ---------- Aliran sihir (deterministik — TANPA undian RNG) ---------- */
const SCHOOL_NAME = { api: 'Api', petir: 'Petir', cahaya: 'Cahaya', alam: 'Alam', kegelapan: 'Kegelapan' };
/** Aliran dipilih dari role + ras + sifat saja (fungsi murni), supaya
   pemberian role & muat simpanan tidak pernah menggeser urutan RNG. */
function pickSchool(e) {
    switch (e.role) {
        case 'druid':
        case 'penjagaHutan': return 'alam';
        case 'penyihirHitam':
        case 'pemintalKutukan':
        case 'dukunGoblin':
        case 'dukunOrc': return 'kegelapan';
        case 'paladin': return 'cahaya';
        case 'pawangApi':
        case 'tetuaNaga': return 'api';
    }
    if (hasTrait(e, 'saleh'))
        return 'cahaya';
    switch (e.sp) {
        case 'elf': return 'alam';
        case 'elfkelam': return 'kegelapan';
        case 'dwarf': return 'petir';
        case 'orc': return 'petir';
        case 'halfling': return 'cahaya';
        case 'goblin': return 'api';
        case 'drakon': return 'api';
        default: return 'api';
    }
}
/* ---------- Efek visual mantra (hormati Kualitas) ---------- */
/** Partikel & efek garis mantra. Kualitas Rendah (qLevelNow 0) →
   tanpa partikel; Sedang → separuh. Memakai sistem efek yang sudah
   ada: effects (bolt/boom di renderer.ts), particles, dan pool fx
   api (firefx.ts, hanya bila modul render penuh termuat). */
function spellFx(kind, x, y) {
    if (kind === 'petir') {
        var pts = [];
        var topY = y * CELL - 70;
        pts.push([x * CELL + 4 + rand(-5, 5), topY]);
        for (var i = 1; i <= 4; i++)
            pts.push([x * CELL + 4 + rand(-6, 6) * (1 - i / 5), topY + (y * CELL + 4 - topY) * i / 5]);
        pts.push([x * CELL + 4, y * CELL + 4]);
        effects.push({ kind: 'bolt', pts: pts, t: 0, max: 0.22 });
    }
    else if (kind === 'api') {
        effects.push({ kind: 'boom', x: x, y: y, r: 1, t: 0, max: 0.3 });
    }
    var scale = qParticleScale();
    if (scale <= 0)
        return;
    var n = Math.max(1, Math.round(6 * scale));
    if (kind === 'api') {
        spawnParticles(x, y, n, '#ff9a3c');
        if (typeof spawnFx === 'function') {
            spawnFx(0, x, y);
            spawnFx(0, x, y);
        }
    }
    else if (kind === 'petir')
        spawnParticles(x, y, n, '#ffe98a');
    else if (kind === 'cahaya' || kind === 'sembuh')
        spawnParticles(x, y, n, '#ffe98a');
    else if (kind === 'alam')
        spawnParticles(x, y, n, '#8cdc50');
    else if (kind === 'kegelapan')
        spawnParticles(x, y, n, '#8a6bd8');
    else if (kind === 'berkat') {
        // riak aura: cincin partikel mengembang dari pelempar
        for (var ri = 0; ri < 8; ri++) {
            var ang = ri / 8 * Math.PI * 2;
            particles.push({ x: x, y: y, vx: Math.cos(ang) * 2.4, vy: Math.sin(ang) * 2.4, t: 0, max: 0.5, color: '#fff0a0', size: 1.6 });
        }
    }
}
/* ---------- Helper pihak & target (semua lewat spatial hash) ---------- */
function sameSide(a, b) {
    if (a === b)
        return true;
    if (a.village >= 0 && a.village === b.village)
        return true;
    var ka = roleKingdomIdOf(a), kb = roleKingdomIdOf(b);
    return ka >= 0 && ka === kb;
}
/** Musuh bagi pelempar mantra: kerajaan yang sedang berperang dengan
   kerajaannya, penyerangnya sendiri, atau spesies yang bermusuhan /
   mangsa alaminya. Tanpa undian RNG (deterministik murni). */
function isSpellEnemy(c, o) {
    if (o === c || o.dead)
        return false;
    var ck = roleKingdomIdOf(c), ok = roleKingdomIdOf(o);
    if (ck >= 0 && ok >= 0 && ck !== ok) {
        var r = getRelation(ck, ok);
        if (r && r.status === 'perang')
            return true;
    }
    if (o.preyRef === c)
        return true;
    var cfg = SPECIES[c.sp];
    if (cfg.hostile.indexOf(o.sp) >= 0)
        return true;
    if (cfg.diet === 'meat' && o.sp === 'domba')
        return true;
    return false;
}
function findSpellTarget(c, range) {
    var best = null, bd = range * range;
    forEachNear(c.x, c.y, range, function (o) {
        if (!isSpellEnemy(c, o))
            return;
        var d = dist2(c.x, c.y, o.x, o.y);
        if (d < bd) {
            bd = d;
            best = o;
        }
    });
    return best;
}
/** Sekutu terluka/sakit terparah (pecahan HP terkecil) dalam radius. */
function findWoundedAlly(c, range) {
    var best = null, worst = 0.85;
    forEachNear(c.x, c.y, range, function (o) {
        if (o.dead || !sameSide(c, o))
            return;
        var frac = o.hp / Math.max(1, o.maxHp);
        if (o.sickId > 0)
            frac -= 0.3; // yang sakit diprioritaskan
        if (frac < worst) {
            worst = frac;
            best = o;
        }
    });
    return best;
}
/** Beri efek sementara (serang/tahan) ke entity sampai tahun tertentu. */
function applyFx(e, atk, def, years) {
    e.fxAtk = atk;
    e.fxDef = def;
    e.fxUntil = yearFloat + years;
}
/** Cedera akibat mantra: kematian dicatat sebagai perbuatan pelempar. */
function spellDamage(caster, target, dmg) {
    target.hp -= dmg;
    if (target.hp <= 0 && !target.dead) {
        target.dead = true;
        if (WORLD_LAWS.roles)
            onRoleKillCredit(caster, target); // FASE 12: argumen korban untuk heroDeeds
    }
}
/** Sulut satu tile lewat sistem api yang SUDAH ada (setFire). Hanya
   dipanggil bila saklar spellBurn menyala; dihitung ke metrik uji. */
function spellIgnite(x, y) {
    var xi = Math.round(x), yi = Math.round(y);
    if (!inB(xi, yi))
        return;
    var id = idx(xi, yi);
    if (flammable(tiles[id]) && fireT[id] <= 0) {
        setFire(xi, yi, rand(WORLD_RULES.fireDurationMin, WORLD_RULES.fireDurationMax));
        refreshTile(xi, yi);
        abilityMetrics.apiDariMantra++;
    }
}
/* ---------- Gerbang pemakaian kemampuan ---------- */
function abilityReady(e, id) {
    return (e.abilityCd[id] || 0) <= 0;
}
/** Cek def + cooldown + mana; bila lolos: bakar mana & pasang cooldown. */
function spendAbility(e, id) {
    var def = abilityDefOf(id);
    if (!def)
        return null;
    if (!abilityReady(e, id))
        return null;
    if (e.mana < def.biayaMana)
        return null;
    e.mana -= def.biayaMana;
    if (def.cooldownTahun > 0)
        e.abilityCd[id] = def.cooldownTahun;
    return def;
}
/* ================================================================
   EKSEKUTOR PER KELOMPOK ROLE
   ================================================================ */
/* ----- Gaib: mantra sesuai aliran ----- */
function castSchoolSpell(e, school) {
    var tierScale = 1 + 0.15 * (Math.max(1, e.roleTier) - 1);
    if (school === 'api') {
        var t = findSpellTarget(e, abilityDefOf('mantraApi').jangkauan);
        if (!t)
            return false;
        var def = spendAbility(e, 'mantraApi');
        if (!def)
            return false;
        spellFx('api', t.x, t.y);
        spellDamage(e, t, rand(def.damageMin || 10, def.damageMax || 16) * tierScale);
        if (WORLD_LAWS.spellBurn)
            spellIgnite(t.x, t.y); // saklar 4: MATI = api tidak menyulut
        abilityMetrics.mantra++;
        return true;
    }
    if (school === 'petir') {
        var t2 = findSpellTarget(e, abilityDefOf('mantraPetir').jangkauan);
        if (!t2)
            return false;
        var def2 = spendAbility(e, 'mantraPetir');
        if (!def2)
            return false;
        spellFx('petir', t2.x, t2.y);
        spellDamage(e, t2, rand(def2.damageMin || 8, def2.damageMax || 13) * tierScale);
        abilityMetrics.mantra++;
        return true;
    }
    if (school === 'cahaya') {
        var w = findWoundedAlly(e, abilityDefOf('mantraCahaya').jangkauan);
        if (!w)
            return false;
        var def3 = spendAbility(e, 'mantraCahaya');
        if (!def3)
            return false;
        healTarget(e, w, (def3.sembuh || 14) * tierScale, true);
        spellFx('cahaya', w.x, w.y);
        abilityMetrics.mantra++;
        return true;
    }
    if (school === 'alam') {
        var def4 = spendAbility(e, 'mantraAlam');
        if (!def4)
            return false;
        var r = def4.jangkauan, grown = 0;
        for (var yy = Math.round(e.y) - r; yy <= Math.round(e.y) + r; yy++) {
            for (var xx = Math.round(e.x) - r; xx <= Math.round(e.x) + r; xx++) {
                if (!inB(xx, yy) || dist2(xx, yy, e.x, e.y) > r * r)
                    continue;
                var id = idx(xx, yy);
                if (farmLayer[id] >= 1 && farmLayer[id] < 5) {
                    farmLayer[id]++;
                    grown++;
                }
                else if (tiles[id] === GRASS && rngChance(0.25)) {
                    tiles[id] = FOREST;
                    refreshTile(xx, yy);
                    grown++;
                }
            }
        }
        spellFx('alam', e.x, e.y);
        abilityMetrics.mantra++;
        return grown >= 0;
    }
    // kegelapan: kutuk dulu, lalu drain
    var t5 = findSpellTarget(e, abilityDefOf('kutukan').jangkauan);
    if (!t5)
        return false;
    var def5 = spendAbility(e, 'kutukan');
    if (def5) {
        applyFx(t5, 0.75, 1.25, WORLD_RULES.kutukTahun);
        spellFx('kegelapan', t5.x, t5.y);
        abilityMetrics.mantra++;
        abilityMetrics.kutuk++;
        addDeed(e, '🌑 Mengutuk ' + (t5.name || SPECIES[t5.sp].name));
        if (rngChance(WORLD_RULES.penyihirKetahuanPeluang))
            darkMageSpotted(e);
        return true;
    }
    var def6 = spendAbility(e, 'drain');
    if (def6) {
        var dmg = rand(def6.damageMin || 6, def6.damageMax || 10) * tierScale;
        spellDamage(e, t5, dmg);
        e.hp = Math.min(e.maxHp, e.hp + dmg * 0.7);
        spellFx('kegelapan', t5.x, t5.y);
        abilityMetrics.mantra++;
        if (rngChance(WORLD_RULES.penyihirKetahuanPeluang))
            darkMageSpotted(e);
        return true;
    }
    return false;
}
/** Mantra Agung Penyihir Agung: satu mantra area per aliran, cd 5 thn. */
function castGrandSpell(e, school) {
    var def = abilityDefOf('mantraBesar');
    var target = null;
    if (school === 'cahaya' || school === 'alam') {
        if (!findWoundedAlly(e, def.jangkauan) && school === 'cahaya')
            return false;
    }
    else {
        target = findSpellTarget(e, def.jangkauan);
        if (!target)
            return false;
    }
    if (!spendAbility(e, 'mantraBesar'))
        return false;
    abilityMetrics.mantra++;
    addDeed(e, '🌟 Melempar Mantra Agung aliran ' + (SCHOOL_NAME[school] || school));
    addLog('🌟 <b>' + (e.name || 'Penyihir Agung') + '</b> melempar <b>Mantra Agung</b> aliran ' + (SCHOOL_NAME[school] || school) + '!', 'peran');
    if (school === 'api' && target) {
        var tx = target.x, ty = target.y;
        forEachNear(tx, ty, 3, function (o) { if (isSpellEnemy(e, o))
            spellDamage(e, o, rand(def.damageMin || 18, def.damageMax || 28)); });
        if (WORLD_LAWS.spellBurn) {
            for (var yy = Math.round(ty) - 2; yy <= Math.round(ty) + 2; yy++)
                for (var xx = Math.round(tx) - 2; xx <= Math.round(tx) + 2; xx++)
                    if (dist2(xx, yy, tx, ty) <= 4)
                        spellIgnite(xx, yy);
        }
        spellFx('api', tx, ty);
    }
    else if (school === 'petir') {
        var hits = 0;
        forEachNear(e.x, e.y, def.jangkauan, function (o) {
            if (hits >= 4 || !isSpellEnemy(e, o))
                return;
            spellFx('petir', o.x, o.y);
            spellDamage(e, o, rand(def.damageMin || 18, def.damageMax || 28));
            hits++;
        });
    }
    else if (school === 'cahaya') {
        forEachNear(e.x, e.y, 6, function (o) { if (!o.dead && sameSide(e, o))
            healTarget(e, o, def.sembuh || 25, true); });
        spellFx('cahaya', e.x, e.y);
    }
    else if (school === 'alam') {
        for (var yy2 = Math.round(e.y) - 5; yy2 <= Math.round(e.y) + 5; yy2++) {
            for (var xx2 = Math.round(e.x) - 5; xx2 <= Math.round(e.x) + 5; xx2++) {
                if (!inB(xx2, yy2) || dist2(xx2, yy2, e.x, e.y) > 25)
                    continue;
                var id2 = idx(xx2, yy2);
                if (farmLayer[id2] >= 1 && farmLayer[id2] < 5)
                    farmLayer[id2] = 5;
                else if (tiles[id2] === GRASS && rngChance(0.4)) {
                    tiles[id2] = FOREST;
                    refreshTile(xx2, yy2);
                }
            }
        }
        spellFx('alam', e.x, e.y);
    }
    else { // kegelapan: kutuk massal
        forEachNear(e.x, e.y, def.jangkauan, function (o) { if (isSpellEnemy(e, o)) {
            applyFx(o, 0.6, 1.4, WORLD_RULES.kutukTahun * 2);
            abilityMetrics.kutuk++;
        } });
        spellFx('kegelapan', e.x, e.y);
        if (rngChance(WORLD_RULES.penyihirKetahuanPeluang))
            darkMageSpotted(e);
    }
    return true;
}
/** Sembuhkan satu target; wabah ringan (Demam, id 1) ikut diusir bila cureLight. */
function healTarget(caster, target, amount, cureLight) {
    var before = target.hp;
    var wasSick = target.sickId;
    var fracBefore = before / Math.max(1, target.maxHp);
    target.hp = Math.min(target.maxHp, target.hp + amount);
    if (cureLight && target.sickId === 1) {
        cure(target);
        target.immuneT = Math.max(target.immuneT, 1);
    }
    if (target.hp > before || (cureLight && wasSick === 1 && target.sickId === 0))
        abilityMetrics.sembuh++;
    if (target !== caster && target.hp - before >= 8)
        addDeed(caster, '💚 Menyembuhkan ' + (target.name || SPECIES[target.sp].name));
    // FASE 12: perbuatan merawat dicatat untuk kandidat santo (sainthood.ts
    // membaca ambang careDeeds) — menyembuhkan orang sakit bernilai 2,
    // merawat yang sakit 1, menyelamatkan yang sekarat 1. Tanpa RNG.
    if (target !== caster && WORLD_LAWS.sainthood) {
        if (wasSick > 0 && target.sickId === 0)
            caster.careDeeds += 2;
        else if (wasSick > 0)
            caster.careDeeds += 1;
        if (fracBefore < 0.15 && target.hp > before)
            caster.careDeeds += 1;
    }
}
/** Penyihir Hitam ketahuan: inkuisitor/pendeta sekerajaan memburunya —
   peran dicabut (diusir), tercatat di kronik kategori intrik. */
function darkMageSpotted(e) {
    var kid = roleKingdomIdOf(e);
    var hunter = null;
    for (var i = 0; i < entities.length; i++) {
        var o = entities[i];
        if (o.dead || o === e)
            continue;
        if ((o.role === 'inkuistor' || o.role === 'pendeta') && (roleKingdomIdOf(o) === kid && kid >= 0 || (e.village >= 0 && o.village === e.village))) {
            hunter = o;
            break;
        }
    }
    if (hunter) {
        addDeed(e, '🔥 Ketahuan mengutuk — diburu ' + (roleDefOf(hunter.role).nama));
        addLog('🔥 Penyihir hitam <b>' + (e.name || '') + '</b> ketahuan dan diusir dari perannya oleh ' + (hunter.name || 'pemburu bidah') + '.', 'intrik');
        stripRole(e);
        abilityMetrics.buru++;
    }
    else {
        addDeed(e, '🌑 Nyaris ketahuan saat mengutuk');
    }
}
function mageAct(e) {
    var role = e.role;
    // peran khusus lebih dulu
    if (role === 'alkemis') {
        var w = findWoundedAlly(e, abilityDefOf('ramuan').jangkauan);
        if (w) {
            var d = spendAbility(e, 'ramuan');
            if (d) {
                healTarget(e, w, d.sembuh || 10, false);
                spellFx('sembuh', w.x, w.y);
                abilityMetrics.mantra++;
            }
            return;
        }
        var t = findSpellTarget(e, abilityDefOf('bomKecil').jangkauan);
        if (t) {
            var d2 = spendAbility(e, 'bomKecil');
            if (d2) {
                spellFx('api', t.x, t.y);
                spellDamage(e, t, rand(d2.damageMin || 7, d2.damageMax || 12));
                abilityMetrics.mantra++;
            }
        }
        return;
    }
    if (role === 'peledak') {
        var t2 = findSpellTarget(e, abilityDefOf('bomBesar').jangkauan);
        if (!t2)
            return;
        var d3 = spendAbility(e, 'bomBesar');
        if (!d3)
            return;
        spellFx('api', t2.x, t2.y);
        var bdMin = d3.damageMin || 12, bdMax = d3.damageMax || 20;
        forEachNear(t2.x, t2.y, 2, function (o) { if (isSpellEnemy(e, o))
            spellDamage(e, o, rand(bdMin, bdMax)); });
        abilityMetrics.mantra++;
        return;
    }
    if (role === 'pawangApi' || role === 'tetuaNaga') {
        var t3 = findSpellTarget(e, abilityDefOf('napasApi').jangkauan + 2);
        if (!t3)
            return;
        var d4 = spendAbility(e, 'napasApi');
        if (!d4)
            return;
        spellFx('api', t3.x, t3.y);
        var ndMin = d4.damageMin || 8, ndMax = d4.damageMax || 13;
        forEachNear(e.x, e.y, abilityDefOf('napasApi').jangkauan, function (o) { if (isSpellEnemy(e, o))
            spellDamage(e, o, rand(ndMin, ndMax)); });
        if (WORLD_LAWS.spellBurn)
            spellIgnite(t3.x, t3.y);
        abilityMetrics.mantra++;
        return;
    }
    if (role === 'dukunOrc') {
        // pacu amarah sekutu dulu; kutukan warisan penyihir tetap bisa
        var allies = 0;
        forEachNear(e.x, e.y, abilityDefOf('pacuAmarah').jangkauan, function (o) { if (!o.dead && o !== e && sameSide(e, o))
            allies++; });
        if (allies >= 2) {
            var d5 = spendAbility(e, 'pacuAmarah');
            if (d5) {
                forEachNear(e.x, e.y, d5.jangkauan, function (o) { if (!o.dead && sameSide(e, o))
                    applyFx(o, 1.25, 1, WORLD_RULES.kutukTahun); });
                spellFx('berkat', e.x, e.y);
                abilityMetrics.mantra++;
                return;
            }
        }
        castSchoolSpell(e, 'kegelapan');
        return;
    }
    var school = e.school || pickSchool(e);
    if (role === 'penyihirAgung' && castGrandSpell(e, school))
        return;
    castSchoolSpell(e, school);
}
/* ----- Religi: pendeta & paladin ----- */
function priestAct(e) {
    var w = findWoundedAlly(e, abilityDefOf('sembuh').jangkauan);
    if (w) {
        var d = spendAbility(e, 'sembuh');
        if (d) {
            healTarget(e, w, (d.sembuh || 12) * (1 + 0.1 * (e.roleTier - 1)), true);
            spellFx('sembuh', w.x, w.y);
            return;
        }
    }
    if (e.role === 'paladin') {
        var foe = findSpellTarget(e, 5);
        if (foe) {
            var d2 = spendAbility(e, 'perisaiCahaya');
            if (d2) {
                forEachNear(e.x, e.y, d2.jangkauan, function (o) { if (!o.dead && sameSide(e, o))
                    applyFx(o, o.fxAtk, 0.7, WORLD_RULES.kutukTahun); });
                spellFx('berkat', e.x, e.y);
                return;
            }
        }
    }
    // berkat: bila ada ≥2 sekutu di radius yang belum diberkati
    var need = 0;
    forEachNear(e.x, e.y, abilityDefOf('berkat').jangkauan, function (o) { if (!o.dead && sameSide(e, o) && yearFloat >= o.blessUntil)
        need++; });
    if (need >= 2) {
        var d3 = spendAbility(e, 'berkat');
        if (d3) {
            var blessed = 0;
            forEachNear(e.x, e.y, d3.jangkauan, function (o) { if (!o.dead && sameSide(e, o)) {
                o.blessUntil = yearFloat + 1;
                blessed++;
            } });
            abilityMetrics.berkat += blessed;
            spellFx('berkat', e.x, e.y);
            addDeed(e, '✨ Memberkati ' + blessed + ' warga');
        }
    }
}
/* ----- Bayangan: pencuri & bandit ----- */
/** Jumlah penjaga di dekat titik: role pengawal + pekerjaan prajurit +
   role militer — menaikkan peluang tertangkap (spek 7.6). */
function guardsNear(x, y, r) {
    var n = 0;
    forEachNear(x, y, r, function (o) {
        if (o.dead)
            return;
        if (o.role === 'pengawal' || o.job === 'prajurit') {
            n++;
            return;
        }
        var d = roleDefOf(o.role);
        if (d && d.kelas === 'militer')
            n++;
    });
    return n;
}
function catchChance(e, guards) {
    var p = WORLD_RULES.tertangkapDasar + guards * WORLD_RULES.tertangkapPerPenjaga
        - (e.role === 'pencuriUlung' ? 0.12 : 0) - 0.03 * (Math.max(1, e.roleTier) - 1);
    return clamp(p, 0.05, 0.9);
}
function nearestVillageTo(x, y, maxD2, excludeId) {
    var best = null, bd = maxD2;
    for (var i = 0; i < villages.length; i++) {
        var v = villages[i];
        if (v.ruin || v.id === excludeId)
            continue;
        var d = dist2(x, y, v.x, v.y);
        if (d < bd) {
            bd = d;
            best = v;
        }
    }
    return best;
}
function thiefAct(e) {
    if (!abilityReady(e, 'mencuri'))
        return;
    var hv = e.village >= 0 ? villageById(e.village) : null;
    if (!hv)
        return;
    var def = abilityDefOf('mencuri');
    var tv = nearestVillageTo(e.x, e.y, def.jangkauan * def.jangkauan, hv.id);
    var tk = tv && tv.kingdomId >= 0 ? kingdomById(tv.kingdomId) : null;
    var fromTreasury = false;
    if (!tv) {
        // tak ada desa lain terjangkau: sasar kas kerajaan sendiri
        var myK = roleKingdomOf(e);
        if (!myK || myK.treasury < WORLD_RULES.pencuriMin)
            return;
        fromTreasury = true;
    }
    if (!spendAbility(e, 'mencuri'))
        return;
    var gx = fromTreasury ? hv.x : tv.x, gy = fromTreasury ? hv.y : tv.y;
    var guards = guardsNear(gx, gy, 6);
    var amt = rand(WORLD_RULES.pencuriMin, WORLD_RULES.pencuriMaks);
    if (rngChance(catchChance(e, guards))) {
        // tertangkap → denda: pindah dari dompet desa pencuri ke kas korban
        abilityMetrics.tertangkap++;
        var fine = Math.min(hv.wallet, amt * 2);
        if (fine > 0) {
            // Denda WAJIB berpindah di mata uang yang sama dengan sumbernya
            // (dompet desa pencuri, mata uang kerajaannya): ke kas bila kas
            // itu yang jadi sasaran; ke desa korban sebagai dompet bila mata
            // uangnya sama, atau sebagai simpanan asing bila berbeda.
            if (fromTreasury) {
                hv.wallet -= fine;
                var k0 = roleKingdomOf(e);
                if (k0)
                    k0.treasury += fine;
            }
            else if (tv) {
                var hvK2 = hv.kingdomId >= 0 ? kingdomById(hv.kingdomId) : null;
                var hvCur = hvK2 ? hvK2.currencyId : -1;
                hv.wallet -= fine;
                if (hvCur >= 0) {
                    var tvK2 = tv.kingdomId >= 0 ? kingdomById(tv.kingdomId) : null;
                    if (tvK2 && tvK2.currencyId === hvCur)
                        tv.wallet += fine;
                    else
                        tv.foreign[hvCur] = (tv.foreign[hvCur] || 0) + fine;
                }
                // hvCur < 0: dompet desa tanpa mata uang kerajaan memang tidak
                // dihitung invarian (lihat checkMoneyInvariant) — konsisten lama.
            }
        }
        addDeed(e, '⛓️ Tertangkap mencuri — didenda ' + Math.round(fine) + ' koin');
        if (rngChance(0.3)) {
            stripRole(e);
            addLog('⛓️ Pencuri <b>' + (e.name || '') + '</b> tertangkap dan kehilangan perannya.', 'intrik');
        }
        return;
    }
    // berhasil: PINDAHKAN — jangan ciptakan
    var moved = 0;
    if (fromTreasury) {
        var k1 = roleKingdomOf(e);
        moved = Math.min(amt, k1.treasury);
        k1.treasury -= moved;
        hv.wallet += moved;
    }
    else if (tv) {
        var cur = tk && tk.currencyId >= 0 ? currencyById(tk.currencyId) : null;
        if (cur && tv.wallet > 0) {
            moved = Math.min(amt, tv.wallet);
            tv.wallet -= moved;
            var hk = hv.kingdomId >= 0 ? kingdomById(hv.kingdomId) : null;
            if (hk && hk.currencyId === cur.id)
                hv.wallet += moved;
            else
                hv.foreign[cur.id] = (hv.foreign[cur.id] || 0) + moved;
        }
        else if (tv.stock.food > 1) {
            var food = Math.min(tv.stock.food, rand(3, 7));
            tv.stock.food -= food;
            hv.stock.food += food;
            moved = food;
        }
    }
    if (moved > 0) {
        abilityMetrics.curi++;
        e.roleXp += 4;
        addDeed(e, '🦹 Mencuri ' + Math.round(moved) + ' dari ' + (fromTreasury ? 'kas kerajaan' : (tv ? tv.name : '—')));
    }
}
function banditAct(e) {
    if (!abilityReady(e, 'rampok'))
        return;
    var def = abilityDefOf('rampok');
    var tv = nearestVillageTo(e.x, e.y, def.jangkauan * def.jangkauan, -1);
    if (!tv)
        return;
    // ditumpas pasukan: pembela di dekat bandit melukainya tiap pemeriksaan
    var defenders = guardsNear(e.x, e.y, 5);
    if (defenders > 0) {
        e.hp -= rand(3, 6) * defenders;
        if (e.hp <= 0) {
            e.dead = true;
            returnStash(e);
            return;
        }
    }
    if (!spendAbility(e, 'rampok'))
        return;
    var guards = guardsNear(tv.x, tv.y, 6);
    if (rngChance(catchChance(e, guards))) {
        abilityMetrics.tertangkap++;
        e.hp -= rand(8, 15);
        returnStash(e); // rampasan disita → kembali ke kas penerbitnya
        addDeed(e, '⛓️ Rampokan gagal — ditumpas penjaga ' + tv.name);
        if (e.hp <= 0)
            e.dead = true;
        return;
    }
    var moved = 0;
    var tk = tv.kingdomId >= 0 ? kingdomById(tv.kingdomId) : null;
    var cur = tk && tk.currencyId >= 0 ? currencyById(tk.currencyId) : null;
    if (cur && tv.wallet > 0) {
        moved = Math.min(rand(WORLD_RULES.pencuriMin, WORLD_RULES.pencuriMaks), tv.wallet);
        tv.wallet -= moved;
        if (e.stashCur === cur.id || e.stashCur < 0) {
            e.stash += moved;
            e.stashCur = cur.id;
        }
        else { // rampasan mata uang lain: yang lama disita warga di perjalanan (kembali ke kas penerbit lama)
            returnStash(e);
            e.stash = moved;
            e.stashCur = cur.id;
        }
    }
    if (tv.stock.food > 1) {
        var food = Math.min(tv.stock.food, rand(3, 6));
        tv.stock.food -= food;
        e.hunger = 100; // hasil rampokan dimakan — barang berpindah ke perut bandit
        moved += food;
    }
    if (moved > 0) {
        abilityMetrics.curi++;
        e.roleXp += 4;
        addDeed(e, '🏴 Merampok ' + tv.name);
    }
    // kondisi membaik (desa sasaran kenyang & aman) → bandit bisa bertobat
    if (tv.starveMonths === 0 && defenders === 0 && rngChance(0.04)) {
        returnStash(e);
        stripRole(e);
        addDeed(e, '🕊️ Meninggalkan jalan bandit — keadaan membaik');
    }
}
/** Rampasan bandit kembali ke kas kerajaan penerbit mata uangnya;
   penerbit runtuh → koin hangus dari peredaran (seperti kas kerajaan
   runtuh di kingdoms.ts). Menjaga invarian uang tetap pas. */
function returnStash(e) {
    if (e.stash <= 0 || e.stashCur < 0) {
        e.stash = 0;
        e.stashCur = -1;
        return;
    }
    var cur = currencyById(e.stashCur);
    var issuer = cur ? kingdomById(cur.issuerId) : null;
    if (cur && issuer && issuer.currencyId === cur.id)
        issuer.treasury += e.stash;
    else if (cur)
        cur.circulating = Math.max(0, cur.circulating - e.stash);
    e.stash = 0;
    e.stashCur = -1;
}
/* ----- Inkuisitor memburu penyihir hitam ----- */
function inquisitorAct(e) {
    if (!abilityReady(e, 'buruBidah'))
        return;
    var def = abilityDefOf('buruBidah');
    var target = null;
    forEachNear(e.x, e.y, def.jangkauan, function (o) {
        if (target || o === e || o.dead)
            return;
        if (o.role === 'penyihirHitam' || o.role === 'pemintalKutukan')
            target = o;
    });
    if (!target)
        return;
    if (!spendAbility(e, 'buruBidah'))
        return;
    if (rngChance(WORLD_RULES.inkuistorBuruPeluang)) {
        var t = target;
        addDeed(t, '🔥 Dibongkar Inkuisitor ' + (e.name || ''));
        addLog('🔥 Inkuisitor <b>' + (e.name || '') + '</b> membongkar penyihir hitam <b>' + (t.name || '') + '</b> — perannya dicabut.', 'intrik');
        stripRole(t);
        abilityMetrics.buru++;
        e.roleXp += 10;
    }
}
/* ----- Pujangga ----- */
function bardAct(e) {
    if (e.village < 0)
        return;
    var v = villageById(e.village);
    if (!v || v.ruin)
        return;
    var d = spendAbility(e, 'laguMoral');
    if (!d)
        return;
    v.loyalty = clamp(v.loyalty + 3, 0, 100);
    abilityMetrics.lagu++;
}
/* ================================================================
   TICK BULANAN — pintu masuk kemampuan aktif.
   Di-stagger: pemegang diperiksa bila (indeks + bulan) % 3 === 0
   (≈ abilityStaggerYears 0,25 thn), BUKAN semua entitas tiap step.
   Cooldown & regenerasi mana juga menua di sini (per bulan),
   dipindah dari tick tahunan roles.ts supaya resolusinya cukup.
   ================================================================ */
function tickAbilitiesMonthly() {
    if (!WORLD_LAWS.roles || !WORLD_LAWS.roleAbilities)
        return; // saklar 3 MATI: role hanya label
    var month = monthIndex();
    var stagger = Math.max(1, Math.round(WORLD_RULES.abilityStaggerYears * WORLD_RULES.monthsPerYear));
    for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.dead)
            continue;
        // efek sementara kedaluwarsa
        if (e.fxUntil > 0 && yearFloat >= e.fxUntil) {
            e.fxAtk = 1;
            e.fxDef = 1;
            e.fxUntil = 0;
        }
        if (!e.role)
            continue;
        // cooldown menua per bulan
        var keys = Object.keys(e.abilityCd);
        for (var ci = 0; ci < keys.length; ci++) {
            e.abilityCd[keys[ci]] -= 1 / WORLD_RULES.monthsPerYear;
            if (e.abilityCd[keys[ci]] <= 0)
                delete e.abilityCd[keys[ci]];
        }
        // regenerasi mana per bulan: bakat sihir ras × tingkat, ×3 dekat Menara Penyihir
        if (e.manaMax > 0 && e.mana < e.manaMax) {
            var rd = raceDefOf(e.sp);
            var regen = WORLD_RULES.manaRegenPerYear * (rd ? rd.pengali.sihir : 1) * (1 + 0.25 * (Math.max(1, e.roleTier) - 1)) / WORLD_RULES.monthsPerYear;
            if (nearMageTower(e))
                regen *= WORLD_RULES.menaraRegenKali;
            e.mana = Math.min(e.manaMax, e.mana + regen);
        }
        if ((i + month) % stagger !== 0)
            continue;
        var st = ageStage(e);
        if (st === 'bayi' || st === 'anak')
            continue;
        var def = roleDefOf(e.role);
        if (!def)
            continue;
        if (def.kelas === 'gaib' || e.role === 'penjagaHutan')
            mageAct(e);
        else if (e.role === 'pendeta' || e.role === 'paladin')
            priestAct(e);
        else if (e.role === 'pencuri' || e.role === 'pencuriUlung')
            thiefAct(e);
        else if (e.role === 'bandit')
            banditAct(e);
        else if (e.role === 'inkuistor')
            inquisitorAct(e);
        else if (e.role === 'pujangga')
            bardAct(e);
    }
}
/* ================================================================
   TICK TAHUNAN — riset penyihir, persepuluhan, penyebaran agama
   pendeta, dan pendirian Menara Penyihir.
   ================================================================ */
function tickAbilitiesYearly() {
    if (!WORLD_LAWS.roles || !WORLD_LAWS.roleAbilities)
        return;
    var priestVillages = new Set();
    var mageVillages = new Set();
    var i, e, v;
    for (i = 0; i < entities.length; i++) {
        e = entities[i];
        if (e.dead || !e.role || e.village < 0)
            continue;
        if (e.role === 'pendeta')
            priestVillages.add(e.village);
        var d0 = roleDefOf(e.role);
        if (d0 && d0.kelas === 'gaib')
            mageVillages.add(e.village);
        // poin riset: penyihir/alkemis/pandai besi/pujangga/penasihat → budaya desanya
        var pts = 0;
        if (d0 && d0.kelas === 'gaib')
            pts = WORLD_RULES.penyihirRisetPerTier * Math.max(1, e.roleTier);
        else if (e.role === 'pandaiBesi' || e.role === 'pandaiBesiAgung' || e.role === 'penambangAgung' || e.role === 'penasihat' || e.role === 'pujangga')
            pts = Math.max(1, e.roleTier);
        if (pts > 0) {
            v = villageById(e.village);
            var cult = v ? cultureById(v.cultureId) : null;
            if (cult)
                cult.researchPoints += pts;
        }
    }
    // Menara Penyihir: permukiman Kota ke atas (tier ≥ 3) berpenghuni role gaib
    villages.forEach(function (vv) {
        if (vv.ruin || vv.tier < 3 || vv.flags.mageTower)
            return;
        if (mageVillages.has(vv.id)) {
            vv.flags.mageTower = true;
            markTileDirty(Math.round(vv.x), Math.round(vv.y)); // bake ulang chunk agar menaranya tergambar
            addLog('🔮 <b>Menara Penyihir</b> berdiri di ' + vv.name + ' — regenerasi mana di sekitarnya jauh lebih cepat.', 'desa');
        }
    });
    // Persepuluhan: dompet desa berpendeta → kas kerajaannya (PINDAH uang)
    if (WORLD_LAWS.economy) {
        priestVillages.forEach(function (vid) {
            var vv = villageById(vid);
            if (!vv || vv.ruin || vv.religionId < 0 || vv.kingdomId < 0 || vv.wallet <= 0)
                return;
            var k = kingdomById(vv.kingdomId);
            if (!k || k.currencyId < 0)
                return;
            var tithe = vv.wallet * WORLD_RULES.persepuluhanRasio;
            vv.wallet -= tithe;
            k.treasury += tithe;
            abilityMetrics.persepuluhan += tithe;
        });
    }
    // Pendeta menyebarkan agamanya: mekanisme yang sama seperti
    // penyebaran religion.ts (desa tetangga ≤ 30 tile, peluang dari kesalehan)
    if (WORLD_LAWS.religion) {
        for (i = 0; i < entities.length; i++) {
            e = entities[i];
            if (e.dead || e.role !== 'pendeta' || e.village < 0)
                continue;
            var src = villageById(e.village);
            if (!src || src.ruin || src.religionId < 0)
                continue;
            var dst = nearestVillageTo(src.x, src.y, 900, src.id);
            if (!dst || dst.religionId === src.religionId)
                continue;
            var p = 0.12 * (src.piety / 100 + 0.3) * Math.max(0.3, intelligibility(src.languageId, dst.languageId));
            if (rngChance(p)) {
                dst.religionId = src.religionId;
                dst.piety = Math.max(dst.piety, 30);
                var rel = religionById(src.religionId);
                addLog('⛪ Pendeta dari <b>' + src.name + '</b> menyebarkan ' + (rel ? '<b>' + rel.name + '</b>' : 'agamanya') + ' ke <b>' + dst.name + '</b>.', 'agama');
            }
        }
    }
}
/** Menara Penyihir dalam radius dari entity (regen mana ×3). */
function nearMageTower(e) {
    for (var i = 0; i < villages.length; i++) {
        var v = villages[i];
        if (v.ruin || !v.flags.mageTower)
            continue;
        if (dist2(e.x, e.y, v.x, v.y) <= WORLD_RULES.menaraRadius * WORLD_RULES.menaraRadius)
            return true;
    }
    return false;
}
/* ================================================================
   PASIF TEMPUR — dibaca combatDamageMult (diplomacy.ts).
   Semua mengembalikan pengali; 1 = netral. Gerbangnya di pemanggil:
   hanya berjalan saat roles & roleAbilities menyala.
   ================================================================ */
/** Aura panglima: pasukan sekerajaan dalam radius panglima menyerang
   lebih kuat. Dicari lewat spatial hash dari posisi PENYERANG. */
function commanderAuraMult(att) {
    var kid = roleKingdomIdOf(att);
    if (kid < 0)
        return 1;
    var found = false;
    forEachNear(att.x, att.y, WORLD_RULES.panglimaRadius, function (o) {
        if (found || o === att || o.dead)
            return;
        if ((o.role === 'panglima' || o.role === 'panglimaPerang') && roleKingdomIdOf(o) === kid)
            found = true;
    });
    return found ? WORLD_RULES.panglimaBonusSerang : 1;
}
/** Formasi: kawan militer bersebelahan menahan damage yang diterima
   pembela (hanya untuk pembela berperan militer). */
function formationMult(def) {
    var d = roleDefOf(def.role);
    if (!d || d.kelas !== 'militer')
        return 1;
    var n = 0;
    forEachNear(def.x, def.y, abilityDefOf('formasi').jangkauan, function (o) {
        if (o === def || o.dead || !sameSide(def, o))
            return;
        var od = roleDefOf(o.role);
        if (od && od.kelas === 'militer')
            n++;
    });
    if (n === 0)
        return 1;
    return 1 - Math.min(WORLD_RULES.formasiMaks, WORLD_RULES.formasiPerKawan * n);
}
/** Zirah ksatria: damage diterima berkurang bila musuh di dekat ≤ 1. */
function knightSoloMult(def) {
    if (def.role !== 'ksatria')
        return 1;
    var n = 0;
    forEachNear(def.x, def.y, abilityDefOf('zirahBerat').jangkauan, function (o) {
        if (isSpellEnemy(def, o))
            n++;
    });
    return n <= 1 ? WORLD_RULES.ksatriaTahanSolo : 1;
}
/** Panglima gugur → krisis moral: pasukan sekerajaan melemah
   sementara & sebagian militer desersi. Dipanggil
   cleanupRoleOnDeath (roles.ts) SEBELUM role panglima dicabut. */
function onCommanderDeath(e) {
    if (!WORLD_LAWS.roles || !WORLD_LAWS.roleAbilities)
        return;
    var k = roleKingdomOf(e);
    if (!k)
        return;
    abilityMetrics.panglimaGugur++;
    var deserted = 0;
    for (var i = 0; i < entities.length; i++) {
        var o = entities[i];
        if (o.dead || o === e || roleKingdomIdOf(o) !== k.id)
            continue;
        var od = roleDefOf(o.role);
        if ((od && od.kelas === 'militer') || o.job === 'prajurit') {
            applyFx(o, 0.8, 1.15, WORLD_RULES.panglimaGugurTahun);
            if (od && od.kelas === 'militer' && rngChance(WORLD_RULES.panglimaGugurDesersi)) {
                stripRole(o);
                addDeed(o, '🏃 Desersi — panglima gugur, moral pasukan runtuh');
                deserted++;
            }
        }
    }
    addLog('🎖️⚰️ Panglima <b>' + (e.name || '') + '</b> gugur — moral pasukan ' + k.name + ' anjlok' + (deserted ? ', ' + deserted + ' militer desersi' : '') + '.', 'perang');
}
