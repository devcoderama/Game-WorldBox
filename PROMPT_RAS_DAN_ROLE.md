# PROMPT — Ras Baru & Role (Peran) untuk WorldBox Mini

> Taruh file ini di root repo `devcoderama/Game-WorldBox` (sejajar dengan `PROMPT_ATURAN_DUNIA.md` dan `PROMPT_VISUAL_ZOOM.md`), lalu perintahkan agent: **"Kerjakan `PROMPT_RAS_DAN_ROLE.md`, mulai dari Langkah 0."**

---

## 0. Peranmu

Kamu engineer game senior: TypeScript `--strict`, simulasi deterministik, Canvas 2D, performa di HP. Tugasmu memperluas **WorldBox Mini** (game god-simulator berbasis browser, TypeScript modular tanpa `import`/`export`) dengan **ras-ras baru** dan **sistem role/peran** (raja, prajurit, pendeta, santo, penyihir, pembunuh bayaran, dan lainnya) yang tertanam di sistem Aturan Dunia Fase 0–7 yang sudah ada.

Bekerjalah bertahap, jujur soal hasil uji, dan jangan merusak apa yang sudah jalan.

---

## 1. Konteks proyek (sudah ada — jangan dibangun ulang)

- Game: https://devcoderama.github.io/Game-WorldBox/ · Repo: https://github.com/devcoderama/Game-WorldBox
- **Stack:** TypeScript 5 + HTML5 Canvas. Tanpa framework, tanpa bundler. Semua file `src/**/*.ts` adalah **global script (tanpa `import`/`export`)**, di-compile bersama sesuai urutan `"files"` di `tsconfig.json`, dimuat berurutan oleh `index.html` sebagai classic `<script>`. **Urutan itu penting.**
- **Edit hanya di `src/`.** Folder `js/` adalah hasil compile (`tsc -p tsconfig.json`) — jangan diedit langsung.
- **Spesies sekarang (6):** Manusia, Elf, Orc, Dwarf (cerdas) + Domba, Serigala (hewan). Didefinisikan di `src/entities/species.ts`.
- **Sistem yang sudah ada dan harus kamu pakai, bukan kamu duplikasi:**
  - `src/core/rules.ts` — `WORLD_RULES` (angka) & `WORLD_LAWS` (saklar). Panel Hukum Dunia punya 17 saklar yang benar-benar mematikan sistemnya.
  - `src/core/rng.ts` — RNG ber-seed (mulberry32). **Semua acak simulasi wajib lewat sini.**
  - `src/core/spatial.ts` — spatial hash 4×4 tile (pencarian O(1)).
  - `src/core/save.ts` — ekspor/impor JSON + simpan cepat sesi.
  - `src/entities/life.ts` — jenis kelamin, kehamilan, 9 sifat (40% diwariskan), pekerjaan, kecepatan medan.
  - `src/entities/villages.ts` — permukiman bertingkat Kemah → Ibu kota.
  - `src/society/` — `economy` (mata uang, pajak, dagang, **invarian uang**), `kingdoms` (kerajaan, klan, suksesi, loyalitas, pemberontakan), `language`, `religion` (agama fiktif lahir dari perbuatan dewa), `culture` (5 tingkat teknologi), `diplomacy` (opini, aliansi, perang, kelelahan perang).
  - `src/events/` — `disease` (Demam, Wabah, Racun Rawa), `disasters` (12 bencana + 10 era).
  - `src/tools/tools.ts` — 29 alat dewa + toolbar bawah.
  - `src/render/` — sprite piksel buatan kode (palet + atlas offscreen), animasi makhluk, LOD, kualitas Otomatis/Tinggi/Sedang/Rendah.
  - `src/ui/` — dock ikon di bawah, panel overlay, inspeksi, kronik 200 entri, statistik.
- **Keputusan desain yang sudah dibuat dan harus dihormati:**
  - Dunia baru **kosong** (populasi 0, desa 0). Kehidupan hanya muncul dari tangan pemain (alat Kehidupan atau tombol "🏛️ Lahirkan Peradaban"). Ada registry `everLivedSpecies`; kemunculan kembali hewan punah dan serbuan monster hanya untuk spesies yang pernah hidup di dunia itu.
  - Game **mulai dalam keadaan Jeda**.
  - **Tanpa `localStorage`** (autosave dilarang di platform artifact). Simpan = ekspor/impor file JSON.
  - **Tanpa aset gambar eksternal.** Semua sprite dibuat dari array piksel + palet, di-bake ke atlas. Harus tetap jalan via `file://` dan "Simpan Gambar" tidak boleh rusak.
  - UI & teks game dalam **Bahasa Indonesia**.
  - Populasi dibatasi (cap ±850). Performa terukur ±5,47 ms/step di VM uji; jangan memperburuk secara berarti.

---

## 2. Tujuan

1. Tambah **ras baru** yang terasa berbeda: statistik, habitat, umur, kesuburan, bakat sihir, gaya pemerintahan, nama, warna, sprite.
2. Tambah **sistem Role** — lapisan peran di atas pekerjaan sipil yang sudah ada — dengan kenaikan pangkat, kuota, kemampuan aktif, dan dampak nyata ke kerajaan, agama, diplomasi, ekonomi, dan perang.
3. Tiap ras punya **role khas** dan **preferensi role** sendiri, sehingga Elf Kelam melahirkan banyak pembunuh bayaran, Orc melahirkan panglima perang, Manusia melahirkan ksatria dan pendeta, dan seterusnya.
4. Semuanya **deterministik, tersimpan di file JSON, bisa dimatikan lewat Hukum Dunia, dan teruji**.

---

## 3. Aturan keras (tidak boleh dilanggar)

1. **Tidak ada `Math.random()`** di jalur simulasi. Pakai RNG ber-seed. Iterasi entitas dalam **urutan stabil** (urut `id`), bukan urutan `Set`/`Map`/key objek yang tidak terjamin.
2. **Seed sama → hasil sama persis**, juga setelah simpan → muat.
3. **Tanpa `import`/`export`.** File baru harus ditambahkan ke **dua tempat sekaligus**: daftar `"files"` di `tsconfig.json` dan urutan `<script>` di `index.html`, pada posisi yang benar. Waspadai `const` tingkat atas yang dipakai sebelum didefinisikan (TDZ) akibat salah urutan.
4. **Jangan edit `js/` langsung.** Compile dengan `tsc -p tsconfig.json` (TypeScript 5.x, `--strict`, 0 error).
5. **Tidak ada `localStorage`/`sessionStorage`**, tidak ada aset eksternal, tidak ada CDN.
6. **Invarian uang tidak boleh rusak.** Uang beredar = kas penerbit + dompet rakyat + simpanan asing (toleransi 0,01). Gaji, persepuluhan, upeti, pencurian, dan jarahan hanya boleh **memindahkan** uang, tidak menciptakan atau menghilangkannya.
7. **Tidak ada pencarian O(n²)** per langkah. Semua pencarian tetangga/target lewat spatial hash. Kemampuan aktif jalan berbasis cooldown dan di-stagger, bukan dicek semua entitas tiap langkah.
8. **Tidak ada NaN, tidak ada referensi ke entitas mati** (pemegang role, target kontrak, relik, panglima, dsb. harus dibersihkan saat entitas mati).
9. **Saklar Hukum Dunia harus benar-benar mematikan sistemnya** (bukan cuma menyembunyikan UI).
10. **Kompatibilitas simpanan lama:** file JSON lama harus tetap bisa dimuat (naikkan versi simpanan; isi default untuk field baru).
11. **Jangan ubah perilaku 6 spesies lama** saat semua saklar baru MATI (lihat kriteria uji 12.3).
12. **Jujur.** Jangan menulis "lulus" untuk hal yang tidak benar-benar dijalankan. Tulis "tidak diuji" bila memang tidak diuji (contoh: uji sentuhan/pinch-zoom di HP asli hanya bisa dilakukan pemilik repo).

---

## 4. Langkah 0 — Baca dulu, ukur baseline (WAJIB sebelum menulis kode)

1. Baca penuh: `README.md`, `tsconfig.json`, `index.html`, `src/core/types.ts`, `rules.ts`, `rng.ts`, `spatial.ts`, `save.ts`, `src/entities/species.ts`, `life.ts`, `villages.ts`, `src/society/kingdoms.ts`, `religion.ts`, `diplomacy.ts`, `economy.ts`, `culture.ts`, `src/tools/tools.ts`, `src/render/sprites.ts`, `creatures.ts`, `src/ui/panels.ts`.
2. **Jangan menebak** nama field, tipe, atau fungsi. Prompt ini sengaja tidak menyebut nama field internal (mis. nama 9 sifat, bentuk objek makhluk, struktur `Kingdom`) karena harus kamu baca sendiri dari kode. Sesuaikan semua rancangan di bawah dengan kode yang sebenarnya.
3. **Ukur baseline** sebelum mengubah apa pun dan catat angkanya: `tsc` 0 error; hash dunia seed 12345 (kepulauan, 60 tahun, setelah "Lahirkan Peradaban"); populasi; ms/step pada populasi ±800; hasil run 200 tahun. Angka README (hash 174695461, pop 848) adalah dari versi lama — pakai angka yang **kamu ukur sendiri**.
4. Tulis ringkasan temuan: ringkas peta modul yang akan disentuh, titik sambung yang kamu pilih, dan asumsi. Lalu lanjut ke Fase 8.

---

## 5. Desain ras

### 5.1 Ras baru

**Wajib (inti):**

| Ras | Konsep | HP | Serang | Kecepatan | Umur | Kesuburan | Bakat sihir | Habitat |
|---|---|---|---|---|---|---|---|---|
| **Halfling** | Kecil, ramah, pandai bertani & masak, beruntung | 0,7× | 0,6× | 0,85× | 1,3× | 1,2× | 0,8× | Padang, dataran subur |
| **Goblin** | Rapuh, licik, berbiak cepat, tukang rakit & ledak | 0,6× | 0,8× | 1,1× | 0,6× | 1,8× | 0,7× | Hutan lebat, rawa, kaki gunung |
| **Elf Kelam** | Panjang umur, sedikit anak, bayangan & sihir gelap | 0,8× | 1,0× | 1,15× | 2,5× | 0,5× | 1,5× | Hutan gelap, pegunungan |
| **Lupin** (manusia-serigala) | Kuat, setia pada kawanan, instingtif | 1,3× | 1,3× | 1,25× | 0,9× | 0,9× | 0,4× | Hutan, salju, tundra |
| **Drakon** (manusia-naga) | Sangat tangguh, tahan api, sangat langka | 1,8× | 1,5× | 0,8× | 3,0× | 0,3× | 1,2× | Gunung, vulkanik, gurun |

Angka = pengali terhadap **Manusia = 1,0** (karena stat Manusia sudah ada di kode). Ini **usulan awal**; kalibrasi lewat uji keseimbangan (12.9) dan simpan semuanya di `WORLD_RULES`, bukan hard-code di logika.

**Opsional (kerjakan hanya setelah semua fase inti lulus):**

- **Duyung** — hidup di pantai & air dangkal, kuat di air, lambat di darat; butuh aturan permukiman pantai.
- **Mayat Hidup** — tidak lahir, tidak menua, tidak berbiak; dibangkitkan oleh Penyihir Hitam atau muncul dari wabah tertentu; ada batas jumlah per pencipta.

### 5.2 Yang harus dimiliki setiap ras (data-driven)

Buat tabel data di file baru `src/entities/races.ts` (`RACE_DEFS`) — satu entri per ras, **termasuk 4 ras cerdas lama**, supaya semua ras diperlakukan seragam:

```ts
interface RaceDef {
  id: string;                 // sama dengan id spesies
  nama: string;               // "Elf Kelam"
  warna: string;              // warna titik di peta jauh & palet sprite
  pengali: { hp: number; serang: number; kecepatan: number; umur: number; kesuburan: number; sihir: number };
  habitat: { suka: Tile[]; hindari: Tile[]; kecepatanMedan?: Partial<Record<Tile, number>> };
  pemerintahan: "turun-temurun" | "dewan" | "duel" | "pemilihan" | "tertua" | "alfa" | "terlicik";
  gelarPenguasa: string;      // "Raja", "Panglima Perang", "Raja Goblin", "Alfa", "Naga Agung", ...
  bobotRole: Partial<Record<RoleId, number>>;   // lihat bagian 6
  roleKhas: RoleId[];         // role yang hanya bisa dipegang ras ini
  gayaBahasa: 0 | 1 | 2 | 3 | 4;  // pakai 4 gaya proto-bahasa yang ada, atau tambah gaya baru di language.ts
  gayaNama: string[];         // suku kata untuk generator nama orang & desa
  afinitas: Partial<Record<string, number>>;   // opini awal terhadap ras lain, -100..+100
  bakatSifat?: Partial<Record<string, number>>; // bias sifat saat lahir (pakai nama sifat dari life.ts)
}
```

Aturan ras:

- Ras baru didaftarkan di `species.ts` sebagai spesies cerdas baru dan **hanya muncul lewat alat dewa Kehidupan** atau "Lahirkan Peradaban" — daftarkan ke registry `everLivedSpecies` saat pertama kali di-spawn. **Jangan** ada kemunculan spontan.
- Ras baru memakai siklus hidup yang sama (kelahiran, kehamilan, usia, sifat) dengan pengali dari `RaceDef`. Ras tertentu boleh punya pengecualian yang tertulis jelas (Mayat Hidup).
- Ras baru memakai sistem desa, kerajaan, bahasa, agama, penyakit yang sama. Desa & kerajaan **boleh multi-ras**.
- Perkawinan antar ras **tidak dikerjakan** (di luar cakupan) kecuali kamu menemukan cara yang sangat murah; kalau begitu, jadikan saklar terpisah, default MATI.

### 5.3 Gaya pemerintahan per ras (menyambung ke suksesi di `kingdoms.ts`)

| Ras | Gelar penguasa | Cara suksesi |
|---|---|---|
| Manusia | Raja / Ratu | Turun-temurun (anak tertua yang layak) |
| Elf | Raja Agung | Dewan tetua memilih |
| Dwarf | Raja Gunung | Turun-temurun dalam klan |
| Orc | Panglima Perang | **Duel/kekuatan** — yang terkuat merebut |
| Halfling | Wali / Sheriff | Pemilihan oleh warga desa |
| Goblin | Raja Goblin | Yang terlicik/terkuat; sering digulingkan |
| Elf Kelam | Ratu Bayangan | Dewan rahasia; rawan pembunuhan |
| Lupin | Alfa | Tantangan duel dalam kawanan |
| Drakon | Naga Agung | Yang tertua |

Kerajaan multi-ras memakai pemerintahan **ras penguasa**; ras minoritas punya loyalitas dasar lebih rendah (lihat 8.1).

---

## 6. Desain role (peran)

### 6.1 Prinsip

- **Pekerjaan sipil sudah ada** di `life.ts` (petani, penambang, dsb.). **Jangan duplikasi.** Role adalah **lapisan peran khusus** di atasnya. Satu makhluk punya paling banyak satu role aktif; role sipil lama tetap sebagai pekerjaan dasar bila role-nya tidak mengambil alih.
- Hewan (Domba, Serigala) **tidak punya role.**
- Role diberikan dengan **keputusan deterministik** (RNG ber-seed) saat makhluk dewasa atau saat ada kebutuhan, berdasarkan: ras (`bobotRole`), sifat, usia, jenis kelamin (netral kecuali ras menetapkan lain), tingkat permukiman, tingkat teknologi, agama, kebutuhan kerajaan (perang/damai), dan **kuota**.
- Role punya **tingkat 1–5** dan **pengalaman**; naik tingkat lewat perbuatan nyata (bertempur, menyembuhkan, berdagang, menjalankan misi).
- Role punya **biaya**: pemegang role militer & penguasa digaji dari kas kerajaan (pindah uang, bukan cetak uang). Kas habis → loyalitas turun, desersi, dan risiko pemberontakan lewat sistem yang sudah ada.
- Semua role dan angkanya hidup di `src/entities/roles.ts` (`ROLE_DEFS`) dan `WORLD_RULES`.

```ts
interface RoleDef {
  id: RoleId;
  nama: string;                   // "Pendeta"
  kelas: "penguasa" | "militer" | "gaib" | "religi" | "bayangan" | "legenda" | "budaya";
  syarat: { umurMin: number; teknologiMin?: number; permukimanMin?: string; sifatCocok?: string[]; ras?: string[] };
  kuota: { rasioPopulasi?: number; maksPerKerajaan?: number; maksPerDesa?: number; maksPerAgama?: number };
  statMod: { hp: number; serang: number; kecepatan: number; sihir?: number };
  gajiPerTahun: number;
  naikDari?: RoleId;              // jalur promosi
  kemampuan: AbilityId[];         // lihat bagian 7
  ikon: string;                   // penanda di atas kepala (sprite kecil buatan kode)
}
```

### 6.2 Daftar role

**Penguasa**
| Role | Keterangan | Kuota awal |
|---|---|---|
| **Raja/Ratu** (gelar mengikuti ras) | Penguasa kerajaan; mengeluarkan dekrit (pajak, perang, damai, pembangunan, perburuan penyihir) | tepat 1 per kerajaan |
| **Bangsawan** | Penguasa wilayah/desa, calon pewaris, pemasok pasukan | ≤ 3% populasi kerajaan |
| **Penasihat** | Memberi bonus ke riset, diplomasi, atau stabilitas; bisa mengkhianati | ≤ 2 per kerajaan |
| **Panglima/Jenderal** | Memimpin prajurit; bonus formasi, moral, dan koordinasi perang | 1 per ±40 prajurit |

**Militer**
| Role | Keterangan | Kuota awal |
|---|---|---|
| **Prajurit** (Warrior) | Petarung jarak dekat dasar; bonus bila berformasi | ≤ 15% pop (naik s/d 30% saat perang) |
| **Pemanah** | Jarak jauh, rapuh di jarak dekat | ≤ 6% |
| **Ksatria** | Prajurit elit, HP & serang tinggi, mahal | ≤ 2% |
| **Berserker** | Serang besar, pertahanan nol, mengamuk saat HP rendah | khas Orc, Lupin |
| **Pengawal** | Melindungi satu tokoh (raja, santo, panglima) | 2–4 per tokoh |

**Gaib / Sihir**
| Role | Keterangan | Kuota awal |
|---|---|---|
| **Penyihir** (Mage) | Mana + mantra sesuai aliran (lihat 7.2) | ≤ 2% |
| **Penyihir Agung** | Penyihir tingkat 5; mantra area besar; sangat langka | ≤ 1 per kerajaan |
| **Druid** | Sihir alam: percepat regrowth, tingkatkan hasil ladang, tenangkan hewan | khas Elf, Halfling |
| **Penyihir Hitam** | Sihir kegelapan; ditakuti; sumber konflik dengan agama | langka, khas Elf Kelam, Goblin |
| **Alkemis** | Racikan obat & ledakan; mendorong teknologi & pengobatan | ≤ 1% |

**Religi**
| Role | Keterangan | Kuota awal |
|---|---|---|
| **Pendeta** (Priest) | Penyembuh, pemberkat, penyebar agama, pemimpin upacara | 1 per desa ≥ 12 warga, ≤ 3% |
| **Santo/Santa** (Saint) | Tokoh suci yang **tidak dilatih** — lahir dari perbuatan, lihat 7.3 | ≤ 1 hidup per agama |
| **Nabi** | Pembawa ajaran baru; bisa memicu agama baru atau skisma | 0–1 per agama saat lahir |
| **Inkuisitor** | Memburu bidah & Penyihir Hitam; menjaga ortodoksi | ≤ 0,5% |

**Bayangan**
| Role | Keterangan | Kuota awal |
|---|---|---|
| **Pembunuh Bayaran** (Assassin) | Siluman, membunuh target berdasarkan kontrak, lihat 7.4 | ≤ 0,5% |
| **Pencuri** | Mencuri dari dompet/lumbung/kas (memindahkan uang, bukan mencetak) | ≤ 2% |
| **Mata-mata** | Membuka info kerajaan lain, menurunkan/menaikkan opini, memicu insiden | ≤ 0,5% |
| **Bandit** | Perampok tanpa kerajaan; menyerang jalur dagang | muncul dari kelaparan/kekacauan |

**Legenda (langka, muncul dari perbuatan)**
| Role | Keterangan |
|---|---|
| **Pahlawan** | Naik dari siapa pun yang melakukan perbuatan luar biasa (menyelamatkan desa, membunuh monster, bertahan dari wabah); bonus aura moral; masuk kronik. ≤ 1 per 100 populasi |
| **Tiran** | Penguasa yang kejam (pajak tinggi + banyak eksekusi) — loyalitas anjlok, pemberontakan naik, bisa memunculkan Pahlawan lawan |

**Budaya**
| Role | Keterangan |
|---|---|
| **Pujangga/Bard** | Menaikkan moral & budaya, menyebarkan bahasa/agama pelan, mencatat sejarah |
| **Pandai Besi/Insinyur** | Menaikkan teknologi & kualitas persenjataan (pakai `culture.ts`) |

> Role sipil lain (petani, penambang, pedagang, tabib, pemburu, pembangun) tetap diurus sistem pekerjaan di `life.ts` / `economy.ts`. Kalau sudah ada, jangan dibuat ulang.

### 6.3 Matriks preferensi ras × role (bobot awal 0–3; 0 = hampir tak pernah, 3 = sering)

| Role | Manusia | Elf | Dwarf | Orc | Halfling | Goblin | Elf Kelam | Lupin | Drakon |
|---|---|---|---|---|---|---|---|---|---|
| Raja/Penguasa | 2 | 2 | 2 | 2 | 1 | 2 | 2 | 2 | 3 |
| Prajurit | 3 | 1 | 3 | 3 | 1 | 2 | 1 | 3 | 3 |
| Pemanah | 2 | 3 | 1 | 1 | 2 | 2 | 2 | 1 | 0 |
| Ksatria | 3 | 2 | 2 | 1 | 0 | 0 | 0 | 1 | 2 |
| Berserker | 0 | 0 | 1 | 3 | 0 | 1 | 0 | 3 | 1 |
| Penyihir | 2 | 3 | 1 | 1 | 1 | 1 | 3 | 0 | 2 |
| Druid | 1 | 3 | 0 | 0 | 2 | 0 | 0 | 1 | 0 |
| Penyihir Hitam | 0 | 0 | 0 | 1 | 0 | 2 | 3 | 0 | 1 |
| Alkemis | 1 | 1 | 2 | 0 | 2 | 3 | 1 | 0 | 0 |
| Pendeta | 3 | 2 | 2 | 1 | 2 | 1 | 1 | 1 | 1 |
| Inkuisitor | 2 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| Pembunuh Bayaran | 1 | 0 | 0 | 1 | 1 | 2 | 3 | 1 | 0 |
| Pencuri | 1 | 0 | 0 | 1 | 3 | 3 | 2 | 0 | 0 |
| Mata-mata | 2 | 1 | 0 | 0 | 2 | 2 | 3 | 0 | 0 |
| Pujangga | 2 | 3 | 1 | 0 | 3 | 0 | 1 | 1 | 1 |
| Pandai Besi | 2 | 1 | 3 | 1 | 1 | 2 | 0 | 0 | 1 |

Bobot ini hanya **titik awal**. Taruh di `RACE_DEFS.bobotRole`, bukan di logika. Sifat (mis. berani, taat, licik, serakah — pakai nama sifat dari `life.ts`) menggeser bobot.

### 6.4 Role khas per ras (tidak bisa dipegang ras lain)

- **Manusia:** Paladin (ksatria + pendeta, mantra penyembuh & perisai).
- **Elf:** Pemanah Agung, Penjaga Hutan (tinggal di hutan, bonus di hutan).
- **Dwarf:** Penambang Agung, Pandai Besi Agung (senjata/baju besi berkualitas, naikkan teknologi).
- **Orc:** Panglima Perang, Dukun Orc (kutuk & pemacu amarah).
- **Halfling:** Juru Masak (menaikkan hasil makan lumbung & moral), Pencuri Ulung (bonus peluang sukses).
- **Goblin:** Peledak (alkemis bom, area kecil), Dukun Goblin, Raja Goblin.
- **Elf Kelam:** Bayangan (pembunuh siluman tingkat tinggi), Pemintal Kutukan.
- **Lupin:** Alfa, Pemburu Kawanan (bonus berburu & melacak).
- **Drakon:** Pawang Api (napas api, memicu api di peta), Tetua Naga.

---

## 7. Kemampuan khusus (bagian terpenting dari rasa permainan)

Semua kemampuan didefinisikan di `src/entities/abilities.ts`: **cooldown**, **jangkauan**, **biaya (mana/stamina)**, **efek**, **syarat**. Semua pencarian target lewat spatial hash. Semua keputusan sukses/gagal lewat RNG ber-seed. Semua efek harus bisa dimatikan saklar.

### 7.1 Prajurit, Pemanah, Ksatria, Berserker, Panglima
- **Formasi:** prajurit bersebelahan memberi bonus pertahanan; hitung lewat spatial hash, bukan pencarian penuh.
- **Panglima:** radius pengaruh; moral & serang pasukan di radius naik; bila panglima gugur, moral pasukan turun tajam dan bisa memicu desersi/kekalahan.
- **Berserker:** serang naik, pertahanan turun saat HP < 40%.
- **Ksatria:** sulit dibunuh satu-lawan-satu; biaya gaji besar.
- Ikut perang yang sudah ada di `diplomacy.ts`; **jangan buat sistem perang kedua.**

### 7.2 Penyihir
- Punya **mana** (maks & regenerasi dari `bakat sihir` ras + tingkat). Mana disimpan di data makhluk dan masuk simpanan JSON.
- **Aliran** (dipilih saat jadi penyihir, deterministik dari sifat/ras):
  - **Api** — bola api jarak jauh. **Boleh menyulut hutan** lewat sistem api yang sudah ada; ini sengaja, jadi tidak ada sistem api baru. Bisa dimatikan lewat saklar "Mantra membakar".
  - **Petir** — sambaran kecil ke musuh (pakai efek petir alat dewa, skala kecil).
  - **Cahaya** — menyembuhkan sekutu di radius; mengusir wabah ringan.
  - **Alam** (Druid) — percepat regrowth/ladang di radius kecil.
  - **Kegelapan** (Penyihir Hitam) — kutuk (turunkan statistik), drain; bisa bangkitkan Mayat Hidup bila ras opsional dikerjakan.
- **Penyihir Agung:** satu mantra area besar dengan cooldown sangat panjang (mis. 5 tahun dunia).
- Penyihir menambah **poin riset** (`culture.ts`) kerajaannya.
- Penyihir Hitam yang ketahuan → target **Inkuisitor/Pendeta** (hubungan ke 7.3).
- Bangunan **Menara Penyihir** di permukiman tingkat Kota ke atas (rumah khusus, sprite sederhana): regenerasi mana lebih cepat di dekatnya.

### 7.3 Pendeta, Santo, Nabi, Inkuisitor
- **Pendeta:** menyembuhkan (radius), memberkati (bonus moral/ketahanan penyakit sementara), memimpin upacara, **menyebarkan agamanya** (pakai mekanisme penyebaran di `religion.ts`), mengurangi penyebaran penyakit di desa, menerima **persepuluhan** (transfer dari dompet warga ke dompet agama/pendeta — hanya pemindahan).
- **Santo/Santa — dirancang sebagai peristiwa langka, bukan kelas yang dilatih:**
  1. **Kandidat:** makhluk (biasanya Pendeta tingkat ≥ 3) dengan sifat taat/welas asih tinggi yang memenuhi ambang perbuatan: merawat banyak orang sakit saat wabah, menyelamatkan banyak warga, atau gugur melindungi orang lain (martir).
  2. **Pengesahan:** hanya terjadi jika agamanya cukup besar (ambang pengikut di `WORLD_RULES`). Bisa terjadi **saat hidup** (jarang) atau **setelah wafat**.
  3. **Efek:** aura di radius (pemulihan, ketahanan penyakit, loyalitas naik); satu mukjizat per ±10 tahun dunia (mis. hujan, penyembuhan massal, padamkan api kecil); **Relik/Makam Suci** berupa penanda di peta → peziarah datang → kekuatan agama naik dan desa di sekitarnya makmur.
  4. **Kronik:** setiap pengesahan, mukjizat, dan wafatnya tercatat.
  5. **Risiko:** agama saingan bisa menodai/merebut relik → memicu konflik atau skisma.
- **Nabi:** muncul sangat jarang dari kejadian besar (bencana, wahyu dewa lewat alat "Wahyu/Ilham" yang sudah ada). Memicu lahirnya agama baru **atau** skisma lewat `religion.ts` — **pakai fungsi yang sudah ada**, jangan buat sistem agama baru.
- **Inkuisitor:** memburu Penyihir Hitam & bidah; efek: stabilitas ortodoksi naik, tapi korban salah-tangkap kecil dan ketakutan naik; bisa memicu pemberontakan bila berlebihan.

### 7.4 Pembunuh Bayaran (Assassin) & Mata-mata
- **Siluman:** tidak terlihat oleh musuh di luar radius deteksi kecil (deteksi lebih besar bila ada Pengawal atau Prajurit di dekat target).
- **Kontrak:** penguasa/bangsawan yang punya dendam, ambisi, atau sedang berperang dapat memesan pembunuhan target (raja/panglima/penyihir agung/santo rival). **Batasi:** maksimal 1 kontrak aktif per kerajaan dan jeda minimal beberapa tahun dunia antar-kontrak, agar dunia tidak jadi kekacauan.
- **Peluang sukses:** fungsi dari tingkat & sifat pembunuh, jumlah pengawal di dekat target, dan RNG ber-seed.
- **Hasil sukses:** target mati → bila raja, jalankan **krisis suksesi** lewat `kingdoms.ts` (jangan buat jalur suksesi baru).
- **Hasil gagal/tertangkap:** pembunuh dieksekusi; ada peluang pemesan terbongkar → **opini turun & casus belli** lewat `diplomacy.ts`.
- **Mata-mata:** mengungkap kondisi kerajaan lain (di panel Diplomasi tampil info tambahan), dan dapat memicu insiden diplomatik.
- Semua kejadian masuk kronik kategori baru "Intrik".

### 7.5 Raja dan istana
- Raja dipilih/diganti mengikuti `pemerintahan` ras (5.3). **Pakai sistem suksesi yang sudah ada**, tambahkan cabang per tipe pemerintahan (duel, dewan, pemilihan, dst.).
- **Dekrit** (maks 1 per beberapa tahun dunia): ubah tarif pajak, umumkan perang/damai lewat `diplomacy.ts`, perintahkan pembangunan, perburuan penyihir. AI raja memilih dekrit berdasarkan sifat & kondisi (kas, perang, ancaman).
- **Istana** (`src/society/court.ts`): penasihat, panglima, bangsawan, kepala pendeta. Posisi kosong diisi bertahap lewat promosi dari role bawahan.
- Raja zalim (pajak tinggi, eksekusi banyak) → bisa menjadi **Tiran**; raja adil → loyalitas naik. Hubungkan ke loyalitas & pemberontakan yang sudah ada.

### 7.6 Pencuri & Bandit
- Mencuri dari dompet/lumbung/kas: **pindahkan uang/barang, jangan ciptakan.** Peluang tertangkap tergantung Pengawal/Prajurit di dekat; tertangkap → dihukum (denda = pindah uang ke kas).
- Bandit muncul dari kelaparan/kekacauan dan menyerang jalur dagang; hilang bila pasukan menumpas atau kondisi membaik.

### 7.7 Pahlawan
- Pemicu perbuatan luar biasa (ambang di `WORLD_RULES`). Efek: aura moral di radius, nama masuk kronik. Maksimum 1 per 100 populasi agar tetap langka.

---

## 8. Integrasi dengan sistem yang sudah ada

### 8.1 `diplomacy.ts` — hubungan antar ras
- `RaceDef.afinitas` memberi **opini dasar** antar kerajaan berbeda ras (mis. Elf ↔ Orc rendah, Dwarf ↔ Elf sedang, Halfling ramah ke hampir semua).
- Kerajaan multi-ras: ras minoritas punya **loyalitas dasar lebih rendah**; ketidakpuasan berat → pemberontakan ras minoritas lewat sistem yang ada.
- Tambahkan alasan perang baru yang masuk akal: pembunuhan raja, penodaan relik, perburuan penyihir.

### 8.2 `economy.ts`
- Gaji role dibayar dari kas kerajaan; persepuluhan dari warga ke agama; pencurian & jarahan antar dompet. **Uji invarian uang setelah semuanya** (12.4).

### 8.3 `culture.ts`
- Penyihir, Alkemis, Pandai Besi, Pujangga menambah poin riset; syarat teknologi minimal untuk role tertentu (mis. Ksatria perlu tingkat teknologi ≥ 2).

### 8.4 `disease.ts` & `disasters.ts`
- Pendeta/Santo/Tabib mengurangi penularan di radius. Wabah & bencana menjadi **pemicu** Pahlawan, Santo (martir), dan Nabi.
- Serbuan monster/bandit tetap memakai aturan registry `everLivedSpecies`.

### 8.5 `language.ts` & `villages.ts`
- Tiap ras baru punya `gayaNama` untuk nama orang & desa. Bahasa tetap lewat drift → dialek → bahasa baru yang sudah ada; tambahkan gaya proto-bahasa baru bila perlu.
- Permukiman tingkat tinggi membuka role & bangunan baru (Menara Penyihir, Kuil, Barak) — gambar sebagai sprite sederhana; bila belum sempat, cukup penanda ikon kecil di rumah.

---

## 9. Alat dewa, UI, dan visual

### 9.1 Alat dewa baru (`tools.ts`)
- **Tab Kehidupan:** alat spawn untuk tiap ras baru (🧑‍🌾 Halfling, 👺 Goblin, 🌑 Elf Kelam, 🐺 Lupin, 🐲 Drakon — pakai emoji/ikon sesuai gaya toolbar yang ada).
- **Tab Kekuatan Dewa:**
  - **Angkat Penguasa** — menunjuk raja di kerajaan (tunduk pada aturan suksesi/loyalitas).
  - **Anugerahi Peran** — beri role ke makhluk yang diklik (pilih dari daftar; abaikan kuota hanya lewat saklar "Dewa boleh melanggar kuota").
  - **Sucikan** — memaksa pengesahan Santo (bila kandidat layak) — cara cepat menguji dan bermain.
  - **Kontrak Maut** — memicu kontrak pembunuhan antara dua kerajaan untuk bermain/uji.
  - **Cabut Peran** — menghapus role.

### 9.2 UI
- **Inspeksi makhluk:** tampilkan ras, role, tingkat, pengalaman, mana (bila ada), cooldown kemampuan, atasan/pasukan, gaji, dan 3 perbuatan terakhir.
- **Panel baru "🎭 Ras & Peran"** di dock: populasi per ras, jumlah per role per kerajaan, daftar tokoh penting (raja, panglima, santo, nabi, pahlawan, penyihir agung), kontrak aktif, relik. Ikuti gaya panel overlay lain di `panels.ts`.
- **Statistik (`stats.ts`):** tambah garis populasi per ras baru.
- **Kronik:** kategori baru "Peran" dan "Intrik" dengan filter.
- **Panel Kerajaan:** tampilkan istana (raja, penasihat, panglima), jenis pemerintahan, ras penguasa, komposisi ras.
- Semua teks Bahasa Indonesia.

### 9.3 Visual (`render/`)
- Sprite tiap ras baru dibuat dari **array piksel + palet** (`palette.ts`, `sprites.ts`), di-bake ke atlas, dengan animasi jalan/diam/serang/makan sama seperti makhluk lain. Bedakan siluet: Halfling kecil, Goblin kurus bertelinga runcing, Elf Kelam tinggi berwarna gelap, Lupin berbulu dan berekor, Drakon besar bersisik.
- **Penanda role** (ikon kecil di atas kepala, dalam gaya gelembung status yang ada): 👑 penguasa, ⚔️ prajurit, 🏹 pemanah, 🔮 penyihir, ✝️/✨ pendeta, 😇 santo (halo), 🗡️ pembunuh (hanya terlihat bila ketahuan), 🦹 pencuri, ⭐ pahlawan. Bila emoji tidak konsisten di semua perangkat, gambar ikon dari array piksel.
- **Peta jauh (zoom < 2):** titik berwarna ras (`RaceDef.warna`) + **cincin tipis** untuk role penting (emas = penguasa, putih = santo, merah = panglima). Ukuran tetap di layar, digambar di atas terrain seperti `drawEntityDot` sekarang.
- Efek kemampuan: bola api, petir kecil, cahaya penyembuhan, riak aura santo — pakai sistem efek (`firefx.ts` / efek ambient) yang sudah ada dan hormati pengaturan Kualitas (di Rendah/Sedang kurangi atau matikan partikel).
- Siluman pembunuh: transparan sebagian; muncul penuh saat menyerang atau ketahuan.

---

## 10. Saklar Hukum Dunia baru (tiap saklar benar-benar mematikan sistemnya)

Tambahkan ke `WORLD_LAWS` dan panel Hukum Dunia:

1. **Ras baru aktif** — MATI: alat spawn ras baru dinonaktifkan (ras yang sudah ada tetap hidup di simpanan lama).
2. **Role aktif** — MATI: tidak ada pemberian/promosi role; role yang ada dibekukan tanpa efek.
3. **Kemampuan role aktif** — MATI: role hanya label, tanpa mantra/efek aktif.
4. **Mantra boleh membakar hutan** — MATI: mantra Api tidak menyulut api.
5. **Pembunuhan bayaran & intrik** — MATI: tidak ada kontrak/mata-mata/insiden.
6. **Santo, relik & mukjizat** — MATI: tidak ada pengesahan/mukjizat; Pendeta tetap berfungsi.
7. **Pahlawan & Tiran** — MATI: tidak ada kenaikan role legenda.
8. **Hubungan antar ras** — MATI: afinitas dan loyalitas minoritas tidak berlaku (netral).
9. **Gaji & biaya role** — MATI: role gratis (untuk uji/permainan santai).
10. **Dewa boleh melanggar kuota** — default MATI.

Tambahkan juga ke `WORLD_RULES` semua angka (kuota, ambang pahlawan/santo, cooldown, mana, pengali ras, interval kontrak) supaya mudah dikalibrasi tanpa menyentuh logika.

---

## 11. Fase kerja (kerjakan berurutan; satu fase selesai & teruji sebelum lanjut)

Lanjutkan penomoran README (Fase 0–7 sudah ada).

### Fase 8 — Fondasi data (belum ada perilaku baru)
- `RaceDef`, `RoleDef`, `AbilityDef`, tipe ID, field role pada data makhluk (role, tingkat, pengalaman, mana, cooldown), tabel `RACE_DEFS` untuk 4 ras lama, `ROLE_DEFS` kosong-isi, angka di `WORLD_RULES`, saklar di `WORLD_LAWS`.
- Naikkan versi simpanan; simpan/muat field baru; simpanan lama tetap termuat.
- **Selesai bila:** compile 0 error; dengan semua saklar baru MATI, hash seed 12345 **identik dengan baseline Langkah 0**; simpan→muat identik.

### Fase 9 — Ras baru
- Daftarkan 5 ras inti di `species.ts` + `races.ts`; stat, habitat, kecepatan medan, umur, kesuburan; `everLivedSpecies`; alat spawn di tab Kehidupan; sprite + warna titik peta jauh; gaya nama & bahasa; opini dasar antar ras.
- **Selesai bila:** tiap ras bisa di-spawn, hidup, berbiak, mendirikan desa, menua, dan mati; dunia kosong tetap kosong tanpa intervensi pemain; uji determinisme & simpan-muat lulus dengan ras baru hadir.

### Fase 10 — Sistem role (penetapan, kuota, promosi)
- `roles.ts`: pemberian role (bobot ras × sifat × kebutuhan × kuota), promosi, pembersihan saat mati, gaji; role penguasa/militer/religi/sipil-khusus.
- Penanda role di sprite + cincin di peta jauh; inspeksi menampilkan role.
- **Selesai bila:** kuota tidak pernah terlampaui (kecuali Dewa-melanggar-kuota); tiap kerajaan punya tepat 1 penguasa; tidak ada pemegang role yang mati tapi masih terdaftar.

### Fase 11 — Kemampuan role
- `abilities.ts`: formasi/panglima/berserker; mana & mantra (Api/Petir/Cahaya/Alam/Kegelapan); pendeta (sembuh, berkat, sebar agama); pencuri; efek visual dengan penghormatan ke Kualitas.
- **Selesai bila:** step time tidak naik > 25% dari baseline pada pop ±800 dengan semua kemampuan aktif (ukur & laporkan); tiap saklar 3–4 benar-benar mematikan efeknya.

### Fase 12 — Integrasi masyarakat
- `court.ts`: istana, dekrit, suksesi per tipe pemerintahan; `sainthood.ts`: kandidat → pengesahan → aura → mukjizat → relik; kontrak pembunuhan & mata-mata; Pahlawan/Tiran; hubungan antar ras di diplomasi; gaji/persepuluhan/pencurian di ekonomi; penyihir → riset; pendeta/santo → penyakit.
- **Selesai bila:** skenario uji 12.6–12.8 lulus; invarian uang lulus; tidak ada NaN.

### Fase 13 — UI, Hukum Dunia, penyempurnaan & dokumentasi
- Alat dewa baru, panel "🎭 Ras & Peran", statistik per ras, filter kronik, panel Kerajaan diperluas, semua saklar Hukum Dunia, penyesuaian Kualitas grafis.
- Perbarui `README.md`: struktur kode, peta cepat "Mau ubah… → edit file…", daftar ras & role, saklar baru, hasil uji, dan **catatan jujur** (apa yang tidak diuji).
- Opsional (hanya jika semua di atas lulus): Duyung, Mayat Hidup, bangunan khusus.
- **Selesai bila:** seluruh kriteria di bagian 12 lulus.

---

## 12. Pengujian & kriteria lulus

Buat harness headless Node (seperti yang sudah dipakai di Fase 0–7). Setiap kriteria dilaporkan dengan **angka nyata**.

1. **Compile:** `tsc -p tsconfig.json` (TS 5.x, strict) 0 error; `node --check` semua file `js/` lolos; compile ulang `src/` ke folder sementara menghasilkan `js/` identik byte-per-byte; server lokal: semua file termuat (HTTP 200), 0 console error.
2. **Determinisme:** seed X, N tahun, dua kali jalan, termasuk semua ras & role aktif → hash dunia identik.
3. **Ekuivalensi baseline:** semua saklar baru MATI + hanya 4 ras lama → hash & populasi **sama dengan baseline Langkah 0**.
4. **Invarian uang:** setelah 100 tahun dengan gaji, persepuluhan, pencurian, jarahan, perang: uang beredar = kas penerbit + dompet rakyat + simpanan asing (toleransi 0,01).
5. **Simpan–muat:** simpan di tahun 20 → muat → lanjut tahun 40 → hash identik dengan jalan tanpa putus; simpanan lama (versi sebelum Fase 8) tetap termuat.
6. **Skenario pembunuhan:** kerajaan A memesan pembunuhan raja B → (a) sukses: raja mati, krisis suksesi sesuai tipe pemerintahan B, kerajaan tidak tanpa penguasa lebih dari batas waktu di `WORLD_RULES`; (b) gagal: pembunuh mati, opini turun bila terbongkar. Jalankan dengan beberapa seed.
7. **Skenario santo:** pendeta tingkat tinggi merawat korban wabah → kandidat → pengesahan (agama cukup besar) → aura aktif → mukjizat berselang cooldown → relik muncul → peziarah → setelah wafat tetap tercatat. Uji juga: agama terlalu kecil → tidak disahkan.
8. **Skenario perang & role:** perang antar dua kerajaan; panglima gugur → moral turun; kas habis → desersi/loyalitas turun; perang tetap selalu berakhir (kelelahan perang tidak rusak).
9. **Keseimbangan ras:** 3 seed × 200 tahun, tiap ras inti di-spawn dalam kondisi sama; laporkan populasi akhir per ras, jumlah yang punah, dominasi. Target: tidak ada ras yang selalu punah dalam < 50 tahun tanpa perang, dan tidak ada satu ras yang selalu > 80% populasi. Bila gagal, kalibrasi `WORLD_RULES` dan jelaskan perubahan.
10. **Rasio role:** laporkan rasio tiap role terhadap populasi vs kuota; tidak ada pelanggaran.
11. **Kebersihan referensi:** 0 NaN; 0 referensi ke entitas mati (role, kontrak, relik, panglima, pengawal); tepat 1 penguasa per kerajaan hidup.
12. **Saklar:** untuk tiap saklar baru, bandingkan metrik (mis. jumlah mantra, jumlah kontrak, jumlah santo) NYALA vs MATI → MATI harus nol efek.
13. **Performa:** ms/step di pop ±800 dengan semua fitur aktif vs baseline; kenaikan ≤ 25%. Laporkan juga FPS panel `P` bila bisa; **uji HP asli ditandai "tidak diuji"** kecuali kamu benar-benar menjalankannya.
14. **Visual:** screenshot headless/mock (atau deskripsi jujur bila tidak bisa) untuk tiap ras pada zoom 1×, 3,5×, 7×; cek penanda role terbaca dan cincin peta jauh terlihat.

---

## 13. Format laporan setiap fase

Akhiri tiap fase dengan laporan singkat (Bahasa Indonesia):

1. **Apa yang dikerjakan** (file yang dibuat/diubah, termasuk perubahan `tsconfig.json` & `index.html`).
2. **Keputusan desain & asumsi** (terutama bila kode asli berbeda dari prompt ini).
3. **Hasil uji — angka nyata** (hash, populasi, ms/step, rasio role, dst.).
4. **Pengecualian & catatan jujur** (apa yang belum dikerjakan atau tidak diuji).
5. **Risiko/utang teknis** yang kamu lihat untuk fase berikutnya.

Jangan lanjut ke fase berikutnya bila ada kriteria "Selesai bila" yang gagal — perbaiki dulu atau laporkan alasan yang jelas.

---

## 14. Larangan

- Jangan mengerjakan semua fase sekaligus dalam satu perubahan besar.
- Jangan menulis ulang sistem yang sudah ada (perang, suksesi, agama, ekonomi, api, penyakit) — **perluas lewat titik sambung** (hook/cabang), bukan duplikasi.
- Jangan mengubah angka sistem lama (mis. kecepatan medan Manusia, stat Orc) kecuali benar-benar perlu dan dicatat di laporan.
- Jangan menambah dependensi (npm runtime, library, font/gambar eksternal).
- Jangan hard-code angka keseimbangan di logika; semuanya di `WORLD_RULES` / `RACE_DEFS` / `ROLE_DEFS`.
- Jangan mengklaim "lancar di HP" tanpa pengujian di perangkat asli.
