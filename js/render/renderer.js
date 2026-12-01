"use strict";
// ============================================================
//  WorldBox Mini — modul: js/render/renderer.js  (HASIL COMPILE — jangan edit langsung)
//  Render canvas utama: kamera zoom/pan, tile, mode blok ala Minecraft saat zoom dekat,
//  wilayah desa, rumah, api, makhluk, efek & partikel.
//  Edit file TypeScript-nya di src/render/renderer.ts lalu compile ulang:
//  tsc -p tsconfig.json   (dari folder root project ini)
//  Classic script: semua modul berbagi scope global, dimuat berurutan.
// ============================================================
// ============================================================
//  WorldBox Mini — modul: src/render/renderer.ts
//  Render canvas utama: kamera zoom/pan, tile, mode blok ala Minecraft saat zoom dekat,
//  wilayah desa, rumah, api, makhluk, efek & partikel.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
let shakeT = 0;
// ---------- Mode blok ala Minecraft (aktif saat zoom >= 2x) ----------
// Tiap tile digambar ulang jadi "blok": ada garis kotak, tekstur piksel,
// blok rumput pakai lapisan tanah, pohon balok, gunung batu berundak.
function drawBlockTile(g, x, y) {
    var t = tiles[idx(x, y)], s = shade[idx(x, y)];
    var px = x * CELL, py = y * CELL;
    var cols = TILE_COLORS[t];
    var base = cols[Math.min(2, (s * 3) | 0)];
    g.fillStyle = base;
    g.fillRect(px, py, CELL, CELL);
    var h1 = hash2(x * 7 + 3, y * 7 + 9), h2 = hash2(x * 13 + 5, y * 3 + 1);
    if (t === GRASS || t === FOREST) {
        // bintik rumput piksel
        g.fillStyle = 'rgba(28,92,32,.5)';
        g.fillRect(px + (h1 * 5 | 0), py + (h2 * 5 | 0), 2, 2);
        g.fillRect(px + (h2 * 6 | 0), py + (h1 * 6 | 0), 1, 2);
        g.fillStyle = 'rgba(190,240,160,.35)';
        g.fillRect(px + (h2 * 5 | 0) + 1, py + (h1 * 4 | 0), 2, 1);
        // lapisan tanah di tepi bawah blok (nuansa blok rumput Minecraft)
        g.fillStyle = '#7a5230';
        g.fillRect(px, py + CELL - 2, CELL, 2);
        g.fillStyle = '#654321';
        g.fillRect(px + (h1 * 6 | 0), py + CELL - 2, 2, 1);
        g.fillRect(px + (h2 * 6 | 0), py + CELL - 1, 1, 1);
        if (t === FOREST) {
            // pohon balok: batang cokelat + tajuk kotak berlapis
            g.fillStyle = '#6b4423';
            g.fillRect(px + 3, py + 5, 2, 3);
            g.fillStyle = '#2c6e31';
            g.fillRect(px + 1, py + 0, 6, 5);
            g.fillStyle = '#3d8a44';
            g.fillRect(px + 2, py + 1, 4, 3);
            g.fillStyle = '#57ab4f';
            g.fillRect(px + 2 + (h1 * 3 | 0), py + 1, 2, 2);
        }
    }
    else if (t === SAND) {
        g.fillStyle = 'rgba(160,125,55,.45)';
        g.fillRect(px + (h1 * 6 | 0), py + (h2 * 6 | 0), 2, 1);
        g.fillRect(px + (h2 * 6 | 0), py + (h1 * 6 | 0), 1, 1);
        g.fillStyle = 'rgba(255,246,200,.5)';
        g.fillRect(px + (h1 * 5 | 0) + 2, py + (h2 * 5 | 0), 2, 1);
    }
    else if (t === MOUNT) {
        // batu berundak + retakan + topi salju kotak
        g.fillStyle = 'rgba(52,52,60,.4)';
        g.fillRect(px + 1, py + 5, 3, 1);
        g.fillRect(px + 5, py + 2, 1, 3);
        g.fillStyle = 'rgba(200,200,210,.35)';
        g.fillRect(px + (h1 * 5 | 0), py + (h2 * 4 | 0), 2, 1);
        g.fillStyle = '#f2f6f9';
        g.fillRect(px + 2, py, 4, 2);
        g.fillRect(px + 3, py + 2, 2, 1);
    }
    else if (t === SNOW) {
        g.fillStyle = 'rgba(150,180,210,.45)';
        g.fillRect(px + (h1 * 6 | 0), py + (h2 * 6 | 0), 2, 1);
        g.fillRect(px + (h2 * 5 | 0), py + (h1 * 5 | 0) + 2, 1, 1);
    }
    else if (t === WATER || t === DEEP) {
        g.fillStyle = 'rgba(255,255,255,.30)';
        var wy = py + 2 + (h1 * 4 | 0);
        g.fillRect(px + 1 + (h2 * 3 | 0), wy, 3, 1);
        if (h2 > 0.55)
            g.fillRect(px + 4, py + 6, 2, 1);
        g.fillStyle = 'rgba(10,40,90,.25)';
        g.fillRect(px, py + CELL - 1, CELL, 1);
    }
    // garis kotak antar-blok
    g.strokeStyle = 'rgba(0,0,0,.13)';
    g.lineWidth = 0.6;
    g.strokeRect(px + 0.3, py + 0.3, CELL - 0.6, CELL - 0.6);
    if (fireT[idx(x, y)] > 0) {
        g.fillStyle = 'rgba(30,18,8,.45)';
        g.fillRect(px, py, CELL, CELL);
    }
}
function drawHouse(g, hx, hy, detail) {
    var px = hx * CELL, py = hy * CELL;
    if (detail) {
        // rumah balok: dinding kayu, atap berundak, pintu & jendela menyala
        g.fillStyle = 'rgba(0,0,0,.18)';
        g.fillRect(px, py + 7, 8, 1);
        g.fillStyle = '#a9743f';
        g.fillRect(px + 1, py + 3, 6, 5);
        g.fillStyle = '#7a5230';
        g.fillRect(px + 1, py + 5, 6, 1);
        g.fillStyle = '#8f2f27';
        g.fillRect(px, py + 2, 8, 2);
        g.fillStyle = '#b03a2e';
        g.fillRect(px + 1, py + 0, 6, 2);
        g.fillStyle = '#d84a47';
        g.fillRect(px + 2, py - 1, 4, 1);
        g.fillStyle = '#4a2c14';
        g.fillRect(px + 3, py + 5, 2, 3);
        g.fillStyle = 'rgba(255,220,130,.95)';
        g.fillRect(px + 6, py + 4, 1, 2);
        g.fillRect(px + 1, py + 4, 1, 2);
    }
    else {
        g.fillStyle = '#7a5230';
        g.fillRect(px + 1, py + 3, 6, 5);
        g.fillStyle = '#b03a2e';
        g.beginPath();
        g.moveTo(px, py + 3);
        g.lineTo(px + 4, py);
        g.lineTo(px + 8, py + 3);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(255,220,130,.95)';
        g.fillRect(px + 3, py + 5, 2, 3);
    }
}
function drawEntityBlocky(g, e, px, py, s, bob) {
    var cfg = SPECIES[e.sp];
    // bayangan kotak di tanah
    g.fillStyle = 'rgba(0,0,0,.20)';
    g.fillRect(px - 3 * s, py + 3.4 * s, 6 * s, 1.4 * s);
    if (e.sp === 'domba') {
        g.fillStyle = '#eceade';
        g.fillRect(px - 3.2 * s, py - 1.6 * s + bob * 0.3, 6.4 * s, 4.4 * s);
        g.fillStyle = '#f7f7f2';
        g.fillRect(px - 3.2 * s, py - 2.6 * s + bob * 0.3, 6.4 * s, 1.6 * s);
        g.fillStyle = '#3a3a3a';
        g.fillRect(px + 2.4 * s, py - 1.8 * s + bob * 0.3, 2.6 * s, 3 * s);
        g.fillStyle = '#fff';
        g.fillRect(px + 3.6 * s, py - 0.9 * s + bob * 0.3, 0.9 * s, 0.9 * s);
    }
    else if (e.sp === 'serigala') {
        g.fillStyle = '#79828d';
        g.fillRect(px - 3.8 * s, py - 1.2 * s + bob * 0.3, 7 * s, 3.6 * s);
        g.fillStyle = '#98a2ad';
        g.fillRect(px - 3.8 * s, py - 1.2 * s + bob * 0.3, 7 * s, 1.2 * s);
        g.fillStyle = '#5d656f';
        g.fillRect(px + 2.8 * s, py - 2.6 * s + bob * 0.3, 3 * s, 3 * s);
        g.fillStyle = '#e0483e';
        g.fillRect(px + 4.6 * s, py - 1.6 * s + bob * 0.3, 0.9 * s, 0.9 * s);
        g.fillStyle = '#5d656f';
        g.fillRect(px - 5 * s, py - 2 * s + bob * 0.3, 1.6 * s, 1.6 * s);
    }
    else {
        // humanoid balok: kepala kotak + mata piksel + badan kotak + kaki
        g.fillStyle = cfg.color;
        g.fillRect(px - 2.2 * s, py - 0.4 * s + bob * 0.3, 4.4 * s, 3.6 * s);
        g.fillStyle = 'rgba(0,0,0,.22)';
        g.fillRect(px - 2.2 * s, py + 3.2 * s, 1.8 * s, 1.8 * s);
        g.fillRect(px + 0.4 * s, py + 3.2 * s, 1.8 * s, 1.8 * s);
        g.fillStyle = cfg.skin;
        g.fillRect(px - 2.1 * s, py - 4.4 * s + bob * 0.3, 4.2 * s, 4.2 * s);
        g.fillStyle = '#20242a';
        g.fillRect(px - 1.3 * s, py - 2.6 * s + bob * 0.3, 0.8 * s, 1.1 * s);
        g.fillRect(px + 0.6 * s, py - 2.6 * s + bob * 0.3, 0.8 * s, 1.1 * s);
        if (e.sp === 'dwarf') {
            g.fillStyle = '#8a4b1d';
            g.fillRect(px - 2.1 * s, py - 1.5 * s + bob * 0.3, 4.2 * s, 1.5 * s);
        }
        if (e.sp === 'elf') {
            g.fillStyle = '#2c7a45';
            g.fillRect(px - 2.1 * s, py - 5.6 * s + bob * 0.3, 4.2 * s, 1.4 * s);
            g.fillRect(px - 0.7 * s, py - 6.8 * s + bob * 0.3, 1.4 * s, 1.2 * s);
        }
        if (e.sp === 'orc') {
            g.fillStyle = '#fff';
            g.fillRect(px - 1.6 * s, py - 1.1 * s + bob * 0.3, 0.7 * s, 1 * s);
            g.fillRect(px + 1 * s, py - 1.1 * s + bob * 0.3, 0.7 * s, 1 * s);
        }
    }
}
function render() {
    var detail = isDetailZoom();
    ctx.save();
    ctx.fillStyle = '#1d4e89';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    if (shakeT > 0) {
        ctx.translate(rand(-1, 1) * shakeT * 7, rand(-1, 1) * shakeT * 7);
    }
    ctx.scale(camZoom, camZoom);
    ctx.translate(-camCX, -camCY);
    if (detail) {
        ctx.imageSmoothingEnabled = false; // blok harus tajam kotak-kotak, tidak blur
        ctx.drawImage(detailCanvas, 0, 0);
    }
    else {
        ctx.drawImage(tileCanvas, 0, 0);
    }
    // village territories
    villages.forEach(function (v) {
        ctx.beginPath();
        ctx.arc(v.x * CELL + 4, v.y * CELL + 4, 46, 0, Math.PI * 2);
        ctx.fillStyle = hexA(v.color, 0.10);
        ctx.fill();
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5 / Math.max(1, camZoom * 0.6);
        ctx.strokeStyle = hexA(v.color, 0.55);
        ctx.stroke();
        ctx.setLineDash([]);
    });
    // houses
    villages.forEach(function (v) {
        v.houses.forEach(function (h) { drawHouse(ctx, h.x, h.y, detail); });
    });
    // fire flames
    var fx0 = 0, fy0 = 0, fx1 = TW - 1, fy1 = TH - 1;
    if (detail) {
        var vr2 = visibleRange();
        fx0 = vr2.x0; fy0 = vr2.y0; fx1 = vr2.x1; fy1 = vr2.y1;
    }
    for (var y = fy0; y <= fy1; y++)
        for (var x = fx0; x <= fx1; x++) {
            if (fireT[idx(x, y)] > 0) {
                var fx = x * CELL + 4, fy = y * CELL + 4, fl = 2.5 + Math.sin(performance.now() / 90 + x * 1.7 + y) * 1.1;
                if (detail)
                    fl *= 1.35;
                ctx.fillStyle = 'rgba(255,120,30,.9)';
                ctx.beginPath();
                ctx.arc(fx, fy, fl, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(255,205,60,.95)';
                ctx.beginPath();
                ctx.arc(fx, fy - 1, fl * 0.55, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    // entities
    entities.forEach(function (e) {
        var cfg = SPECIES[e.sp];
        var px = e.x * CELL + 4, py = e.y * CELL + 4;
        var baby = e.age < 3;
        var s = baby ? 0.62 : 1;
        var bob = Math.sin(e.wob) * 0.7;
        if (detail) {
            drawEntityBlocky(ctx, e, px, py, s * 1.15, bob);
        }
        else if (e.sp === 'domba') {
            ctx.fillStyle = '#f7f7f2';
            ctx.beginPath();
            ctx.arc(px, py + bob * 0.4, 3.4 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#3a3a3a';
            ctx.beginPath();
            ctx.arc(px + 2.6 * s, py - 1 + bob * 0.4, 1.5 * s, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (e.sp === 'serigala') {
            ctx.fillStyle = '#79828d';
            ctx.beginPath();
            ctx.ellipse(px, py + bob * 0.4, 3.8 * s, 2.4 * s, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#5d656f';
            ctx.beginPath();
            ctx.arc(px + 3.4 * s, py - 1.2 + bob * 0.4, 1.7 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#e0483e';
            ctx.fillRect(px + 3.8 * s, py - 1.6 + bob * 0.4, 1, 1);
        }
        else {
            // humanoid: body (village/faction color) + head
            ctx.fillStyle = cfg.color;
            ctx.fillRect(px - 2 * s, py - 0.5 + bob * 0.3, 4 * s, 4.4 * s);
            ctx.fillStyle = cfg.skin;
            ctx.beginPath();
            ctx.arc(px, py - 2.4 * s + bob * 0.3, 2.1 * s, 0, Math.PI * 2);
            ctx.fill();
            if (e.sp === 'dwarf') {
                ctx.fillStyle = '#8a4b1d';
                ctx.fillRect(px - 2 * s, py - 1.6 * s + bob * 0.3, 4 * s, 1.6 * s);
            }
            if (e.sp === 'elf') {
                ctx.fillStyle = '#2c7a45';
                ctx.beginPath();
                ctx.moveTo(px - 2.2 * s, py - 3.6 * s + bob * 0.3);
                ctx.lineTo(px, py - 6 * s + bob * 0.3);
                ctx.lineTo(px + 2.2 * s, py - 3.6 * s + bob * 0.3);
                ctx.closePath();
                ctx.fill();
            }
            if (e.sp === 'orc') {
                ctx.fillStyle = '#5d1f16';
                ctx.fillRect(px - 2.4 * s, py + 0.4 * s, 1.4 * s, 3 * s);
                ctx.fillRect(px + 1 * s, py + 0.4 * s, 1.4 * s, 3 * s);
            }
        }
        if (e.poison > 0) {
            ctx.fillStyle = 'rgba(140,220,80,.9)';
            ctx.beginPath();
            ctx.arc(px + 3, py - 5, 1.4, 0, Math.PI * 2);
            ctx.fill();
        }
        if (e.hp < e.maxHp * 0.55) {
            ctx.fillStyle = 'rgba(0,0,0,.45)';
            ctx.fillRect(px - 3.5, py - 7.5, 7, 1.8);
            ctx.fillStyle = e.hp < e.maxHp * 0.28 ? '#e0483e' : '#e9b949';
            ctx.fillRect(px - 3.5, py - 7.5, 7 * clamp(e.hp / e.maxHp, 0, 1), 1.8);
        }
    });
    // village labels (ukuran dikecilkan relatif saat zoom supaya tetap terbaca)
    ctx.textAlign = 'center';
    var labelScale = Math.pow(camZoom, 0.55);
    villages.forEach(function (v) {
        var fs = 10 / labelScale;
        ctx.font = '700 ' + fs + 'px "Plus Jakarta Sans", sans-serif';
        var label = '🏘️ ' + v.name;
        var w = ctx.measureText(label).width + 10 / labelScale;
        var lh = 14 / labelScale;
        ctx.fillStyle = 'rgba(10,16,12,.72)';
        roundRect(ctx, v.x * CELL + 4 - w / 2, v.y * CELL - 12 - lh, w, lh, 7 / labelScale);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(label, v.x * CELL + 4, v.y * CELL - 12 - lh * 0.25);
    });
    // effects
    effects.forEach(function (fx) {
        var k = fx.t / fx.max;
        if (fx.kind === 'bolt') {
            ctx.strokeStyle = 'rgba(255,240,160,' + (1 - k) + ')';
            ctx.lineWidth = 2.4 / Math.max(1, camZoom * 0.6);
            ctx.beginPath();
            fx.pts.forEach(function (p, i) { if (i === 0)
                ctx.moveTo(p[0], p[1]);
            else
                ctx.lineTo(p[0], p[1]); });
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k) * 0.8 + ')';
            ctx.lineWidth = 1 / Math.max(1, camZoom * 0.6);
            ctx.stroke();
        }
        else if (fx.kind === 'boom') {
            var r = fx.r * CELL * (0.4 + k * 0.9);
            ctx.beginPath();
            ctx.arc(fx.x * CELL + 4, fx.y * CELL + 4, r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,140,40,' + (0.55 * (1 - k)) + ')';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(fx.x * CELL + 4, fx.y * CELL + 4, r * 0.55, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,225,150,' + (0.8 * (1 - k)) + ')';
            ctx.fill();
        }
    });
    particles.forEach(function (p) {
        ctx.globalAlpha = 1 - p.t / p.max;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x * CELL + 4 - p.size / 2, p.y * CELL + 4 - p.size / 2, p.size, p.size);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
    if (shakeT > 0)
        shakeT = Math.max(0, shakeT - 0.03);
}
function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
}
function hexA(hex, a) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
}
