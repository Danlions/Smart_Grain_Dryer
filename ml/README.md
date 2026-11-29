# Machine learning

Draf untuk tim ML. Ubah sesuai keputusan tim.

## Tugas

Regresi: memprediksi `sisa_waktu_menit` (sisa waktu sampai kadar air gabah mencapai 14%). Label dihitung setelah sesi selesai, hanya untuk sesi `done`.

## Calon fitur

Suhu dan kelembapan (rata-rata dan per sensor), berat saat ini, laju penurunan berat, durasi sejak mulai, estimasi kadar air, rpm. Lux hanya jika sensornya jadi dipakai.

## Alur wajib

1. Ingestion dan validasi data (ekspor dari Firebase ke `../data/raw/`)
2. EDA
3. Pembersihan dan ekstraksi fitur, simpan ke `../data/clean/`
4. Pembagian **per sesi** (training, validasi, test), awasi kebocoran data
5. Baseline (misalnya ekstrapolasi linear dari laju penurunan berat) dan model pembanding (Linear Regression, Random Forest, SVR)
6. Evaluasi (MAE dan RMSE dalam menit) pada sesi yang benar-benar baru, termasuk analisis sesi yang gagal
7. Latih model akhir dan jalankan inferensi

## Inferensi

Skrip Python di laptop: membaca `readings`, menghitung fitur, memprediksi, lalu menulis ke `predictions/{session_id}/{timestamp}` (termasuk `model_version` dan `based_on_reading_ts`). Firebase tidak menjalankan model sendiri. Pakai akun Firebase khusus inferensi.

## Catatan

- Data simulasi dashboard dan data contoh tidak boleh dipakai untuk training atau dilaporkan sebagai hasil.
- Kolom CSV ekspor dashboard dan skema database dijelaskan di `../docs/data_dictionary.md`.
