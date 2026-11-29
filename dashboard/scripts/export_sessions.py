"""Ekspor CSV per sesi dari ekspor JSON Firebase. Data mentah TIDAK diubah; CSV ditulis ke folder export/.

Cara: di Firebase console > Realtime Database > Data, titik tiga di node paling atas > Export JSON.
Pakai:  python scripts/export_sessions.py berkas.json [--training-only]

Bentuk JSON mengikuti docs/data_dictionary.md:
  sessions/{id}: status (run|done|stop), batch_id, initial_weight_g, initial_moisture_pct, start_time, end_time
  readings/{id}/{timestamp_detik}: temp_1..3, rh_1..3, weight_g, sensor_status
Kolom CSV sama dengan unduhan dari dashboard. Label sisa_waktu_menit hanya untuk sesi selesai (done)."""
import csv, json, pathlib, sys

args = [a for a in sys.argv[1:] if not a.startswith('--')]
if not args:
    sys.exit(__doc__)
only_train = '--training-only' in sys.argv
data = json.loads(pathlib.Path(args[0]).read_text(encoding='utf-8')) or {}
out = pathlib.Path('export'); out.mkdir(exist_ok=True)
cols = ['session_id', 'batch', 'waktu_menit', 'suhu_1_c', 'suhu_2_c', 'suhu_3_c', 'rh_rata_pct',
        'berat_g', 'kadar_air_pct', 'sisa_waktu_menit', 'dipakai_training']


def valid(v, lo, hi):
    return v if isinstance(v, (int, float)) and not isinstance(v, bool) and lo <= v <= hi else None


def fmt(v, d):
    return '' if v is None else f'{v:.{d}f}'


for sid, meta in (data.get('sessions') or {}).items():
    status = meta.get('status')
    if only_train and status != 'done':
        continue  # sesi berjalan atau dihentikan tidak dipakai untuk training
    raw = (data.get('readings') or {}).get(sid) or {}
    keys = sorted((k for k in raw if k.lstrip('-').isdigit()), key=int)
    if not keys:
        print('lewati', sid, '(belum ada pembacaan)'); continue
    t0 = meta.get('start_time') or int(keys[0])
    w0, m0 = meta.get('initial_weight_g') or 0, meta.get('initial_moisture_pct') or 0
    dry = w0 * (1 - m0 / 100)  # massa kering = berat awal x (1 - KA awal)
    end = meta.get('end_time')
    t_end = (end - t0) / 60 if end else (int(keys[-1]) - t0) / 60
    with open(out / f'{sid}.csv', 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f); w.writerow(cols)
        for k in keys:
            r = raw[k] or {}
            t = max(0, (int(k) - t0) / 60)
            T = [valid(r.get(f'temp_{i}'), 0, 100) for i in (1, 2, 3)]
            R = [x for x in (valid(r.get(f'rh_{i}'), 0, 100) for i in (1, 2, 3)) if x is not None]
            wt = valid(r.get('weight_g'), 0, 1e6)
            m = max(0, min(100, (1 - dry / wt) * 100)) if wt and dry else None  # kadar air dari berat
            w.writerow([sid, meta.get('batch_id', ''), fmt(t, 2), *[fmt(x, 1) for x in T], fmt(sum(R) / len(R) if R else None, 1),
                        fmt(wt, 1), fmt(m, 2), fmt(max(0, t_end - t), 2) if status == 'done' else '',
                        {'done': 'ya', 'stop': 'tidak'}.get(status, '')])
    print('ditulis', out / f'{sid}.csv')
