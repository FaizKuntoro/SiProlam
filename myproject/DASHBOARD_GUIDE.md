# Dashboard Visualisasi Evaluasi - User Guide

Dashboard interaktif berbasis Streamlit untuk visualisasi hasil evaluasi model prediksi harga emas.

## Screenshot Fitur

Dashboard memiliki 4 tab utama:

### 1️⃣ Tab: Metrik Evaluasi

Menampilkan 4 metrik utama dalam format kartu interaktif:

- **MAPE (%)** - dengan label Excellent/Good/Poor otomatis
- **RMSE** - Root Mean Squared Error
- **MAE** - Mean Absolute Error  
- **R² Score** - Goodness of fit

Plus interpretasi otomatis dalam bahasa Indonesia.

### 2️⃣ Tab: Plot Actual vs Predicted

- Grafik line chart perbandingan harga aktual vs prediksi
- Axis X bisa berupa tanggal (jika ada kolom `date`) atau index
- Title menampilkan nilai MAPE
- Tombol download untuk save plot sebagai PNG

### 3️⃣ Tab: Analisis Risiko

Tampilan komprehensif analisis risiko bisnis:

- **Ringkasan Risiko**: Expected Return, Risk Sigma, Risk Ratio, P10/P90
- **Rekomendasi**: BUY/HOLD/SELL dengan color coding:
  - 🟢 **GREEN** (LOW) → BUY
  - 🟡 **YELLOW** (MEDIUM) → HOLD
  - 🔴 **RED** (HIGH) → SELL
- **Histogram distribusi** future predictions dengan marker P10/Mean/P90

### 4️⃣ Tab: Distribusi Error

Analisis mendalam error model:

- **Histogram Error Absolut** - distribusi selisih (Actual - Predicted)
- **Histogram Error Persentase** - distribusi error dalam persen
- **Residual Plot** - scatter plot untuk deteksi heteroskedastisitas

## Format CSV yang Didukung

### Format Minimal (untuk evaluasi saja)

```csv
date,actual,predicted
2025-12-01,1000000,995000
2025-12-02,1005000,1002000
...
```

### Format Lengkap (evaluasi + risk analysis)

```csv
date,actual,predicted,future_pred
2025-12-01,1000000,995000,
2025-12-02,1005000,1002000,
...
2025-12-20,1050000,1048000,
,,,1055000
,,,1060000
...
```

Kolom yang **wajib**:
- `actual` - harga aktual (untuk evaluasi)
- `predicted` - harga prediksi (untuk evaluasi)

Kolom **opsional**:
- `date` - untuk axis X plot (lebih readable)
- `future_pred` - untuk analisis risiko masa depan

## Cara Penggunaan Step-by-Step

### A) Menggunakan Data Sample (Quick Test)

1. Jalankan dashboard:
   ```bat
   run_dashboard.bat
   ```

2. Di sidebar, pilih **"Data Contoh (Demo)"**

3. Dashboard akan auto-generate data sintetis dan menampilkan semua 4 tab

4. Explore setiap tab untuk memahami fitur

### B) Upload Data Real

1. Jalankan dashboard:
   ```bat
   run_dashboard.bat
   ```

2. Di sidebar, pilih **"Upload CSV"**

3. Klik tombol **"Pilih file CSV"**

4. Upload salah satu file:
   - `myproject/sample_evaluation_data.csv` (evaluasi dasar)
   - `myproject/sample_data_with_forecast.csv` (evaluasi + risk)
   - File CSV custom Anda sendiri (sesuai format)

5. Dashboard otomatis membaca dan visualisasi

6. **Download hasil**: Di Tab "Plot Actual vs Predicted", klik tombol "Download Plot (PNG)"

## Tips & Best Practices

### 📌 Untuk Presentasi/Laporan

1. Gunakan **Tab Metrik** untuk slide overview performa
2. Ambil screenshot **Tab Plot** untuk visualisasi trend
3. Gunakan **Tab Risiko** untuk slide rekomendasi bisnis
4. **Tab Error** untuk slide validasi model (audience teknis)

### 📌 Troubleshooting

**Problem**: Dashboard tidak menampilkan Tab Risiko

**Solution**: Pastikan CSV memiliki kolom `future_pred` dengan nilai (tidak semua NaN)

---

**Problem**: Error "CSV harus memiliki kolom 'actual' dan 'predicted'"

**Solution**: Cek nama kolom di CSV. Harus **exact match** (lowercase): `actual`, `predicted`

---

**Problem**: Plot X-axis berantakan (tanggal overlapping)

**Solution**: Ini normal jika data banyak. Zoom in menggunakan fitur interaktif Streamlit.

---

**Problem**: MAPE sangat besar (>100%)

**Solution**: 
- Cek apakah ada nilai `actual` yang sangat kecil (mendekati 0)
- MAPE sensitif terhadap nilai kecil
- Pertimbangkan pakai MAE/RMSE sebagai metrik utama

### 📌 Workflow Rekomendasi

1. **Evaluasi bulanan**: Upload data aktual vs prediksi bulan lalu
2. **Cek MAPE**: Harus < 10% untuk dianggap reliable
3. **Analisis Risiko**: Upload forecast 1-2 minggu ke depan
4. **Keputusan**: Ikuti rekomendasi BUY/HOLD/SELL sesuai Risk Category
5. **Dokumentasi**: Download plot + screenshot metrik untuk laporan

## Advanced: Integrasi dengan Backend Django

Dashboard ini standalone (tidak terintegrasi otomatis dengan Django).

Untuk integrasi:

1. **Export data dari Django** ke CSV via management command
2. **Upload CSV** ke dashboard Streamlit
3. Atau: Buat endpoint API di Django yang return JSON, lalu modifikasi dashboard untuk fetch via API

Contoh export Django ke CSV:

```python
# myproject/management/commands/export_predictions.py
import csv
from django.core.management.base import BaseCommand
from api.models import GoldPrice  # sesuaikan model Anda

class Command(BaseCommand):
    def handle(self, *args, **options):
        with open('latest_predictions.csv', 'w', newline='') as f:
            writer = csv.writer(f)
            writer.writerow(['date', 'actual', 'predicted'])
            for record in GoldPrice.objects.all():
                writer.writerow([record.date, record.actual, record.predicted])
        self.stdout.write("CSV exported!")
```

Jalankan: `python manage.py export_predictions`

## FAQ

**Q: Apakah bisa run dashboard bersamaan dengan Django backend?**

A: Ya, dashboard Streamlit default di port 8501, Django di 8000. Bisa jalan bersamaan.

---

**Q: Apakah perlu restart dashboard setiap kali upload CSV baru?**

A: Tidak. Cukup upload file baru via sidebar, dashboard otomatis refresh.

---

**Q: Bisakah dashboard ini deployed ke server?**

A: Ya. Gunakan Streamlit Cloud (gratis) atau deploy manual ke VPS dengan `streamlit run --server.port 80`

---

**Q: Bagaimana cara export semua plot sekaligus?**

A: Saat ini hanya Tab "Plot" yang punya download button. Untuk tab lain, gunakan screenshot (Windows: Win+Shift+S).

## Credits

Built with:
- Streamlit (dashboard framework)
- Matplotlib (plotting)
- Pandas + NumPy (data processing)
- Custom `evaluation_system.py` module
