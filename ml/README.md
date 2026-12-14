# Machine learning

Prediksi **sisa waktu pengeringan** (menit) sampai gabah susut 3,5% dari berat awal, dari data sensor yang tersedia saat alat berjalan.

## Isi folder

| Berkas | Fungsi |
|---|---|
| `UAS_ML_Kelompok3.ipynb` | Pipeline lengkap: ingestion, validasi, bukti kalibrasi sensor, pelabelan, EDA, preprocessing, data sintetis, eksperimen, evaluasi, model final |
| `model_sisa_waktu.joblib` | Model final (Linear Regression + StandardScaler, dilatih dari data asli) |
| `infer.py` | Inferensi: mode **live** (Firebase → `predictions/`) dan mode **replay** (putar ulang CSV di terminal) |
| `.env.example` | Contoh kredensial akun ML. Salin menjadi `.env` |
| `requirements.txt` | Library Python |

Data latih ada di `../data/raw/` (S01, S06, S07, S08).

## Cara pakai

```bash
cd ml
pip install -r requirements.txt
```

**Mode live (saat demo / alat berjalan):** isi `ml/.env` dengan akun ML, mulai sesi dari dashboard, lalu:

```bash
python infer.py
```

Tiap 15 detik skrip membaca `active_session`, `sessions/{sesi}`, dan `readings/{sesi}`, menghitung fitur, lalu menulis ke `predictions/{sesi}/{timestamp}`:

| Kolom | Arti |
|---|---|
| `remaining_time_min` | Prediksi sisa waktu (menit) |
| `predicted_final_weight_g` | Berat saat target tercapai (berat awal × 0,965) |
| `target_reached` | `true` bila sisa waktu ≤ 0,5 menit |
| `model_version` | Versi model |
| `based_on_reading_ts` | Timestamp pembacaan yang dipakai. Dashboard menyembunyikan prediksi yang sudah tidak segar |

Sesi harus berstatus `run` dan punya `initial_weight_g` serta `initial_moisture_pct`.

**Mode replay (bukti eksperimen jangka panjang, tanpa Firebase):**

```bash
python infer.py --replay ../data/raw/S08_2026-12-14.csv --jeda 0.1
```

Secara bawaan, model dilatih ulang **tanpa** sesi yang diputar, sehingga selisih prediksi dan label adalah akurasi yang jujur (sama dengan uji per sesi di notebook). Tambah `--model-final` untuk memakai model final apa adanya.

## Ringkasan hasil (uji leave-one-session-out, MAE menit)

| Model | A: data asli | B: asli + sintetis 500–875 g |
|---|---|---|
| Baseline rata-rata | 12,64 | 11,33 |
| Baseline regresi (berat + kadar air awal, tanpa sensor) | **0,91** | 4,65 |
| Linear Regression (scaled) | **3,98** | 20,19 |
| SVR (scaled) | 5,78 | 7,41 |
| Random Forest | 6,14 | 7,20 |

Model final: **Linear Regression scaled, versi A**.

## Keterbatasan

- Hanya 4 sesi (500–875 g). Hasil bersifat prototipe.
- Tidak ada sesi yang mencapai kadar air 14%, karena sensor kapasitif jenuh di ±2255–2269 mV dan kalibrasi firmware menaruh titik "14%" tepat di batas itu (bukti di notebook bagian 2.2). Karena itu target dibuat **susut 3,5%** dan label dihitung dari timbangan awal dan akhir.
- Dashboard masih menghitung berat target dengan acuan kadar air 14%, sedangkan model memakai susut 3,5%.
- Data sintetis (versi B) memperburuk hasil karena sesi sumbernya tidak konsisten (S06 750 g lebih lambat dari S08 875 g).
- Data simulasi dashboard dan data contoh tidak dipakai untuk training.
