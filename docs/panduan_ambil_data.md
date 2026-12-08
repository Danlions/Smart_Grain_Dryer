# Panduan Ambil Data Pengeringan

Panduan ini untuk setiap batch pengeringan yang datanya dipakai untuk training model sisa waktu ke kadar air 14%. Satu batch = satu sesi di dashboard (https://smart-grain-dry.web.app/).

Aturan utama: **mulai sesi di dashboard dulu, baru gabah masuk drum dan pemanas dinyalakan.** Tanpa sesi, data sensor masuk ke `readings/LIVE`, log timbang tidak bisa diisi, pengingat kalender tidak muncul, dan batch itu tidak bisa dipakai untuk training.

## 0. Pembagian tugas per batch

| Peran | Tugas |
|---|---|
| Operator dashboard | Login, mulai sesi, isi log timbang, selesaikan sesi |
| Penjaga alat | Hentikan drum, timbang, masukkan gabah lagi, cek alat |
| Pencatat kejadian | Isi *Catatan kejadian* bila ada gangguan (listrik mati, motor panas, gabah tumpah) |

Satu orang boleh merangkap. Yang penting setiap pergantian jaga, nama di kolom **Nama penjaga** diganti.

## 1. H-1: siapkan kantong gabah basah

Gabah dibasahkan dari gabah kering (kadar air dianggap 12%) supaya kadar air awal tiap batch diketahui.

1. Di dashboard, buka menu **Timbang** lalu kartu **Siapkan kantong berikutnya**.
2. Isi berat kantong jadi (g) dan pilih target kadar air 20, 24, atau 28%.
3. Timbang **gabah kering** dan **air** sesuai angka yang keluar. Catat berat gabah kering di label kantong, karena angka ini dipakai saat mulai sesi.
4. Masukkan gabah ke wadah tertutup yang muat 2× volumenya.
5. Semprot air sedikit-sedikit sambil diaduk ±10 menit. Jangan dituang sekaligus.
6. Pastikan tidak ada air menggenang di dasar. Kalau ada, aduk lagi.
7. Tutup rapat, simpan di kulkas minimal 24 jam, kocok minimal 2× sehari.

Variasikan target kadar air antar batch (20, 24, 28%) supaya model melihat kondisi awal yang berbeda.

## 2. Sebelum mulai (hari pengeringan)

1. Keluarkan kantong dari kulkas 2–3 jam sebelum dipakai, **tetap tertutup** supaya airnya tidak menguap.
2. Nyalakan ESP32. Di dashboard, cek kartu live: suhu, kelembapan, dan sensor kadar air sudah mengirim angka.
3. Cek soil raw di 3 titik gabah.
4. Pastikan HP penjaga sudah menerima kalender **Pengering Gabah IoT** dengan notifikasi 10 dan 0 menit (lihat `notifikasi/README.md`).

## 3. Mulai sesi

1. Login dashboard dengan akun tim.
2. Masukkan semua gabah dari kantong ke drum. Berat awal terbaca dari load cell; cocokkan dengan hasil timbang kantong.
3. Klik **Mulai sesi baru**, lalu isi:
   - **Batch gabah**: nama yang konsisten, misalnya `B03-24%`.
   - **Gabah kering asal (g)**: angka dari label kantong. Kadar air awal terhitung otomatis.
     Kalau gabah tidak dibuat dari resep kantong, kosongkan kolom ini dan isi kadar air awal dari moisture meter.
   - **Berat awal (g)**: cek angkanya sama dengan berat gabah yang masuk drum.
4. Periksa **Berat target** yang muncul. Kalau kadar air awal di luar 10–30%, berat atau gabah kering asal salah ketik.
5. Klik **Mulai sesi**, lalu nyalakan pemanas, kipas, dan motor.
6. Catat jam mulai di grup WA sebagai cadangan.

## 4. Selama pengeringan: prosedur timbang

Jadwal timbang diatur dashboard dan dikirim ke kalender:
- Timbang pertama 2 jam setelah mulai.
- Selanjutnya maksimal tiap 2 jam.
- Saat sisa waktu tinggal 1–2 jam, timbang di jam perkiraan.
- Saat sudah dekat target, timbang tiap 30 menit atau kurang.

Semua langkah di bawah dilakukan di menu **Timbang** (sebelah Riwayat).

Setiap kali timbang:

1. Klik **Timbang sekarang** di Log timbang tepat saat drum dihentikan. Jam berhenti terisi otomatis.
2. Matikan pemanas dan hentikan drum, lalu timbang **semua** gabah dengan load cell.
3. Ketik berat di kolom **Berat (g)**, lalu klik di luar kolom supaya tersimpan.
4. Masukkan gabah kembali ke drum dan nyalakan alat.
5. Tekan **Kini** di kolom **Jam lanjut**. Waktu jeda tidak dihitung sebagai waktu pengeringan, jadi jam lanjut wajib diisi.
6. Tombol **Timbang sekarang** baru muncul lagi setelah berat dan jam lanjut terisi. Lihat kartu **Timbang berikutnya** untuk jam timbang selanjutnya. Kalender ikut terbarui dalam ±5 menit.

Jaga jeda timbang sesingkat mungkin (target < 5 menit) supaya gabah tidak dingin.

Kalau ada yang salah:
- Salah ketik berat atau jam: ubah langsung di barisnya.
- Timbang dobel: tekan **Hapus** di baris yang salah.
- Ada gangguan: tulis di **Catatan kejadian**, misalnya "listrik mati 13.10–13.25". Kejadian ini dipakai untuk membuang interval rusak saat training.
- Muncul pesan "Berat belum turun": cek pemanas, kipas, dan motor, lalu tulis di catatan.

## 5. Selesai

1. Saat berat timbang ≤ batas **Hentikan di** (target 14% dikurangi 3 g), tombol sesi berubah menjadi **Selesaikan sesi** berwarna hijau.
2. Tekan **Selesaikan sesi**. Status sesi menjadi `done` dan aktuator mati.
3. Setelah gabah dingin, ukur dengan moisture meter atau sensor kadar air, lalu tulis hasilnya di Catatan kejadian, misalnya "akhir: soil raw 1820, meter 13,8%".
4. Simpan gabah di wadah tertutup kalau mau dipakai lagi sebagai gabah kering.

**Hentikan sesi** (merah) hanya untuk sesi yang gagal atau dibatalkan. Sesi yang dihentikan tidak dipakai untuk training.

## 6. Setelah sesi

1. Buka **Riwayat** (`#/riwayat`) dan cek sesinya muncul dengan status Selesai.
2. Unduh dua file, lalu simpan di folder Drive tim:
   - data sensor: tombol **Unduh CSV** di baris sesi itu (`S0x.csv`);
   - log timbang: ikon CSV biru muda di atas tabel (tulisan "Unduh log timbang" muncul saat kursor diarahkan) (`log-timbang.csv`, berisi semua sesi).
3. Laporkan di grup: nomor sesi, batch, kadar air awal, lama pengeringan, dan catatan gangguan.

## Checklist singkat

- [ ] Kantong sudah di kulkas ≥ 24 jam, berat gabah kering tertulis di label
- [ ] ESP32 nyala, data live masuk
- [ ] **Sesi dimulai di dashboard sebelum pemanas nyala**
- [ ] Setiap timbang: Timbang sekarang, isi berat, tekan Kini
- [ ] Gangguan ditulis di Catatan kejadian
- [ ] Selesai dengan **Selesaikan sesi**, bukan Hentikan
- [ ] Log timbang dan data sensor diunduh ke Drive

## Kalau lupa mulai sesi

Mulai sesi saat itu juga. Isi **berat awal dengan hasil timbang saat itu** (bukan berat gabah saat pertama masuk) dan kadar air awal dari moisture meter. Data sebelum sesi dimulai tidak bisa dipasangkan dengan sesi ini. Tulis di Catatan kejadian: "sesi dimulai terlambat, alat sudah jalan sejak jam ...".
