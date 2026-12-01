"use strict";
// ============================================================
//  WorldBox Mini — modul: src/society/language.ts  (FASE 4)
//  Bahasa: proto per spesies cerdas, pembangkit nama (orang, tempat,
//  dewa), drift & dialek/bahasa baru, saling mengerti (Bagian 12).
//  Ditulis lebih awal karena nama individu dipakai sejak spawn.
//  File ini global script TypeScript (tanpa import/export).
// ============================================================
const languages = [];
let nextLanguageId = 1;
const usedNames = new Set();
const PROTO_PHONEMES = {
    manusia: { consonants: ['k', 'g', 't', 'd', 'p', 'b', 'm', 'n', 'ng', 's', 'r', 'l', 'w', 'y', 'h'], vowels: ['a', 'i', 'u', 'e', 'o'] },
    elf: { consonants: ['l', 'r', 's', 'v', 'th', 'n', 'm', 'f', 'l', 'r'], vowels: ['a', 'e', 'i', 'o', 'u', 'aa', 'ee', 'ii'] },
    orc: { consonants: ['g', 'k', 'z', 'r', 'b', 'd', 't', 'kh', 'g', 'k'], vowels: ['a', 'o', 'u', 'a', 'o'] },
    dwarf: { consonants: ['d', 'b', 'r', 'm', 'g', 'k', 't', 'br', 'dr', 'd', 'b'], vowels: ['a', 'e', 'o', 'u'] },
    // FASE 9: proto-bahasa 5 ras baru — halfling lembut (serumpun gaya manusia),
    // goblin kasar pendek, elf kelam mengalir gelap (serumpun elf),
    // lupin & drakon gaya ke-4: geraman/desis kuno.
    halfling: { consonants: ['p', 'b', 'm', 'n', 'l', 'r', 'w', 'y', 'h', 't', 'd', 'f'], vowels: ['a', 'i', 'u', 'e', 'o'] },
    goblin: { consonants: ['g', 'k', 'z', 's', 't', 'r', 'b', 'n', 'sk', 'gr', 'g', 'k'], vowels: ['a', 'i', 'o', 'u', 'e'] },
    elfkelam: { consonants: ['l', 'r', 's', 'v', 'th', 'n', 'sh', 'z', 'm', 'l', 'r'], vowels: ['a', 'e', 'i', 'o', 'u', 'aa', 'ii'] },
    lupin: { consonants: ['r', 'l', 'n', 'g', 'k', 'h', 'w', 'm', 'rr', 'r'], vowels: ['a', 'o', 'u', 'au'] },
    drakon: { consonants: ['d', 'r', 'k', 's', 'z', 'th', 'g', 'v', 'dr', 'r'], vowels: ['a', 'e', 'i', 'o', 'aa'] }
};
function languageById(id) {
    for (var i = 0; i < languages.length; i++)
        if (languages[i].id === id)
            return languages[i];
    return null;
}
function protoLanguage(sp) {
    for (var i = 0; i < languages.length; i++)
        if (languages[i].sp === sp && languages[i].parentId === -1)
            return languages[i];
    var ph = PROTO_PHONEMES[sp] || PROTO_PHONEMES.manusia;
    var lang = {
        id: nextLanguageId++, name: '', parentId: -1, sp: sp,
        consonants: ph.consonants.slice(), vowels: ph.vowels.slice(),
        bornYear: Math.floor(yearFloat), extinct: false
    };
    lang.name = 'Proto-' + SPECIES[sp].name;
    languages.push(lang);
    return lang;
}
function langRoot(l) {
    var cur = l, guard = 0;
    while (cur.parentId >= 0 && guard++ < 50) {
        var p = languageById(cur.parentId);
        if (!p)
            break;
        cur = p;
    }
    return cur;
}
/** Akumulasi drift bahasa dari proto-nya (untuk saling mengerti). */
function langDriftTotal(l) {
    var total = 0, cur = l, guard = 0;
    while (cur && cur.parentId >= 0 && guard++ < 50) {
        total += 0.7;
        cur = languageById(cur.parentId);
    }
    return total;
}
/** Saling mengerti 0..1: serumpun = 1 − |selisih drift|, beda rumpun = 0. */
function intelligibility(aId, bId) {
    if (aId < 0 || bId < 0)
        return 0;
    if (aId === bId)
        return 1;
    var a = languageById(aId), b = languageById(bId);
    if (!a || !b)
        return 0;
    if (langRoot(a).id !== langRoot(b).id)
        return 0;
    return clamp(1 - Math.abs(langDriftTotal(a) - langDriftTotal(b)), 0, 1);
}
function genSyllable(lang) {
    var c = lang.consonants[irand(0, lang.consonants.length - 1)];
    var v = lang.vowels[irand(0, lang.vowels.length - 1)];
    if (rngChance(0.3))
        return c + v + lang.consonants[irand(0, lang.consonants.length - 1)]; // KVK
    return c + v; // KV
}
function genWord(lang, syllables) {
    var n = syllables || irand(2, 3), w = '';
    for (var i = 0; i < n; i++)
        w += genSyllable(lang);
    return w.charAt(0).toUpperCase() + w.slice(1);
}
function uniqueName(base) {
    var name = base, guard = 0;
    while (usedNames.has(name) && guard++ < 20)
        name = base + genSyllable(protoLanguage('manusia')).toLowerCase();
    usedNames.add(name);
    return name;
}
function genPersonName(sp, langId) {
    var lang = (langId >= 0 ? languageById(langId) : null) || protoLanguage(sp);
    return uniqueName(genWord(lang));
}
function genPlaceName(sp, langId) {
    if (sp === 'manusia' && langId < 0) {
        // pertahankan nuansa Nusantara yang sudah ada untuk proto manusia
        return uniqueName(NAME_A[irand(0, NAME_A.length - 1)] + NAME_B[irand(0, NAME_B.length - 1)]);
    }
    var lang = (langId >= 0 ? languageById(langId) : null) || protoLanguage(sp);
    return uniqueName(genWord(lang, irand(2, 3)));
}
function genDeityName(langId, sp) {
    var lang = (langId >= 0 ? languageById(langId) : null) || protoLanguage(sp);
    return uniqueName(genWord(lang, irand(2, 3)));
}
/* ---------- Drift tahunan (Bagian 12) ---------- */
const dialectLogged = new Set();
function tickLanguagesYearly() {
    if (!WORLD_LAWS.languageShift)
        return;
    for (var i = 0; i < villages.length; i++) {
        var v = villages[i];
        if (v.ruin || v.languageId < 0)
            continue;
        // kontak: ada permukiman lain berbahasa serumpun dalam 40 tile, atau dagang aktif tahun ini
        var contact = tradedThisYear.has(v.id);
        if (!contact) {
            for (var j = 0; j < villages.length; j++) {
                var o = villages[j];
                if (o !== v && !o.ruin && o.languageId >= 0 && dist2(o.x, o.y, v.x, v.y) < 1600
                    && intelligibility(o.languageId, v.languageId) > 0) {
                    contact = true;
                    break;
                }
            }
        }
        v.drift = clamp(v.drift + (contact ? -0.003 : 0.005), 0, 1);
        if (v.drift >= 0.3 && v.drift < 0.7 && !dialectLogged.has(v.id)) {
            dialectLogged.add(v.id);
            addLog('🗣️ Bahasa di <b>' + v.name + '</b> mulai bergeser menjadi dialek tersendiri.', 'bahasa');
        }
        if (v.drift >= 0.7) {
            var parent = languageById(v.languageId);
            if (parent) {
                var child = {
                    id: nextLanguageId++, name: '', parentId: parent.id, sp: parent.sp,
                    consonants: parent.consonants.slice(), vowels: parent.vowels.slice(),
                    bornYear: Math.floor(yearFloat), extinct: false
                };
                // perubahan bunyi sistematis: geser sebagian konsonan
                for (var k = 0; k < child.consonants.length; k++) {
                    if (rngChance(0.25))
                        child.consonants[k] = parent.consonants[irand(0, parent.consonants.length - 1)];
                }
                child.name = genWord(child) + ' (' + parent.name + ')';
                languages.push(child);
                v.languageId = child.id;
                v.drift = 0;
                dialectLogged.delete(v.id);
                addLog('🗣️ <b>Bahasa baru</b> lahir di ' + v.name + ': <b>' + child.name + '</b>, turunan ' + parent.name + '.', 'bahasa');
            }
        }
    }
    // kepunahan bahasa: tanpa permukiman penutur (dua arah — bahasa yang
    // dituturkan lagi oleh permukiman baru berstatus hidup lagi; flag satu arah
    // membuat panel menampilkan "penutur: 1 · punah" secara bersamaan)
    for (var li = 0; li < languages.length; li++) {
        var L = languages[li];
        var spoken = false;
        for (var vi = 0; vi < villages.length; vi++)
            if (!villages[vi].ruin && villages[vi].languageId === L.id) {
                spoken = true;
                break;
            }
        L.extinct = !spoken;
    }
}
/** Bahasa resmi kerajaan menyebar ke permukiman (2%/tahun, ×2 bila Aksara+). */
function spreadOfficialLanguage(v, k) {
    if (k.languageId < 0 || v.languageId === k.languageId)
        return;
    var cult = cultureById(k.cultureId);
    var p = 0.02 * (cult && cult.techTier >= 3 ? 2 : 1);
    if (rngChance(p)) {
        v.languageId = k.languageId;
        v.drift = 0;
    }
}
