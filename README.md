# WorldBox Mini — Game Dewa Dunia (Browser, TypeScript Modular)

Game god-simulator ala WorldBox yang jalan 100% di browser: bentuk bumi,
ciptakan peradaban (Manusia, Elf, Orc, Dwarf, Domba, Serigala), lalu awasi —
atau hancurkan — dengan kekuatan dewa: hujan, petir, api, meteor, bom,
berkah, dan wabah. Desa bernama sendiri tumbuh, berkembang, dan bisa runtuh.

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
`⏸️ / 1× / 2× / 4×` mengatur kecepatan waktu,
`📸 Simpan Gambar` mengunduh dunia sebagai PNG.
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
├── src/                # Sumber TypeScript — EDIT DI SINI
│   ├── main.ts             # Entry point: main loop + inisialisasi dunia pertama
│   ├── core/
│   │   ├── types.ts        # Tipe data inti: enum Tile + semua type/interface game
│   │   └── utils.ts        # Konstanta dunia (grid, tile), state tile, helper & noise
│   ├── world/
│   │   ├── generator.ts    # Generator dunia prosedural: Kepulauan, Benua, Pangaea, Dataran
│   │   └── tiles.ts        # Layer tile offscreen: warna medan, pohon, gunung, ombak, bekas api + kamera zoom
│   ├── entities/
│   │   ├── species.ts      # Config 6 spesies + state global & fungsi spawn
│   │   └── villages.ts     # Sistem desa: pendirian, ekspansi rumah, keruntuhan
│   ├── simulation/
│   │   └── simulation.ts   # Loop simulasi: AI makhluk, api menjalar, regrowth alam
│   ├── render/
│   │   └── renderer.ts     # Render canvas: tile, wilayah desa, rumah, makhluk, efek + mode blok Minecraft saat zoom
│   ├── tools/
│   │   └── tools.ts        # Definisi 20 alat dewa + logika kuas, ledakan, petir + toolbar dewa bawah
│   └── ui/
│       ├── ui.ts           # Inspeksi, kronik dunia, audio beep, input pointer & tombol + zoom/pan/cubit + layar penuh
│       └── stats.ts        # Panel statistik: populasi per spesies, desa, grafik
└── js/                 # Hasil compile TypeScript — JANGAN EDIT LANGSUNG
    └── (struktur identik dengan src/, satu .js per .ts)
```

Peta cepat kalau mau mengubah sesuatu:

| Mau ubah… | Edit file… |
|---|---|
| Spesies baru / ubah stat makhluk | `src/entities/species.ts` |
| Bentuk dunia / preset baru | `src/world/generator.ts` |
| Warna & gambar medan + kamera zoom | `src/world/tiles.ts` |
| Perilaku makhluk (makan, berburu, kawin) | `src/simulation/simulation.ts` |
| Sistem desa (syarat berdiri, ekspansi) | `src/entities/villages.ts` |
| Alat / power dewa baru + toolbar bawah | `src/tools/tools.ts` |
| Tampilan canvas + mode blok Minecraft | `src/render/renderer.ts` |
| Panel, tombol, kronik, inspeksi + zoom/pan + layar penuh | `src/ui/ui.ts` |
| Statistik & grafik populasi | `src/ui/stats.ts` |
| Tipe data / interface baru | `src/core/types.ts` |

Struktur folder yang sama ada di repo ini (`src/` dan `js/`) — panel
tampilan pohon folder di dalam game sudah dihapus, jadi unduh modul
langsung dari repo.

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
  state hanya ada di memori browser selama halaman terbuka.
