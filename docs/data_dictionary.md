# Data dictionary

Skema Firebase Realtime Database proyek Smart Grain Dryer. Contoh bentuk ada di `database/contoh_struktur_database.json`.

Dokumen ini mengikuti implementasi akhir (firmware `FirmwareV2`, dashboard, dan `ml/infer.py`). Timestamp memakai Unix epoch detik (UTC) dari ESP32 yang sinkron NTP.

## Jalur data

| Jalur | Ditulis oleh | Dibaca oleh | Isi |
|---|---|---|---|
| `sessions/{session_id}` | Dashboard | ESP32, ML, dashboard | Metadata satu sesi pengeringan |
| `readings/{session_id}/{timestamp}` | ESP32 | ML, dashboard | Pembacaan sensor mentah |
| `predictions/{session_id}/{timestamp}` | Skrip inferensi | Dashboard | Hasil prediksi ML |
| `events/{session_id}/{id}` | ESP32, dashboard | Dashboard | Log kejadian |
| `device_status/{device_id}` | ESP32 | Dashboard | Status online perangkat |
| `active_session` | Dashboard | ESP32 | Id sesi yang sedang berjalan. Tanpa nilai, ESP32 tidak mencatat data |
| `commands/{device_id}` | Dashboard | ESP32 | Perintah mode dan aktuator |

## sessions

Satu sesi = satu proses pengeringan penuh, dari gabah dimasukkan sampai berat target tercapai.

| Kolom | Satuan | Tipe | Rentang valid | Arti |
|---|---|---|---|---|
| `batch_id` | - | string | - | Penanda batch gabah (ID anonim) |
| `status` | - | string | `run`, `done`, `stop` | Berjalan, selesai normal, dihentikan manual |
| `initial_weight_g` | g | number | > 0 | Berat awal gabah |
| `initial_moisture_pct` | % | number | 10 sampai 40 | Kadar air awal, diukur dengan alat referensi (moisture meter) |
| `target_moisture_pct` | % | number | 14 | Target kadar air |
| `mode` | - | string | `automatic`, `manual` | Mode kontrol |
| `target_weight_g` | g | number | > 0 | Berat target, dihitung dashboard saat sesi dimulai |
| `start_time` | detik | number | epoch | Waktu sesi dimulai |
| `end_time` | detik | number | epoch | Waktu sesi berakhir (selesai atau dihentikan) |
| `end_weight_g` | g | number | > 0 | Berat akhir hasil timbang setelah sesi selesai |
| `dry_source_g` | g | number | > 0 | *(opsional)* Gabah kering sebelum dibasahi. Bila ada, `initial_moisture_pct = 1 − dry_source_g × (1 − 0,12) / initial_weight_g` (M0 12% = EMC ruangan) |
| `weighings/{stop_time}` | - | object | - | Timbang manual, ditulis dashboard. Lihat di bawah |
| `next_weigh_at` | detik | epoch | - | Jam timbang berikutnya, ditulis dashboard tiap log timbang berubah. Kosong saat sedang menimbang atau sesi berakhir. Dibaca `notifikasi/kalender_timbang.gs` |
| `notes/{id}` | - | object | - | Catatan kejadian dari penjaga: `ts` (epoch), `text`, `by` |

Turunan di dashboard: `target_weight_g = berat_awal x (1 - KA_awal) / (1 - 0,14)` (acuan kadar air 14%). Untuk ML, target yang dipakai adalah **susut 3,5% dari berat awal** (`berat_awal x 0,965`), karena sensor kadar air jenuh sebelum 14% tercapai. Label dihitung dari berat awal dan `end_weight_g`.

### sessions/{session_id}/weighings/{stop_time}

Load cell tidak membaca berat selama drum berputar, jadi berat diambil dengan menghentikan drum dan menimbang semua gabah.

| Kolom | Satuan | Tipe | Arti |
|---|---|---|---|
| `stop_time` | detik | epoch | Drum dihentikan untuk ditimbang |
| `weight_g` | g | number | Berat semua gabah |
| `resume_time` | detik | epoch | Gabah masuk lagi dan alat menyala. Selang `stop_time` sampai `resume_time` bukan waktu pengeringan |
| `by` | - | string | Nama penjaga |

Dashboard menandai sesi `done` saat penjaga menekan Selesaikan sesi dan berat timbang terakhir ≤ `target_weight_g − 3`. Ekspor: Riwayat → Unduh log timbang (`log-timbang.csv`).

## readings

| Kolom | Satuan | Tipe | Rentang valid | Arti |
|---|---|---|---|---|
| `temp_1`, `temp_2`, `temp_3` | °C | number | 0 sampai 100 | Suhu dari tiga sensor SHT31 |
| `rh_1`, `rh_2`, `rh_3` | % | number | 0 sampai 100 | Kelembapan udara dari tiga sensor SHT31 |
| `soil_mv` | mV | number | 0 sampai 3300 | Tegangan sensor kadar air kapasitif (median 25 sampel) |
| `soil_pct` | % | number | 0 sampai 100 | Kadar air menurut kalibrasi firmware. Hanya ditulis bila valid; tidak dipakai ML karena sensor jenuh |
| `rpm` | rpm | number | >= 0 | Kecepatan putaran drum |
| `heater_on`, `fan_on`, `motor_on` | - | boolean | true/false | Status aktuator |
| `sensor_status` | - | string | `OK`, `SHT_FAIL` | Validitas SHT31. `SHT_FAIL` bila ada SHT31 yang gagal dibaca; nilai sensor itu tidak dikirim |

Kunci tiap pembacaan adalah timestamp (epoch detik). ESP32 membaca sensor tiap 1 detik dan mengirim rata-ratanya tiap 15 detik. Berat tidak dikirim selama sesi karena load cell hanya ada di hopper. Tanpa sesi berjalan, data dikirim ke `readings/LIVE`.

## predictions

| Kolom | Satuan | Tipe | Rentang valid | Arti |
|---|---|---|---|---|
| `remaining_time_min` | menit | number | >= 0 | Prediksi sisa waktu sampai susut 3,5% (keluaran model regresi) |
| `predicted_final_weight_g` | g | number | > 0 | Berat saat target tercapai: berat awal x 0,965. Hitungan, bukan tebakan model |
| `target_reached` | - | boolean | true/false | `true` bila sisa waktu <= 0,5 menit |
| `model_version` | - | string | - | Versi model, misalnya `LR-scaled-A-20261214` |
| `based_on_reading_ts` | detik | number | - | Timestamp pembacaan yang dipakai. Dashboard hanya menampilkan prediksi yang dibuat dari pembacaan paling lama 60 detik sebelum pembacaan terakhir, dengan data ESP32 berumur paling lama 45 detik |

Dashboard juga menghitung prediksi yang sama langsung di browser (`dashboard/src/lib/mlPredict.js`); `predictions/` dari `ml/infer.py` dipakai sebagai cadangan.

## events

| Kolom | Satuan | Tipe | Arti |
|---|---|---|---|
| `ts` | detik | number | Waktu kejadian |
| `type` | - | string | Jenis kejadian (daftar di bawah) |
| `message` | - | string | Keterangan bebas, ditampilkan apa adanya bila `type` tidak dikenal |
| `actuator` | - | string | `heater`, `fan`, atau `motor`, untuk `actuator_on`/`actuator_off` |
| `temp_c` | °C | number | Suhu saat `overheat` |

Jenis `type` yang dikenali dashboard: `session_start`, `session_stop`, `mode_auto`, `mode_manual`, `actuator_on`, `actuator_off` (ditulis dashboard); `done`, `overheat`, `connection_lost`, `connection_restored` (ditulis ESP32 atau skrip ML). Jenis lain tetap tampil memakai `message`.

## device_status

| Kolom | Tipe | Arti |
|---|---|---|
| `online` | boolean | Perangkat terhubung |
| `last_seen` | number | Waktu terakhir perangkat mengirim data (epoch detik). Perlu ditulis berkala meski tidak ada sesi aktif |
| `weight_g` | number | Berat load cell di hopper, ditulis saat tidak ada sesi berjalan agar dashboard bisa mengisi berat awal |
| `moisture_pct` | number | Kadar air menurut kalibrasi firmware (%), hanya bila valid |

## commands/{device_id}

Ditulis dashboard, dibaca ESP32. Interlock keselamatan tetap lokal dan **tidak boleh** bergantung pada jalur ini.

| Kolom | Tipe | Arti |
|---|---|---|
| `mode` | string | `automatic` atau `manual` |
| `heater`, `fan`, `motor` | boolean | Perintah aktuator, hanya berlaku di mode manual |
| `session_id` | string | Sesi yang baru dimulai |
| `ts` | number | Waktu perintah (epoch detik) |

Saat sesi dihentikan dari dashboard, perintah `heater`, `fan`, dan `motor` diisi `false`.

## Label untuk training

Label tidak ditulis ke Firebase. Notebook menghitung label setelah sesi selesai: berat target = berat awal x 0,965, kurva berat model Lewis dicocokkan ke berat awal dan berat akhir, lalu `sisa_menit = jam_selesai - menit` (waktu pengeringan efektif, jeda alat mati tidak dihitung). Rincian di `ml/UAS_ML_Kelompok3.ipynb`.

Kolom CSV ekspor dashboard (menu Riwayat): `session_id, batch, berat_awal_g, berat_akhir_g, start_time, timestamp_detik, waktu_detik, temp_1..3, rh_1..3, soil_mv, rpm, heater_on, fan_on, motor_on, sensor_status, sisa_waktu_detik`. Kolom `sisa_waktu_detik` dihitung sampai sesi dimatikan, jadi **tidak** dipakai sebagai label.

## Konvensi

- Database memakai nama kolom bahasa Inggris (`temp_1`, `weight_g`); dashboard menerjemahkannya.
- `status` sesi: `run`/`done`/`stop`; `mode`: `automatic`/`manual`.
- Load cell 1 kg hanya dipakai di hopper, dengan penimbangan bertahap maksimal 250 g sekali timbang.
