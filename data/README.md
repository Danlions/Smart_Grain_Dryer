# Data

- `raw/`: data mentah hasil ekspor menu Riwayat di dashboard. **Jangan ditimpa atau diedit.** Satu berkas per sesi, pemisah kolom `;`.
- `clean/`: tempat data bersih bila disimpan. Pembersihan saat ini dilakukan langsung di notebook (`ml/UAS_ML_Kelompok3.ipynb`) dari data mentah.

## Isi

| Berkas | Berat awal (g) | Berat akhir (g) | Kadar air awal (%) | Baris |
|---|---|---|---|---|
| `S01_2026-12-12.csv` | 500 | 476 | 19,0 | 74 |
| `S06_2026-12-13.csv` | 750 | 705 | 24,9 | 294 |
| `S07_2026-12-13.csv` | 500 | 480 | 22,4 | 115 |
| `S08_2026-12-14.csv` | 875 | 800 | 22,0 | 494 |

Total 977 baris mentah dan 442 baris berlabel setelah pembersihan dan pelabelan. S01 punya satu kolom tambahan (`weight_g`) karena diekspor dengan versi dashboard lama; kolom itu tidak dipakai.

Kolom CSV: `session_id, batch, berat_awal_g, berat_akhir_g, start_time, timestamp_detik, waktu_detik, temp_1..3, rh_1..3, soil_mv, rpm, heater_on, fan_on, motor_on, sensor_status, sisa_waktu_detik`. Arti tiap kolom ada di `../docs/data_dictionary.md`. Kolom `sisa_waktu_detik` dihitung sampai sesi dimatikan, bukan sampai target, jadi tidak dipakai sebagai label.

## Aturan

- Hanya data hasil pengukuran alat proyek ini yang masuk ke sini. Data contoh atau simulasi dashboard dilarang.
- Pembagian training dan test dilakukan per sesi (leave-one-session-out), bukan per baris, supaya tidak ada kebocoran data.
- Batch memakai ID anonim.
