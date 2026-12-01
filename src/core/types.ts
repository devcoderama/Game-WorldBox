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
 * Compile:  tsc -p tsconfig.json   (dari folder assets/, mode --strict)
 */

// ---------- Tipe data inti ----------
type SpeciesId = 'manusia' | 'elf' | 'orc' | 'dwarf' | 'domba' | 'serigala'
  | 'halfling' | 'goblin' | 'elfkelam' | 'lupin' | 'drakon'; // FASE 9: 5 ras cerdas baru (definisi di entities/races.ts)
type PresetId = 'kepulauan' | 'benua' | 'pangaea' | 'dataran';
type ToolCategory = 'terrain' | 'life' | 'power';
type ToolId =
  | 'land' | 'ocean' | 'sand' | 'forest' | 'mountain' | 'snow'
  | SpeciesId
  | 'rain' | 'lightning' | 'fire' | 'meteor' | 'bomb' | 'bless' | 'plague' | 'inspect'
  | 'gempa' | 'tornado' | 'banjir' | 'benih' | 'ilham' | 'wahyu' | 'damaikan' | 'adu' | 'era'
  // FASE 13: alat dewa Ras & Role (tab Kekuatan Dewa) — jalur court.ts /
  // sainthood.ts / roles.ts, hormati saklar Hukum Dunia & kuota.
  | 'angkatRaja' | 'anugerahi' | 'sucikan' | 'kontrakMaut' | 'cabutPeran';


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
  // Tabel siklus hidup (Bagian 7) — semua dalam TAHUN:
  adultAge: number;       // usia dewasa
  gestYears: number;      // lama hamil
  gapYears: number;       // jeda antar kelahiran
  twinChance: number;     // peluang kembar (serigala: isi 2–4 anak)
}

/* Sifat individu (Bagian 7) — 0..2 per makhluk, 40% diwariskan. */
type TraitId = 'kuat' | 'lincah' | 'subur' | 'rakus' | 'bijak' | 'pemberani' | 'penakut' | 'tahanpenyakit' | 'saleh';

/* FASE 8 (Ras & Role): ID role & kemampuan. Definisi datanya ada di
   entities/roles.ts (ROLE_DEFS) & entities/abilities.ts (ABILITY_DEFS);
   definisi ras di entities/races.ts (RACE_DEFS, id ras = id spesies).
   Di Fase 8 ini baru fondasi data — belum ada perilaku yang membaca
   role/kemampuan; pengisian & efeknya menyusul di Fase 10–12. */
type RoleId =
  | 'raja' | 'bangsawan' | 'penasihat' | 'panglima'                       // penguasa
  | 'prajurit' | 'pemanah' | 'ksatria' | 'berserker' | 'pengawal'        // militer
  | 'penyihir' | 'penyihirAgung' | 'druid' | 'penyihirHitam' | 'alkemis' // gaib
  | 'pendeta' | 'santo' | 'nabi' | 'inkuistor'                           // religi
  | 'pembunuh' | 'pencuri' | 'matamata' | 'bandit'                       // bayangan
  | 'pahlawan' | 'tiran'                                                 // legenda
  | 'pujangga' | 'pandaiBesi'                                            // budaya
  | 'paladin' | 'pemanahAgung' | 'penjagaHutan'                          // khas: manusia, elf
  | 'penambangAgung' | 'pandaiBesiAgung'                                 // khas: dwarf
  | 'panglimaPerang' | 'dukunOrc'                                        // khas: orc
  | 'juruMasak' | 'pencuriUlung'                                         // khas: halfling
  | 'peledak' | 'dukunGoblin' | 'rajaGoblin'                             // khas: goblin
  | 'bayangan' | 'pemintalKutukan'                                       // khas: elf kelam
  | 'alfa' | 'pemburuKawanan'                                            // khas: lupin
  | 'pawangApi' | 'tetuaNaga';                                           // khas: drakon
type AbilityId = string; // id kemampuan bebas; definisi di ABILITY_DEFS
type JobId = 'takada' | 'petani' | 'penebang' | 'penambang' | 'pembangun' | 'pedagang' | 'prajurit' | 'pendeta' | 'cendekia';

interface Entity {
  sp: SpeciesId;
  x: number; y: number;   // posisi (koordinat tile, float)
  tx: number; ty: number; // target jalan
  hp: number; maxHp: number;
  age: number; maxAge: number;
  hunger: number;         // 0–100
  think: number; atkCd: number; reproCd: number; // reproCd dalam TAHUN (Fase 1)
  poison: number;         // sisa detik racun wabah (warisan alat lama)
  village: number;        // id permukiman, -1 = liar
  wob: number;            // fase animasi goyang
  dead: boolean;
  preyRef?: Entity | null;
  // Fase 2+: siklus hidup & identitas
  sex: number;            // 0 = betina, 1 = jantan
  preg: number;           // sisa tahun kehamilan (0 = tidak hamil)
  traits: TraitId[];
  name: string;           // nama individu dari bahasa (spesies cerdas)
  clanId: number;         // klan/marga, -1 = tanpa klan
  job: JobId;
  // Fase 5: penyakit (sickId 0 = sehat, 1 demam, 2 wabah, 3 racun rawa)
  sickId: number;
  sickPhase: number;      // 0 = -, 1 = inkubasi, 2 = sakit
  sickT: number;          // sisa bulan pada fase saat ini
  sickWillDie: boolean;   // hasil undian kematian penyakit ini
  immuneT: number;        // sisa tahun kebal setelah sembuh
  grazeMult: number;      // faktor hasil merumput (kerumunan), dihitung per siklus pikir
  // Fase 8: fondasi role — data saja, belum dibaca perilaku mana pun.
  // Diisi default TANPA undian RNG di spawnCritter supaya hash dunia
  // dengan saklar baru mati identik dengan baseline sebelum Fase 8.
  role: RoleId | '';      // '' = tanpa role (hewan tidak pernah punya role)
  roleTier: number;       // tingkat role 1–5 (0 = tanpa role)
  roleXp: number;         // pengalaman role menuju tingkat berikutnya
  mana: number;           // mana saat ini (role gaib)
  manaMax: number;        // mana maksimum (bakat sihir ras × tingkat)
  abilityCd: Record<string, number>; // sisa cooldown per AbilityId, dalam TAHUN
  // Fase 10: 3 perbuatan terakhir pemegang role (teks siap tampil untuk
  // inspeksi; diisi roles.ts lewat addDeed — tanpa undian RNG).
  deeds: string[];
  // Fase 11: kemampuan role — semua diisi default TANPA undian RNG di
  // spawnCritter (ekuivalensi baseline saklar mati tetap terjaga).
  school: string;         // aliran sihir role gaib: '' | 'api' | 'petir' | 'cahaya' | 'alam' | 'kegelapan' (deterministik dari ras+sifat, abilities.ts)
  fxAtk: number;          // pengali serang sementara dari kemampuan (kutuk/berkat amarah/aura gugur) — 1 = netral
  fxDef: number;          // pengali damage DITERIMA sementara — 1 = netral, <1 = lebih tahan
  fxUntil: number;        // tahun (yearFloat) berakhirnya fxAtk/fxDef; 0 = tidak ada efek aktif
  blessUntil: number;     // tahun berakhirnya berkat pendeta (tahan penyakit ringan + moral); 0 = tidak diberkati
  stash: number;          // rampasan koin yang dibawa bandit (mata uang stashCur) — bagian dari invarian uang economy.ts
  stashCur: number;       // currencyId rampasan; -1 = tidak membawa rampasan
  // Fase 12: penghitung perbuatan untuk peristiwa Santo & Pahlawan —
  // konstanta 0 di spawnCritter, TANPA undian RNG (ekuivalensi terjaga).
  careDeeds: number;      // kali merawat orang sakit / menyelamatkan yang sekarat (bahan kandidat santo)
  heroDeeds: number;      // perbuatan luar biasa: menumbangkan musuh kuat, selamat dari wabah (bahan pahlawan)
}

/* Village dikembangkan menjadi Settlement (Bagian 19) — nama tipe
   dipertahankan demi kompatibilitas modul lama. */
interface Village {
  id: number;
  name: string;
  sp: SpeciesId;
  x: number; y: number;
  color: string;
  houses: Point[];
  expandCd: number;       // dalam TAHUN (Fase 1)
  foundedYear: number;
  // Fase 3+: permukiman & ekonomi
  tier: number;           // 0 Kemah, 1 Desa, 2 Kota kecil, 3 Kota, 4 Ibu kota
  stock: { food: number; wood: number; stone: number; iron: number; gold: number };
  wallet: number;         // dompet rakyat (koin mata uang kerajaannya)
  foreign: Record<number, number>; // simpanan koin asing: currencyId -> jumlah
  kingdomId: number;      // -1 = merdeka / belum berkerajaan
  languageId: number;     // -1 = belum tercatat
  drift: number;          // pergeseran bahasa 0..1
  religionId: number;     // -1 = belum ada agama mayoritas
  piety: number;          // kesalehan 0..100
  cultureId: number;      // -1 = belum tercatat
  loyalty: number;        // 0..100 ke kerajaan
  loyaltyLowYears: number;
  starveMonths: number;   // bulan berturut tanpa makanan
  noDefendMonths: number; // bulan tanpa pembela (penaklukan)
  flags: { market: boolean; temple: boolean; library: boolean; walls: boolean; barracks: boolean; palace: boolean; mageTower: boolean }; // mageTower: FASE 11 — Menara Penyihir (permukiman Kota+ berpenghuni penyihir)
  ruin: boolean;
}

interface Clan { id: number; name: string; sp: SpeciesId; }

interface Kingdom {
  id: number;
  name: string;
  sp: SpeciesId;
  capitalId: number;      // settlement id ibu kota
  rulerId: number;        // entity index tidak stabil — simpan nama+clan; rulerName untuk tampilan
  rulerName: string;
  clanId: number;
  currencyId: number;     // -1 = barter
  treasury: number;       // kas kerajaan (koin mata uangnya sendiri)
  taxRate: number;        // 0..0.4
  religionId: number;
  languageId: number;
  cultureId: number;
  leaderTrait: string;    // Adil | Serakah | Agresif | Diplomatis | Saleh | Cendekia
  warExhaustion: number;  // 0..100
  foundedYear: number;
}

interface Currency {
  id: number;
  name: string;
  symbol: string;
  color: string;
  issuerId: number;       // kingdom id
  circulating: number;
  goldReserve: number;
  dead: boolean;          // penerbit runtuh — nilai menyusut sampai hilang
}

interface Language {
  id: number;
  name: string;
  parentId: number;       // -1 = proto
  sp: SpeciesId;
  consonants: string[];
  vowels: string[];
  bornYear: number;
  extinct: boolean;
}

interface Religion {
  id: number;
  name: string;
  parentId: number;       // -1 = agama asal, >=0 = skisma dari
  domain: string;         // Dewa Kasih | Dewa Langit | Dewa Panen | Dewa Api | Dewa Kematian | Dewa Laut
  symbol: string;
  tenets: string[];       // 2–3 ajaran
  bornYear: number;
  extinct: boolean;
}

interface Culture {
  id: number;
  name: string;
  sp: SpeciesId;
  traits: string[];       // 2 ciri
  researchPoints: number;
  techTier: number;       // 0 Batu, 1 Perunggu, 2 Besi, 3 Aksara, 4 Kejayaan
}

type RelationStatus = 'damai' | 'aliansi' | 'perang' | 'gencatan';
interface Relation {
  opinion: number;        // -100..100
  status: RelationStatus;
  truceUntil: number;     // tahun berakhirnya gencatan
  warYears: number;
  casualtiesA: number;    // korban pihak pertama sejak perang mulai
  casualtiesB: number;
  tradeYears: number;     // akumulasi bonus dagang
  pastWar: number;        // sisa penalti bekas perang (pulih 1/tahun)
  grievance?: number;     // FASE 12: dendam peristiwa (pembunuhan, penodaan relik, intrik) — pulih grievanceDecay/tahun; field opsional agar simpanan lama tetap terbaca
}

interface ActiveEvent {
  kind: string;           // jenis bencana aktif / terjadwal
  x: number; y: number;
  radius: number;
  monthsLeft: number;
  scheduled: boolean;     // true = peringatan, belum terjadi
}

interface LogEntry { year: number; html: string; cat: string; }

type Effect =
  | { kind: 'bolt'; pts: [number, number][]; t: number; max: number }
  | { kind: 'boom'; x: number; y: number; r: number; t: number; max: number };

interface Particle {
  x: number; y: number; vx: number; vy: number;
  t: number; max: number; color: string; size: number;
}

interface PopRecord { year: number; pop: number; per?: Record<string, number>; } // per: FASE 13 — populasi per ras cerdas untuk garis grafik (opsional agar simpanan lama tetap terbaca)

interface ToolDef {
  id: ToolId;
  cat: ToolCategory;
  icon: string;
  name: string;
  desc: string;
}
