# Smart Grain Dryer

Prototipe pengering gabah berbasis IoT dan machine learning untuk UAS IoT x Machine Learning, **topik No. 3: prediksi sisa waktu pengeringan**. ESP32-S3 membaca sensor di pengering drum berputar, menyimpan data ke Firebase, model regresi memprediksi sisa waktu pengeringan dalam menit, lalu hasilnya tampil di dashboard.

Target ML adalah **sisa waktu sampai berat gabah susut 3,5% dari berat awal**. Target kadar air 14% tidak dipakai sebagai label karena sensor kadar air kapasitif jenuh di ±2.255–2.269 mV sebelum gabah benar-benar kering (bukti di notebook).

## Status akhir

| Bagian | Status |
|---|---|
| Alat (drum, hopper + load cell, heater, kipas, motor, servo katup) | Selesai dan dipakai untuk 4 sesi pengeringan |
| Firmware ESP32-S3 (`firmware/FirmwareV2/`) | Selesai. Baca sensor tiap 1 detik, kirim rata-rata ke Firebase tiap 15 detik, interlock heater lokal |
| Database (Firebase Realtime Database + Authentication) | Selesai. Akun terpisah untuk ESP32, dashboard, dan ML; aturan tulis per akun |
| Dashboard web | Selesai, online di https://smart-grain-dry.web.app (perlu login akun tim) |
| Dataset | 4 sesi asli (S01, S06, S07, S08), 977 baris mentah, 442 baris berlabel |
| Model ML dan inferensi | Selesai. Linear Regression + StandardScaler, dipakai di dashboard dan `ml/infer.py` |

## Ringkasan hasil

Evaluasi leave-one-session-out (data dibagi per sesi, bukan per baris), MAE dalam menit:

| Model | MAE |
|---|---|
| Baseline rata-rata | 12,64 |
| Baseline regresi (berat + kadar air awal, tanpa sensor) | 0,91 |
| **Linear Regression scaled (model final)** | **3,98** (RMSE 4,01, R² 0,56) |
| SVR scaled | 5,78 |
| Random Forest | 6,14 |

Model final jauh lebih baik dari baseline rata-rata, tetapi belum mengalahkan baseline regresi tanpa sensor. Penyebab utamanya: hanya 4 sesi, sensor kadar air jenuh, dan drum sering macet pada batch besar. Rincian ada di `ml/README.md` dan notebook.

## Arsitektur

```
Sensor (SHT31 x3, sensor kadar air kapasitif, speed sensor, load cell + HX711)
        |
     ESP32-S3 --(HTTPS REST)--> Firebase Realtime Database <--> Dashboard web (React)
        ^                               |        ^                 |  (prediksi ML dihitung
        |                               |        |                 |   di browser: mlPredict.js)
   sessions / commands                  v        |
                               ml/infer.py (opsional) -> predictions/
```

Tidak ada server atau broker MQTT sendiri; semua komponen hanya berkomunikasi lewat Firebase. Interlock keselamatan dijalankan **lokal di ESP32**: heater mati di atas 60 °C (boleh menyala lagi di bawah 55 °C) dan bila 30 detik tanpa balasan Firebase.

## Struktur folder

```
Smart_Grain_Dryer/
├─ firmware/    Kode ESP32-S3 (FirmwareV2/FirmwareV2.ino, PlatformIO)
├─ database/    Aturan keamanan Firebase, contoh struktur, skrip tes koneksi
├─ dashboard/   Web dashboard (React + Vite), termasuk model ML untuk prediksi di browser
├─ data/        raw/ (CSV mentah per sesi, tidak ditimpa) dan clean/
├─ ml/          Notebook pipeline, model final, skrip inferensi
├─ notifikasi/  Google Apps Script pengingat jadwal timbang di Google Calendar
├─ docs/        Proposal, gambar, data dictionary
├─ .github/     Deploy otomatis dashboard ke Firebase Hosting
└─ README.md
```

## Tautan

| Artefak | Lokasi |
|---|---|
| Dashboard | https://smart-grain-dry.web.app |
| Notebook ML (Colab) | https://colab.research.google.com/drive/1MNok9UF359iBEFMxXhb2yKbCrbWP4HKB |
| Notebook ML (repo) | `ml/UAS_ML_Kelompok3.ipynb` |
| Data mentah | `data/raw/` |
| Kamus data | `docs/data_dictionary.md` |

## Cara menjalankan

**Dashboard**

```
cd dashboard
npm install
npm run dev
```

Buka alamat yang tampil (biasanya http://localhost:5173). Tanpa `.env`, dashboard berjalan dalam mode simulasi; angka simulasi **bukan hasil pengukuran**. Cara memakai data langsung: `dashboard/README.md`.

**Firmware**: lihat `firmware/README.md`.

**Inferensi Python (opsional)**: lihat `ml/README.md` (`python infer.py` untuk mode live, `python infer.py --replay <file CSV>` untuk mode replay).

**Tes koneksi Firebase**

1. Salin `database/.env.example` menjadi `database/.env` dan isi nilainya.
2. `pip install requests`
3. `python database/tes_firebase.py`

## Data dan keamanan

- Skema dan arti tiap kolom: `docs/data_dictionary.md`.
- Data mentah tidak boleh ditimpa. Data bersih disimpan terpisah di `data/clean/`.
- Data contoh atau hasil simulasi tidak boleh masuk dataset training maupun laporan.
- Jangan meng-commit kredensial (API key, password, token). Gunakan `.env` dan `secrets.h`, yang sudah diabaikan oleh `.gitignore`.
- Sumber daya perangkat di bawah 12 V DC, ID batch anonim.
