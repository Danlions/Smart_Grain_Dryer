"""
Simulator ESP32 (+ opsional ML) untuk menguji dashboard TANPA hardware.  ** SEMUA DATANYA DUMMY **

Skrip ini berpura-pura menjadi ESP32: membaca sesi aktif yang dibuat dari dashboard, lalu menulis pembacaan
sensor, status perangkat, dan peristiwa ke Firebase sampai berat target tercapai. Dengan kredensial akun ML
(opsional) ia juga menulis prediksi tiruan. Model pengeringannya sama dengan simulasi di dashboard.

PENTING
- Data dummy TIDAK BOLEH dipakai untuk training model atau dilaporkan sebagai hasil pengukuran.
- Skrip menolak berjalan kecuali batch sesi bernama diawali "DUMMY" (supaya data asli tidak tercemar).
- Setelah selesai, hapus data dummy (lihat --bersih dan catatan di akhir skrip).

Cara pakai
  1. Di dashboard (login akun dashboard), klik "Mulai sesi baru". Beri batch nama DUMMY-01,
     kadar air awal 28, berat awal 900.
  2. Di folder database/, isi .env (akun ESP32; akun ML opsional, lihat .env.example), lalu:
        python simulasi_esp32.py
     Contoh lain:
        python simulasi_esp32.py --gangguan sensor      # sensor SHT31 #3 rusak sebentar
        python simulasi_esp32.py --gangguan overheat    # suhu melewati batas sebentar
        python simulasi_esp32.py --kecepatan 10         # tiap pembacaan = 10 menit simulasi (lebih cepat)
  3. Hentikan kapan saja dengan Ctrl+C.
"""
import argparse
import math
import os
import random
import sys
import time

import requests

ME, TG = 8.0, 14.0  # kadar air kesetimbangan dan target (%), sama dengan dashboard/src/lib/sim.js
DEV = 'esp32_1'


def load_env():
    """Baca .env sederhana (KEY=VALUE) dari folder skrip atau folder kerja. Tanda kutip dibuang."""
    for p in (os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env'), '.env'):
        if os.path.exists(p):
            for line in open(p, encoding='utf-8'):
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    k, v = line.split('=', 1)
                    os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
            return


class Fb:
    """Klien REST Firebase untuk satu akun."""

    def __init__(self, api_key, db_url, email, password, nama):
        self.db, self.nama = db_url.rstrip('/'), nama
        r = requests.post(f'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={api_key}',
                          json={'email': email, 'password': password, 'returnSecureToken': True}, timeout=15)
        if r.status_code != 200:
            sys.exit(f'Login akun {nama} gagal ({r.status_code}). Periksa email dan password di .env.')
        self.tok = r.json()['idToken']

    def _u(self, path):
        return f'{self.db}/{path}.json?auth={self.tok}'

    def _chk(self, r, path):
        if r.status_code in (401, 403):
            sys.exit(f'Akun {self.nama} tidak boleh menulis/membaca "{path}" (aturan database). '
                     'Pastikan akun yang dipakai sesuai peran (esp32 untuk readings, ml untuk predictions).')
        if r.status_code >= 300:
            sys.exit(f'Gagal ({r.status_code}) pada "{path}": {r.text[:200]}')
        return r.json()

    def get(self, path):
        return self._chk(requests.get(self._u(path), timeout=15), path)

    def put(self, path, body):
        return self._chk(requests.put(self._u(path), json=body, timeout=15), path)

    def delete(self, path):
        return self._chk(requests.delete(self._u(path), timeout=15), path)


def rate(T, heater, fan, motor):
    """Laju penurunan kadar air per menit simulasi (sama dengan kr() di sim.js)."""
    if not heater:
        return 0.0004 * (1 if motor else .6)
    return 0.004 * (T / 52) ** 2 * (1 if motor else .6) * (1 if fan else .7)


def main():
    ap = argparse.ArgumentParser(description='Simulator ESP32 (data dummy)')
    ap.add_argument('--interval', type=float, default=3.0, help='detik antar pembacaan (default 3, sama dengan ESP32 asli)')
    ap.add_argument('--kecepatan', type=float, default=3.0, help='menit simulasi per pembacaan (default 3)')
    ap.add_argument('--gangguan', choices=['sensor', 'overheat'], help='sisipkan satu gangguan untuk uji tampilan')
    ap.add_argument('--yakin', action='store_true', help='izinkan sesi yang batch-nya tidak diawali DUMMY (tidak disarankan)')
    ap.add_argument('--bersih', metavar='SID', help='hapus data dummy sesi SID (readings, events, predictions) lalu keluar')
    a = ap.parse_args()

    load_env()
    key, db = os.environ.get('FIREBASE_API_KEY'), os.environ.get('FIREBASE_DB_URL')
    if not key or not db:
        sys.exit('Isi FIREBASE_API_KEY dan FIREBASE_DB_URL di database/.env')
    esp = Fb(key, db, os.environ.get('FIREBASE_EMAIL', ''), os.environ.get('FIREBASE_PASSWORD', ''), 'esp32')
    ml = None
    if os.environ.get('FIREBASE_ML_EMAIL'):
        ml = Fb(key, db, os.environ['FIREBASE_ML_EMAIL'], os.environ.get('FIREBASE_ML_PASSWORD', ''), 'ml')

    if a.bersih:
        sid = a.bersih
        meta = esp.get(f'sessions/{sid}') or {}
        if not str(meta.get('batch_id', '')).startswith('DUMMY') and not a.yakin:
            sys.exit(f'Sesi {sid} bukan batch DUMMY. Tidak dihapus.')
        for p in (f'readings/{sid}', f'events/{sid}', f'device_status/{DEV}'):
            esp.delete(p); print('dihapus', p)
        if ml:
            ml.delete(f'predictions/{sid}'); print('dihapus', f'predictions/{sid}')
        else:
            print(f'predictions/{sid} tidak dihapus (tidak ada akun ML di .env). Hapus lewat Firebase console.')
        print(f'Terakhir, hapus sessions/{sid} dan active_session lewat Firebase console.')
        return

    sid = esp.get('active_session')
    if not sid:
        sys.exit('Belum ada sesi aktif. Mulai sesi dari dashboard dulu (batch bernama DUMMY-01).')
    meta = esp.get(f'sessions/{sid}') or {}
    if meta.get('status') != 'run':
        sys.exit(f'Sesi {sid} berstatus "{meta.get("status")}", bukan berjalan. Mulai sesi baru dari dashboard.')
    if not str(meta.get('batch_id', '')).startswith('DUMMY') and not a.yakin:
        sys.exit(f'Batch sesi {sid} adalah "{meta.get("batch_id")}". Demi keamanan data, simulator hanya untuk batch berawalan DUMMY.')
    m0, w0 = float(meta['initial_moisture_pct']), float(meta['initial_weight_g'])
    wd = w0 * (1 - m0 / 100)
    wt = float(meta.get('target_weight_g') or wd / (1 - TG / 100))
    t0 = int(meta.get('start_time') or time.time())
    print(f'Simulasi sesi {sid} (batch {meta.get("batch_id")}): KA awal {m0}%, berat {w0} g, target {wt:.1f} g. Ctrl+C untuk berhenti.')

    M, T, n, dt = m0, 30.0, 0, a.kecepatan
    try:
        while True:
            cur = esp.get(f'sessions/{sid}') or {}
            if cur.get('status') != 'run' or esp.get('active_session') != sid:
                print('Sesi dihentikan dari dashboard. Selesai.'); break
            cmd = esp.get(f'commands/{DEV}') or {}
            manual = cmd.get('mode') == 'manual'
            heater, fan, motor = (cmd.get('heater', True), cmd.get('fan', True), cmd.get('motor', True)) if manual else (True, True, True)

            overheat = a.gangguan == 'overheat' and 12 <= n < 14
            if overheat:
                T, heater = 61.0, False
            else:
                T += ((52 if heater else 30) - T) * .25
            M = ME + (M - ME) * math.exp(-rate(T, heater, fan, motor) * dt)
            w = wd / (1 - M / 100) + random.uniform(-.3, .3)
            ts = t0 + int(round((n + 1) * dt * 60))
            r = 20 + (M - TG) * 3.3
            sensor_rusak = a.gangguan == 'sensor' and 10 <= n < 16
            body = {'temp_1': round(T + .6 + random.uniform(-.2, .2), 1), 'temp_2': round(T + .1 + random.uniform(-.2, .2), 1),
                    'rh_1': round(r, 1), 'rh_2': round(r + 2, 1), 'rh_3': round(r + 3, 1), 'weight_g': round(w, 1), 'rpm': 30 if motor else 0,
                    'heater_on': bool(heater), 'fan_on': bool(fan), 'motor_on': bool(motor), 'sensor_status': 'SHT_FAIL' if sensor_rusak else 'OK'}
            if not sensor_rusak:
                body['temp_3'] = round(T - .6 + random.uniform(-.2, .2), 1)
            esp.put(f'readings/{sid}/{ts}', body)
            esp.put(f'device_status/{DEV}', {'online': True, 'last_seen': int(time.time()), 'weight_g': round(w, 1), 'moisture_pct': round(M + random.uniform(-.3, .3), 1)})
            if overheat and n == 12:
                esp.put(f'events/{sid}/{int(time.time())}_oh', {'ts': ts, 'type': 'overheat', 'temp_c': 61})
            if ml:
                k = rate(T, heater, fan, motor)
                rem = max(0.0, math.log((M - ME) / (TG - ME)) / k) if M > TG and k > .002 else 0
                ml.put(f'predictions/{sid}/{ts}', {'remaining_time_min': round(rem, 1), 'recommended_temp_c': 52, 'est_moisture_pct': round(M, 2),
                                                   'model_version': 'DUMMY', 'based_on_reading_ts': ts})
            print(f'#{n + 1:3d}  menit {(ts - t0) / 60:6.0f}  T={T:5.1f} C  KA={M:5.2f}%  berat={w:7.1f} g' + ('  [sensor rusak]' if sensor_rusak else '') + ('  [overheat]' if overheat else ''))
            n += 1
            if w <= wt:
                esp.put(f'events/{sid}/{int(time.time())}_dn', {'ts': ts, 'type': 'done'})
                esp.put(f'sessions/{sid}/status', 'done')
                esp.put(f'sessions/{sid}/end_time', ts)
                print('Berat target tercapai. Sesi ditandai selesai.'); break
            time.sleep(a.interval)
    except KeyboardInterrupt:
        print('\nDihentikan.')
    finally:
        try:
            esp.put(f'device_status/{DEV}', {'online': False, 'last_seen': int(time.time())})
        except SystemExit:
            pass
    print('Data ini DUMMY. Hapus dengan:  python simulasi_esp32.py --bersih ' + str(sid))


if __name__ == '__main__':
    main()