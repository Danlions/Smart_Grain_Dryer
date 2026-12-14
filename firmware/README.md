# Firmware ESP32-S3

Firmware final ada di `FirmwareV2/FirmwareV2.ino` (PlatformIO, `platformio.ini`). `Firmware.ino` adalah versi awal dan tidak dipakai lagi.

## Komponen dan pin

| Komponen | Pin / antarmuka |
|---|---|
| SHT31 #1, #2, #3 (alamat 0x44) | #1 SDA 8 / SCL 9 (Wire); #2 SDA 17 / SCL 18 dan #3 SDA 1 / SCL 2 bergantian di Wire1 |
| Sensor kadar air kapasitif | ADC GPIO 5, median 25 sampel |
| Load cell 1 kg + HX711 | DT GPIO 15, SCK GPIO 16 (hanya di hopper, tidak menimbang drum yang berputar) |
| Speed sensor | GPIO 21 (interrupt), 20 pulsa per putaran sebagai nilai awal, dapat dikalibrasi |
| Relay heater, relay kipas | GPIO 40, GPIO 41 (aktif LOW) |
| Servo katup hopper, limit switch | GPIO 42 (PWM 50 Hz), GPIO 39 |
| LCD TFT ILI9341 + sentuh XPT2046 | CS 10, DC 14, RST 4, MOSI 11, SCK 12, MISO 13, TOUCH_CS 6, IRQ 7 |

Tiga SHT31 memakai alamat yang sama, jadi dipasang di dua jalur I2C dan sensor #2/#3 dibaca bergantian. Offset kalibrasi suhu terhadap termometer acuan: −1,41; −1,43; −1,24 °C.

Kalibrasi sensor kadar air (27 °C): 1.924 mV = 30%, 2.050 mV = 24%, 2.197 mV = 14%, koreksi suhu 3,52 mV/°C. Sensor ini jenuh di ±2.255–2.269 mV saat drum panas, sehingga pembacaan "14%" tidak andal dan tidak dipakai sebagai label ML.

## Alur kerja

Dua task FreeRTOS:

- **Data (tiap 15 detik):** sensor dibaca tiap 1 detik lalu dirata-rata. Rata-rata dikirim dengan HTTPS PUT ke `readings/{sid}/{epoch}` saat sesi berstatus `run`, atau ke `readings/LIVE` saat tidak ada sesi. `device_status/esp32_1` (`online`, `last_seen`, `weight_g`, `moisture_pct`) ikut diperbarui. Event `overheat` dan `done` ditulis ke `events/{sid}`.
- **Aktuator (tiap 2 detik):** membaca `active_session`, `sessions/{sid}`, dan `commands/esp32_1`, lalu mengatur relay.

Login Firebase Authentication memakai akun perangkat dan diperbarui tiap 50 menit. Waktu disinkronkan lewat NTP (timestamp epoch detik).

## Keselamatan (lokal, tidak bergantung internet atau ML)

- Heater mati bila suhu di atas 60 °C, boleh menyala lagi setelah di bawah 55 °C.
- Heater mati bila 30 detik tanpa balasan Firebase.
- SHT31 yang gagal dibaca ditandai `sensor_status = SHT_FAIL` dan nilainya tidak dikirim.
- Sumber daya DC di bawah 12 V.

## Kredensial

Salin `secrets.h.example` menjadi `secrets.h` lalu isi WiFi dan akun Firebase. `secrets.h` diabaikan `.gitignore`, jangan di-commit.
