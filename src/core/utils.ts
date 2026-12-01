// ============================================================
//  WorldBox Mini — modul: src/core/utils.ts
//  Konstanta dunia (grid, tile), state tile, helper matematika & value-noise (fbm).
//  File ini global script TypeScript (tanpa import/export):
//  semua file di src/ di-compile BERSAMA mengikuti urutan
//  "files" di tsconfig.json, hasilnya di folder js/.
// ============================================================

const TW: number = 144, TH: number = 96, CELL: number = 8;
const DEEP: Tile = Tile.Deep, WATER: Tile = Tile.Water, SAND: Tile = Tile.Sand, GRASS: Tile = Tile.Grass,
      FOREST: Tile = Tile.Forest, MOUNT: Tile = Tile.Mountain, SNOW: Tile = Tile.Snow;
const TILE_NAME: string[] = ['Laut Dalam','Laut','Pasir','Padang Rumput','Hutan','Gunung','Salju'];
const tiles: Uint8Array = new Uint8Array(TW*TH);
const shade: Float32Array = new Float32Array(TW*TH);
const fireT: Float32Array = new Float32Array(TW*TH);
let seed: number = (Math.random()*1e9)|0;

function idx(x: number, y: number): number { return y*TW+x; }
function inB(x: number, y: number): boolean { return x>=0 && y>=0 && x<TW && y<TH; }
function tileAt(x: number, y: number): Tile { return inB(x,y) ? (tiles[idx(x,y)] as Tile) : WATER; }
function isWaterT(t: Tile): boolean { return t===DEEP || t===WATER; }
function isLandT(t: Tile): boolean { return t>=SAND; }
function flammable(t: Tile): boolean { return t===FOREST || t===GRASS; }
function rand(a: number, b: number): number { return a + Math.random()*(b-a); }
function irand(a: number, b: number): number { return Math.floor(rand(a,b+1)); }
function clamp(v: number, a: number, b: number): number { return v<a?a:(v>b?b:v); }
function dist2(ax: number, ay: number, bx: number, by: number): number { var dx=ax-bx, dy=ay-by; return dx*dx+dy*dy; }

/* value noise */
function hash2(x: number, y: number): number {
  var n = (x*374761393 + y*668265263 + seed*974634211) | 0;
  n = Math.imul(n ^ (n>>>13), 1274126177);
  return ((n ^ (n>>>16))>>>0) / 4294967295;
}
function vnoise(x: number, y: number): number {
  var xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi;
  var u=xf*xf*(3-2*xf), v=yf*yf*(3-2*yf);
  var a=hash2(xi,yi), b=hash2(xi+1,yi), c=hash2(xi,yi+1), d=hash2(xi+1,yi+1);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
function fbm(x: number, y: number, oct: number): number {
  var s=0, amp=0.5, f=1, tot=0;
  for(var i=0;i<oct;i++){ s += vnoise(x*f,y*f)*amp; tot+=amp; amp*=0.5; f*=2.1; }
  return s/tot;
}
