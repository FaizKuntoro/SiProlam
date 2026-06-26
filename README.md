# Gold Price Prediction and Decision Support System

Project ini adalah sistem prediksi harga emas dan rekomendasi keputusan (BUY/HOLD/SELL) untuk membantu operasional toko perhiasan.

## Struktur Proyek

- `myproject/` : Backend Django + modul ML/evaluasi
  - `evaluation_system.py` : Modul evaluasi & analisis risiko
  - `streamlit_eval_dashboard.py` : Dashboard visualisasi interaktif
  - `sample_evaluation_data.csv` : File sample data untuk testing
  - `sample_data_with_forecast.csv` : File sample dengan forecast
- `frontend/`  : Frontend React
- `run.bat`    : Menjalankan backend + frontend sekaligus (Windows)
- `run_dashboard.bat` : Menjalankan dashboard Streamlit (Windows)

## Prasyarat

- Windows
- Python (disarankan pakai virtual environment)
- Node.js + npm

## Cara Menjalankan (Windows)

### Opsi 1: Sekali klik (disarankan)

Jalankan:

- `run.bat`

Script ini akan:
- Mengaktifkan virtual environment backend
- Menjalankan Django server di `http://localhost:8000`
- Menjalankan React dev server di `http://localhost:3000`

Catatan:
- `run.bat` akan mencoba mengaktifkan venv dari root project: `..\\.venv\\` lalu `..\\venv\\` (fallback).

### Opsi 2: Manual

#### Backend (Django)

```bat
cd myproject
venv\Scripts\activate
python manage.py runserver
```

Backend aktif di: `http://localhost:8000`

#### Frontend (React)

```bat
cd frontend
npm install
npm start
```

Frontend aktif di: `http://localhost:3000`

## Modul Evaluasi & Rekomendasi Bisnis

File: `myproject/evaluation_system.py`

Modul ini menyediakan:

### 1) `evaluate_model(y_true, y_pred)`

Menghitung metrik regresi:

- **MAPE** (Mean Absolute Percentage Error):

  $$\text{MAPE} = \text{mean}\left(\left|\frac{y_{true} - y_{pred}}{y_{true}}\right|\right) \times 100$$

  Target interpretasi:
  - MAPE < 10% → **Excellent**

- **RMSE** (Root Mean Squared Error):

  $$\text{RMSE} = \sqrt{\text{mean}\left((y_{true}-y_{pred})^2\right)}$$

- **MAE** (Mean Absolute Error):

  $$\text{MAE} = \text{mean}\left(|y_{true}-y_{pred}|\right)$$

- **R2** (R-squared):
  ukuran goodness-of-fit.

Output berupa dictionary:

```python
{"MAPE": ..., "RMSE": ..., "MAE": ..., "R2": ...}
```

Catatan teknis:
- Jika ada `y_true == 0`, MAPE tidak terdefinisi. Implementasi mengabaikan titik tersebut (dianggap NaN) agar tidak terjadi pembagian nol.

### 2) `analyze_risk(predicted_prices)`

Input adalah list/array prediksi harga masa depan.

Komponen perhitungan:

- Expected Return $E(R)$ = mean(prediksi)
- Risk $\sigma$ = standard deviation(prediksi)
- Risk Ratio $Rr$:

  $$Rr = \frac{\sigma}{E(R)}$$

- Confidence level (90% prediction interval) dengan persentil:
  - **P10** = percentile ke-10
  - **P90** = percentile ke-90

Aturan rekomendasi:

- Jika `Rr < 0.5` → Risk **LOW**, rekomendasi **BUY**
- Jika `0.5 <= Rr < 1.0` → Risk **MEDIUM**, rekomendasi **HOLD**
- Jika `Rr >= 1.0` → Risk **HIGH**, rekomendasi **SELL**

Output contoh:

```python
{
  "ExpectedReturn": 123.4,
  "RiskSigma": 5.6,
  "RiskRatio": 0.045,
  "RiskCategory": "LOW",
  "Recommendation": "BUY",
  "P10": 120.1,
  "P90": 127.8
}
```

### 3) `plot_evaluation(y_true, y_pred, dates=None)`

Membuat plot "Actual vs Predicted" menggunakan matplotlib:
- Garis Actual dan Predicted warna berbeda
- Grid + legend
- Judul menampilkan nilai MAPE
- Jika `dates` diberikan, digunakan sebagai sumbu X

## Dokumentasi Hasil Evaluasi (Cara Membaca Output)

Bagian ini menjelaskan bagaimana menginterpretasikan hasil dari `evaluate_model()` dan `analyze_risk()` untuk kebutuhan bisnis toko perhiasan.

### A) Interpretasi Metrik (`evaluate_model`)

Output:

```python
{"MAPE": 7.2, "RMSE": 1500.0, "MAE": 1100.0, "R2": 0.93}
```

Cara membaca:

- **MAPE (%)** = rata-rata error persentase.
  - MAPE < 10% → **Excellent** (target utama)
  - Semakin kecil MAPE, semakin akurat prediksi untuk pengambilan keputusan.
  - MAPE cocok untuk membandingkan performa lintas periode, karena berbentuk persen.

- **MAE** = rata-rata selisih absolut (dalam satuan harga yang sama dengan data).
  - Contoh: MAE = 1100 berarti rata-rata meleset sekitar 1100 (misal Rupiah per gram).
  - Mudah dijelaskan ke non-teknis: “rata-rata meleset segini”.

- **RMSE** = mirip MAE, tetapi menghukum error besar lebih berat (karena kuadrat).
  - Jika RMSE jauh lebih besar dari MAE, berarti ada beberapa prediksi yang meleset besar (outlier error) dan perlu dicek.

- **R2** = seberapa baik variasi data dijelaskan model.
  - Mendekati 1 → model menjelaskan variasi dengan baik.
  - Mendekati 0/negatif → model kurang cocok (atau data/fitur kurang tepat).

Rekomendasi dokumentasi laporan evaluasi (ringkas):
- Laporkan MAPE (utama), lalu MAE/RMSE (skala rupiah), dan R2 sebagai indikator tambahan.
- Sertakan plot `plot_evaluation()` untuk menunjukkan periode mana yang meleset.

### B) Interpretasi Risiko & Rekomendasi (`analyze_risk`)

Output:

```python
{
  "ExpectedReturn": 123.4,
  "RiskSigma": 5.6,
  "RiskRatio": 0.045,
  "RiskCategory": "LOW",
  "Recommendation": "BUY",
  "P10": 120.1,
  "P90": 127.8
}
```

Cara membaca:

- **ExpectedReturn** = rata-rata harga prediksi pada horizon forecast.
- **RiskSigma** = sebaran prediksi (volatilitas). Semakin besar, semakin tidak pasti.
- **RiskRatio = Sigma / ExpectedReturn** = volatilitas relatif.
  - < 0.5 → **LOW** → **BUY** (prediksi stabil, risiko relatif kecil)
  - 0.5 – < 1.0 → **MEDIUM** → **HOLD** (cukup fluktuatif, tunda keputusan agresif)
  - ≥ 1.0 → **HIGH** → **SELL** (ketidakpastian tinggi, hindari menambah stok / kurangi eksposur)

- **P10** dan **P90** = interval prediksi 90% berbasis persentil.
  - Interpretasi praktis: “Dengan keyakinan kasar 90%, harga diperkirakan berada di rentang [P10, P90].”
  - Semakin lebar rentang P90-P10, semakin tinggi ketidakpastian.

Saran penulisan hasil untuk pemilik toko:
- Tulis 3 poin: (1) MAPE bulan ini, (2) rentang harga P10–P90, (3) rekomendasi BUY/HOLD/SELL + alasan singkat (RiskCategory).

### C) Contoh Membuat “Ringkasan Evaluasi”

Contoh alur minimal (misalnya setelah mendapatkan `y_true` dan `y_pred` dari pipeline kamu):

```python
from myproject.evaluation_system import evaluate_model, analyze_risk

metrics = evaluate_model(y_true, y_pred)

risk = analyze_risk(future_predictions)  # future_predictions = array prediksi horizon ke depan

summary = {"metrics": metrics, "risk": risk}
print(summary)
```

## Unit Test

Unit test ada di file yang sama: `myproject/evaluation_system.py`.

Menjalankan test:

```bat
.venv\Scripts\python.exe -m unittest -v myproject.evaluation_system
```

Atau jika venv aktif:

```bat
python -m unittest -v myproject.evaluation_system
```

## Dashboard Visualisasi Evaluasi (Streamlit)

File: `myproject/streamlit_eval_dashboard.py`

📘 **[Baca panduan lengkap dashboard →](myproject/DASHBOARD_GUIDE.md)**

Dashboard interaktif untuk visualisasi hasil evaluasi model dengan fitur:

### Fitur Dashboard

1. **📈 Metrik Evaluasi** - Tampilan metrik MAPE, RMSE, MAE, R² dengan interpretasi otomatis
2. **📊 Plot Actual vs Predicted** - Grafik interaktif perbandingan harga aktual vs prediksi
3. **⚠️ Analisis Risiko** - Visualisasi Risk Ratio, P10/P90, dan rekomendasi BUY/HOLD/SELL
4. **📉 Distribusi Error** - Histogram error dan residual plot untuk analisis lebih dalam

### Cara Menjalankan Dashboard

**Opsi 1: Sekali klik (Windows)**

Double-click file:
```
run_dashboard.bat
```

Dashboard otomatis terbuka di browser: `http://localhost:8501`

**Opsi 2: Manual**

1. Pastikan venv aktif dan dependencies sudah terinstall (streamlit, seaborn)
2. Jalankan command:

```bat
cd myproject
streamlit run streamlit_eval_dashboard.py
```

Dashboard akan terbuka otomatis di browser: `http://localhost:8501`

### Menggunakan Dashboard

**Opsi 1: Upload CSV**
- Siapkan file CSV dengan kolom:
  - `date` (opsional) - tanggal observasi
  - `actual` - harga aktual
  - `predicted` - harga prediksi
  - `future_pred` (opsional) - prediksi masa depan untuk risk analysis
- Upload file via sidebar
- Dashboard otomatis menampilkan semua visualisasi

File sample CSV tersedia di `myproject/`:
- `sample_evaluation_data.csv` - Data evaluasi sederhana (50 rows)
- `sample_data_with_forecast.csv` - Data + future predictions (80 rows)

**Opsi 2: Data Demo**
- Pilih "Data Contoh (Demo)" di sidebar
- Dashboard akan generate data sintetis untuk demonstrasi fitur

### Quick Start Test Dashboard

```bat
cd myproject
streamlit run streamlit_eval_dashboard.py
```

Lalu upload file `sample_data_with_forecast.csv` untuk melihat semua fitur (metrik + risk analysis).

### Screenshot Fitur (Ringkasan)

- **Tab Metrik**: Kartu metrik berwarna dengan delta indicator (Excellent/Good/Poor)
- **Tab Plot**: Grafik line chart dengan download button (PNG)
- **Tab Risiko**: Risk category dengan color coding (🟢 LOW / 🟡 MEDIUM / 🔴 HIGH)
- **Tab Error**: Histogram + scatter residual plot untuk validasi model
