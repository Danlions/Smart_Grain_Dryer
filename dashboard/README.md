# Smart Grain Dryer (Vite + React + Motion)

    npm install
    npm run dev      # buka alamat yang tampil, http://localhost:5173
    npm run build    # hasil di dist/

## Struktur
- `src/components/`: bagian kecil yang dipakai ulang (Card, Toggle, LineChart, AlertBar, Header, PageTransition, ScrollProgress)
- `src/sections/`: blok besar di halaman (Hero, Controls, Charts, Sensors, EventLog, Scenarios)
- `src/pages/`: Dashboard dan History
- `src/hooks/`: useDryerSim (waktu berjalan) dan useHashRoute (pindah halaman)
- `src/lib/`: logika simulasi (sim.js) dan format angka (format.jsx)

## Ikon dan animasi grafik
`components/Icon.jsx` (ikon garis), `components/Title.jsx` (judul kartu + lencana ikon). `LineChart.jsx`: garis tergambar dari kiri ke kanan saat grafik masuk layar, lalu titik data terbaru melenting.

## Detail grafik
Hover/sentuh grafik menampilkan garis penuntun dan kotak berisi waktu serta nilai tiap garis. Isi kotak diambil dari `name`, `unit`, `dec` pada tiap seri di `LineChart`.

## Animasi: Card (fade + slide saat scroll), hover/tap, progress bar pegas, AlertBar, log, garis scroll, transisi halaman, garis bawah navigasi.
Semua dibungkus `MotionConfig reducedMotion="user"` di `App.jsx`.

## Menyambung ke ESP32 asli
Saat ini data berasal dari simulasi (`lib/sim.js`), **bukan pengukuran**. Untuk data asli, ganti isi `useDryerSim.js`: baca `readings`, `predictions`, dan `sessions` dari Firebase Realtime Database (skema di `../docs/data_dictionary.md`), lalu isi objek `S` dengan bentuk yang sama. Database terkunci, jadi dashboard perlu login memakai akun Firebase khusus dashboard.

## Mode data langsung (Firebase)

Tanpa konfigurasi, dashboard berjalan dalam **mode simulasi**. Untuk memakai data asli:

1. Salin `.env.example` menjadi `.env`, isi `VITE_FIREBASE_API_KEY` dan `VITE_FIREBASE_DB_URL`, lalu jalankan ulang `npm run dev`.
2. Buka dashboard dan login memakai akun Firebase Authentication khusus dashboard (email dan kata sandi diketik di halaman login, tidak ditulis di berkas).
3. Dashboard mengambil data tiap 15 detik (sama dengan interval kirim ESP32): `sessions`, `readings`, `predictions`, `events`, `device_status`, dan `commands`. Skema: `../docs/data_dictionary.md`.

Hal yang berbeda dari simulasi:
- **Prediksi sisa waktu dihitung langsung di dashboard** dengan model final (`src/lib/mlPredict.js` + `mlModel.json`, hasil sama dengan `ml/infer.py`). `predictions/` dari skrip ML hanya dipakai bila hitungan lokal tidak bisa dibuat. Prediksi yang tidak berasal dari pembacaan terkini disembunyikan, bukan ditampilkan seolah baru.
- Kadar air dan progress dihitung dari berat (rumus), bukan ML.
- Tombol Mulai/Hentikan sesi, mode, dan aktuator menulis ke `sessions`, `active_session`, `commands/esp32_1`, dan `events`. **Firmware harus membaca `active_session` dan `commands/esp32_1`**, dan sesi selesai harus ditandai `status: "done"` beserta `end_time` oleh ESP32 atau skrip ML (dashboard tidak menandainya).
- Panel uji skenario (putus koneksi, sensor rusak, paksa overheating) hanya ada di simulasi.
- Kode: `src/lib/firebase.js` (klien REST), `src/lib/live.js` (data menjadi objek tampilan), `src/lib/liveStore.js` (ambil data dan tulis aksi), `src/hooks/useDryerLive.js`.
