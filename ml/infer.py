"""
Inferensi sisa waktu pengeringan gabah (model dari notebook UAS_ML_Kelompok3.ipynb).

Dua mode:

1. LIVE: membaca sesi aktif dan pembacaan sensor dari Firebase, memprediksi sisa waktu,
   lalu menulis hasilnya ke predictions/{sesi}/{timestamp} untuk ditampilkan dashboard.
       python infer.py
   Kredensial dibaca dari ml/.env atau database/.env (lihat .env.example):
       FIREBASE_API_KEY, FIREBASE_DB_URL, FIREBASE_ML_EMAIL, FIREBASE_ML_PASSWORD
   Hentikan dengan Ctrl+C.

2. REPLAY: memutar ulang satu sesi dari CSV ekspor dashboard, baris demi baris, seolah-olah
   data datang langsung dari alat. Hanya tampil di terminal, TIDAK menulis ke Firebase.
       python infer.py --replay ../data/raw/S07_2026-12-13.csv
       python infer.py --replay ../data/raw/S08_2026-12-14.csv --jeda 0.1
   Secara bawaan, model dilatih ulang TANPA sesi yang diputar (seperti uji di notebook), jadi selisih
   prediksi vs label menunjukkan akurasi yang jujur. Label dihitung dari berat awal dan akhir di CSV.
"""
import argparse
import os
import sys
import time

import joblib
import numpy as np
import pandas as pd

FOLDER = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(FOLDER, "model_sisa_waktu.joblib")
MODEL_VERSION = "LR-scaled-A-20261214"
INTERVAL_S = 15
ME = 0.10
# Kadar air awal sesi data latih (dari tabel sesi dashboard), dipakai mode replay
KADAR_AIR_AWAL = {"S01": 19.0, "S06": 24.9, "S07": 22.4, "S08": 22.0}


# ---------------- fitur (sama persis dengan notebook) ----------------
def siapkan_dasar(df):
    """Rata-rata sensor dan waktu pengeringan efektif. Jeda > 5 menit dihitung 15 detik."""
    df = df.copy()
    df["heater_on"] = df["heater_on"].astype(str).str.lower() == "true"
    df["suhu"] = df[["temp_1", "temp_2", "temp_3"]].mean(axis=1)
    df["rh"] = df[["rh_1", "rh_2", "rh_3"]].mean(axis=1)
    jeda = df["waktu_detik"].diff().fillna(df["waktu_detik"].iloc[0])
    jeda[jeda > 5 * 60] = 15
    df["menit"] = jeda.cumsum() / 60
    return df.reset_index(drop=True)


def buat_fitur(d, berat_awal, kadar_air_awal):
    d = d.copy()
    d["suhu_5mnt"] = d["suhu"].rolling(20, min_periods=1).mean()
    d["soil_naik"] = d["soil_mv"] - d["soil_mv"].iloc[0]
    d["soil_laju_5mnt"] = ((d["soil_mv"] - d["soil_mv"].shift(20)) / 5).fillna(0)
    d["heater_on"] = d["heater_on"].astype(int)
    d["berat_awal_g"] = berat_awal
    d["kadar_air_awal_pct"] = kadar_air_awal
    return d


def prediksi(paket, d):
    sisa = float(paket["model"].predict(d[paket["fitur"]].iloc[[-1]])[0])
    return max(0.0, sisa)


# ---------------- label untuk replay (model Lewis antara dua timbangan) ----------------
def jam_selesai(w_awal, w_akhir, m_awal, durasi, target_susut):
    w_set = w_awal * (1 - m_awal / 100) / (1 - ME)
    k = -np.log((w_akhir - w_set) / (w_awal - w_set)) / durasi
    w_target = w_awal * (1 - target_susut)
    return -np.log((w_target - w_set) / (w_awal - w_set)) / k


def bersihkan_selesai(df):
    """Pembersihan untuk sesi yang sudah selesai (sama dengan notebook bagian 2)."""
    jeda = df["waktu_detik"].diff()
    if (jeda > 20 * 60).any():
        df = df.loc[: df.index[jeda > 20 * 60][0] - 1]
    while str(df["heater_on"].iloc[-1]).lower() != "true":
        df = df.iloc[:-1]
    return df


# ---------------- mode replay ----------------
def baca_csv(path):
    return pd.read_csv(path, sep=";", skiprows=1, decimal=",", encoding="utf-8-sig")


def data_berlabel(df, kadar_air_awal, target_susut):
    df = bersihkan_selesai(df)
    w_awal, w_akhir = float(df["berat_awal_g"].iloc[0]), float(df["berat_akhir_g"].iloc[0])
    d = buat_fitur(siapkan_dasar(df), w_awal, kadar_air_awal)
    d["sisa_menit"] = jam_selesai(w_awal, w_akhir, kadar_air_awal, d["menit"].iloc[-1], target_susut) - d["menit"]
    return d[d["sisa_menit"] >= 0]


def model_tanpa(sesi_uji, folder, paket):
    """Latih ulang model yang sama tanpa sesi yang diputar, supaya replay jujur (seperti uji di notebook)."""
    import glob
    from sklearn.base import clone
    latih, dipakai = [], []
    for f in sorted(glob.glob(os.path.join(folder, "*.csv"))):
        df = baca_csv(f)
        if len(df) == 0 or "soil_mv" not in df:
            continue
        sid = df["session_id"].iloc[0]
        if sid == sesi_uji or sid not in KADAR_AIR_AWAL:
            continue
        latih.append(data_berlabel(df, KADAR_AIR_AWAL[sid], paket["target_susut"]))
        dipakai.append(sid)
    if not latih:
        sys.exit("Tidak ada sesi lain untuk melatih model uji. Pakai --model-final.")
    gabung = pd.concat(latih, ignore_index=True)
    model = clone(paket["model"]).fit(gabung[paket["fitur"]], gabung["sisa_menit"])
    return {**paket, "model": model}, dipakai


def replay(paket, a):
    df = baca_csv(a.replay)
    sid = df["session_id"].iloc[0]
    if a.kadar_air_awal is None:
        if sid not in KADAR_AIR_AWAL:
            sys.exit(f"Kadar air awal {sid} tidak diketahui. Isi --kadar-air-awal.")
        a.kadar_air_awal = KADAR_AIR_AWAL[sid]
    if not a.model_final:
        paket, dipakai = model_tanpa(sid, os.path.dirname(os.path.abspath(a.replay)), paket)
    df = bersihkan_selesai(df)
    d = buat_fitur(siapkan_dasar(df), float(df["berat_awal_g"].iloc[0]), a.kadar_air_awal)
    w_awal = float(df["berat_awal_g"].iloc[0])
    w_target = w_awal * (1 - paket["target_susut"])

    label = None
    if "berat_akhir_g" in df and pd.notna(df["berat_akhir_g"].iloc[0]):
        label = jam_selesai(w_awal, float(df["berat_akhir_g"].iloc[0]), a.kadar_air_awal,
                            d["menit"].iloc[-1], paket["target_susut"])

    print(f"REPLAY {df['session_id'].iloc[0]} | berat awal {w_awal:.0f} g | target {w_target:.1f} g "
          f"(susut {paket['target_susut'] * 100:.1f}%) | model {MODEL_VERSION}")
    if a.model_final:
        print("Catatan: model final ikut dilatih dengan sesi ini, jadi selisihnya BUKAN ukuran akurasi.")
    else:
        print(f"Model uji: dilatih ulang tanpa {sid}, hanya dari {', '.join(dipakai)}. "
              "Sesi ini benar-benar baru bagi model (sama dengan uji di notebook bagian 7).")
    print(f"{'menit':>6} {'suhu':>5} {'soil_mv':>7} {'rpm':>5} {'sisa_prediksi':>13} {'sisa_label':>10} {'selisih':>7}  status")
    galat = []
    for i in range(len(d)):
        r = d.iloc[: i + 1]
        sisa = prediksi(paket, r)
        m = r["menit"].iloc[-1]
        teks_label, teks_selisih = "-", "-"
        if label is not None and m <= label:
            sisa_label = label - m
            galat.append(abs(sisa - sisa_label))
            teks_label, teks_selisih = f"{sisa_label:.1f}", f"{sisa - sisa_label:+.1f}"
        status = "TARGET TERCAPAI" if sisa <= 0.5 else ""
        if i % a.setiap == 0 or i == len(d) - 1:
            x = r.iloc[-1]
            print(f"{m:6.1f} {x['suhu']:5.1f} {x['soil_mv']:7.0f} {x['rpm']:5.1f} {sisa:13.1f} {teks_label:>10} {teks_selisih:>7}  {status}")
            time.sleep(a.jeda)
    if galat:
        print(f"Rata-rata selisih absolut sampai target: {np.mean(galat):.2f} menit ({len(galat)} baris)")


# ---------------- mode live (Firebase) ----------------
def load_env():
    for p in (os.path.join(FOLDER, ".env"), os.path.join(FOLDER, "..", "database", ".env")):
        if os.path.exists(p):
            for line in open(p, encoding="utf-8"):
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
            return


class Firebase:
    def __init__(self, api_key, db_url, email, password):
        import requests
        self.rq, self.db, self.key, self.email, self.pw = requests, db_url.rstrip("/"), api_key, email, password
        self.login()

    def login(self):
        r = self.rq.post(f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={self.key}",
                         json={"email": self.email, "password": self.pw, "returnSecureToken": True}, timeout=15)
        if r.status_code != 200:
            sys.exit(f"Login akun ML gagal ({r.status_code}). Periksa FIREBASE_ML_EMAIL dan FIREBASE_ML_PASSWORD di .env.")
        self.tok, self.sejak = r.json()["idToken"], time.time()

    def _u(self, path):
        if time.time() - self.sejak > 50 * 60:
            self.login()
        return f"{self.db}/{path}.json?auth={self.tok}"

    def get(self, path):
        r = self.rq.get(self._u(path), timeout=15)
        r.raise_for_status()
        return r.json()

    def put(self, path, body):
        r = self.rq.put(self._u(path), json=body, timeout=15)
        if r.status_code in (401, 403):
            sys.exit(f'Akun ini tidak boleh menulis "{path}". Pakai akun ML (lihat database/database.rules.json).')
        r.raise_for_status()


def readings_ke_df(readings, start_time):
    baris = []
    for ts, r in sorted(((int(k), v) for k, v in (readings or {}).items() if str(k).isdigit()), key=lambda x: x[0]):
        if not isinstance(r, dict) or "soil_mv" not in r:
            continue
        baris.append({"ts": ts, "waktu_detik": ts - start_time,
                      **{k: r.get(k, np.nan) for k in ["temp_1", "temp_2", "temp_3", "rh_1", "rh_2", "rh_3", "soil_mv", "rpm"]},
                      "heater_on": r.get("heater_on", False)})
    df = pd.DataFrame(baris)
    if df.empty:
        return df
    df = df.dropna(subset=["temp_1", "temp_2", "temp_3"], how="all")
    return df[df["waktu_detik"] > 0].reset_index(drop=True)


def live(paket, a):
    load_env()
    need = ["FIREBASE_API_KEY", "FIREBASE_DB_URL", "FIREBASE_ML_EMAIL", "FIREBASE_ML_PASSWORD"]
    if any(not os.environ.get(k) for k in need):
        sys.exit("Isi " + ", ".join(need) + " di ml/.env (lihat ml/.env.example).")
    fb = Firebase(*(os.environ[k] for k in need))
    print(f"Login akun ML berhasil. Model {MODEL_VERSION}. Cek data tiap {a.interval} detik. Ctrl+C untuk berhenti.")

    terakhir = {}
    while True:
        try:
            sid = fb.get("active_session")
            sesi = fb.get(f"sessions/{sid}") if isinstance(sid, str) and sid else None
            if not sesi or sesi.get("status") != "run":
                print("Menunggu sesi berjalan...", end="\r")
            elif not sesi.get("initial_weight_g") or not sesi.get("initial_moisture_pct"):
                print(f"Sesi {sid}: berat awal atau kadar air awal belum diisi, prediksi dilewati.")
            else:
                df = readings_ke_df(fb.get(f"readings/{sid}"), int(sesi.get("start_time", 0)))
                if df.empty:
                    print(f"Sesi {sid}: belum ada pembacaan sensor.", end="\r")
                elif df["ts"].iloc[-1] != terakhir.get(sid):
                    w0, m0 = float(sesi["initial_weight_g"]), float(sesi["initial_moisture_pct"])
                    d = buat_fitur(siapkan_dasar(df), w0, m0)
                    sisa = prediksi(paket, d)
                    ts = int(df["ts"].iloc[-1])
                    hasil = {"remaining_time_min": round(sisa, 1),
                             "predicted_final_weight_g": round(w0 * (1 - paket["target_susut"]), 1),
                             "target_reached": sisa <= 0.5,
                             "model_version": MODEL_VERSION,
                             "based_on_reading_ts": ts}
                    fb.put(f"predictions/{sid}/{ts}", hasil)
                    terakhir[sid] = ts
                    print(f"{time.strftime('%H:%M:%S')} {sid} | menit {d['menit'].iloc[-1]:5.1f} | suhu {d['suhu'].iloc[-1]:4.1f} "
                          f"| soil {d['soil_mv'].iloc[-1]:4.0f} mV | sisa {sisa:5.1f} menit" + ("  TARGET TERCAPAI" if hasil["target_reached"] else ""))
        except KeyboardInterrupt:
            raise
        except Exception as e:
            print(f"{time.strftime('%H:%M:%S')} gagal: {e}. Dicoba lagi.")
        time.sleep(a.interval)


def main():
    ap = argparse.ArgumentParser(description="Inferensi sisa waktu pengeringan gabah")
    ap.add_argument("--replay", metavar="CSV", help="putar ulang sesi dari CSV ekspor dashboard (tanpa Firebase)")
    ap.add_argument("--kadar-air-awal", type=float, help="kadar air awal sesi (%%). S01/S06/S07/S08 sudah diketahui")
    ap.add_argument("--model-final", action="store_true", help="replay memakai model final (sesi ini ikut dilatih, tidak jujur)")
    ap.add_argument("--jeda", type=float, default=0.05, help="detik jeda antar baris saat replay (default 0.05)")
    ap.add_argument("--setiap", type=int, default=4, help="tampilkan tiap N baris saat replay (default 4 = tiap 1 menit)")
    ap.add_argument("--interval", type=int, default=INTERVAL_S, help="detik antar pengecekan Firebase (default 15)")
    a = ap.parse_args()

    paket = joblib.load(MODEL_PATH)
    if a.replay:
        replay(paket, a)
    else:
        try:
            live(paket, a)
        except KeyboardInterrupt:
            print("\nBerhenti.")


if __name__ == "__main__":
    main()
