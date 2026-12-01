// ============================================================
//  WorldBox Mini — modul: src/core/types.ts
//  Tipe data inti: enum Tile + seluruh type/interface game.
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================

/**
 * WorldBox Mini — game dewa dunia (god simulator) ala WorldBox.
 * Ditulis 100% dengan TypeScript MODULAR: kodenya dipecah per folder & file
 * di src/ (core, world, entities, simulation, render, tools, ui) seperti
 * framework, lalu di-compile dengan tsc menjadi JavaScript per file di js/.
 *
 * Compile:  tsc -p tsconfig.json   (dari folder root project ini, mode --strict)
 */

// ---------- Tipe data inti ----------
type SpeciesId = 'manusia' | 'elf' | 'orc' | 'dwarf' | 'domba' | 'serigala';
type PresetId = 'kepulauan' | 'benua' | 'pangaea' | 'dataran';
type ToolCategory = 'terrain' | 'life' | 'power';
type ToolId =
  | 'land' | 'ocean' | 'sand' | 'forest' | 'mountain' | 'snow'
  | SpeciesId
  | 'rain' | 'lightning' | 'fire' | 'meteor' | 'bomb' | 'bless' | 'plague' | 'inspect';


enum Tile { Deep = 0, Water = 1, Sand = 2, Grass = 3, Forest = 4, Mountain = 5, Snow = 6 }

interface Point { x: number; y: number; }

interface SpeciesConfig {
  name: string;
  icon: string;
  color: string;
  skin: string;
  hp: number;
  speed: number;
  life: [number, number]; // rentang umur [min, max] dalam tahun game
  diet: 'plant' | 'meat';
  build: boolean;         // bisa mendirikan desa?
  hostile: SpeciesId[];   // spesies yang diburu / diserang
  pref: Tile[];           // medan favorit
}

interface Entity {
  sp: SpeciesId;
  x: number; y: number;   // posisi (koordinat tile, float)
  tx: number; ty: number; // target jalan
  hp: number; maxHp: number;
  age: number; maxAge: number;
  hunger: number;         // 0–100
  think: number; atkCd: number; reproCd: number;
  poison: number;         // sisa detik racun wabah
  village: number;        // id desa, -1 = liar
  wob: number;            // fase animasi goyang
  dead: boolean;
  preyRef?: Entity | null;
}

interface Village {
  id: number;
  name: string;
  sp: SpeciesId;
  x: number; y: number;
  color: string;
  houses: Point[];
  expandCd: number;
  foundedYear: number;
}

type Effect =
  | { kind: 'bolt'; pts: [number, number][]; t: number; max: number }
  | { kind: 'boom'; x: number; y: number; r: number; t: number; max: number };

interface Particle {
  x: number; y: number; vx: number; vy: number;
  t: number; max: number; color: string; size: number;
}

interface PopRecord { year: number; pop: number; }

interface ToolDef {
  id: ToolId;
  cat: ToolCategory;
  icon: string;
  name: string;
  desc: string;
}
