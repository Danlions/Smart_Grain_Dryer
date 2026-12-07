# Data dictionary

Skema Firebase Realtime Database proyek Smart Grain Dryer. Contoh bentuk ada di `database/contoh_struktur_database.json`.

Konvensi: kolom bertanda *(usulan)* belum disepakati dengan tim hardware dan ML. Timestamp memakai Unix epoch detik (UTC) dari ESP32 yang sinkron NTP *(usulan)*.

## Jalur data

| Jalur | Ditulis oleh | Dibaca oleh | Isi |
|---|---|---|---|
| `sessions/{session_id}` | Dashboard | ESP32, ML, dashboard | Metadata satu sesi pengeringan |
| `readings/{session_id}/{timestamp}` | ESP32 | ML, dashboard | Pembacaan sensor mentah |
| `predictions/{session_id}/{timestamp}` | Skrip inferensi | Dashboard | Hasil prediksi ML |
| `events/{session_id}/{id}` | ESP32, dashboard | Dashboard | Log kejadian |
| `device_status/{device_id}` | ESP32 | Dashboard | Status online perangkat |
| `active_session` | Dashboard | ESP32 | Id sesi yang sedang berjalan. Tanpa nilai, ESP32 tidak mencatat data |
| `commands/{device_id}` | Dashboard | ESP32 | Perintah mode dan aktuator *(usulan)* |
| `moisture_pct` | % | number | 0 sampai 100 | *(usulan)* Kadar air langsung dari sensor, bila terpasang. Opsional |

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
| `end_time` | detik | number | epoch | Waktu sesi berakhir (selesai atau dihentikan). Diisi ESP32/skrip ML saat berat target tercapai, atau dashboard saat dihentikan manual |

| `dry_source_g` | g | number | > 0 | *(opsional)* Gabah kering sebelum dibasahi. Bila ada, `initial_moisture_pct = 1 − dry_source_g × (1 − 0,12) / initial_weight_g` (M0 12% = EMC ruangan) |
| `weighings/{stop_time}` | - | object | - | Timbang manual, ditulis dashboard. Lihat di bawah |
| `next_weigh_at` | detik | epoch | - | Jam timbang berikutnya, ditulis dashboard tiap log timbang berubah. Kosong saat sedang menimbang atau sesi berakhir. Dibaca `notifikasi/kalender_timbang.gs` |
| `notes/{id}` | - | object | - | Catatan kejadian dari penjaga: `ts` (epoch), `text`, `by` |

Turunan: `berat_target_g = berat_awal x (1 - KA_awal) / (1 - 0,14)`. Sesi selesai saat berat gabah mencapai `berat_target_g`. Hanya sesi berstatus `done` yang dipakai untuk training.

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
| `lux` | lx | number | >= 0 | Intensitas cahaya. **Opsional**: sensor belum diputuskan tim. Firebase tidak menyimpan `null`, jadi key ini bisa tidak ada |
| `weight_g` | g | number | 0 sampai kapasitas load cell | Berat gabah saat ini |
| `rpm` | rpm | number | >= 0 | Kecepatan putaran drum |
| `heater_on`, `fan_on`, `motor_on` | - | boolean | true/false | Status aktuator |
| `sensor_status` | - | string | `OK`, `SHT_FAIL`, `LOADCELL_FAIL` *(usulan)* | Validitas sensor. Selain `OK`, pembacaan dianggap tidak valid |

Kunci tiap pembacaan adalah timestamp (epoch detik). Interval kirim yang diasumsikan dashboard: 3 detik. Data dianggap **kedaluwarsa** bila lebih dari 9 detik.

## predictions

| Kolom | Satuan | Tipe | Rentang valid | Arti |
|---|---|---|---|---|
| `remaining_time_min` | menit | number | >= 0 | Prediksi sisa waktu pengeringan (keluaran model regresi) |
| `est_moisture_pct` | % | number | 0 sampai 100 | Estimasi kadar air saat ini. Rumus dari berat, bukan hasil ML |
| `progress_pct` | % | number | 0 sampai 100 | Progress menuju kadar air target. Rumus, bukan ML |
| `recommended_temp_c` | °C | number | 0 sampai 60 | *(usulan)* Rekomendasi suhu heater dari ML. Opsional, bergantung keputusan tim ML |
| `model_version` | - | string | - | Versi model yang menghasilkan prediksi |
| `based_on_reading_ts` | detik | number | - | *(usulan)* Timestamp pembacaan yang dipakai, untuk mendeteksi prediksi lama |

Rumus: `KA_sekarang = 1 - berat_awal x (1 - KA_awal) / berat_sekarang`; `progress = (KA_awal - KA_sekarang) / (KA_awal - 14) x 100`.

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
| `weight_g` | number | *(usulan)* Berat load cell saat ini, ditulis terus agar dashboard bisa mengisi berat awal saat sesi baru dimulai |
| `moisture_pct` | number | *(usulan)* Kadar air gabah dari sensor (%), ditulis berkala. Dashboard memakainya untuk mengisi kadar air awal otomatis |

## commands/{device_id} *(usulan)*

Ditulis dashboard, dibaca ESP32. Interlock keselamatan tetap lokal dan **tidak boleh** bergantung pada jalur ini.

| Kolom | Tipe | Arti |
|---|---|---|
| `mode` | string | `automatic` atau `manual` |
| `heater`, `fan`, `motor` | boolean | Perintah aktuator, hanya berlaku di mode manual |
| `session_id` | string | Sesi yang baru dimulai |
| `ts` | number | Waktu perintah (epoch detik) |

Saat sesi dihentikan dari dashboard, perintah `heater`, `fan`, dan `motor` diisi `false`.

## Label untuk training

`sisa_waktu_menit` **tidak ditulis ke Firebase**. Nilainya dihitung saat ekspor CSV, setelah sesi selesai: `waktu_selesai - waktu_baris`. Hanya sesi `done` yang diberi label. Kolom CSV ekspor dashboard: `session_id, batch, waktu_menit, suhu_1_c, suhu_2_c, suhu_3_c, rh_rata_pct, berat_g, kadar_air_pct, sisa_waktu_menit, dipakai_training`.

## Hal yang belum konsisten (perlu disamakan)

1. **Nama kolom.** Diputuskan: **database memakai bahasa Inggris** (`temp_1`, `weight_g`), dashboard menerjemahkannya. File CSV ekspor tetap memakai nama Indonesia (`suhu_1_c`, `berat_g`) karena itu format untuk tim ML; `export_sessions.py` sudah disesuaikan.
2. **Nilai status dan mode.** Database: `status` = `run`/`done`/`stop`, `mode` = `automatic`/`manual`. Dashboard menerjemahkan `automatic` ke `auto` secara internal.
3. **Kapasitas load cell.** Daftar komponen mencatat load cell 1 kg, sedangkan simulasi dashboard memakai contoh berat awal 1.420 g. Pastikan massa gabah dan beban drum sesuai kapasitas sensor, dan tetapkan prosedur tare.
4. **Sensor cahaya.** Belum diputuskan. Kolom `lux` tetap opsional sampai ada keputusan.
