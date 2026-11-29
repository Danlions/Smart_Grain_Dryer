# Firmware ESP32-S3

Draf kebutuhan untuk tim hardware. Ubah sesuai keputusan tim.

## Komponen (dari daftar komponen)

SHT31 (tiga unit), load cell 1 kg, speed sensor, motor DC + driver, heater, kipas, LCD, ESP32-S3.

**Perhatian:** SHT31 hanya punya dua alamat I2C (0x44 dan 0x45). Tiga sensor dalam satu jalur butuh multiplexer (misalnya TCA9548A) atau jalur I2C terpisah. Daftar komponen saat ini belum memuat multiplexer.

## Yang harus dilakukan firmware

1. Membaca sensor dan mengirim pembacaan ke `readings/{session_id}/{timestamp}` sesuai `../docs/data_dictionary.md`. Interval 3 detik (asumsi dashboard).
2. Menandai `sensor_status` selain `OK` saat sensor gagal, dan menerapkan kondisi aman.
3. Menulis `device_status/{device_id}` (`online`, `last_seen`, `weight_g`) secara berkala, juga saat tidak ada sesi aktif.
4. Membaca `commands/{device_id}` (mode dan aktuator) yang ditulis dashboard, dan menulis ke `events/{session_id}` untuk `done`, `overheat`, `connection_lost`.
5. Saat berat target tercapai, mengisi `sessions/{id}/status = "done"` dan `end_time` (atau skrip ML yang melakukannya; sepakati siapa).
6. Hanya mencatat data saat `active_session` terisi, dengan `session_id` tersebut.
7. Sinkron waktu lewat NTP (timestamp epoch detik).

## Keselamatan (lokal, tanpa bergantung internet atau ML)

- Pemutusan heater saat suhu melewati ambang. Simulasi dashboard memakai 60 °C sebagai contoh; **nilai final ditentukan tim**.
- Saat WiFi putus, kontrol lokal tetap berjalan dan tidak menunggu cloud.
- Sumber daya DC di bawah 12 V.

## Kredensial

Jangan menulis API key atau password di kode yang di-commit. Pakai file konfigurasi terpisah yang diabaikan `.gitignore` (misalnya `secrets.h`).
