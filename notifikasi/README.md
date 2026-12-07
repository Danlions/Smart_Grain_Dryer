# Pengingat timbang di Google Calendar

Setiap kali penjaga mengisi Log timbang, dashboard menulis jam timbang berikutnya ke
`sessions/<id>/next_weigh_at`. Skrip `kalender_timbang.gs` (Google Apps Script) membaca nilai itu
tiap 5 menit dan menjaga satu acara "Timbang gabah ..." di kalender bersama tim, tepat di jam itu.
Acara lama dihapus saat jadwal berubah, jadi tidak perlu menekan Simpan di Google Calendar.

## Pasang sekali (pemilik kalender)

1. **Akun baca untuk skrip.** Firebase Console → Authentication → Add user, misalnya
   `pengingat@<domain-tim>`. Akun ini hanya bisa membaca (rules tidak memberi izin tulis ke UID-nya).
2. **Kalender bersama.** Google Calendar → Kalender lain → Buat kalender baru, misalnya
   "Timbang Gabah". Setelan kalender → Bagikan dengan orang tertentu → tambahkan email anggota tim.
   Salin **ID kalender** dari bagian Integrasikan kalender.
3. **Apps Script.** Buka script.google.com → Proyek baru → tempel isi `kalender_timbang.gs`.
4. **Script Properties.** Setelan proyek (ikon roda gigi) → Script Properties, isi:

   | Nama | Isi |
   |---|---|
   | `FB_API_KEY` | Web API Key Firebase (sama dengan `VITE_FIREBASE_API_KEY`) |
   | `FB_DB_URL` | URL Realtime Database (sama dengan `VITE_FIREBASE_DB_URL`) |
   | `FB_EMAIL` | Email akun baca dari langkah 1 |
   | `FB_PASSWORD` | Kata sandi akun baca |
   | `CALENDAR_ID` | ID kalender dari langkah 2 |
   | `DASHBOARD_URL` | `https://smart-grain-dry.web.app` |

5. Pilih fungsi `pasangPemicu` → Jalankan → izinkan akses Kalender dan layanan eksternal.
   Pemicu tiap 5 menit langsung aktif.

## Tiap anggota tim (sekali)

Buka undangan kalender "Timbang Gabah" → Tambahkan. Lalu Setelan → Timbang Gabah →
**Notifikasi acara**: tambahkan "0 menit" dan "10 menit" sebelumnya. Notifikasi di HP mengikuti
setelan ini, bukan setelan acara, karena acaranya dibuat oleh skrip.

## Catatan

- Jadwal bisa terlambat sampai 5 menit dari saat log diisi (selang pemicu).
- Saat penjaga sedang menimbang (berat atau jam lanjut belum diisi) tidak ada acara, karena
  jam berikutnya belum bisa dihitung.
- Sesi selesai atau dihentikan: acara yang tersisa dihapus otomatis.
