# Data

- `raw/`: data mentah hasil ekspor sesi. **Jangan ditimpa atau diedit.** Satu berkas per sesi, misalnya `S01_2026-12-02.csv`.
- `clean/`: data bersih hasil pemrosesan (validasi, pembuangan data tidak valid). Selalu berkas terpisah dari data mentah.

Aturan:
- Hanya data hasil pengukuran sensor proyek ini yang masuk ke sini. Data contoh atau simulasi dashboard dilarang.
- Pisahkan data per sesi saat membagi training dan test (bukan per baris) supaya tidak ada kebocoran data. Sisakan minimal satu sesi utuh sebagai data uji akhir.
- Target pengambilan: minimal lima sesi pada tiga hari berbeda.
- Peserta atau benda memakai ID anonim.
- Arti kolom ada di `../docs/data_dictionary.md`.
