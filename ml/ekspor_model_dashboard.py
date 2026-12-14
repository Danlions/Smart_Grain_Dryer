"""
Ekspor bobot model final ke dashboard/src/lib/mlModel.json supaya dashboard bisa menghitung
prediksi sisa waktu sendiri, tanpa menjalankan infer.py.

Model final adalah StandardScaler + LinearRegression, jadi cukup disimpan rata-rata, simpangan baku,
koefisien, dan intersep. Jalankan ulang skrip ini setiap kali model_sisa_waktu.joblib diganti:
    python ekspor_model_dashboard.py
"""
import json
import os

import joblib

from infer import MODEL_PATH, MODEL_VERSION

FOLDER = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(FOLDER, "..", "dashboard", "src", "lib", "mlModel.json")


def main():
    paket = joblib.load(MODEL_PATH)
    model = paket["model"]
    scaler, lr = model.named_steps["scaler"], model.named_steps["model"]
    hasil = {
        "_keterangan": "Bobot model final sisa waktu (StandardScaler + LinearRegression) dari ml/model_sisa_waktu.joblib. "
                       "Jangan diedit manual, jalankan ulang ml/ekspor_model_dashboard.py.",
        "versi": MODEL_VERSION,
        "fitur": list(paket["fitur"]),
        "mean": [float(x) for x in scaler.mean_],
        "scale": [float(x) for x in scaler.scale_],
        "coef": [float(x) for x in lr.coef_],
        "intercept": float(lr.intercept_),
        "target_susut": float(paket["target_susut"]),
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(hasil, f, indent=1)
        f.write("\n")
    print("Tersimpan:", os.path.normpath(OUT))


if __name__ == "__main__":
    main()
