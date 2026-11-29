# Database (Firebase Realtime Database)

Lokasi server: Singapore (asia-southeast1). Mode aturan: terkunci, hanya pengguna yang sudah login (Email/Password) yang boleh membaca dan menulis.

## Isi folder

| Berkas | Fungsi |
|---|---|
| `database.rules.json` | Aturan keamanan. Salin ke tab Rules di Firebase console lalu Publish |
| `contoh_struktur_database.json` | Contoh bentuk data (nilai 0 hanya contoh, **bukan data pengukuran**). Boleh di-import untuk melihat jalur data |
| `tes_firebase.py` | Tes login, tulis, baca, dan penolakan akses tanpa login |
| `.env.example` | Contoh isi kredensial. Salin menjadi `.env` |

## Akun

Buat akun terpisah di Authentication untuk tiap peran: ESP32, skrip inferensi Python, dan dashboard. Dengan begitu satu akun yang bocor bisa dicabut tanpa mengganggu yang lain.

## Sebelum pengambilan data sungguhan

- Hapus node contoh (`S01` dan `esp32_1` dari `contoh_struktur_database.json`) dari database.
- Pastikan semua timestamp memakai satu sumber waktu (sinkron NTP di ESP32).
- Ekspor data ke CSV secara berkala dan simpan salinan mentahnya di `data/raw/`.

Jalur yang ditulis dashboard dan **harus dibaca firmware**: `active_session` (id sesi yang sedang berjalan) dan `commands/esp32_1` (mode dan aktuator). Skema lengkap: `../docs/data_dictionary.md`.

Untuk mengekspor data: di Firebase console, buka tab Data, klik titik tiga di node paling atas, pilih Export JSON, lalu jalankan `python ../dashboard/scripts/export_sessions.py berkas.json`.
