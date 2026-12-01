"use strict";
// ============================================================
//  WorldBox Mini — modul: js/render/renderer.js  (HASIL COMPILE — jangan edit langsung)
//  Render canvas utama: tile, wilayah desa, rumah, api, makhluk, efek & partikel.
//  Edit file TypeScript-nya di src/render/renderer.ts lalu compile ulang:
//  tsc -p tsconfig.json   (dari folder root project ini)
//  Classic script: semua modul berbagi scope global, dimuat berurutan.
// ============================================================
// ============================================================
//  WorldBox Mini — modul: src/render/renderer.ts
//  Render canvas utama: tile, wilayah desa, rumah, api, makhluk, efek & partikel.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
let shakeT = 0;
function render() {
    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (shakeT > 0) {
        ctx.translate(rand(-1, 1) * shakeT * 7, rand(-1, 1) * shakeT * 7);
    }
    ctx.drawImage(tileCanvas, 0, 0);
    // village territories
    villages.forEach(function (v) {
        ctx.beginPath();
        ctx.arc(v.x * CELL + 4, v.y * CELL + 4, 46, 0, Math.PI * 2);
        ctx.fillStyle = hexA(v.color, 0.10);
        ctx.fill();
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = hexA(v.color, 0.55);
        ctx.stroke();
        ctx.setLineDash([]);
    });
    // houses
    villages.forEach(function (v) {
        v.houses.forEach(function (h) {
            var px = h.x * CELL, py = h.y * CELL;
            ctx.fillStyle = '#7a5230';
            ctx.fillRect(px + 1, py + 3, 6, 5);
            ctx.fillStyle = '#b03a2e';
            ctx.beginPath();
            ctx.moveTo(px, py + 3);
            ctx.lineTo(px + 4, py);
            ctx.lineTo(px + 8, py + 3);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(255,220,130,.95)';
            ctx.fillRect(px + 3, py + 5, 2, 3);
        });
    });
    // fire flames
    for (var y = 0; y < TH; y++)
        for (var x = 0; x < TW; x++) {
            if (fireT[idx(x, y)] > 0) {
                var fx = x * CELL + 4, fy = y * CELL + 4, fl = 2.5 + Math.sin(performance.now() / 90 + x * 1.7 + y) * 1.1;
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
        if (e.sp === 'domba') {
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
    // village labels
    ctx.textAlign = 'center';
    villages.forEach(function (v) {
        ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
        var label = '🏘️ ' + v.name;
        var w = ctx.measureText(label).width + 10;
        ctx.fillStyle = 'rgba(10,16,12,.72)';
        roundRect(ctx, v.x * CELL + 4 - w / 2, v.y * CELL - 26, w, 14, 7);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(label, v.x * CELL + 4, v.y * CELL - 15.5);
    });
    // effects
    effects.forEach(function (fx) {
        var k = fx.t / fx.max;
        if (fx.kind === 'bolt') {
            ctx.strokeStyle = 'rgba(255,240,160,' + (1 - k) + ')';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            fx.pts.forEach(function (p, i) { if (i === 0)
                ctx.moveTo(p[0], p[1]);
            else
                ctx.lineTo(p[0], p[1]); });
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k) * 0.8 + ')';
            ctx.lineWidth = 1;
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
