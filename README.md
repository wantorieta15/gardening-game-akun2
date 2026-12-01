# Kebun Teras Senja — Best Gardening Game

[![Best Gardening Game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Player wantorieta15](https://make.fun/badge/player/wantorieta15.svg)](https://make.fun/u/wantorieta15)
[![Built with Muse](https://make.fun/badge/built-with-muse.svg)](https://muse.ai)

**Kebun Teras Senja** adalah game berkebun 2D original yang dimainkan di browser
desktop dengan keyboard dan mouse, tanpa perlu jaringan. Kamu mengelola kebun
teras di lereng bukit selama satu musim penuh (28 hari, 4 musim kecil): menanam
benih, menyiram, mengusir hama, memanen, lalu menjual hasil panen untuk
mencapai target 600 koin sebelum musim berakhir.

## Cara main

- **Klik petak kosong** untuk menanam benih yang dipilih, **klik tanaman kering**
  untuk menyiram, **klik tanaman matang** untuk memanen.
- **Tombol 1–6**: pilih benih (Wortel Senja, Tomat Jingga, Labu Madu, Cabai Api,
  Stroberi Embun, Matahari Kuning). **Q / W / E**: alat Tanam / Siram / Panen.
- **Spasi** atau tombol **Akhiri Hari**: tutup hari, tanaman yang disiram tumbuh.
- **R**: mulai ulang instan kapan saja. **M**: bisu / bunyi.
- Setiap aksi memakai energi — energi habis berarti harimu selesai.
- Tanaman yang dua hari tidak disiram akan layu; hama yang muncul harus
  diusir dengan klik sebelum merusak tanaman.
- Tiap tanaman punya musim favorit: menanam di musim yang tepat memberi
  bonus hasil panen.

## Aturan menang

Capai **600 koin** sebelum Hari ke-28 berakhir. Koin didapat dari menjual
hasil panen (otomatis saat panen). Level naik dari XP panen dan membuka benih
yang lebih berharga: Cabai Api (Lv 2), Stroberi Embun (Lv 3),
Matahari Kuning (Lv 4).

## Struktur kode

- `game/src/config.js` — tanaman, musim, dan konstanta permainan
- `game/src/random.js` — RNG ber-seed (mulberry32), satu-satunya sumber acak
- `game/src/world.js` — state dan aturan simulasi (deterministik, fixed timestep)
- `game/src/render.js` — menggambar kebun, HUD, kalender musim, dan tukang kebun
- `game/src/input.js` — mouse + keyboard ke aksi yang sama
- `game/src/audio.js` — suara synth WebAudio, tanpa file suara
- `game/src/shots.js` — adegan screenshot deterministik (`?shot=`)
- `game/src/main.js` — loop utama fixed timestep 1/60

## Screenshot deterministik

Buka `game/index.html` dengan `?shot=start|plant|harvest|end&seed=1` untuk
melihat empat adegan yang sama persis setiap kali dibuka.

## Lisensi

MIT — lihat `LICENSE`.
