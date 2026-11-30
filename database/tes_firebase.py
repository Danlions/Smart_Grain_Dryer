# Tes koneksi Firebase Realtime Database lewat REST API.
# Langkah: login (Email/Password) -> tulis -> baca -> hapus.

# Persiapan:
#     pip install requests

# Isi kredensial lewat file .env (salin dari .env.example) atau environment variable.
# JANGAN upload file ini ke repositori publik setelah kredensial diisi.

import os
import time
import requests

def _load_env(path=None):
    """Baca file .env sederhana (KEY=VALUE) tanpa library tambahan."""
    candidates = [path] if path else [os.path.join(os.path.dirname(__file__), ".env"), ".env"]
    for c in candidates:
        if c and os.path.exists(c):
            for line in open(c, encoding="utf-8"):
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
            return


_load_env()

API_KEY = os.environ.get("FIREBASE_API_KEY", "ISI_WEB_API_KEY")
DB_URL = os.environ.get("FIREBASE_DB_URL", "https://NAMA-PROJECT-default-rtdb.asia-southeast1.firebasedatabase.app").rstrip("/")
EMAIL = os.environ.get("FIREBASE_EMAIL", "ISI_EMAIL_AKUN_SKRIP")
PASSWORD = os.environ.get("FIREBASE_PASSWORD", "ISI_PASSWORD")

TEST_PATH = "readings/TES"  # node uji, dihapus lagi di akhir


def login():
    url = f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={API_KEY}"
    r = requests.post(url, json={"email": EMAIL, "password": PASSWORD, "returnSecureToken": True}, timeout=15)
    if r.status_code != 200:
        print("GAGAL login:", r.status_code, r.text)
        print("Cek: Web API Key, Email/Password sudah diaktifkan di Authentication, email dan password benar.")
        raise SystemExit(1)
    print("1. Login berhasil")
    return r.json()["idToken"]


def main():
    token = login()
    ts = int(time.time())
    data = {
        "suhu_1": 40.1, "suhu_2": 40.5, "suhu_3": 39.8,
        "rh_1": 55.0, "rh_2": 54.2, "rh_3": 56.1,
        "lux": None, "berat_g": 1000.0, "rpm": 30,
        "heater_on": True, "fan_on": True, "motor_on": True,
        "sensor_status": "OK",
    }

    # Tulis
    r = requests.put(f"{DB_URL}/{TEST_PATH}/{ts}.json?auth={token}", json=data, timeout=15)
    if r.status_code != 200:
        print("GAGAL tulis:", r.status_code, r.text)
        print("Cek: Database URL benar dan aturan (Rules) sudah di-Publish.")
        raise SystemExit(1)
    print("2. Tulis berhasil")

    # Baca
    r = requests.get(f"{DB_URL}/{TEST_PATH}/{ts}.json?auth={token}", timeout=15)
    print("3. Baca berhasil:", r.json())

    # Cek tanpa login harus ditolak (membuktikan database tidak terbuka untuk publik)
    r = requests.get(f"{DB_URL}/{TEST_PATH}.json", timeout=15)
    if r.status_code in (401, 403):
        print("4. Akses tanpa login ditolak (benar, database tidak publik)")
    else:
        print("4. PERINGATAN: akses tanpa login berhasil. Periksa tab Rules di Firebase.", r.status_code)

    # Hapus data uji
    requests.delete(f"{DB_URL}/{TEST_PATH}.json?auth={token}", timeout=15)
    print("5. Data uji dihapus")


if __name__ == "__main__":
    main()
