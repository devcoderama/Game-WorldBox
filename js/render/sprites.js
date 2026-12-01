"use strict";
// ============================================================
//  WorldBox Mini — modul: src/render/sprites.ts
//  VISUAL ZOOM TAHAP 2 — atlas sprite dekorasi tanah.
//  Semua sprite DIDEFINISIKAN LEWAT KODE (array piksel + palet karakter)
//  lalu di-bake SEKALI saat start ke satu canvas atlas offscreen — tanpa
//  file gambar eksternal, jadi file:// tetap jalan dan "Simpan Gambar"
//  (toDataURL) tidak kena taint. Penggambaran piksel demi piksel HANYA
//  terjadi di buildAtlas() ini; di jalur render/bake chunk, sprite selalu
//  ditempel dengan satu drawImage dari atlas.
//  Sprite tahap ini = dekorasi PIPIH tanah 8×8 (rumpun rumput, bunga,
//  semanggi, kerikil, jamur, kerang, ranting, batu kecil, rumput kering).
//  Pohon/batu/rumah/makhluk menyusul di tahap berikutnya.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
const G1 = PAL_GRASS[0], G2 = PAL_LEAF[1], G3 = PAL_LEAF[2], G4 = PAL_LEAF[3];
const TUFT_PAL = { a: G1, b: G2, c: G3, d: G4 };
const SPRITE_DEFS = [
    // ---- 6 variasi rumpun rumput ----
    { name: 'tuft0', pal: TUFT_PAL, rows: [
            '........', '...b....', '..b.b...', '..b.b.c.', '.a.b.c..', '.a.bbc..', '.abbcc..', '........'
        ] },
    { name: 'tuft1', pal: TUFT_PAL, rows: [
            '........', '....c...', '..b.c...', '..b.c.b.', '.a.bc.b.', '.aabccb.', '..abc.b.', '........'
        ] },
    { name: 'tuft2', pal: TUFT_PAL, rows: [
            '........', '........', '..b.....', '.b.b..c.', '.b.b..c.', 'a.b.b.cc', 'aabb.bcc', '........'
        ] },
    { name: 'tuft3', pal: TUFT_PAL, rows: [
            '........', '.....b..', '..c..b..', '..c.b.b.', '.c.baba.', '.ccbab..', '..aba...', '........'
        ] },
    { name: 'tuft4', pal: TUFT_PAL, rows: [
            '........', '........', '...d....', '..bdb...', '..bbb...', '.abbbc..', '.aabcc..', '........'
        ] },
    { name: 'tuft5', pal: TUFT_PAL, rows: [
            '........', '.b......', '.b..c...', '.b.b.c..', 'ab.b.c..', 'abbbcc..', 'aab.cc..', '........'
        ] },
    // ---- bunga kecil 4 warna (palet 'p' berbeda per varian) ----
    { name: 'flower0', pal: { p: PAL_FLOWER[0], c: '#ffd94d', s: G2, l: G3 }, rows: [
            '........', '..ppp...', '.ppcpp..', '..ppp...', '...s....', '.l.s....', '...s....', '........'
        ] },
    { name: 'flower1', pal: { p: PAL_FLOWER[1], c: '#ffd94d', s: G2, l: G3 }, rows: [
            '........', '..ppp...', '.ppcpp..', '..ppp...', '...s....', '.l.s....', '...s....', '........'
        ] },
    { name: 'flower2', pal: { p: PAL_FLOWER[2], c: '#b07a2c', s: G2, l: G3 }, rows: [
            '........', '..ppp...', '.ppcpp..', '..ppp...', '...s....', '.l.s....', '...s....', '........'
        ] },
    { name: 'flower3', pal: { p: PAL_FLOWER[3], c: '#ffd94d', s: G2, l: G3 }, rows: [
            '........', '..ppp...', '.ppcpp..', '..ppp...', '...s....', '.l.s....', '...s....', '........'
        ] },
    // ---- semanggi ----
    { name: 'clover', pal: { g: G2, G: G3, s: G1 }, rows: [
            '........', '........', '..g.g...', '.ggggg..', '..gGg...', '...s....', '...s....', '........'
        ] },
    // ---- kerikil ----
    { name: 'pebble', pal: { r: PAL_ROCK[1], R: PAL_ROCK[2], h: PAL_ROCK[3] }, rows: [
            '........', '........', '........', '........', '........', '..rR....', '.rRRh...', '.RrrR...'
        ] },
    // ---- jamur (dekat hutan) ----
    { name: 'mushroom', pal: { m: '#e0483e', w: '#f7f7f2', t: '#e8dcc0' }, rows: [
            '........', '........', '..mmmm..', '.mwmmwm.', '.mmmmm..', '...tt...', '...tt...', '........'
        ] },
    // ---- kerang di pasir ----
    { name: 'shell', pal: { s: '#f3d9c8', S: '#e0aa8e' }, rows: [
            '........', '........', '...ss...', '..sSsS..', '.sSsSsS.', '..sSSs..', '........', '........'
        ] },
    // ---- ranting di pasir ----
    { name: 'twig', pal: { t: PAL_TRUNK[1], T: PAL_TRUNK[0] }, rows: [
            '........', '........', '....t...', '...tt...', '..tTt...', '.tT.....', '.T......', '........'
        ] },
    // ---- batu kecil di pasir ----
    { name: 'sandrock', pal: { r: PAL_ROCK[1], R: PAL_ROCK[2] }, rows: [
            '........', '........', '........', '........', '........', '........', '..rRr...', '.rRRRr..'
        ] },
    // ---- rumput kering di pasir ----
    { name: 'drygrass', pal: { d: PAL_SAND[0], D: PAL_LEAF_ORANGE[1] }, rows: [
            '........', '........', '..d..d..', '..d.Dd..', '.d.D.d..', '.d.Dd...', '..Dd....', '........'
        ] },
];
const SPRITE_SIZE = 8;
const atlasCanvas = document.createElement('canvas');
const SPRITE_RECTS = {};
let spriteCount = 0;
/* Bake semua definisi piksel ke atlas — SATU-SATUNYA tempat menggambar
   sprite piksel demi piksel, dan hanya berjalan sekali saat start. */
function buildAtlas() {
    var n = SPRITE_DEFS.length;
    var cols = Math.ceil(Math.sqrt(n));
    var rowsN = Math.ceil(n / cols);
    atlasCanvas.width = cols * SPRITE_SIZE;
    atlasCanvas.height = rowsN * SPRITE_SIZE;
    var g = atlasCanvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    for (var i = 0; i < n; i++) {
        var def = SPRITE_DEFS[i];
        var ax = (i % cols) * SPRITE_SIZE, ay = Math.floor(i / cols) * SPRITE_SIZE;
        SPRITE_RECTS[def.name] = { x: ax, y: ay, w: SPRITE_SIZE, h: SPRITE_SIZE };
        for (var y = 0; y < def.rows.length; y++) {
            var row = def.rows[y];
            for (var x = 0; x < row.length; x++) {
                var ch = row.charAt(x);
                if (ch === '.' || ch === ' ')
                    continue;
                var col = def.pal[ch];
                if (!col)
                    continue;
                g.fillStyle = col;
                g.fillRect(ax + x, ay + y, 1, 1);
            }
        }
    }
    spriteCount = n;
}
buildAtlas();
/* Tempel satu sprite atlas ke konteks tujuan (dipakai saat bake chunk,
   bukan per frame). Posisi dibulatkan ke piksel dunia oleh pemanggil. */
function drawSprite(g, name, dx, dy) {
    var r = SPRITE_RECTS[name];
    if (!r)
        return;
    g.drawImage(atlasCanvas, r.x, r.y, r.w, r.h, dx, dy, r.w, r.h);
}
