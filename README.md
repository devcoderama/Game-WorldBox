# WorldBox Mini — Game Dewa Dunia (Browser, TypeScript Modular)

Game god-simulator ala WorldBox yang jalan 100% di browser: bentuk bumi,
ciptakan peradaban (Manusia, Elf, Orc, Dwarf, Halfling, Goblin, Elf Kelam,
Lupin, Drakon, Domba, Serigala), lalu awasi —
atau hancurkan — dengan kekuatan dewa: hujan, petir, api, meteor, bom,
berkah, dan wabah. Desa bernama sendiri tumbuh, berkembang, dan bisa runtuh.

Sejak versi Aturan Dunia (Fase 0–7), dunianya hidup sendiri ratusan tahun:
kalender & musim, permukiman bertingkat sampai ibu kota, kerajaan dengan
mata uangnya sendiri, bahasa yang bergeser jadi dialek & bahasa baru,
agama fiktif yang lahir dari perbuatanmu, perang & diplomasi, penyakit,
bencana, dan era dunia — semuanya bisa diatur dari panel **Hukum Dunia**.

Tidak perlu install apa pun. Tidak perlu server. Buka `index.html` di browser
apa pun (Mac, Windows, Linux, Android, iOS) dan langsung main.

## Cara main

**Paling gampang — buka file langsung:**

```bash
# dari folder project ini, lalu buka http://localhost:8000 di browser
python3 -m http.server 8000
```

Atau cukup double-click `index.html` (beberapa browser membatasi `file://`,
jadi server lokal di atas lebih aman).

**Kontrol:** pilih alat di panel kiri, lalu klik / seret di dunia.
Tombol `🏛️ Lahirkan Peradaban` menumbuhkan peradaban pertama,
`⏸️ / 1× / 2× / 4× / 8× / 16×` mengatur kecepatan waktu,
`📸 Simpan Gambar` mengunduh dunia sebagai PNG.
**Seed:** isi angka seed di panel “Dunia dari Seed” lalu `🌍 Buat` — seed
yang sama selalu menghasilkan dunia & jalannya simulasi yang sama persis.
**Simpan / muat:** `💾 Ekspor ke File` menyimpan seluruh dunia (seed, state
RNG, semua sistem) ke file JSON; `📂 Impor dari File` memuatnya lagi dan
lanjutannya identik. `⚡ Simpan Cepat` / `↩️ Muat Simpan Cepat` untuk sesi
ini saja (lihat catatan pengecualian di bawah).
**Zoom:** scroll mouse / cubit 2 jari / klik ganda / tombol `+` `−` / slider
Zoom / tombol keyboard `+` `−` `0` — zoom 100%–700%. Di zoom ≥200% dunia
berubah jadi blok kotak ala Minecraft, dan di zoom ≥160% toolbar dewa
(Alam / Kehidupan / Kekuatan Dewa) muncul di bawah peta; geser peta dengan
mode ✋ Geser, seret 2 jari, atau tombol panah.
**Layar penuh:** tombol emas `⛶ Layar Penuh` di pojok kanan atas peta
(atau tombol kedua di bar kontrol bawah peta, atau tombol keyboard `F`) —
peta memenuhi seluruh layar kayak WorldBox, lengkap dengan toolbar dewa di
bawah. Tekan `✕ Keluar` atau `Esc` buat kembali. Kalau browser menolak
Fullscreen API (mis. di dalam iframe tanpa izin), game jatuh ke mode
CSS yang sama tampilannya.
**Panel performa:** tekan tombol `P` buat lihat FPS, waktu render, LOD,
dan statistik culling/chunk saat main.
**Kualitas grafis:** pilih `🎨 Kualitas` di bar kontrol — `Otomatis`
(menyesuaikan efek dengan kecepatan perangkat), `Tinggi`, `Sedang`
(tanpa bayangan awan, rumput diam), atau `Rendah` (pohon statis, air
2 frame). Tombol `🌗 Siang–Malam` mematikan/menyalakan siklus
terang–gelap lembut di peta.

## Struktur kode — modular seperti framework

Kode dipisah per folder & file, satu sistem per file. Semua file di `src/`
adalah **global script TypeScript (tanpa `import`/`export`)**: mereka
di-compile BERSAMA dalam satu urutan, dan hasilnya dimuat berurutan oleh
`index.html` sebagai classic `<script>`. Urutan ini penting — jangan diubah
sembarangan.

```
.
├── index.html          # Satu-satunya halaman: CSS + layout + memuat js/ berurutan
├── tsconfig.json       # Konfigurasi TypeScript + URUTAN compile (daftar "files")
├── README.md           # File ini
├── src/                # Sumber TypeScript — EDIT DI SINI (40 modul)
│   ├── main.ts             # Entry point: main loop + inisialisasi dunia pertama
│   ├── core/
│   │   ├── types.ts        # Tipe data inti: enum Tile + semua type/interface game
│   │   ├── rng.ts          # RNG ber-seed mulberry32 (Fase 0) — semua acak simulasi deterministik
│   │   ├── rules.ts        # WORLD_RULES + WORLD_LAWS: semua angka & saklar aturan dunia (Fase 0)
│   │   ├── spatial.ts      # Spatial hash 4×4 tile untuk pencarian O(1) (Fase 0)
│   │   ├── save.ts         # Simpan/muat dunia ke file JSON + simpan cepat sesi (Fase 7)
│   │   └── utils.ts        # Konstanta dunia (grid, tile), state tile, helper & noise
│   ├── world/
│   │   ├── generator.ts    # Generator dunia prosedural: Kepulauan, Benua, Pangaea, Dataran
│   │   ├── tiles.ts        # Layer tile offscreen: warna medan, pohon, gunung, ombak, bekas api + kamera zoom
│   │   ├── climate.ts      # Kalender 12 bulan, 4 musim, salju musiman (Fase 1)
│   │   └── nature.ts       # Evaluasi alam tahunan, deposit bijih, ladang, abu subur (Fase 2)
│   ├── entities/
│   │   ├── species.ts      # Config 11 spesies + state global & fungsi spawn
│   │   ├── races.ts        # RACE_DEFS: data ras (9 ras cerdas: 4 lama + 5 baru) — stat, habitat, pemerintahan, bobot role (Fase 8–9)
│   │   ├── roles.ts        # RoleDef + ROLE_DEFS 44 role (26 umum + 18 khas ras) + penetapan, kuota, promosi, gaji (Fase 8, diisi Fase 10)
│   │   ├── abilities.ts    # AbilityDef + ABILITY_DEFS 41 kemampuan + eksekutor: mantra, formasi, panglima, pendeta, pencuri (Fase 8, diisi Fase 11)
│   │   ├── life.ts         # Siklus hidup: jenis kelamin, kehamilan, sifat, pekerjaan, kecepatan medan (Fase 1–2)
│   │   └── villages.ts     # Sistem desa: pendirian, ekspansi rumah, keruntuhan → permukiman bertingkat (Fase 3)
│   ├── society/
│   │   ├── economy.ts      # Produksi, mata uang, pajak, harga, dagang + invarian uang (Fase 3)
│   │   ├── kingdoms.ts     # Kerajaan, klan, suksesi, loyalitas & pemberontakan (Fase 4)
│   │   ├── language.ts     # Bahasa proto, drift → dialek → bahasa baru, saling mengerti (Fase 4)
│   │   ├── religion.ts     # Agama fiktif: lahir, menyebar, skisma, punah (Fase 4)
│   │   ├── culture.ts      # Budaya & 5 tingkat teknologi, poin riset (Fase 4)
│   │   └── diplomacy.ts    # Opini, aliansi, perang, kelelahan perang, penaklukan (Fase 5)
│   ├── events/
│   │   ├── disease.ts      # Penyakit: Demam, Wabah, Racun Rawa — inkubasi → sakit → sembuh/kebal (Fase 5)
│   │   └── disasters.ts    # 12 bencana terjadwal musiman + 10 era dunia (Fase 6)
│   ├── simulation/
│   │   └── simulation.ts   # Loop simulasi: AI makhluk, api menjalar, regrowth alam + fixed timestep 0,05 dtk
│   ├── render/           # Visual Zoom Tahap 1–6: tampilan saat zoom, detail & hidup
│   │   ├── palette.ts      # Palet warna semua material (Tahap 2)
│   │   ├── sprites.ts      # Definisi sprite piksel + atlas offscreen (Tahap 2)
│   │   ├── ground.ts       # Tanah detail: tekstur, transisi, undakan, dekorasi + dirty chunk 16×16 (Tahap 1–2)
│   │   ├── water.ts        # Air animasi 4 frame: 5 nada kedalaman, ombak, buih pantai (Tahap 3)
│   │   ├── objects.ts      # Pohon, batu, rumah sebagai sprite y-sort + angin (Tahap 4)
│   │   ├── creatures.ts    # Animasi makhluk: jalan/diam/serang/makan, berenang, gelembung status (Tahap 5)
│   │   ├── firefx.ts       # Api animasi 4 frame, bara, asap, bekas bakar memudar (Tahap 5)
│   │   ├── ambient.ts      # Atmosfer: bayangan awan, hujan/salju, kupu-kupu, kunang-kunang, burung (Tahap 6)
│   │   ├── quality.ts      # LOD, kualitas otomatis (Otomatis/Rendah/Sedang/Tinggi) + panel FPS tombol P (Tahap 1 & 6)
│   │   └── renderer.ts     # Orkestrasi lapisan render: tanah, air, objek y-sort, efek, atmosfer + culling
│   ├── tools/
│   │   └── tools.ts        # Definisi 29 alat dewa + logika kuas, ledakan, petir + toolbar dewa bawah
│   └── ui/
│       ├── ui.ts           # Inspeksi, kronik dunia, audio beep, input pointer & tombol + zoom/pan/cubit + layar penuh
│       ├── panels.ts       # Panel Hukum Dunia, Kerajaan, Ekonomi, Bahasa, Agama, Diplomasi (Fase 6–7)
│       └── stats.ts        # Panel statistik: populasi per spesies, desa, grafik
└── js/                 # Hasil compile TypeScript — JANGAN EDIT LANGSUNG
    └── (struktur identik dengan src/, satu .js per .ts)
```

Peta cepat kalau mau mengubah sesuatu:

| Mau ubah… | Edit file… |
|---|---|
| Spesies baru / ubah stat makhluk | `src/entities/species.ts` |
| Ras baru / data ras (stat, habitat, pemerintahan, bobot role) | `src/entities/races.ts` |
| Role & peran (definisi, kuota, gaji) | `src/entities/roles.ts` |
| Kemampuan role (definisi, cooldown, mana) | `src/entities/abilities.ts` |
| Siklus hidup, sifat, pekerjaan, kecepatan medan | `src/entities/life.ts` |
| Angka & saklar semua aturan dunia | `src/core/rules.ts` |
| Bentuk dunia / preset baru | `src/world/generator.ts` |
| Warna & gambar medan + kamera zoom | `src/world/tiles.ts` |
| Kalender, musim, salju musiman | `src/world/climate.ts` |
| Alam, bijih, ladang, abu subur | `src/world/nature.ts` |
| Perilaku makhluk (makan, berburu, kawin) | `src/simulation/simulation.ts` |
| Sistem desa (syarat berdiri, ekspansi) | `src/entities/villages.ts` |
| Ekonomi, mata uang, harga, dagang | `src/society/economy.ts` |
| Kerajaan, klan, suksesi, loyalitas | `src/society/kingdoms.ts` |
| Bahasa, drift, dialek | `src/society/language.ts` |
| Agama, penyebaran, skisma | `src/society/religion.ts` |
| Budaya & teknologi | `src/society/culture.ts` |
| Diplomasi & perang | `src/society/diplomacy.ts` |
| Penyakit | `src/events/disease.ts` |
| Bencana & era dunia | `src/events/disasters.ts` |
| Simpan/muat dunia | `src/core/save.ts` |
| Alat / power dewa baru + toolbar bawah | `src/tools/tools.ts` |
| Tampilan canvas + mode blok Minecraft | `src/render/renderer.ts` |
| Palet warna material | `src/render/palette.ts` |
| Sprite piksel & atlas | `src/render/sprites.ts` |
| Tanah detail, transisi, undakan, dekorasi | `src/render/ground.ts` |
| Air animasi, kedalaman, buih pantai | `src/render/water.ts` |
| Pohon, batu, rumah + y-sort & angin | `src/render/objects.ts` |
| Animasi makhluk & gelembung status | `src/render/creatures.ts` |
| Api, bara, asap, bekas bakar | `src/render/firefx.ts` |
| Atmosfer (awan, hujan, kupu-kupu, kunang-kunang) | `src/render/ambient.ts` |
| LOD, kualitas otomatis, panel FPS | `src/render/quality.ts` |
| Panel, tombol, kronik, inspeksi + zoom/pan + layar penuh | `src/ui/ui.ts` |
| Panel Hukum Dunia, Kerajaan, Ekonomi, Bahasa, Agama, Diplomasi | `src/ui/panels.ts` |
| Statistik & grafik populasi | `src/ui/stats.ts` |
| Tipe data / interface baru | `src/core/types.ts` |

Struktur folder yang sama ada di repo ini (`src/` dan `js/`) — panel
tampilan pohon folder di dalam game sudah dihapus, jadi unduh modul
langsung dari repo.

## Aturan Dunia — Fase 0–7

Sistem aturan dunia lengkap (sesuai `PROMPT_ATURAN_DUNIA.md`), dikerjakan
bertahap Fase 0 sampai 7, tiap fase compile `TypeScript 5 --strict` + uji
harness headless:

- **Fase 0 — Fondasi:** RNG ber-seed (mulberry32), `WORLD_RULES` /
  `WORLD_LAWS` di `src/core/rules.ts`, fixed timestep 0,05 dtk, spatial hash.
  Regrowth tidak lagi per-frame, hutan dibatasi, pencarian O(n²) diganti
  spatial hash, semua acak simulasi deterministik, herbivora membalas.
- **Fase 1 — Waktu & gerak:** kalender 12 bulan & 4 musim, `YEAR_SEC` 4 → 12,
  tabel kecepatan medan/musim/usia/kondisi, kecepatan 8× & 16×, salju musiman.
- **Fase 2 — Kehidupan & alam:** jenis kelamin, kehamilan, 9 sifat (40%
  diwariskan), warga makan dari lumbung, evaluasi alam tahunan, deposit
  bijih besi/emas, ladang 4 bulan, abu subur 2 tahun.
- **Fase 3 — Permukiman & ekonomi:** tingkat Kemah → Ibu kota, pekerjaan,
  produksi, kolonisasi, kelaparan & migrasi, mata uang kerajaan (cetak dari
  emas, inflasi darurat), pajak, harga penawaran/permintaan, dagang + jalan.
  Invarian uang teruji: beredar = kas penerbit + dompet rakyat + simpanan
  asing (toleransi 0,01).
- **Fase 4 — Kerajaan & budaya:** kerajaan + klan + suksesi + loyalitas &
  pemberontakan; bahasa proto 4 gaya dengan drift → dialek → bahasa baru;
  agama fiktif dari pemicu dewa; budaya & 5 tingkat teknologi.
- **Fase 5 — Perang & penyakit:** opini tahunan, aliansi, perang bersyarat,
  kelelahan perang (perang selalu berakhir), penaklukan; penyakit Demam /
  Wabah / Racun Rawa (inkubasi → sakit → sembuh/kebal).
- **Fase 6 — Bencana, era, Hukum Dunia:** 12 bencana terjadwal musiman, 10
  era dunia, 9 alat dewa baru (Gempa, Tornado, Banjir, Benih, Ilham, Wahyu,
  Damaikan, Adu Domba, Pilih Era), panel Hukum Dunia 17 saklar — tiap saklar
  benar-benar mematikan sistemnya.
- **Fase 7 — Simpan/muat & UI:** ekspor/impor file JSON + simpan cepat,
  panel Kerajaan, Ekonomi, Bahasa, Agama, Diplomasi; inspeksi detail
  individu; kronik 200 entri berkategori dengan filter.

**Hasil uji (angka nyata dari harness):** determinisme — seed 12345,
kepulauan, 60 tahun, 2× jalan → hash dunia identik 174695461, pop 848;
simpan-muat — simpan tahun 20 → muat → lanjut tahun 40 → hash identik
12282746, pop 687; saklar Hukum — reproduksi MATI → pop tahun 40 = 37,
NYALA → 850; jangka panjang 200 tahun (kepulauan seed 12345) — pop 850
(cap), 37 permukiman, hutan 10,6%, 3 spesies cerdas bertahan, NaN = 0.

**Pengecualian — dicatat jujur (dari laporan builder):**

- **Autosave localStorage tidak dipakai** — platform artifact melarang
  penyimpanan lokal persisten; diganti ekspor/impor file JSON + simpan
  cepat dalam sesi. Jadi progress hilang kalau halaman ditutup tanpa
  mengekspor file terlebih dahulu.
- **Pathfinding A\* belum dibuat** — pedagang & pemukim bergerak
  langsung/teleportasi rute lurus; jalan tetap terbentuk dari jalur dagang.
- **Performa terukur ~5,47 ms/step** di VM uji (CPU berbagi 1,5,
  ter-throttle) pada populasi 807 — target dokumen ≤ 2 ms/step **tidak
  tercapai di VM itu**. Kode Fase 0 asli pun ±4 ms/step di mesin yang sama,
  jadi angka ini mencerminkan throttle VM, bukan regresi; pada 16× VM ini
  mencapai ±183 step/detik dari 320 yang dibutuhkan (±57% kecepatan).
  Di perangkat nyata umumnya beberapa kali lebih cepat.
- Uji manual peramban/HP (sentuhan, pinch zoom) belum dijalankan dari
  lingkungan build — perlu dicoba langsung di perangkat.

## Visual Zoom — Tahap 1–6

Rombakan tampilan saat zoom (sesuai `PROMPT_VISUAL_ZOOM.md`) — **visual
saja**, tanpa mengubah aturan simulasi, statistik makhluk, atau perilaku
alat. Semua sprite dibuat lewat kode (array piksel + palet) lalu di-bake
ke atlas offscreen saat start; tanpa file gambar eksternal, jadi `file://`
tetap jalan dan "Simpan Gambar" tidak rusak.

- **Tahap 1 — Fondasi performa:** panel FPS (tombol `P`), culling
  (hanya gambar area yang terlihat + margin), dirty chunk 16×16 —
  `refreshTile` hanya menandai chunk kotor, bake ulang bertahap maks
  3 chunk / 4 ms per frame. Tampilan tidak berubah di tahap ini.
- **Tahap 2 — Tanah detail:** atlas sprite buatan kode; di zoom ≥200%
  tanah bertekstur — rumpun rumput, bunga berkelompok, jamur di tepi
  hutan, kerang & ranting di pasir, pita pasir basah, undakan tanah antar
  medan, bercak tanah & jalur antar rumah.
- **Tahap 3 — Air & pantai:** di zoom ≥200% air hidup — 5 nada
  kedalaman dari tepi sampai laut dalam, ombak & kilau bergerak 4 frame,
  buih putih maju-mundur di garis pantai, riak / ikan melompat sesekali.
  Lukis darat/laut pakai alat dewa dan air di sekitarnya langsung
  menyesuaikan. Saat dijeda, air tetap bergerak pelan.
- **Tahap 4 — Pohon, batu & rumah:** di zoom ≥350% tampil sebagai sprite
  berlapis urut baris (y-sort) — makhluk bisa bersembunyi di balik kanopi
  dan muncul di depan pangkal pohon; kanopi bergoyang angin yang merambat
  antar tile, pohon dekat ledakan bergetar & merontokkan daun, cerobong
  berasap, bendera desa berkibar, api unggun di pusat desa. Pohon yang
  menutupi makhluk terpilih/kursor jadi transparan 50%. Di zoom 200–350%
  objek yang sama tampil statis ter-bake biar tetap ringan.
- **Tahap 5 — Makhluk & api:** di zoom ≥350% tiap makhluk tampil sebagai
  sprite piksel animasi — jalan 4 frame, diam bernapas, menyerang,
  makan, menghadap arah tujuannya, anak lebih kecil berkepala besar, yang
  tercebur berenang setengah badan dengan riak. Gelembung ikon di atas
  kepala menandai yang lapar, bertarung, atau kena wabah; kena pukul
  berkedip putih, jalan di pasir meninggalkan debu, mati memudar
  perlahan. Api nyala animasi 4 frame dengan bara & asap; bekasnya
  tanah hangus & tunggul yang memudar dalam ±20 detik.
- **Tahap 6 — Atmosfer & kualitas:** bayangan awan lembut melintas,
  siklus siang–malam (tombol 🌗), rona musim & era, hujan & salju
  mengikuti cuaca dunia, kupu-kupu di padang, kunang-kunang saat gelap,
  burung melintas. Kualitas `Otomatis` menyesuaikan efek dengan
  kecepatan perangkat; `Sedang` mematikan awan & goyang rumput; `Rendah`
  bikin pohon statis & air 2 frame. LOD: <2× peta jauh, 2–3,5× tanah
  detail + objek statis, ≥3,5× sprite penuh + animasi (crossfade ±150 ms
  dengan histeresis).

**Hasil uji (sinkronisasi ini):** compile `TypeScript 5 --strict` 0
error; `node --check` 40/40 file `js/` lolos; compile ulang `src/` ke
folder sementara menghasilkan `js/` yang identik byte-per-byte;
server HTTP lokal: 84/84 file → 200. Audit build terakhir: halaman
HTTP 200, 0 console error, 0 px overflow di viewport HP (390×844),
tidak ada aset rusak.

**Catatan jujur — baca dulu:** angka performa dari mesin uji **bukan
bukti lancar di HP asli**. Panel FPS (tombol `P`) menampilkan angka
langsung di perangkat yang dipakai — Rama perlu menguji sendiri di HP
beneran (zoom 2× / 3,5× / 7×, layar penuh, sambil melukis medan dengan
kuas, di peta penuh hutan + 850 makhluk + kebakaran + hujan) dan melihat
apakah FPS-nya tetap lancar. Laporan panjang Aturan Dunia yang dulu
tampil di dalam game sudah dihapus dari tampilan — laporan cukup di chat
dan README ini, bukan di halaman game.

## Tampilan ala WorldBox

Buka game langsung **peta fullscreen** — tidak ada lagi panel samping
kiri/kanan permanen dan header besar. Peta memenuhi seluruh layar;
semua informasi lain muncul lewat ikon di dock bawah, ala WorldBox.

- **HUD tipis di atas peta:** pill tahun (📅), populasi (👥), desa
  (🏘️), kecepatan (⚡), zoom (🔍), dan seed (🌱).
- **Dock bawah (ikon menu):** 📊 Info, 🏘️ Desa, 👑 Kerajaan,
  🪙 Ekonomi, 🗣️ Bahasa, ⛪ Agama, 🤝 Diplomasi, ⚖️ Hukum,
  📜 Kronik, 🔍 Inspeksi, 🛠️ Alat, 💾 Simpan, 🗺️ Dunia, 🎨 Atur,
  ❓ Bantuan, 📸 PNG (simpan gambar), ⛶ Layar Penuh. Setiap ikon
  menu membuka panelnya sebagai **overlay popup** di atas peta, yang
  bisa ditutup lagi — peta tetap terlihat di belakangnya.
- **Toolbar perkakas dewa** tetap di bawah peta (permanen, tidak lagi
  menunggu zoom ≥160%): tab Semua / Alam / Kehidupan / Kekuatan Dewa,
  29 alat, pilihan kuas, dan mode Lukis / Geser.
- Perubahan engine kecil di `src/ui/ui.ts`: `fitCanvasToStage` kini
  selalu me-resize canvas mengikuti ukuran tampil (seperti mode layar
  penuh), listener `resize` selalu refit, dan dock dewa selalu
  terlihat (`aria-hidden="false"`).

## Perbaikan dari laporan HP — makhluk terlihat, dunia baru kosong, waktu mulai Jeda

Tiga keluhan dari pengujian di HP langsung (game live di GitHub Pages) diperbaiki:

- **Makhluk terlihat di semua zoom:** di peta jauh (zoom < 2) tiap makhluk kini
  digambar sebagai titik besar berwarna spesiesnya dengan lingkaran gelap,
  ukuran konstan di layar, digambar di atas terrain, pohon, dan rumah
  (`drawEntityDot` di `src/render/renderer.ts`) — jadi tidak ada lagi makhluk
  yang "tiba-tiba muncul" hanya karena di-zoom. Zoom 2–<3.5 memakai sprite
  sederhana, ≥3.5 sprite animasi penuh seperti sebelumnya; yang berubah saat
  zoom hanya detail gambarnya, bukan keberadaan makhluknya.
- **Dunia baru kosong dari kehidupan:** saat "Dunia Baru" dibuat (semua
  preset: Kepulauan, Benua, Pangaea, Dataran Luas), populasi awal 0 dan
  desa 0 — yang ada hanya medan, vegetasi (pohon/tanaman), batu, dan
  dekorasi. Kehidupan hanya muncul dari tangan pemain: alat dewa
  Kehidupan (Manusia, Elf, Orc, Dwarf, Domba, Serigala) atau tombol
  "🏛️ Lahirkan Peradaban" di panel Desa (`seedCivilization` di
  `src/ui/ui.ts` kini hanya dipanggil dari tombol itu, bukan lagi
  otomatis saat dunia dibuat). Jalur spawn spontan ditutup dengan
  registry `everLivedSpecies` (`src/entities/species.ts`, ditandai di
  `spawnCritter`, direset tiap dunia baru di `src/world/generator.ts`,
  dibangun ulang saat muat simpanan di `src/core/save.ts`): aturan
  kemunculan kembali hewan punah (`src/world/nature.ts`) dan serbuan
  monster (`src/events/disasters.ts`) hanya berlaku untuk spesies yang
  pernah hidup di dunia itu, jadi dunia yang belum pernah disentuh
  dewa tetap kosong selamanya, berapa pun tahun berjalan. Teks sambutan
  di kronik (`src/main.ts`) disesuaikan: dunia kosong, turunkan makhluk
  pertama pakai alat Kehidupan.
- **Waktu mulai dalam keadaan Jeda:** game dibuka dalam keadaan paused
  (`paused` awal = `true`; `setPaused(true)` di semua jalur Dunia Baru,
  muat simpanan, dan saat boot, plus catatan kronik di `src/main.ts`).
  Waktu tidak berjalan sampai pemain menekan ▶️ Lanjut atau kecepatan
  1×–16×. `refreshSpeedUI` menyinkronkan tombol Jeda/kecepatan/HUD, dan
  pill kecepatan di HUD menampilkan "⏸️ Jeda" (tidak lagi disembunyikan
  di HP).

## Ras & Role — Fase 8 (fondasi data, Langkah 0 + Fase 8)

Spesifikasi lengkap ada di `PROMPT_RAS_DAN_ROLE.md` di root repo ini.
Fase 8 hanya fondasi data — **belum ada perilaku baru dan tidak ada
perubahan tampilan**.

- **Langkah 0 — baca & ukur baseline:** semua modul dibaca penuh
  sebelum menulis kode. Baseline terukur dari build murni sebelum
  Fase 8: seed 12345 kepulauan 60 tahun (setelah "Lahirkan Peradaban")
  → hash dunia **1133676865**, populasi **849**; seed 777 40 tahun →
  hash **1883828104**; run 200 tahun → hash **-781647452**.
- **3 modul baru** (`src/entities/races.ts`, `roles.ts`,
  `abilities.ts`): `RACE_DEFS` untuk 4 ras lama (Manusia, Elf, Orc,
  Dwarf — stat, habitat, pemerintahan, gelar penguasa, bobot role,
  gaya nama, afinitas antar ras), tipe `RoleDef` + `ROLE_DEFS`
  (masih kosong, diisi Fase 10), tipe `AbilityDef` + `ABILITY_DEFS`
  (masih kosong, diisi Fase 11).
- **Field role di data makhluk** (`src/core/types.ts`): `role`,
  `roleTier`, `roleXp`, `mana`, `manaMax`, `abilityCd` + tipe
  `RoleId`/`AbilityId`; default diisi di `spawnCritter`
  (`src/entities/species.ts`).
- **13 angka baru di `WORLD_RULES` + 10 saklar baru di `WORLD_LAWS`**
  (`src/core/rules.ts`), termasuk `godBreaksQuota` (default MATI).
- **Versi simpanan naik 1 → 2** (`src/core/save.ts`): field role
  ikut tersimpan; simpanan lama (v1) tetap termuat dengan nilai
  default.
- **Ekuivalensi baseline:** dengan semua saklar baru MATI maupun
  default, hash seed 12345 (1133676865, pop 849), seed 777
  (1883828104), dan run 200 tahun (-781647452) **identik persis**
  dengan baseline — perilaku 6 spesies lama tidak berubah.

## Ras & Role — Fase 9 (5 ras baru)

Fase 9 mendaftarkan 5 ras cerdas baru — **Halfling, Goblin, Elf Kelam,
Lupin, Drakon** — sebagai warga penuh sistem yang sudah ada (siklus
hidup, desa, kerajaan, bahasa, agama, penyakit, perang), bukan sistem
paralel.

- **5 ras baru di `species.ts` + `races.ts`:** semua angka = Manusia ×
  pengali `RACE_DEFS` (tabel 5.1 spesifikasi): Halfling kecil & subur,
  Goblin rapuh & berbiak cepat, Elf Kelam panjang umur & berbakat
  sihir, Lupin kuat & cepat, Drakon tangguh & sangat langka. Habitat,
  kecepatan medan, umur, kesuburan, pemerintahan & gelar penguasa,
  `bobotRole`, `roleKhas`, `gayaNama`, dan `afinitas` antar ras ikut
  di tabel. **Koreksi data Fase 8:** `pengali.serang` Dwarf 1,1 → **1,0**
  (angka Fase 8 tidak cocok dengan kode tempur lama — hanya Orc yang
  punya pengali damage, 1,35).
- **Alat spawn di tab Kehidupan** (`src/tools/tools.ts`): 🧑‍🌾 Halfling,
  👺 Goblin, 🌑 Elf Kelam, 🐺 Lupin, 🐲 Drakon. Saklar `newRaces` MATI →
  alat dinonaktifkan (ras yang sudah hidup tetap hidup). Tombol
  "🏛️ Lahirkan Peradaban" ikut menurunkan 5 ras baru (12/14/10/10/8
  jiwa) hanya bila saklar menyala.
- **Sprite & visual** (`src/render/creatures.ts`, `objects.ts`,
  `renderer.ts`): sprite prosedural 5 ras dari palet yang sama,
  di-bake ke atlas (set sprite kini 22 = 11 spesies × dewasa/anak);
  gaya rumah per ras baru (total 27 varian rumah); titik peta jauh
  berwarna dari `RaceDef.warna`; siluet zoom menengah per ras
  (Halfling ×0,78, Drakon ×1,12, telinga/tanduk/ekor khas).
- **Bahasa & diplomasi:** `PROTO_PHONEMES` untuk 5 ras baru
  (`src/society/language.ts`) → nama orang, desa, kerajaan & dewa per
  ras. Opini dasar `afinitas` masuk hitungan opini tahunan
  (`src/society/diplomacy.ts`), hanya untuk pasangan kerajaan yang
  melibatkan ras baru dan hanya bila saklar `raceRelations` menyala.
- **Hasil uji Fase 9** (harness headless Node, VM uji — bukan HP asli):
  compile `tsc` 5.6.3 `--strict` 0 error; `node --check` 40/40;
  baseline Fase 8 terverifikasi ulang sebelum perubahan (hash
  1133676865, pop 849). **Ekuivalensi:** dengan `newRaces` MATI → hash
  **1133676865**, pop **849** — identik baseline Fase 8. **Baseline
  baru** (saklar default, ras baru aktif): seed 12345, 60 tahun → hash
  **-1468867632**, pop **587**. Per ras (klaster 14 di habitat, 40
  tahun, seed 31415): Halfling pop 446 / 20 desa, Goblin pop 850
  (batas populasi), Elf Kelam pop 91, Lupin pop 74, Drakon pop 38.
  Dunia kosong tanpa intervensi tetap pop 0 setelah 12 tahun.
  Simpan–muat dengan ras baru hadir lulus. Performa pop ±804 →
  **4,15 ms/step**.
- **Catatan jujur:** Goblin sangat dominan (mencapai batas 850
  sendirian dalam 40 tahun) dan Halfling punah di dunia campuran seed
  999 sebelum tahun 30 — angka pengali tidak diubah karena persis
  tabel spesifikasi; kalibrasi adalah pekerjaan Fase 12. Utang lama
  simpan–muat (kelanjutan menyimpang dari run lurus) **terbukti bukan
  regresi** — terukur bit-per-bit sama seperti di Fase 8. Visual sprite
  ras baru di zoom 1×/3,5×/7× dan uji HP asli **tidak diuji**.

## Ras & Role — Fase 10 (sistem role: penetapan, kuota, promosi)

Fase 10 menghidupkan sistem role di atas fondasi Fase 8/9. Role adalah
**lapisan peran khusus di atas pekerjaan sipil** (`life.ts`/
`economy.ts` tidak diduplikasi): satu makhluk cerdas memegang paling
banyak satu role; hewan tidak pernah punya role.

- **`entities/roles.ts` — diisi penuh (47 → 720 baris):**
  - `ROLE_DEFS`: **44 role** — 26 umum dari daftar spek 6.2
    (penguasa: Raja, Bangsawan, Penasihat, Panglima; militer:
    Prajurit, Pemanah, Ksatria, Berserker, Pengawal; gaib: Penyihir,
    Penyihir Agung, Druid, Penyihir Hitam, Alkemis; religi: Pendeta,
    Santo, Nabi, Inkuisitor; bayangan: Pembunuh Bayaran, Pencuri,
    Mata-mata, Bandit; legenda: Pahlawan, Tiran; budaya: Pujangga,
    Pandai Besi) + 18 khas per ras spek 6.4. Tiap def: kelas, syarat
    (umur/teknologi/permukiman/sifat/ras), kuota, `statMod`, gaji,
    jalur `naikDari`, daftar kemampuan (efeknya Fase 11), ikon.
  - **Penetapan** (`assignRoles`, tahunan): kandidat dewasa tanpa
    role diundi berbobot — bobot ras (`RACE_DEFS.bobotRole`, matriks
    6.3) × sifat cocok (×1,8; penakut ×0,3 untuk militer) × kebutuhan
    (militer ×2 saat kerajaan berperang) — melawan bobot "tetap tanpa
    role" (`roleBobotNihil`), dengan **kuota keras** yang dicek
    sebelum pemberian. Role ber-`naikDari` tidak pernah diundi (hanya
    lewat promosi); santo, nabi, pahlawan, tiran adalah role peristiwa
    (Fase 12) — definisi & kuotanya ada, penetapannya belum.
  - **Kuota** (`roleQuotaLimit`): rasio populasi per kerajaan
    (Prajurit 15%, saat perang 30%; Pemanah 6%; Ksatria 2%; Penyihir
    2%; Pendeta ≤3% **dan** maks 1 per desa ≥12 warga; Pembunuh/
    Mata-mata/Inkuisitor 0,5%; Bangsawan 3%; dst.), maks per kerajaan
    (Penasihat 2, Pengawal 4, Penyihir Agung 1), Panglima 1 per ±40
    pemegang peran militer. Ada **pemangkasan tahunan**
    (`trimRolesToQuota`, demobilisasi tingkat terendah dulu) supaya
    batas tidak terlampaui di akhir tahun mana pun — permukiman bisa
    berpindah kerajaan (penaklukan) atau kerajaannya runtuh.
  - **Penguasa** (`syncRulerRoles`): role penguasa mengikuti
    `rulerName` dari sistem suksesi `kingdoms.ts` yang sudah ada —
    tepat 1 per kerajaan; Goblin memakai `rajaGoblin`, Lupin `alfa`,
    Drakon `tetuaNaga`, ras lain `raja` (nama tampil = gelar ras;
    manusia betina tampil "Ratu"). Kerajaan baru langsung memberi
    role ke pendirinya (hook di `formKingdom`).
  - **Promosi**: XP dari perbuatan nyata — menumbangkan musuh
    (`roleXpBunuh` 25 untuk militer) + XP tugas tahunan
    (`roleXpTugas` 6); naik tingkat 1–5 per `roleXpPerTier` (100).
    Pemegang tingkat ≥4 (Penyihir Agung: 5) bisa **promosi jalur** ke
    role penerus (`naikDari`): Prajurit→Ksatria→Panglima (→Panglima
    Perang Orc), Penyihir→Penyihir Agung/Dukun, Pemanah→Pemanah Agung,
    Pandai Besi→Penambang/Pandai Besi Agung, Pencuri→Pencuri Ulung,
    Alkemis→Peledak, Pembunuh→Bayangan, Penyihir Hitam→Pemintal
    Kutukan, Ksatria saleh Manusia→Paladin. Tingkat terbawa −2.
  - **Gaji** (`payRoleWages`): kelas penguasa & militer digaji dari
    kas kerajaan (gaji dasar × bonus tingkat), dibayar agregat ke
    dompet desa asal pemegang — **memindahkan** uang, bukan mencetak.
    Hanya di era mata uang (kerajaan barter belum membayar, sama
    seperti upah pekerjaan). Kas kurang → dibayar proporsional,
    loyalitas semua permukiman −6, militer tak terbayar berpeluang
    desersi 25%/tahun. Saklar `roleWages` MATI = role gratis.
  - **Pembersihan mati** (`cleanupRoleOnDeath`, dipanggil loop
    kematian `simulation.ts`): semua hitungan role diturunkan dari
    entity hidup (tidak ada registry terpisah), jadi pemegang mati
    tidak pernah tertinggal terdaftar; kematian penguasa/legenda
    masuk kronik kategori baru `peran`.
  - **Mana**: role gaib mendapat `manaMax` = (dasar + per tingkat) ×
    bakat sihir ras, regenerasi tahunan; cooldown `abilityCd` menua
    tiap tahun. Efek kemampuannya sendiri Fase 11.
- `core/types.ts` — `Entity.deeds`: 3 perbuatan terakhir pemegang
  role (teks siap tampil; diisi tanpa RNG). `core/save.ts` — versi
  simpanan **2 → 3**; simpanan v1 & v2 tetap termuat (field baru
  diisi default). `core/rules.ts` — 7 angka Fase 10 di `WORLD_RULES`
  (rasio prajurit perang, bobot nihil, XP bunuh/tugas, peluang
  promosi & desersi, penalti loyalitas kas kosong).
- `society/diplomacy.ts` — `combatDamageMult` mengalikan
  `statMod.serang` role penyerang (hanya saat saklar `roles` menyala;
  tanpa role pengalinya tepat 1). `statMod.hp/kecepatan` tercatat di
  def, penerapannya menyusul Fase 11 bersama kemampuan.
- `render/` — penanda role: cincin tipis di titik peta jauh (emas =
  penguasa, putih = santo, merah = panglima), kotak warna kelas di
  zoom menengah, glyph piksel 5×5 per kelas di atas kepala pada
  sprite detail (digambar dari piksel, bukan emoji).
- `ui/ui.ts` — inspeksi individu menampilkan blok role: nama & kelas,
  tingkat, pengalaman, mana (bila ada), daftar kemampuan + sisa
  cooldown, gaji & sumbernya, atasan/pasukan (diturunkan, tanpa
  menyimpan referensi entity), dan 3 perbuatan terakhir.
- `tsconfig.json` & `index.html` **tidak berubah** — tidak ada modul
  baru; `roles.ts` sudah terdaftar sejak Fase 8.
- **Hasil uji Fase 10** (harness headless Node `tools/role-test.js` +
  `tools/race-test.js` + `tools/sim-test.js`, VM uji — bukan HP asli):
  compile `tsc` 5.9.3 `--strict` 0 error (catatan: tsc 5.9.3
  dipakai builder saat uji; sinkronisasi proyek memverifikasi ulang
  dengan 5.6.3); `node --check` semua file `js/` lolos; compile
  ulang identik byte-per-byte; server lokal 83 file HTTP 200;
  `ROLE_DEFS` = 44 role. **Ekuivalensi:** semua saklar baru MATI
  (`newRaces`, `raceRelations`, `roles`) → seed 12345/60 thn hash
  **1133676865**, pop **849** — identik baseline Fase 8.
  **Determinisme role aktif:** seed 12345/60 thn 2× jalan → hash
  **16144341**, pop **850**; 342 pemegang role di 7 kerajaan
  (prajurit 132, pemanah 41, pengawal 27, bangsawan 24, bandit 19,
  penasihat 8, penyihir 13, ksatria 2, raja 7, dst.); tingkat
  maksimum tercapai: prajurit & penasihat tingkat 5. **Kuota &
  penguasa:** seed 12345 & 777, 60 tahun, role aktif → **0
  pelanggaran kuota**, **tepat 1 role penguasa bernama benar per
  kerajaan hidup**, **0 pemegang mati**, **0 NaN**. **Saklar `roles`
  MATI** sejak awal → 0 pemegang role sesudah 60 tahun.
  **Simpan–muat:** simpanan v3 termuat dengan state tepat sesudah
  muat identik (seed 777: hash −421433329, 113 pemegang role ikut
  termuat); simpanan lama v1 & v2 termuat, field terisi default,
  simulasi lanjut normal. **Gaji & invarian uang:** selisih invarian
  seed 12345/60 thn = **271,98** dengan gaji role NYALA dan **persis
  sama 271,98** dengan `roleWages` MATI — gaji role terbukti **tidak
  menyumbang** penyimpangan invarian sama sekali. **Performa:**
  overhead langsung `tickRolesYearly` ≈0,5%; A/B pop-800: role
  NYALA 5,17 ms/step vs MATI 4,07 ms/step (selisih didominasi
  divergensi lintasan dunia, bukan overhead kode role).
- **Catatan jujur:** kelanjutan simpan→muat masih menyimpang di
  skenario seed 777 (lurus hash 2079889479 vs lanjut 893761909, pop
  sama 850) — utang lama yang sama seperti tercatat Fase 8/9; state
  role sendiri murni di entity & ikut tersimpan penuh; tetap jatah
  Fase 12 (kriteria 12.5). Invarian uang masih menyimpang dari
  ekonomi lama — bukan dari gaji role (terbukti 0 kontribusi), tetap
  utang Fase 12 (kriteria 12.4). Role peristiwa (Santo, Nabi,
  Pahlawan, Tiran), kemampuan aktif, kontrak pembunuhan, istana &
  dekrit, persepuluhan pendeta, dan panel "🎭 Ras & Peran" + filter
  kronik `peran` adalah Fase 11–13 — di Fase 10 role-role itu baru
  terdefinisi. `statMod.hp` & `statMod.kecepatan` belum diterapkan
  (baru `statMod.serang` di jalur tempur) — menyusul Fase 11.
  Penanda role terverifikasi dari kode dan muat penuh headless;
  keterbacaan visual di zoom 1×/3,5×/7× dan uji HP asli **tidak
  diuji** — hanya bisa dinilai pemilik repo.

## Ras & Role — Fase 11 (kemampuan role)

Fase 11 menghidupkan kemampuan role yang sudah didefinisikan di Fase
10. `entities/abilities.ts` kini berisi **dan mengeksekusi** kemampuan:
`ABILITY_DEFS` terisi **41 kemampuan** (cooldown, jangkauan, biaya
mana, damage/sembuh — satu-satunya sumber angka kemampuan). Tidak ada
modul baru: `tsconfig.json` & `index.html` **tidak berubah**.

- **Pasif tempur** (dibaca `combatDamageMult` di `diplomacy.ts`,
  bukan sistem perang kedua): **Formasi** (kawan militer bersebelahan
  mengurangi damage diterima, lewat spatial hash), **Aura Panglima**
  (serang pasukan sekerajaan dalam radius 9 naik ×1,15),
  **Berserker mengamuk** (HP < 40%: serang ×1,5, damage diterima
  ×1,25), **Zirah Ksatria** (damage diterima ×0,75 bila musuh di
  dekat ≤ 1). **Panglima gugur** → pasukan sekerajaan melemah 0,5
  tahun + peluang desersi militer (kronik `perang`).
- **Mana & mantra:** aliran sihir (`school`) dipilih **deterministik
  tanpa RNG** dari role+ras+sifat: **Api** (bola api jarak jauh,
  menyulut tile sasaran lewat `setFire` yang sudah ada — dimatikan
  saklar `spellBurn`), **Petir** (sambaran kecil, efek `bolt` yang
  sama seperti alat dewa), **Cahaya** (sembuh radius + usir Demam),
  **Alam/Druid** (percepat regrowth & ladang radius kecil),
  **Kegelapan** (kutuk + drain). **Penyihir Agung**: Mantra Agung
  per aliran, cooldown 5 tahun, biaya 60 mana. Alkemis (ramuan/bom
  kecil), Peledak (bom besar area), Pawang Api/Tetua Naga (napas api),
  Dukun Orc (pacu amarah + kutuk). **Menara Penyihir**: permukiman
  tier ≥ 3 (Kota) berpenghuni role gaib → menara berdiri (sprite
  menara ungu di rumah pusat + penanda 🗼🔮 di label desa); regen
  mana ×3 dalam radius 6. Penyihir menambah **poin riset** budaya
  desanya tiap tahun.
- **Pendeta:** sembuh radius (termasuk usir Demam), **berkat**
  (Demam tertahan 50% & kematian penyakit ×0,6; desa berpendeta
  menekan penularan ×0,5), **persepuluhan** tahunan (dompet desa →
  kas kerajaan, 2%, hanya memindahkan — agama belum punya dompet
  sendiri di data lama), **menyebarkan agama** ke desa tetangga
  dengan mekanisme yang sama seperti `religion.ts`. **Penyihir Hitam
  ketahuan** atau terjangkau **Inkuisitor** → peran dicabut, kronik
  kategori baru `intrik`.
- **Pencuri & Bandit:** pencuri memindahkan koin (dompet desa lain /
  kas sendiri) atau makanan lumbung; tertangkap (peluang naik per
  pengawal/prajurit di dekat sasaran) → denda berpindah **di mata
  uang yang sama**. Bandit merampok desa terdekat; rampasan koin
  dibawa sebagai `stash` entity yang **dihitung invarian uang** dan
  kembali ke kas penerbit saat tertangkap/ditumpas/mati; bandit bisa
  bertobat bila keadaan membaik. Pujangga: lagu moral (loyalitas
  desa +3).
- **`statMod.hp` & `statMod.kecepatan` diterapkan** (tertunda dari
  Fase 10): hp proporsional di `grantRole`/`stripRole`; kecepatan di
  `speedFor` (`life.ts`); `statMod.sihir` kini ikut menentukan
  `manaMax`. Regenerasi mana & penuaan cooldown **pindah dari tick
  tahunan ke tick bulanan** (resolusi lebih halus).
- **Eksekutor** `tickAbilitiesMonthly` + `tickAbilitiesYearly`:
  berbasis cooldown `abilityCd`, di-stagger `(indeks + bulan) % 3`,
  semua target lewat spatial hash, semua undian lewat RNG ber-seed.
  Efek visual memakai sistem efek yang sudah ada dan menghormati
  Kualitas (Rendah = tanpa partikel mantra, Sedang = separuh).
- **Simpanan v4:** entity membawa `school, fxAtk, fxDef, fxUntil,
  blessUntil, stash, stashCur`; desa membawa `flags.mageTower`.
  Simpanan v1–v3 tetap termuat (field default; untuk v<4 pengali HP
  role diterapkan sekali saat muat agar simetris).
- **Hasil uji Fase 11** (harness headless Node `tools/ability-test.js`,
  VM uji — bukan HP asli): compile `tsc` 5.9.3 `--strict` 0 error
  (sinkronisasi proyek memverifikasi ulang dengan 5.6.3);
  `node --check` semua file `js/` lolos; compile ulang identik
  byte-per-byte; server lokal semua file HTTP 200.
  **Ekuivalensi:** semua saklar baru MATI → seed 12345/60 thn hash
  **1133676865**, pop **849** — persis baseline Fase 8.
  **Determinisme kemampuan aktif:** seed 12345/60 thn 2× jalan →
  hash **-872535181**, pop **849**, rngState & seluruh metrik
  **identik**; 360 pemegang role, 2 kerajaan, **0 NaN**. Metrik 60
  tahun: mantra **177**, tile disulut mantra **4**, sembuh **98**,
  berkat **1863**, kutuk **9**, curi **258**, tertangkap **366**,
  panglima gugur **1**, lagu **98**, persepuluhan **7,11 koin**,
  Menara Penyihir **4**. **Saklar 3** (`roleAbilities` MATI):
  seluruh metrik kemampuan **0**, role tetap terberi sebagai label
  (289 pemegang). **Saklar 4** (`spellBurn` MATI): api dari mantra
  **0** walau mantra tetap terlempar (205). **Simpan–muat v4:**
  state tepat sesudah muat identik (seed 777: hash 25122109).
  **Performa:** kemampuan NYALA **4,274 ms/step** vs MATI **4,327
  ms/step** di pop 811 → kenaikan **−1,2%** (jauh di bawah batas
  +25%).
- **Catatan jujur:** kelanjutan simpan→muat masih menyimpang (seed
  777: lurus hash 702132923 vs lanjut 796127430, pop sama 850) —
  utang lama Fase 8/9/10 yang sama, bukan sumber baru dari Fase 11;
  tetap jatah Fase 12 (kriteria 12.5). **Invarian uang** di run
  kemampuan-aktif seed 12345/60 thn: selisih **607,86** — lebih
  besar dari 271,98 di Fase 10, tetapi lintasannya sangat berbeda
  (dunia didominasi orc 719 jiwa, hanya 2 kerajaan) dan angka dasar
  lama memang bergerak mengikuti lintasan. Uji delta per mata uang
  membuktikan transfer Fase 11 sendiri netral (delta **persis 0**);
  selama fase ini ditemukan & diperbaiki satu kebocoran nyata milik
  fase ini juga (denda pencuri sempat berpindah lintas mata uang —
  kini selalu di mata uang yang sama, dan stash bandit ikut
  dihitung invarian). Penyimpangan dasarnya tetap utang ekonomi lama
  (Fase 12, kriteria 12.4). Di run organik seed 12345, buru
  inkuisitor bernilai **0** (tidak ada penyihir hitam yang
  terbongkar di dunia itu — jalurnya dibuktikan lewat skenario
  unit). Kemampuan yang baru terdefinisi tapi belum dieksekusi
  (jatah Fase 12): dekrit raja, kontrak maut & siluman pembunuh,
  mata-mata, aura suci & mukjizat santo, wahyu nabi, aura pahlawan
  & teror tiran. Efek visual mantra & sprite Menara Penyihir
  terverifikasi dari kode + muat penuh headless; keterbacaan di HP
  asli & uji sentuh/pinch **tidak diuji** — hanya bisa dinilai
  pemilik repo.

## Cara edit & compile ulang

Prasyarat: [Node.js](https://nodejs.org/) + TypeScript.

```bash
# 1. Install TypeScript 5.x sekali saja (atau pakai npx, tanpa install)
npm install -g typescript@5

# 2. Edit file di src/ (bukan di js/!)

# 3. Compile ulang ke folder js/
tsc -p tsconfig.json

# 4. Refresh browser — selesai. Tidak perlu build step lain.
```

Pakai TypeScript 5.x — `tsconfig.json` memakai `"module": "none"`, yang tidak
lagi diterima TypeScript 7 (tsgo). Kalau terlanjur memakai TypeScript 7,
jalankan compile dengan `tsc -p tsconfig.json --module preserve`.

Perintah `tsc -p tsconfig.json` menjalankan TypeScript dalam mode `--strict`
dan menulis satu file `.js` per `.ts` ke `js/` dengan struktur yang sama.
Urutan compile mengikuti daftar `"files"` di `tsconfig.json` — dan
`index.html` memuat `js/` dalam urutan yang persis sama.

## Catatan teknis

- **Stack:** TypeScript + HTML5 Canvas, tanpa framework dan tanpa bundler.
  Hasil compile adalah JavaScript polos yang dimuat sebagai classic script.
- **Kenapa tanpa `import`/`export`?** Supaya game tetap bisa jalan dari file
  statis apa pun (buka `index.html`, GitHub Pages, hosting statis) tanpa
  server dan tanpa build tool. Semua modul berbagi satu scope global dan
  dimuat berurutan — persis seperti framework game klasik.
- **Simulasi:** makhluk makan, berburu, kawin, menua, dan mati; desa berdiri
  kalau 6 makhluk sejenis berkumpul, lalu berekspansi rumah demi rumah;
  api menjalar di hutan/padang dan alam tumbuh kembali perlahan.
- **Penyimpanan:** game ini tidak menyimpan progress ke server — semua
  state hanya ada di memori browser selama halaman terbuka, kecuali
  diekspor ke file JSON (lihat “Simpan / muat” di atas). Autosave
  localStorage sengaja tidak dipakai karena platform artifact melarang
  penyimpanan lokal persisten.
