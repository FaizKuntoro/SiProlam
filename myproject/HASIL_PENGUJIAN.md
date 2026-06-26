# Hasil Pengujian Sistem Prediksi Harga Emas (Draft)

Dokumen ini merangkum hasil pengujian fungsional dan evaluasi performa model selama fase pilot.
Silakan sesuaikan angka dan lampiran file data dengan hasil nyata.

## 1. Tujuan Pengujian
- Memvalidasi akurasi prediksi terhadap data aktual.
- Mengukur stabilitas model di jangka pendek (1H/1D) dan jangka menengah (1W).
- Mengidentifikasi bug, perbaikan kebutuhan fitur, dan mengumpulkan umpan balik pengguna.

## 2. Lingkungan Pengujian
- Periode: contoh 4 minggu (pilot).
- Data: historical price feed harian + sampel intraday (CSV: `sample_metrics.csv`).
- Versi kode: branch `main` pada repository lokal (lihat `myproject/`).
- Library utama: Python 3.10+, numpy, pandas, scikit-learn, xgboost, streamlit.

## 3. Metodologi
1. Siapkan dataset evaluasi (train/validation/test split bila relevan).
2. Jalankan model prediksi untuk horizon 1H, 1D, 1W.
3. Hitung metrik evaluasi menggunakan `evaluation_system.evaluate_model` (MAPE, RMSE, MAE, R2, sMAPE, dll).
4. Catat hasil per-horizon dan per-window (mis. rolling 7/30 hari).
5. Jalankan uji end-to-end: ingestion → prediksi → dashboard rendering → alert.
6. Kumpulkan user feedback (kuesioner singkat) dari pengguna inti.

## 4. Kasus Uji (Test Cases)
- TC-01: Validasi format CSV (kolom `date`,`actual`,`predicted`).
- TC-02: Perhitungan metrik dasar (MAPE/RMSE/MAE/R2) konsisten dengan skrip referensi.
- TC-03: Visualisasi di dashboard (plot, hist, residuals) muncul tanpa error.
- TC-04: Alert threshold firing ketika perubahan > ambang.
- TC-05: Respons sistem terhadap missing value (tidak crash, beri peringatan).

## 5. Hasil Pengujian (Contoh Ringkasan)
- Dataset evaluasi: 100 sample harian + 30 forecast future (lihat `sample_metrics.csv`).

| Test | Target / Ekspektasi | Hasil (Contoh) | Status |
|---|---|---:|---:|
| TC-01: Format CSV | Terima file valid | Lulus | PASS |
| TC-02: Metrik 1D | MAPE < 20% (target konservatif) | MAPE = 14.2% | PASS |
| TC-02: RMSE 1D | RMSE turun setelah tuning | RMSE = 26000 | PASS |
| TC-03: Dashboard render | Semua plot tampil | Lulus | PASS |
| TC-04: Alert | Alert muncul sesuai threshold | Lulus (beberapa false positives) | PARTIAL |
| TC-05: Missing values | Sistem beri peringatan, lanjutkan | Lulus | PASS |

> Catatan: Hasil di atas adalah contoh dari `sample_metrics.csv`. Untuk laporan riil, lampirkan CSV hasil run dan screenshot dashboard.

## 6. Metrik Performa Detail (Contoh)
- Horizon 1D (validation set):
  - MAPE: 14.2%
  - RMSE: 26,000
  - MAE: 18,400
  - R2: 0.68
  - Directional Accuracy: 63%

- Rolling metrics (window=7 hari):
  - Rolling MAE: naik-turun; puncak error bertepatan dengan hari volatif.
  - Rolling MAPE: rata-rata 12–18%.

## 7. Temuan Perbaikan (Bug/Enhancement)
1. Beberapa false-positive pada alert saat adanya spike intraday (butuh smoothing/kalibrasi threshold).
2. Pengguna butuh opsi notifikasi yang lebih halus (Slack/Email) selain tampilan dashboard.
3. Perlu automated retraining pipeline ketika MAPE melewati ambang tertentu selama 2 minggu berturut-turut.

## 8. Umpan Balik Pengguna (Contoh)
- "Dashboard membantu, tapi notifikasi terlalu sensitif." — Pengguna operasional A.
- "Visualisasi residual sangat berguna untuk meyakinkan manajemen." — Pengguna B.

## 9. Kesimpulan & Rekomendasi
- Hasil pengujian awal menunjukkan model berperforma baik untuk pilot, namun ada area kalibrasi (alert smoothing, retraining schedule).
- Rekomendasi: perluasan pilot ke 2–3 cabang selama 2 bulan, kumpulkan metrik before/after operasional, dan implementasikan retraining otomatis apabila performa menurun.

## 10. Lampiran / Reproduksi
- File metrik contoh: `sample_metrics.csv` (sudah dibuat di folder `myproject/`).
- Untuk menjalankan evaluasi lokal cepat:

```bash
# contoh menjalankan script evaluasi (virtualenv aktif)
python -c "from evaluation_system import evaluate_model; import pandas as pd; df=pd.read_csv('myproject/sample_metrics.csv'); print(df.head())"
```

- Sertakan screenshot dashboard, hasil run scripts, dan CSV lengkap ketika finalizing laporan.
