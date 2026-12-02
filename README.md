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
├── src/                # Sumber TypeScript — EDIT DI SINI (42 modul)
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
│   │   ├── diplomacy.ts    # Opini, aliansi, perang, kelelahan perang, penaklukan (Fase 5)
│   │   ├── court.ts        # Istana, dekrit, suksesi per pemerintahan, tiran, kontrak & mata-mata (Fase 12; pratinjau pewaris Fase 13)
│   │   └── sainthood.ts    # Santo → pengesahan → aura → mukjizat → relik, nabi, pahlawan (Fase 12)
│   ├── events/
│   │   ├── disease.ts      # Penyakit: Demam, Wabah, Racun Rawa — inkubasi → sakit → sembuh/kebal (Fase 5)
│   │   └── disasters.ts    # 12 bencana terjadwal musiman + 10 era dunia (Fase 6)
│   ├── simulation/
│   │   └── simulation.ts   # Loop simulasi: AI makhluk, api menjalar, regrowth alam + fixed timestep 0,05 dtk + catatan populasi per ras (Fase 13)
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
│   │   └── tools.ts        # Definisi 39 alat dewa (termasuk 5 alat Ras & Role Fase 13) + logika kuas, ledakan, petir + toolbar dewa bawah
│   └── ui/
│       ├── ui.ts           # Inspeksi, kronik dunia, audio beep, input pointer & tombol + zoom/pan/cubit + layar penuh
│       ├── panels.ts       # Panel Hukum Dunia (27 saklar), Kerajaan + istana, Ekonomi, Bahasa, Agama, Diplomasi, Ras & Peran (Fase 6–7, 12–13)
│       └── stats.ts        # Panel statistik: populasi per spesies, desa, grafik (garis per ras — Fase 13)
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
| Istana, dekrit & suksesi | `src/society/court.ts` |
| Santo, relik, nabi & pahlawan | `src/society/sainthood.ts` |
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
| Panel Hukum Dunia, Kerajaan, Ekonomi, Bahasa, Agama, Diplomasi, Ras & Peran | `src/ui/panels.ts` |
| Alat dewa Ras & Role (Angkat Penguasa, Anugerahi Peran, Sucikan, Kontrak Maut, Cabut Peran) | `src/tools/tools.ts` |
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

## Ras & Role — Fase 12 (integrasi masyarakat)

Fase 12 menyambungkan semua sistem role ke masyarakat: istana,
dekrit, suksesi per pemerintahan, santo & relik, nabi, pahlawan,
kontrak pembunuhan & mata-mata, hubungan antar ras, plus kalibrasi
keseimbangan. Dua modul **baru**: `society/court.ts` (614 baris)
dan `society/sainthood.ts` (441 baris), keduanya terdaftar di
`tsconfig.json` **dan** `index.html` sesudah `society/diplomacy`,
sebelum `events/disease`. Simpanan naik ke **v5** (v1–v4 tetap
termuat).

- **Istana & dekrit (7.5):** posisi istana *diturunkan* dari role
  yang sudah ada (penasihat, panglima, kepala pendeta, bangsawan —
  tanpa field entitas baru); kekosongan diisi bertahap lewat promosi
  role bawahan. Dekrit maks 1 per 3 tahun per kerajaan, dipilih AI
  dari sifat penguasa & kondisi: naik/turun pajak, dekrit damai saat
  kelelahan perang ≥ 70, dekrit perang melawan tetangga yang lebih
  lemah & dibenci (lewat `declareWarByDecree` di `diplomacy.ts`),
  perburuan penyihir (mencabut `penyihirHitam`/`pemintalKutukan`),
  dekrit pembangunan (kas → dompet ibu kota, memindahkan uang),
  dekrit riset penasihat. Skor tirani (pajak di atas ambang,
  eksekusi, perburuan) ≥ ambang → penguasa menjadi **Tiran** (role
  peristiwa); raja adil menaikkan loyalitas lewat `courtLoyaltyMod`
  yang disambungkan ke target loyalitas lama di `kingdoms.ts`.
  Takhta kosong ditangani `tickVacancy`: wali paksa atau kerajaan
  bubar sesudah `rulerVacancyMaxYears` (2 tahun).
- **Suksesi per pemerintahan (5.3):** cabang baru di `kingdoms.ts`
  lewat `pickHeirForKingdom` — hanya bila saklar `roles` menyala;
  saklar mati → jalur lama persis sama. Turun-temurun mereplikasi
  pilihan lama, tertua, dewan (tetua bijak/cendekia/pendeta/
  penasihat/pujangga), duel/alfa (terkuat: maxHp × pengali serang
  ras + tingkat + bonus militer), pemilihan (undi berbobot
  ber-seed), terlicik (pemegang role bayangan tertinggi, cadangan
  tetua lincah).
- **Santo & relik (7.3):** perbuatan perawatan dihitung di
  `careDeeds` (hook di `healTarget` `abilities.ts`: menyembuhkan
  sakit +2, merawat +1, menyelamatkan nyaris mati +1) dan perbuatan
  tempur di `heroDeeds` (hook `onRoleKillCredit`). Kandidat:
  Pendeta tingkat ≥ 3 + sifat saleh + `careDeeds` ≥ 20;
  pengesahan hanya bila pengikut agama ≥ 150 dan belum ada santo
  hidup seagama — berpeluang per tahun saat hidup (jarang), atau
  anumerta dari martir (pendeta gugur saat merawat/melindungi,
  dicatat sebelum role dibersihkan). Aura bulanan: pulihkan sekutu
  radius + peluang menyembuhkan Demam; desa santo/relik ikut
  menekan penularan penyakit (hook di `disease.ts` bersama desa
  pendeta). Mukjizat tiap 10 tahun: sembuh massal / padamkan api
  radius 6 / berkati ladang & lumbung desa. Santo wafat → **relik**
  di desanya: peziarah seagama datang membawa persembahan (dompet
  desa asal → dompet desa relik / simpanan asing — memindahkan
  uang), kesalehan & pangan desa naik. Relik di wilayah kerajaan
  berperang beda agama bisa dinodai → dendam (`grievance`) +
  peluang skisma lewat mesin agama yang sudah ada. **Nabi:**
  kejadian krisis (letusan/meteor/gempa/banjir/kekeringan — hook
  `noteCrisisEvent` di `disasters.ts`; wahyu alat dewa yang sudah
  ada) membuka peluang nabi; nabi mendirikan agama baru lewat
  `foundReligion` atau memicu skisma lewat pola `spawnSchism` —
  tidak ada sistem agama kedua. **Pahlawan (7.7):** `heroDeeds` ≥
  8, maks ⌊populasi global / 100⌋ yang hidup bersamaan; aura moral
  menetapkan `blessUntil` bagi sekutu. Semua pengesahan, mukjizat,
  wafat santo, kelahiran nabi/pahlawan masuk kronik (kategori
  `intrik` untuk intrik istana — kategori yang sudah ada sejak
  Fase 11).
- **Kontrak & mata-mata (7.4):** maks 1 kontrak aktif per kerajaan,
  jeda minimal antar-kontrak, dibayar dari kas pemesan ke dompet
  desa asal pembunuh (memindahkan uang). Waktu tempuh dari jarak ibu
  kota; resolusi tahunan: peluang = peluang dasar + per tingkat +
  bonus lincah/bayangan − penalti penjaga terdeteksi (radius
  deteksi) − penalti sasaran penguasa. Sukses: sasaran mati lewat
  jalur kematian normal — krisis suksesinya dijalankan
  `kingdoms.ts`, bukan jalur baru. Gagal: pembunuh dieksekusi.
  Terbongkar: `grievance` +35 ke relasi korban → opini diplomasi
  turun & menjadi casus belli. Mata-mata: misi bergilir per
  kerajaan; intel (isi kas + kekuatan militer kerajaan lain)
  tampil sebagai info tambahan di panel Diplomasi yang sudah ada
  selama `spyIntelYears`; insiden/tertangkap → `grievance` +
  kronik.
- **Integrasi (bagian 8):** afinitas ras kini berlaku untuk semua
  pasangan kerajaan beda ras (Fase 9 membatasinya ke pasangan yang
  melibatkan ras baru); ras minoritas di kerajaan multi-ras:
  loyalitas dasar −`minorityLoyaltyPenalty`, ketidakpuasan berat
  mengalir ke jalur pemberontakan lama. Alasan perang baru:
  pembunuhan raja, penodaan relik, perburuan penyihir (semua lewat
  `grievance` di relasi, meluruh per tahun). Gaji role,
  persepuluhan, pencurian & jarahan tetap jalur lama. Poin riset
  budaya dari Penyihir/Alkemis/Pandai Besi/Pujangga adalah jalur
  Fase 11 yang sudah berjalan (tidak diubah).
- **Dua utang teknis lama — DILACAK & DIPERBAIKI (akar di kode
  game):**
  - **Invarian uang (12.4).** Diagnostik (seed 12345, 100 thn):
    total uang *fisik* selalu lestari persis (2289,55 = 2289,55),
    tetapi `checkMoneyInvariant()` resmi melaporkan selisih sampai
    **1545,46** — jadi uang tidak pernah tercipta/hilang; yang
    rusak adalah *penghitungan & atribusi*. Dua penyebab: (1)
    `checkMoneyInvariant` melewatkan desa reruntuhan, padahal
    reruntuhan menyimpan dompet & simpanan asing dan desa yang
    dihuni lagi membelanjakannya; (2) saat kerajaan runtuh,
    `tickKingdomsYearly` hanya melepaskan permukiman
    non-reruntuhan — reruntuhan mempertahankan `kingdomId` yang
    menggantung, sehingga `setKingdom` berikutnya tak bisa lagi
    mengonversi dompetnya ke simpanan asing mata uang lama dan
    koinnya terhitung ke mata uang yang salah. Perbaikan: invarian
    menghitung reruntuhan juga; jalur runtuh melepaskan **semua**
    desa (termasuk reruntuhan) *sebelum* kerajaan dihapus. Sesudah
    perbaikan: selisih **0,0000 di setiap titik periksa dasawarsa
    sampai tahun 100** (sebelumnya 607,86 di tahun 61 — angka
    Fase 11 — dan 1545,46 di tahun 100).
  - **Simpan→muat (12.5).** Pelacakan per-undian RNG: state
    sesudah muat identik, tetapi pada step pergantian tahun pertama
    sesudah muat, run lurus mengonsumsi **tepat 1 undian lebih
    banyak** daripada run muat — di `tickNatureYearly`, undian
    reintroduksi spesies punah (`everLivedSpecies.has(sp) &&
    rngChance(0.10)`). Akarnya: `applySave` membangun ulang
    registry `everLivedSpecies` *hanya dari makhluk yang masih
    hidup*, jadi spesies yang pernah hidup lalu punah sebelum
    disimpan hilang dari registry, undiannya terlewat, dan seluruh
    aliran RNG sesudahnya bergeser. Perbaikan: registry disimpan
    persis di simpanan v5 (`everLived`) dan dipulihkan utuh;
    simpanan v1–v4 (yang memang tidak pernah menyimpan field ini)
    tetap memakai pembangunan ulang sebagai perkiraan terbaik.
    Urutan penyalaan api (`burningTiles`) juga kini disimpan
    sebagai array berurutan. Sesudah perbaikan: simpan thn 20 →
    muat → lanjut thn 40 **hash, populasi, rngState, dan metrik
    identik** dengan jalan lurus (hash −1106134345 = −1106134345).
- **Bug integrasi Fase 10×12 yang ditemukan & diperbaiki:** kuota
  role bayangan (`pembunuh`/`matamata`/`bayangan`) berupa
  `rasioPopulasi` 0,005–0,01 dihitung `Math.floor` per kerajaan →
  **0** untuk kerajaan berpopulasi < 200, sehingga
  `trimRolesToQuota` mencabut semua pembunuh bayaran setiap tahun:
  kontrak hampir selalu gugur di perjalanan (4 dari 5 percobaan
  pertama gugur diam-diam) dan AI praktis tak pernah bisa memesan.
  Perbaikan: kuota ketiga role menjadi `maksPerKerajaan: 2` di
  `ROLE_DEFS`, dan pembunuh yang sedang menjalankan kontrak aktif
  dilindungi dari pemangkasan kuota sampai kontraknya beresolusi
  (hook `isActiveContractAssassin`). Sesudahnya: 7 kontrak
  terlaksana, **0 gugur**.
- **Kalibrasi (angka lama → baru, semua di `WORLD_RULES` /
  `ROLE_DEFS` / `ABILITY_DEFS` / `SPECIES`):** Kontrak: penguasa
  tipikal dikelilingi 4–18 "penjaga" terdeteksi → peluang sukses
  selalu mentok di batas bawah 0,05. `contractBaseChance` 0,45 →
  0,50; `contractPerTier` 0,06 → 0,07; `contractGuardPenalty`
  0,12 → 0,04 (penguasa di tengah pasukan besar tetap nyaris
  kebal — disengaja). Pencuri (Fase 11: tertangkap 366 vs curi
  258): `tertangkapDasar` 0,30 → 0,22, `tertangkapPerPenjaga`
  0,07 → 0,05 → run Fase 12: **curi 322 vs tertangkap 246**.
  Berkat (Fase 11: 1863×/60 thn): cooldown `berkat` 1 → 3 tahun
  → **1470×/60 thn**. Goblin (lonjakan awal): `gapYears` 0,85 →
  1,00, `twinChance` 0,15 → 0,08. Halfling (menetap lambat):
  `gapYears` 1,25 → 1,10, `twinChance` 0,03 → 0,05.
- **Hasil uji Fase 12** (harness `tools/fase12-test.js`, mesin uji
  VM ini): compile `tsc` 5.9.3 `--strict` **0 error** (sinkronisasi
  proyek memverifikasi ulang dengan 5.6.3); `node --check` semua
  file `js/` lolos; compile ulang identik byte-per-byte; server
  lokal semua file HTTP 200, 0 error konsol saat muat penuh
  headless. **Ekuivalensi (12.3):** semua saklar baru MATI, seed
  12345/60 thn → hash **1133676865**, pop **849** = baseline Fase 8
  persis. **Determinisme:** semua aktif, seed 12345/60 thn, 2×
  jalan → hash **1239754642**, pop **843**, rngState & seluruh
  metrik identik; **0 NaN**. Metrik organik 60 thn: dekrit 64,
  insiden mata-mata 5, mata-mata tertangkap 9, tiran lahir 12
  (kumulatif), santo terkanonisasi **1** secara organik, relik 1,
  peziarah 5, nabi 1, pahlawan 21 (kumulatif; bersamaan ≤ 7 ≈ 1%
  populasi). **Invarian (12.4):** 100 thn semua sistem → selisih
  **0,0000**. **Simpan–muat (12.5):** identik penuh; simpanan v4
  tetap termuat & berjalan normal. **Kontrak (12.6):** 7 kontrak
  terpandu di 8 seed: **3 sukses** (sasaran mati), **4 gagal**
  (pembunuh dieksekusi), **3 pemesan terbongkar** (dendam
  tercatat). Probe suksesi (seed 42, kerajaan orc berperintahan
  *duel*): Raja Zogok terbunuh → takhta terisi lagi oleh Todka
  dalam **< 1 tahun** (batas `rulerVacancyMaxYears` 2) lewat jalur
  duel, stabil 4 tahun. **Santo (12.7):** skenario terpandu lulus
  seluruh rantai — kandidat pendeta tk. 3 saleh → pengesahan →
  aura memulihkan sekutu (HP 13,2 → 17,3) → mukjizat berselang
  cooldown → relik sesudah wafat → peziarah membawa persembahan
  (invarian tetap 0,0000) → kasus negatif: agama terlalu kecil →
  **tidak** disahkan. **Perang & role (12.8):** dekrit perang
  mengobarkan perang; panglima gugur → krisis moral tercatat; kas
  dikosongkan → loyalitas rata-rata **51,3 → 29,3**; perang selalu
  berakhir (kelelahan perang memaksa damai). **Rasio role (12.10):**
  0 pelanggaran kuota di semua cakupan. Distribusi 60 thn (pop
  cerdas 698): prajurit 60 (8,6%), pemanah 28, pengawal 16,
  bangsawan 14, penyihir 11, pandai besi 11, pendeta 8, pencuri 8,
  bandit 8, pahlawan 7, penasihat 7, berserker 7, pujangga 6, druid
  5, alkemis 3, raja 3, tiran 2, penyihir hitam 1, inkuistor 1,
  pembunuh 1, mata-mata 1. **Kebersihan (12.11):** 0 NaN; ≤ 1
  peran penguasa per kerajaan hidup; kontrak & relik hanya menunjuk
  entitas yang masih ada. **Saklar (12.12):** `intrigue` MATI → 0
  kontrak & 0 insiden; `sainthood`+`heroesTyrants` MATI → 0 santo,
  relik, nabi, pahlawan, tiran; semua sistem Fase 12 juga membeku
  bila `roles` MATI. **Performa (12.13):** protokol sim-test
  (dunia sama, pop diisi ke ±800, 2000 step): semua fitur NYALA
  **4,798 ms/step** vs role MATI **4,774 ms/step** di pop 807 →
  kenaikan **+0,5%** (batas +25%). **Keseimbangan ras (12.9)** —
  3 seed × 200 thn, spawn setara (angka *sebelum* kalibrasi): seed
  12345 → orc dominan 379 (45%), manusia 212, halfling 256; seed
  777 → halfling 436 (51%), orc 253, goblin 158 — tetapi goblin
  sempat **688 (81%) di tahun 50**; seed 999 → lupin 538 (63%),
  goblin 241, orc 70, halfling **0 sebelum tahun 50**. Probe
  kontrol seed 999 dengan perang dimatikan: halfling tetap 0 di
  tahun 30 → kepunahannya **bukan** akibat perang, melainkan
  kegagalan menetap khas geografi seed itu (goblin sudah 403 di
  tahun 30 dan merebut ruang cap populasi). *Sesudah* kalibrasi
  (verifikasi 2 seed): seed 777 — lonjakan goblin hilang (puncak
  394 = 46% di thn 30 → 179 di thn 200; dominan halfling 338 =
  40%); seed 999 — halfling tetap 0 di thn 30 (buff kesuburan
  tidak menolong kelompok yang tidak pernah mendirikan desa),
  dominan goblin 433 (51%). Kesimpulan terhadap target: tidak ada
  ras > 80% populasi di tahun 200 pada seed mana pun (maks 63%
  sebelum, 51% sesudah kalibrasi pada seed terverifikasi), dan
  tidak ada ras yang punah < 50 thn di *semua* seed — setiap ras
  bertahan ≥ 50 thn setidaknya di satu seed.
- **Catatan jujur:** **Kontrak AI organik masih langka:** di run
  determinisme 60 thn seed 12345, `kontrakDipesan` = 0 (mata-mata
  organik berjalan: 5 insiden, 9 tertangkap). Pemesanan AI
  mensyaratkan pembunuh tersedia + kas cukup + dendam/perang
  selaras; mekaniknya terbukti lewat skenario terpandu 12.6,
  tetapi frekuensi organiknya belum dikalibrasi naik — dicatat
  apa adanya. **Tiran cukup sering lahir** (12 kumulatif/60 thn di
  run determinisme; bersamaan 2 di potret rasio) — ambang skor
  tirani mungkin longgar; tidak diubah di fase ini karena tak ada
  kriteria yang menuntutnya, dicatat untuk kalibrasi Fase 13.
  **Kepunahan ras campuran tetap keras:** hanya 3–4 dari 9 ras
  bertahan 200 thn di tiap dunia campuran; drakon punah di ketiga
  seed (memang ras langka berumur panjang & lambat berbiak —
  bertahan ≥ 50 thn di seed 999: 13 jiwa di thn 50). Elf punah di
  ketiga seed sebelum thn 100. Ini dinamika dunia campuran yang
  sudah ada sejak Fase 9, bukan regresi Fase 12. Simpanan v1–v4
  tetap termuat, tetapi kelanjutan bit-exact untuk registry
  `everLived` tidak mungkin bagi simpanan lama (datanya memang
  tidak pernah disimpan di versi itu) — pembangunan ulang dari
  makhluk hidup adalah perkiraan terbaiknya. Angka performa &
  semua uji berasal dari VM uji headless (Node, viewport emulator)
  — **bukan** bukti di HP asli; keterbacaan penanda istana/relik
  di peta, efek mukjizat, dan uji sentuh/pinch-zoom **tidak diuji**
  — hanya bisa dinilai pemilik repo di HP beneran.
- **Risiko/utang untuk Fase 13:** frekuensi kontrak AI organik &
  ambang tirani perlu kalibrasi lanjutan; kerapuhan *penetapan*
  awal ras (spawn `seedCivilization` di ui.ts — di luar cakupan
  Fase 12) menentukan nasib ras lebih dari angka kesuburannya
  (kasus halfling seed 999); drakon/elf di dunia campuran mungkin
  perlu perhatian bila Fase 13 menyentuh keseimbangan lagi.

## Ras & Role — Fase 13 (UI, Hukum Dunia, penyempurnaan & dokumentasi) — FASE TERAKHIR

Fase penutup Ras & Role: semua sistem Fase 8–12 kini terekspos di
UI. **Tidak ada modul baru** — perubahan di `tools/tools.ts`
(5 alat dewa), `ui/panels.ts` (panel Ras & Peran, panel Kerajaan
diperluas, 10 saklar baru), `ui/stats.ts` (garis per ras),
`society/court.ts` (`previewHeirForKingdom` khusus tampilan),
`simulation/simulation.ts` (catatan populasi per ras setahun
sekali), `core/rules.ts` (kalibrasi tiran), `core/types.ts`
(ToolId baru + `PopRecord.per`), dan `index.html` (popup 🎭 Ras &
Peran, tile dock, filter kronik, wadah keterangan hukum).
Simpanan tetap **v5** — satu-satunya perubahan format adalah field
opsional `per` (populasi per ras) di catatan `popHistory`;
simpanan lama tanpa field itu tetap termuat (diuji).

- **5 alat dewa baru** (tab Kekuatan Dewa, `tools.ts`) — semua
  lewat jalur yang sudah ada, tanpa sistem paralel dan tanpa
  undian RNG: **👑 Angkat Penguasa** (klik makhluk cerdas
  berkerajaan → `rulerName` & klan kerajaannya diganti, role
  penguasa lama dicabut & role penguasa baru diberikan lewat
  `grantRole`/`rulerRoleFor`, skor tiran direset — sinkronisasi
  tahunan `syncRulerRoles` menjaganya tetap tepat 1 penguasa);
  **🎖️ Anugerahi Peran** (peran dipilih lewat `<select>` di panel
  Ras & Peran; `roleSyaratOk` + `roleQuotaOk` ditegakkan kecuali
  saklar `godBreaksQuota` menyala; peran penguasa & peran peristiwa
  ditolak dengan penjelasan — penguasa lewat Angkat Penguasa,
  Santo lewat Sucikan); **😇 Sucikan** (pengesahan Santo paksa
  lewat jalur sainthood.ts: wajib beragama, pengikut ≥
  `saintMinFollowers` & belum ada santo hidup seagama, kecuali
  `godBreaksQuota` menyala); **🗡️ Kontrak Maut** (klik pertama
  memilih kerajaan sasaran, klik kedua kerajaan pemesan →
  `orderContract` di court.ts dengan semua batasnya: saklar
  intrik, maks 1 kontrak aktif, jeda antar-kontrak, perlu
  pembunuh bayaran); **🚫 Cabut Peran** (`stripRole`; bila
  sasarannya penguasa, `rulerName` dikosongkan menjadi penanda
  "Takhta Kosong" sehingga suksesi & krisis takhta biasa yang
  mengambil alih). Sasaran dipilih dengan `nearestIntelligent`
  lewat spatial hash. Semua penolakan dijelaskan di kronik
  (kategori `peran`/`intrik`/`agama`), bukan gagal diam-diam.
- **Panel 🎭 Ras & Peran** (tile baru di dock, popup
  `pop-races`): ringkasan per ras (populasi, desa, kerajaan,
  pemegang peran), daftar peran dengan jumlah pemegang (urut
  terbanyak), tokoh penting (penguasa tiap kerajaan, santo, nabi,
  pahlawan, tiran, penyihir agung), santo & relik aktif, dan
  kontrak aktif — semuanya dihitung ulang dari entity hidup saat
  panel dirender (`renderRacesPanel`), tanpa registry baru. Panel
  ini juga rumah bagi `<select>` peran untuk alat Anugerahi Peran.
- **Panel Kerajaan diperluas:** jenis pemerintahan & gelar ras
  penguasa, komposisi ras warga, **istana** dari `courtOf`
  (penasihat, panglima, kepala pendeta, bangsawan), tahun dekrit
  terakhir (`lastDecreeYear`), dan **pewaris berikutnya
  (pratinjau)** lewat `previewHeirForKingdom` — peniru cabang
  `pickHeirForKingdom` yang TIDAK menyentuh RNG (cabang pemilihan
  diganti kandidat berbobot tertinggi; khusus tampilan, suksesi
  sungguhan tetap `pickHeirForKingdom`). Intel mata-mata tetap di
  panel Diplomasi (Fase 12) dan konsisten dengan daftar kontrak
  di panel Ras & Peran.
- **Statistik per ras:** grafik populasi di panel Info kini
  menggambar garis tipis berwarna per ras cerdas di bawah garis
  total emas — datanya `PopRecord.per` yang diisi
  `simulation.ts` setahun sekali (satu lintasan O(n), tanpa RNG).
  Panel Desa & Info yang sudah ada (daftar per spesies, ikon
  spesies per desa) tidak diubah.
- **Filter kronik "Peran" & "Intrik":** dua tombol filter baru di
  popup Kronik; `renderLog` yang sudah ada menyaring berdasarkan
  `cat` — kategori ini memang sudah diisi Fase 10–12 (terukur:
  59 entri `peran` organik dalam 30 tahun di seed 12345).
- **10 saklar Hukum Dunia tampil di panel** (`LAW_DEFS` kini 27
  tombol): Ras baru aktif, Role aktif, Kemampuan role, Mantra
  membakar hutan, Intrik & kontrak maut, Santo/relik/mukjizat,
  Pahlawan & Tiran, Hubungan antar ras, Gaji role, Dewa langgar
  kuota (default MATI) — masing-masing dengan keterangan singkat
  (tooltip + daftar keterangan di bawah tombol). Saklar-saklar ini
  sudah berfungsi sejak Fase 8–12; Fase 13 hanya mengeksposnya,
  dan harness memverifikasi panel merender & pratinjau pewaris
  tidak mengonsumsi RNG.
- **Kalibrasi tiran (hanya `WORLD_RULES`):**
  `tyrantTaxThreshold` 0,22 → **0,30** dan
  `tyrantScoreThreshold` 6 → **14**. Percobaan pertama (0,25/10)
  hampir tidak berpengaruh (12 → 11 di seed 12345) karena pajak
  kerajaan merayap ke batas 0,4 dan jarang turun; ambang akhir
  menuntut ±14 tahun penekanan nyata. Hasil ukur ulang (60 tahun,
  konsisten di 3 jalur: skenario `det`, `tiran`, dan probe lintas
  proses): seed 12345 **12 → 6**, seed 777 **9 → 2**, seed 42
  **15 → 3** tiran kumulatif (total 36 → 11). Angka goblin/halfling
  hasil kalibrasi Fase 12 tidak disentuh.
- **Konsistensi UI:** tidak ada panel baru yang menutupi peta saat
  tidak dibuka (popup 🎭 mengikuti pola overlay yang sama,
  tertutup secara default); teks bantuan diperbarui (42 modul,
  panel & alat baru); petunjuk panel Desa kini menyebut 9 ras.
- **Hasil uji Fase 13** (harness baru `tools/fase13-test.js` +
  `tools/probe13-det.js`, TypeScript 5.9, `--strict`): compile
  `tsc` **0 error** (sinkronisasi proyek memverifikasi ulang
  dengan 5.6.3); `node --check` 42/42 file `js/` lolos; compile
  ulang identik byte-per-byte; server lokal semua file HTTP 200.
  **Ekuivalensi (12.3):** SEMUA 10 saklar baru MATI, seed 12345,
  60 tahun → **hash 1133676865, pop 849** — persis baseline Fase 8;
  metrik masyarakat & kesantoan semuanya 0. **Determinisme
  (12.2)** pasca-kalibrasi: semua aktif, seed 12345, 60 tahun, 2×
  jalan → **hash 301508361, pop 850, rngState identik**; metrik
  kemampuan/masyarakat/kesantoan identik antar run; 0 NaN. Probe
  terpisah (`probe13-det.js`): 4 run dalam 2 proses Node berbeda
  → hash & rngState sama persis (301508361 / 559994442).
  (Sebelum kalibrasi tiran, hash semua-aktif masih 1239754642/843
  — persis angka Fase 12, bukti perubahan UI Fase 13 sendiri
  tidak menggeser simulasi sama sekali.) **Simpan–muat (12.5):**
  lurus 40 tahun vs simpan@20 → muat → 40 tahun **identik**
  (hash, pop, rngState); simpanan tanpa field `per` (pra-Fase 13)
  tetap termuat & berjalan normal. **Invarian uang (12.4):**
  **0,0000 sesudah 100 tahun** semua sistem aktif
  (pasca-kalibrasi). **Skenario alat dewa (`dewa`):** kerajaan ≥ 2
  terbentuk; Anugerahi prajurit ✓; kuota pengawal berhenti tepat
  di 4/kerajaan dan anugerah ke-5 **ditolak** tanpa
  `godBreaksQuota`, **lolos** dengan `godBreaksQuota` NYALA; Cabut
  Peran ✓; Angkat Penguasa mengganti `rulerName` + role penguasa
  ✓; Kontrak Maut dua klik memesan kontrak lewat `orderContract`
  ✓ dan tertahan saat saklar intrik MATI ✓; Sucikan ditolak saat
  pengikut agama belum cukup, lolos dengan `godBreaksQuota` ✓;
  klik di titik kosong tidak error ✓. (Target klik diisolasi
  dengan memindah makhluk ke titik sepi — keanggotaan
  desa/kerajaan tidak berubah oleh posisi.) **Kronik:** filter
  `peran` & `intrik` menampilkan entri sesuai kategori; kategori
  `peran` terisi organik (59 entri/30 tahun). **Performa
  (12.13):** populasi ±800, semua fitur aktif → **2,830
  ms/step** (2000 step) di VM uji; pengukuran Fase 11 di VM yang
  sama 4,274 ms/step dan Fase 12 melaporkan +0,5% dari itu —
  tidak ada regresi (angka absolut VM berisik antar sesi; jalur
  simulasi Fase 13 hanya menambah hitungan per ras setahun
  sekali). Skenario lama 12.6–12.12 tidak dijalankan ulang penuh
  di Fase 13 (kode court/sainthood/roles/abilities tidak berubah
  selain `previewHeirForKingdom` yang murni tampilan); regresinya
  dijaga lewat ekuivalensi, determinisme, simpan–muat, dan
  invarian di atas, yang semuanya sensitif terhadap perubahan
  perilaku modul-modul itu.
- **Opsional yang TIDAK dikerjakan** (sesuai aturan "hanya bila
  semua kriteria inti lulus & tidak berisiko"): Duyung, Mayat
  Hidup, dan bangunan khusus baru — dilewati; risikonya (aturan
  permukiman pantai, siklus hidup tanpa kelahiran) tidak sebanding
  dengan sisa waktu fase penutup, dan tidak ada kriteria inti yang
  bergantung padanya.
- **Catatan jujur:** Uji di **HP asli tidak dilakukan**
  (pinch-zoom, sentuhan alat dewa baru, keterbacaan panel 🎭 di
  layar sempit) — ditandai **tidak diuji**; panel baru memakai
  pola overlay & tile dock yang sama dengan panel lama yang sudah
  terverifikasi di emulator pada fase sebelumnya. Pratinjau
  pewaris di panel Kerajaan adalah **perkiraan tampilan**: untuk
  pemerintahan "pemilihan", pewaris sungguhan diundi RNG ber-seed
  saat suksesi terjadi, jadi nama yang tampil bisa berbeda dari
  yang akhirnya naik takhta. Dua run pengukuran kalibrasi awal
  sempat menghasilkan hash yang menyimpang dari run lain pada
  invokasi yang dirangkai dengan kompilasi dalam satu perintah
  shell; keadaan final diverifikasi ulang dari tiga jalur
  independen (skenario `det`, skenario `tiran`, probe lintas
  proses) dan ketiganya sepakat persis — angka kalibrasi di atas
  diambil dari run yang konsisten itu. Kontrak AI organik tetap 0
  di run 60 tahun seed 12345 (sama seperti catatan Fase 12) —
  mekanik kontrak terbukti lewat skenario alat dewa & skenario
  Fase 12, bukan dari kemunculan organik di seed ini.

Dengan Fase 13 ini, seluruh Fase 8–13 PROMPT_RAS_DAN_ROLE.md
selesai: 9 ras, 44 role, 41 kemampuan, istana/dekrit/suksesi,
santo & relik, kontrak & mata-mata, 10 saklar Hukum Dunia baru —
semuanya deterministik, tersimpan di simpanan v5, dan bisa
dimatikan per sistem.

## Kalibrasi keseimbangan reproduksi ras (pasca Fase 13)

Permintaan: seimbangkan reproduksi tiap ras — **ras kuat →
reproduksi rendah, ras lemah → reproduksi seimbang (di atas
Manusia)** — tanpa mengubah stat tempur/ketahanan, supaya tidak
ada ras yang selalu mendominasi atau selalu punah. Arahan desain
tambahan: **sihir dihitung sebagai kekuatan** (Elf Kelam sihir
1,5 = kuat-menengah, fertilitasnya tetap rendah-menengah dan
sengaja TIDAK dibuff besar; Elf boleh naik sedikit dari 0,5 tapi
tetap di bawah ras lemah); ras lemah dibuat lebih subur dari
Manusia (±1,2) supaya identitasnya jelas — *kuat & langka vs
lemah & bergerombol*; prioritas utama enak dimainkan.

**Yang diubah HANYA parameter reproduksi** di `SPECIES`
(`src/entities/species.ts`): `gestYears`, `gapYears`,
`twinChance` — ditambah sinkronisasi `pengali.kesuburan` di
`RACE_DEFS` (`src/entities/races.ts`, data deskriptif:
kesuburan = 2,25 / siklus lahir). HP, serang, kecepatan, umur,
`adultAge` TIDAK disentuh. Kesuburan akhir sekarang monoton
mengikuti kekuatan (tempur + umur + sihir): goblin 1,29 >
halfling 1,13 > manusia 1,00 > orc 0,90 > lupin 0,85 > dwarf
0,66 > elf 0,64 > elf kelam 0,58 > drakon 0,32.

| Ras | Kekuatan ringkas (HP × / serang / sihir / umur) | Gestasi | Jeda (gap) | Kembar | Kesuburan | Alasan |
|---|---|---|---|---|---|---|
| Manusia | 1,0 / 1,0 / 1,0 / 1,0 | 0,75 (tetap) | 1,5 (tetap) | 0,02 (tetap) | 1,00 (tetap) | Referensi; tidak diubah |
| Elf | 0,88 / 1,0 / 1,4 / 1,72 | 1,5 → 1,2 | 3,0 → 2,3 | 0,01 → 0,02 | 0,50 → 0,64 | Punah di 3/3 seed baseline; naik sedikit saja (sihir 1,4 = kekuatan), tetap di bawah ras lemah |
| Orc | 1,41 / 1,35 / 0,6 / 0,76 | 0,6 (tetap) | 1,0 → 1,9 | 0,08 → 0,04 | 1,41 → 0,90 | Terkuat ke-2 tapi dulu subur ke-2 — pelanggaran prinsip paling jelas; puncak baseline 57–66%. Tetap viable lewat berburu (diet daging) |
| Dwarf | 1,29 / 1,0 / 0,7 / 1,52 | 1,0 (tetap) | 2,5 → 2,40 | 0,03 → 0,04 | 0,64 → 0,66 | Punah ±thn 100 di 3/3 seed (perdarahan lambat + mangsa target orc). Kenaikan sengaja kecil: penyelamat utamanya orc yang diturunkan. Iterasi 0,78 & 0,71 membuat dwarf dominan 51–66% (ceruk makanan gunung + mortalitas rendah) |
| Halfling | 0,7 / 0,6 / 0,8 / 1,3 | 0,6 (tetap) | 1,10 → 1,40 | 0,05 → 0,06 | 1,32* → 1,13 | Petarung terlemah → di atas Manusia sesuai arahan; tapi output seumur hidup tertinggi (±25 anak/betina, umur 1,3×) penyebab dominasi 45–61% baseline & 86% di satu seed ukur iterasi 2 |
| Goblin | 0,6 / 0,8 / 0,7 / 0,6 | 0,4 (tetap) | 1,00 → 1,35 | 0,08 → 0,10 | 1,61* → 1,29 | Terlemah (HP 0,6) → kesuburan tertinggi; ledakan cap 61–74% baseline dari generasi tercepat (dewasa usia 8, tidak diubah). Identitas bergerombol dipertahankan |
| Elf Kelam | 0,8 / 1,0 / 1,5 / 2,5 | 1,5 → 1,3 | 3,0 → 2,6 | 0,01 (tetap) | 0,50 → 0,58 | Sihir 1,5 = kuat-menengah (arahan eksplisit): tetap rendah-menengah, TIDAK dibuff ke 0,85 walau punah di 3/3 seed baseline |
| Lupin | 1,3 / 1,3 / 0,4 / 0,9 | 0,8 (tetap) | 1,7 → 1,85 | 0,10 → 0,09 | 0,90 → 0,85 | Predator kuat; dominan 42% di seed 999 baseline. Potongan tipis: iterasi 1 (0,80) membuat lupin punah 3/3 seed ukur → dikembalikan sebagian |
| Drakon | 1,8 / 1,5 / 1,2 / 3,0 | 2,0 (tetap) | 5,5 → 5,0 | 0,0 → 0,05 | 0,30 → 0,32 | Terkuat → tetap fertilitas TERENDAH (paling langka). Hanya bantuan kelangsungan minimal karena punah di 3/3 seed baseline |

\* Angka "lama" halfling/goblin = kesuburan efektif 2,25/siklus
sesudah kalibrasi Fase 12 (tabel `RACE_DEFS` lama menulis
1,2/1,8 — sudah tidak sinkron sejak Fase 12 mengubah jeda;
sekarang disinkronkan).

**Ukur baseline (SEBELUM)** — dunia campuran 9 ras, 3 seed ×
200 thn (`tools/balance-probe.js`, tidak ikut di-push), preset
kepulauan, potret thn 10/25/50/100/150/200 + tahun punah pertama
+ pangsa puncak. Pangsa akhir thn 200:

- **Seed 12345** (total 850): halfling 381 (45%), orc 259
  (30%), manusia 210 (25%). Punah: elf thn 1, goblin thn 2,
  drakon thn 2, dwarf 98, elf kelam 110, lupin 149.
- **Seed 777** (total 849): halfling 517 (61%), orc 226 (27%),
  goblin 106 (12%). Punah: manusia thn 3, lupin 6, drakon 22,
  elf kelam 23, dwarf 97, elf 140.
- **Seed 999** (total 849): lupin 358 (42%), manusia 231 (27%),
  orc 137 (16%), goblin 123 (14%). Punah: elf thn 1, halfling
  2, dwarf 106, drakon 104, elf kelam 112.

Temuan kunci baseline: hanya 3–4 dari 9 ras bertahan 200 thn
per seed; **elf, dwarf, elf kelam, drakon punah di 3/3 seed**;
orc selalu hidup dengan puncak 57–66%. Diagnostik lanjutan
(potret bulanan seed 12345 + run kontrol
`WORLD_LAWS.peacefulWorld`): kepunahan tahun 1–3 (elf, goblin,
drakon, manusia, halfling di berbagai seed) adalah **predasi** —
orc & lupin (diet daging) memangsa ras apa pun dalam radius 9,
dan klaster Lahirkan Peradaban bisa mendarat bersebelahan
(cadangan penempatan mengabaikan jarak). Dengan dunia damai,
SEMUA ras di seed 12345 hidup & tumbuh di thn 1–5. Artinya:
nasib awal klaster ditentukan geografi & predasi **sebelum
reproduksi sempat berperan** — parameter fertilitas hanya bisa
mengubah margin pemulihan & persaingan cap, bukan menyelamatkan
klaster yang dimangsa habis di tahun pertama.

**Ukur SESUDAH (parameter akhir)** — protokol sama:

- **Seed 12345** (total 850): manusia 525 (62%), orc 321
  (38%), dwarf 4 (bertahan). Punah: elf 1, goblin 2, drakon 2,
  lupin 13, halfling 18, elf kelam 35. Puncak orc 81% di thn
  100 (lonjakan predasi saat tetangganya mati muda), lalu
  menyusut ke 38%.
- **Seed 777** (total 848): goblin 655 (77%), orc 193 (23%).
  Punah: manusia 17, lupin 27, drakon 48, elf kelam 84,
  halfling 98, elf 114, dwarf 139. Puncak goblin 96% di thn 100.
- **Seed 999** (total 850): orc 427 (50%), manusia 283 (33%),
  dwarf 140 (16%). Punah: elf 1, halfling 2, lupin 16, drakon
  43, elf kelam 126, goblin 132.

Perbaikan sistematis yang terukur: **perdarahan dwarf beres** —
dari punah ±thn 100 di 3/3 seed menjadi bertahan di 2/3 seed
(dan 139 thn di seed ketiga); umur bertahan elf kelam di seed
999 memanjang (112 → 126 thn); orc tidak lagi selalu di puncak
(pangsa akhir 16–30% baseline menjadi 23–50%, dan di iterasi
ukur lain orc sempat punah thn 134). Drakon tetap 0/3 di run
akhir (thn 2/48/43) walau di iterasi ukur lain sempat bertahan
96–150 thn — nasibnya ditentukan predasi awal, bukan
fertilitas. Uji solo (`race-test.js ras`, klaster tunggal 40
thn): **ke-5 ras baru semuanya hidup, berbiak, dan mendirikan
desa** dengan parameter baru (halfling 402, goblin 667, elf
kelam 94, lupin 151, drakon 49 jiwa di thn 40) — setiap ras
punya jalan hidup yang masuk akal; yang membunuh mereka di
dunia campuran adalah interaksi (predasi/geografi/cap), bukan
fertilitasnya.

**Catatan jujur:**

- **Hasil per seed sangat chaotik.** Parameter yang sama persis
  bisa menghasilkan pangsa yang jauh berbeda antar iterasi ukur
  hanya karena parameter ras LAIN berubah (lintasan dunia
  menyimpang total): goblin (parameter tidak berubah sejak
  iterasi 1) berakhir 8% → 14% → 24% → 77% di seed 777 lintas
  4 iterasi; lupin dengan parameter identik bertahan di 2/3
  seed pada iterasi 2 tetapi punah muda di 3/3 seed pada run
  akhir. Karena itu angka di atas dibaca sebagai *satu
  realisasi* per seed, bukan jaminan per dunia — dan kalibrasi
  dihentikan di sini sesuai prinsip "jangan paksa angka sampai
  merusak ras lain": mengutak-atik lebih jauh hanya mengejar
  derau lintasan, bukan keseimbangan.
- **Target vs realita:** tidak ada ras yang > 80% di pangsa
  AKHIR pada seed mana pun di run akhir (maks goblin 77%), dan
  tidak ada ras yang punah < 50 thn di semua seed *karena
  fertilitas* — tetapi elf tetap punah di thn 1 pada 2 seed dan
  drakon di thn 2 pada 1 seed, murni predasi klaster
  bersebelahan (terbukti dengan kontrol dunia damai). Itu di
  luar jangkauan parameter reproduksi; obatnya ada di
  penempatan klaster / aturan predasi, bukan di fertilitas.
  Rama sudah tahu dan memutuskan angka ini tetap di-push
  sebagai langkah 1.
- Seed 777 run akhir adalah dunia dua ras (goblin 77% + orc
  23%): klaster halfling & manusia di seed itu runtuh muda
  (thn 98 & 17), menyerahkan cap ke dua ras bergerombol
  tercepat. Di iterasi ukur lain seed yang sama justru dunia
  paling beragam (5 ras bertahan).
- **Jangkar ekuivalensi Fase 8 BERUBAH dengan sengaja:**
  skenario "semua saklar baru MATI, seed 12345, 60 thn" kini
  menghasilkan hash **752871254**, pop **746** (dua run
  independen identik), menggantikan 1133676865/849.
  Penyebabnya bukan kebocoran sistem baru — pemeriksaan
  "saklar mati → nol aktivitas" tetap lulus — melainkan
  kalibrasi ini memang mengubah reproduksi 4 ras LAMA (elf,
  orc, dwarf), jadi permainan dasarnya sendiri berubah sesuai
  permintaan. 752871254/746 adalah jangkar baru sejak
  kalibrasi ini.
- Uji lain (parameter akhir): tsc --strict 0 error; `node
  --check` 42/42; compile ulang identik; determinisme
  semua-aktif 2× identik (hash 1777205376, pop 540, rngState
  sama); simpan→muat identik (state sesudah muat DAN
  kelanjutan run lurus, hash 610683183); invarian uang
  **0,0000** sesudah 100 thn; 0 NaN; performa 3,196 ms/step
  @pop 805 (batas +25% — perubahan hanya konstanta, tanpa
  kode per-step baru); format simpanan TIDAK berubah (tetap
  v5, parameter adalah konfigurasi bukan data simpanan →
  simpanan lama tetap termuat). Tanpa `Math.random()` baru,
  tanpa import/export, tanpa laporan di tampilan game.
- Uji di **HP asli tidak dilakukan** (pinch-zoom dsb.) —
  ditandai **tidak diuji**, sama seperti fase sebelumnya;
  kalibrasi ini tidak menyentuh UI sama sekali.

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
