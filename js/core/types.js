"use strict";
// ============================================================
//  WorldBox Mini — modul: js/core/types.js  (HASIL COMPILE — jangan edit langsung)
//  Tipe data inti: enum Tile + seluruh type/interface game.
//  Edit file TypeScript-nya di src/core/types.ts lalu compile ulang:
//  tsc -p tsconfig.json   (dari folder root project ini)
//  Classic script: semua modul berbagi scope global, dimuat berurutan.
// ============================================================
// ============================================================
//  WorldBox Mini — modul: src/core/types.ts
//  Tipe data inti: enum Tile + seluruh type/interface game.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================
var Tile;
(function (Tile) {
    Tile[Tile["Deep"] = 0] = "Deep";
    Tile[Tile["Water"] = 1] = "Water";
    Tile[Tile["Sand"] = 2] = "Sand";
    Tile[Tile["Grass"] = 3] = "Grass";
    Tile[Tile["Forest"] = 4] = "Forest";
    Tile[Tile["Mountain"] = 5] = "Mountain";
    Tile[Tile["Snow"] = 6] = "Snow";
})(Tile || (Tile = {}));
