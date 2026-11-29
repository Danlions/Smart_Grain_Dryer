# Smart Grain Dryer

Prototipe pengering gabah berbasis IoT dan machine learning untuk UAS IoT x Machine Learning (semester 5), **topik No. 3: prediksi sisa waktu pengeringan**. Sistem membaca sensor di drum pengering, menyimpan data ke Firebase, memprediksi sisa waktu sampai gabah mencapai kadar air target 14%, lalu menampilkannya di dashboard.

Tugas ML-nya adalah **regresi**: memprediksi `sisa_waktu_menit` dari data sensor. Label dihitung setelah sesi selesai (selisih waktu baris data dengan saat berat target tercapai).

## Status saat ini

| Bagian | Status |
|---|---|
| Dashboard (React + Vite + Motion) | Tampilan selesai. Ada **mode data langsung** dari Firebase (login, baca, mulai/hentikan sesi, kontrol), tetapi **belum diuji dengan perangkat nyata**. Tanpa konfigurasi, berjalan sebagai simulasi |
| Database (Firebase Realtime Database) | Sudah dibuat, login aktif, aturan terkunci, tes tulis/baca berhasil |
| Firmware ESP32-S3 | Belum ada di repo |
| Model ML dan skrip inferensi | Belum ada di repo |
| Dataset primer | Belum ada (sesi pengeringan belum dijalankan) |

Dalam mode simulasi (`dashboard/src/lib/sim.js`), angka yang tampil **bukan hasil pengukuran** dan tidak boleh dilaporkan sebagai data. Cara memakai data langsung: `dashboard/README.md`.

## Arsitektur

```
Sensor (SHT31 x3, load cell, speed sensor)
        |
     ESP32-S3 --(WiFi)--> Firebase Realtime Database <--> Skrip inferensi Python (laptop)
        ^                         |                              |
        |                         v                              v
   status/perintah         Dashboard (baca)              predictions/ (ditulis ML)
```

Interlock keselamatan (misalnya batas suhu heater) dijalankan **lokal di ESP32**, tidak bergantung pada internet atau keputusan ML.

## Struktur folder

```
Smart_Grain_Dryer/
├─ dashboard/   Web dashboard (React + Vite + Motion)
├─ database/    Aturan Firebase, contoh struktur, skrip tes koneksi
├─ data/        raw/ (data mentah, tidak ditimpa) dan clean/ (data bersih)
├─ ml/          Notebook, model, dan skrip inferensi
├─ firmware/    Kode ESP32
├─ docs/        Proposal, gambar, data dictionary
├─ .gitignore
└─ README.md
```

## Cara menjalankan

**Dashboard**

```
cd dashboard
npm install
npm run dev
```

Buka alamat yang tampil (biasanya http://localhost:5173).

**Tes koneksi Firebase**

1. Salin `database/.env.example` menjadi `database/.env` dan isi nilainya.
2. `pip install requests`
3. `python database/tes_firebase.py`

Lima baris hasil yang diharapkan: login, tulis, baca, akses tanpa login ditolak, data uji dihapus.

## Data dan keamanan

- Skema dan arti tiap kolom: `docs/data_dictionary.md`.
- Data mentah tidak boleh ditimpa. Data bersih disimpan terpisah di `data/clean/`.
- Data contoh atau hasil simulasi tidak boleh masuk dataset training maupun laporan.
- Jangan meng-commit kredensial (API key, password, token). Gunakan `.env`, yang sudah diabaikan oleh `.gitignore`.
- Sumber daya perangkat di bawah 12 V DC, ID peserta/benda anonim.

## Jadwal (dari panduan UAS)

- Pemeriksaan progres: minggu ke-4 November sampai minggu ke-1 Desember
- Batas unggah SPOT: 11/12 Desember 2026
- Demonstrasi: minggu ke-3 Desember

## Pembagian tugas

| Nama | Bagian | Keluaran teknis |
|---|---|---|
| (isi) | Desain dashboard dan database | `dashboard/`, `database/` |
| (isi) | Machine learning | `ml/` |
| (isi) | Hardware dan firmware | `firmware/` |

Setiap anggota wajib ikut pengambilan data dan memahami alur keseluruhan.
