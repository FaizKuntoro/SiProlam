# 4.2 Implementasi Sistem — Dokumentasi Coding

Bagian ini mendokumentasikan implementasi kode sumber Sistem Prediksi Harga Emas (SiProlam). Setiap sub-bagian menjelaskan alur kerja kode baris per baris, merujuk file sumber secara langsung, dan memberikan paragraf penjelas mengenai proses yang berjalan di balik layar.

---

## 4.2.1 Implementasi Pemilihan Model XGBoost

**File Sumber:** [train_gold_model.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/train_gold_model.py), [ml_gold.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/api/ml_gold.py), [ml_features.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/ml_features.py), [ml_profiles.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/ml_profiles.py)

### 4.2.1.1 Konfigurasi Hyperparameter Model

```python
# train_gold_model.py, baris 38-48
DEFAULT_MODEL_PARAMS = {
    "n_estimators": 2000,        # Jumlah pohon boosting (iterasi training)
    "learning_rate": 0.01,       # Laju pembelajaran; nilai kecil = konvergensi lebih stabil
    "max_depth": 5,              # Kedalaman maksimum tiap pohon keputusan
    "subsample": 0.7,            # Proporsi sampel yang diambil per iterasi (70%)
    "colsample_bytree": 0.7,     # Proporsi fitur yang digunakan per pohon (70%)
    "reg_lambda": 2.0,           # Regularisasi L2 untuk mencegah overfitting
    "reg_alpha": 0.1,            # Regularisasi L1 untuk sparsity fitur
    "objective": "reg:squarederror",  # Fungsi loss: Squared Error untuk regresi
    "n_jobs": -1,                # Gunakan seluruh core CPU yang tersedia
}
```

**Penjelasan:** Dictionary `DEFAULT_MODEL_PARAMS` mendefinisikan konfigurasi default hyperparameter XGBoost. Nilai `n_estimators=2000` menetapkan batas atas 2000 *boosting rounds* — jumlah pohon keputusan yang dibangun secara sekuensial. `learning_rate=0.01` menggunakan laju pembelajaran rendah agar setiap pohon baru hanya memberikan kontribusi kecil terhadap prediksi akhir, sehingga model belajar lebih gradual dan stabil. `max_depth=5` membatasi kedalaman pohon untuk menyeimbangkan kompleksitas dan generalisasi. `subsample=0.7` dan `colsample_bytree=0.7` menerapkan teknik *bagging* (mengambil 70% sampel dan 70% fitur secara acak per iterasi) agar model lebih robust. Regularisasi `reg_lambda` (L2) dan `reg_alpha` (L1) berfungsi menghukum bobot yang terlalu besar, sehingga mengurangi risiko overfitting.

### 4.2.1.2 Spesifikasi Multi-Model (Swing, Intraday, Weekly)

```python
# api/ml_gold.py, baris 18-40
MODEL_SPECS = {
    "swing": {
        "artifact_prefix": "gold_xgb",       # Nama file model: gold_xgb.json
        "feature_profile": "swing",           # Profil fitur teknikal untuk horizon menengah
        "default_period": "6mo",              # Periode data historis: 6 bulan
        "default_interval": "1h",             # Interval sampling: per jam
        "forecast_steps": 4,                  # Prediksi 4 langkah ke depan (≈ 4 jam)
    },
    "intraday": {
        "artifact_prefix": "gold_xgb_intraday",
        "feature_profile": "intraday",        # Profil fitur untuk perdagangan harian
        "default_period": "60d",              # Periode data: 60 hari
        "default_interval": "30m",            # Interval: per 30 menit
        "forecast_steps": 2,                  # Prediksi 2 langkah (≈ 1 jam)
    },
    "weekly": {
        "artifact_prefix": "gold_xgb_weekly",
        "feature_profile": "weekly",          # Profil fitur untuk horizon mingguan
        "default_period": "10y",              # Periode data: 10 tahun
        "default_interval": "1wk",            # Interval: per minggu
        "forecast_steps": 1,                  # Prediksi 1 langkah (≈ 1 minggu)
    },
}
```

**Penjelasan:** Sistem menggunakan arsitektur *multi-model* dengan tiga spesifikasi yang berbeda sesuai horizon prediksi. Model `swing` dirancang untuk horizon menengah (~4 jam) menggunakan data per jam selama 6 bulan; model `intraday` dioptimalkan untuk prediksi jangka sangat pendek (~1 jam) menggunakan data interval 30 menit selama 60 hari; dan model `weekly` untuk prediksi jangka panjang (~1 minggu) menggunakan data mingguan selama 10 tahun. Setiap spesifikasi menyimpan `artifact_prefix` yang menjadi acuan penamaan file model `.json` dan `_meta.json` pada direktori `models/`.

### 4.2.1.3 Profil Konfigurasi Fitur Teknikal

```python
# ml_profiles.py, baris 5-51
PROFILE_CONFIGS = {
    "swing": {
        "return_windows": [1, 3, 6],        # Window log return: 1, 3, 6 bar
        "roll_windows": [6, 12, 24, 48, 96], # Window rolling stats
        "volume_z_window": 20,               # Window Z-score volume
        "volume_trend_short": 12,            # EMA volume pendek
        "volume_trend_long": 48,             # EMA volume panjang
        "lag_count": 3,                      # Jumlah lag return
        "momentum_windows": [12, 24, 48],    # Window ROC (Rate of Change)
        "ema_fast": 12,                      # EMA cepat (MACD)
        "ema_slow": 26,                      # EMA lambat (MACD)
        "reg_window": 48,                    # Window regresi linier
        "seasonality": True,                 # Aktifkan fitur waktu (sin/cos)
    },
    "intraday": { ... },  # Konfigurasi serupa dengan window lebih pendek
    "weekly": { ... },    # Konfigurasi serupa dengan window lebih panjang
}
```

**Penjelasan:** Setiap profil menentukan parameter numerik yang mengontrol *feature engineering*. Profil `swing` misalnya menggunakan `return_windows=[1,3,6]` yang berarti menghitung *log return* pada jarak 1, 3, dan 6 bar dari harga penutupan. `roll_windows` mendefinisikan ukuran jendela geser (*rolling window*) untuk menghitung statistik seperti Z-score dan volatilitas. `seasonality=True` mengaktifkan fitur cyclical encoding (sin/cos) dari jam dan hari, membantu model menangkap pola periodik dalam harga emas.

### 4.2.1.4 Feature Engineering

```python
# ml_features.py, baris 41-148
def add_features(frame: pd.DataFrame, profile_name: str = "swing") -> pd.DataFrame:
    cfg = get_profile(profile_name)       # Ambil konfigurasi profil
    df = frame.copy()                     # Salin DataFrame agar tidak mengubah original

    # 1. Log Returns — lebih stasioner dari pct_change biasa
    df["log_close"] = np.log(df["close"])
    for ret_window in cfg["return_windows"]:
        df[f"log_return_{ret_window}"] = df["log_close"].diff(ret_window)

    # 2. Rolling Z-Score dan Volatilitas — normalisasi statistik bergerak
    for window in cfg["roll_windows"]:
        mean, std = _rolling_stats(df["close"], window)
        df[f"z_score_{window}"] = (df["close"] - mean) / (std + 1e-9)
        df[f"volatility_{window}"] = std / df["close"]

    # 3. Volume Z-Score — mengukur anomali volume perdagangan
    log_vol = np.log(df["volume"].replace(0, 1))
    vol_mean = log_vol.rolling(cfg["volume_z_window"]).mean()
    vol_std = log_vol.rolling(cfg["volume_z_window"]).std(ddof=0)
    df["volume_z"] = (log_vol - vol_mean) / (vol_std + 1e-9)

    # 4. Lagged Returns — menyimpan informasi autokorelasi
    for lag in range(1, cfg["lag_count"] + 1):
        df[f"lag_return_{lag}"] = df["log_close"].diff(1).shift(lag)

    # 5. RSI (Relative Strength Index) — indikator overbought/oversold
    df["rsi"] = _rsi(df["close"], 14)

    # 6. MACD (Moving Average Convergence Divergence), dinormalisasi oleh harga
    ema_fast = df["close"].ewm(span=cfg["ema_fast"], adjust=False).mean()
    ema_slow = df["close"].ewm(span=cfg["ema_slow"], adjust=False).mean()
    macd_line = ema_fast - ema_slow
    signal_line = macd_line.ewm(span=9, adjust=False).mean()
    df["macd_hist"] = (macd_line - signal_line) / df["close"]

    # 7. ATR (Average True Range), dinormalisasi → NATR
    atr = _atr(df["high"], df["low"], df["close"], 14)
    df["natr"] = atr / df["close"]

    # 8. Bollinger Bands %B — posisi harga dalam band
    bb_mean = df["close"].rolling(20).mean()
    bb_std = df["close"].rolling(20).std(ddof=0)
    df["bb_pct_b"] = (df["close"] - (bb_mean - 2*bb_std)) / (4*bb_std + 1e-9)

    # 9. Rolling Regression Slope — arah tren linier lokal
    # Slope dinormalisasi sebagai persentase perubahan relatif
    ...

    # 10. Seasonality — encoding cyclical (sin/cos jam & hari)
    if cfg.get("seasonality") and "timestamp" in df.columns:
        ts = pd.to_datetime(df["timestamp"], utc=True)
        df["sin_hour"] = np.sin(2 * pi * ts.dt.hour / 24)
        df["cos_hour"] = np.cos(2 * pi * ts.dt.hour / 24)
```

**Penjelasan:** Fungsi `add_features()` adalah inti dari *feature engineering* sistem. Proses dimulai dengan menghitung *log return* pada beberapa jendela waktu — logaritma natural perubahan harga lebih stasioner dibanding persen perubahan biasa, sehingga lebih cocok untuk model ML. Selanjutnya dihitung Z-score (jumlah standar deviasi harga dari rata-rata bergerak) dan rasio volatilitas. Indikator teknikal standar seperti RSI, MACD, ATR, dan Bollinger Bands dimasukkan namun **dinormalisasi oleh harga** agar model tidak sensitif terhadap skala harga absolut. Terakhir, *cyclical encoding* menggunakan fungsi sinus dan kosinus mengubah jam dan hari ke representasi yang bersifat periodik, memungkinkan model menangkap pola waktu tanpa diskontinuitas (misal: jam 23 dekat dengan jam 0).

### 4.2.1.5 Proses Training Model

```python
# train_gold_model.py, baris 67-120
def build_dataset(df, forecast_steps, target_mode="return", feature_profile="swing"):
    df = add_features(df, feature_profile)     # Tambahkan fitur teknikal
    future_price = df["close"].shift(-forecast_steps)  # Geser harga ke masa depan

    if mode == "return":
        df["target"] = np.log(future_price / df["close"])  # Target = log return
    elif mode == "delta":
        df["target"] = future_price - df["close"]          # Target = selisih harga

    df.dropna(inplace=True)                    # Hapus baris dengan nilai NaN
    feature_cols = [col for col in df.columns  # Pilih kolom fitur (bukan OHLCV/target)
                    if col not in {"timestamp","target","open","high","low","close","volume"}]
    X = df[feature_cols].values.astype("float32")
    y = df["target"].values.astype("float32")
    return X, y, feature_cols


def train_model(X, y, seed=42, params=None):
    # Bagi data 80% training : 20% testing secara kronologis (shuffle=False)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, shuffle=False)

    model = XGBRegressor(random_state=seed, early_stopping_rounds=50, **model_params)
    model.fit(
        X_train, y_train,
        eval_set=[(X_train, y_train), (X_test, y_test)],  # Pantau loss train & test
        verbose=False
    )

    preds = model.predict(X_test)              # Prediksi pada data uji
    mae = float(mean_absolute_error(y_test, preds))  # Hitung MAE
    r2 = float(r2_score(y_test, preds))              # Hitung R² Score
    # Hitung akurasi arah (prediksi naik vs turun)
    directional = float((np.sign(preds[mask]) == np.sign(y_test[mask])).mean())
    return model, {"mae": mae, "r2": r2, "directional_accuracy": directional}
```

**Penjelasan:** Proses training dimulai dengan `build_dataset()` yang menyiapkan matriks fitur `X` dan vektor target `y`. Target dihitung sebagai *log return* (`log(harga_masa_depan / harga_sekarang)`) — pendekatan ini bersifat simetris dan aditif sehingga lebih stabil secara numerik untuk model regresi. Data kemudian dibagi secara kronologis (80:20) tanpa pengacakan (`shuffle=False`) agar mencegah *data leakage* temporal. Model dilatih dengan `early_stopping_rounds=50` yang menghentikan pelatihan secara otomatis jika tidak ada peningkatan selama 50 iterasi berturut-turut pada data validasi, mencegah overfitting. Setelah training, tiga metrik evaluasi dihitung: MAE (rata-rata error absolut), R² (proporsi variansi yang dijelaskan model), dan *directional accuracy* (proporsi prediksi yang memiliki arah naik/turun yang benar).

### 4.2.1.6 Penyimpanan Artefak Model

```python
# train_gold_model.py, baris 123-152
def save_artifacts(model, metrics, feature_cols, args, samples, extra_meta=None):
    timestamp = datetime.utcnow().replace(microsecond=0).isoformat() + "Z"
    model_path = MODEL_DIR / f"{args.artifact_prefix}.json"   # Path file model
    meta_path = MODEL_DIR / f"{args.artifact_prefix}_meta.json" # Path file metadata

    model.save_model(model_path)               # Simpan model XGBoost ke JSON
    meta = {
        "ticker": args.ticker,                 # Simbol ticker (GC=F)
        "period": args.period,                 # Periode data training
        "interval": args.interval,             # Interval sampling
        "forecast_steps": args.forecast_steps, # Langkah prediksi
        "trained_at": timestamp,               # Waktu training
        "samples": samples,                    # Jumlah sampel training
        "metrics": metrics,                    # Metrik evaluasi
        "features": list(feature_cols),        # Daftar nama fitur
        "target_mode": args.target_mode,       # Mode target (delta/return)
        "feature_profile": args.feature_profile, # Profil fitur yang dipakai
    }
    meta_path.write_text(json.dumps(meta, indent=2))  # Simpan metadata sebagai JSON
```

**Penjelasan:** Setelah training selesai, model disimpan dalam format JSON native XGBoost (bukan pickle) melalui `model.save_model()`, yang lebih portabel dan aman. Metadata model disimpan terpisah dalam file `_meta.json` berisi informasi lengkap tentang kondisi training: ticker, periode data, metrik performa, daftar nama fitur, dan mode target. Metadata ini penting saat *inference* karena sistem perlu mengetahui apakah model dilatih dengan mode "return" (membutuhkan konversi log return → delta harga) atau "delta" (prediksi langsung selisih harga).

---

## 4.2.2 Konfigurasi Lingkungan Pengembangan dan Deployment

**File Sumber:** [App.js](file:///c:/Users/faizk/Desktop/Skripsi/frontend/src/App.js), [api/urls.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/api/urls.py), [api/models.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/api/models.py), [utils/api.js](file:///c:/Users/faizk/Desktop/Skripsi/frontend/src/utils/api.js)

### 4.2.2.1 Routing API Backend (Django)

```python
# api/urls.py, baris 1-16
from django.urls import path
from . import views

urlpatterns = [
    path('todos/', views.todos_list, name='todos-list'),               # CRUD daftar todo
    path('todos/<int:pk>/', views.todo_detail, name='todo-detail'),    # Detail/update/hapus todo
    path('gold/', views.gold_info, name='gold-info'),                  # Harga emas terkini
    path('gold/save/', views.save_gold, name='gold-save'),             # Simpan harga ke DB
    path('gold/history/', views.gold_history, name='gold-history'),    # Data historis harga
    path('gold/predict/', views.gold_predict, name='gold-predict'),    # Prediksi model swing
    path('gold/predict/intraday/', views.gold_predict_intraday),       # Prediksi model intraday
    path('gold/predict/weekly/', views.gold_predict_weekly),           # Prediksi model weekly
    path('gold/predict/history/', views.gold_prediction_history),      # Riwayat prediksi retrospektif
]
```

**Penjelasan:** File `urls.py` mendefinisikan pemetaan URL ke fungsi *view* pada backend Django. Sistem menyediakan 9 *endpoint* API yang terstruktur: dua untuk operasi CRUD todo (`/api/todos/`), satu untuk informasi harga real-time (`/api/gold/`), satu untuk menyimpan ke database (`/api/gold/save/`), satu untuk data historis (`/api/gold/history/`), tiga untuk prediksi dengan model berbeda (`predict/`, `predict/intraday/`, `predict/weekly/`), dan satu untuk riwayat akurasi retrospektif (`predict/history/`). Pola URL menggunakan *path converter* `<int:pk>` untuk menangkap parameter integer sebagai *primary key*.

### 4.2.2.2 Model Database (Django ORM)

```python
# api/models.py, baris 6-25
class Todo(models.Model):
    title = models.CharField(max_length=100)          # Judul todo, maks 100 karakter
    completed = models.BooleanField(default=False)     # Status selesai, default False

    def __str__(self):
        return self.title                              # Representasi string untuk admin

class GoldPrice(models.Model):
    ticker = models.CharField(max_length=50, default='GC=F')  # Simbol ticker
    price = models.DecimalField(max_digits=18, decimal_places=6) # Harga, presisi 6 desimal
    fetched_at = models.DateTimeField()                         # Waktu pengambilan data

    def __str__(self):
        return f"{self.ticker} @ {self.price} ({self.fetched_at})"
```

**Penjelasan:** Dua model database didefinisikan menggunakan Django ORM. `Todo` menyimpan tugas pengguna dengan field `title` (string 100 karakter) dan `completed` (boolean). `GoldPrice` menyimpan catatan harga emas yang diambil dari yfinance, menggunakan `DecimalField` dengan 18 digit total dan 6 desimal untuk menjaga presisi harga keuangan. Kedua model secara otomatis mendapatkan kolom `id` (auto-increment primary key) dari Django.

### 4.2.2.3 Frontend API Helper

```python
# frontend/src/utils/api.js, baris 1-70
const json = (res) => {
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);  // Lempar error jika HTTP gagal
  return res.json();                                                 // Parse response JSON
};

export const fetchGold = (params={}) => {
  const { ticker='GC=F', period='1d', interval='1m' } = params;     // Default parameter
  const qs = new URLSearchParams({ ticker, period, interval }).toString(); // Bangun query string
  return fetch(`/api/gold/?${qs}`).then(json);  // Kirim GET dan parse JSON
};

export const fetchGoldPrediction = (params={}) => {
  const { ticker, period, interval, forecastSteps, model='swing' } = params;
  const qs = new URLSearchParams({ ticker, period, interval, forecast_steps: forecastSteps });
  const endpointMap = {         // Pemetaan nama model ke path endpoint
    swing: '/api/gold/predict/',
    intraday: '/api/gold/predict/intraday/',
    weekly: '/api/gold/predict/weekly/'
  };
  const endpoint = endpointMap[model] || endpointMap.swing;  // Fallback ke swing
  return fetch(`${endpoint}?${qs}`).then(json);
};
```

**Penjelasan:** File `api.js` menyediakan fungsi-fungsi helper untuk berkomunikasi antara frontend React dan backend Django. Fungsi `json()` adalah *interceptor* umum yang mengecek status HTTP — jika respons bukan `2xx`, langsung melempar error. Setiap fungsi API menerima objek parameter dengan *destructuring* dan nilai default, lalu membangun *query string* menggunakan `URLSearchParams`. Pada `fetchGoldPrediction()`, objek `endpointMap` memetakan nama model (`swing`, `intraday`, `weekly`) ke path endpoint yang sesuai, memungkinkan satu fungsi melayani tiga model berbeda.

### 4.2.2.4 Routing Halaman Frontend (React Router)

```jsx
// App.js, baris 76-101
return (
  <PreferencesProvider>          {/* Context provider untuk preferensi global */}
    <BrowserRouter>              {/* Router berbasis browser history */}
      <div className="app-shell">
        <Navbar onToggleSidebar={toggleSidebar} onToggleTheme={toggleTheme} theme={theme} />
        <div className={`layout ${showSidebar ? 'with-sidebar' : ''}`}>
          {showSidebar && <Sidebar />}
          <main className="content">
            <Routes>
              <Route path="/" element={<Dashboard />} />            {/* Rute beranda */}
              <Route path="/todos" element={<Todos />} />           {/* Rute daftar tugas */}
              <Route path="/gold" element={<Gold />} />             {/* Rute grafik emas */}
              <Route path="/recommendation" element={<Recommendation />} /> {/* Rute rekomendasi */}
              <Route path="/watchlist" element={<Watchlist />} />    {/* Rute daftar pantau */}
              <Route path="/alerts" element={<Alerts />} />          {/* Rute notifikasi */}
              <Route path="/settings" element={<Settings />} />      {/* Rute pengaturan */}
              <Route path="/help" element={<Help />} />              {/* Rute bantuan */}
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  </PreferencesProvider>
);
```

**Penjelasan:** Komponen `App` membungkus seluruh aplikasi dengan `PreferencesProvider` (menyediakan state preferensi global seperti mata uang dan bahasa) dan `BrowserRouter` (menangani navigasi SPA tanpa reload halaman). Layout menggunakan pola *shell application*: `Navbar` tetap di atas, `Sidebar` opsional di sisi kiri (dikendalikan oleh state `showSidebar`), dan area `main` menampilkan halaman sesuai rute aktif melalui komponen `<Routes>`. Setiap `<Route>` memetakan path URL ke komponen React yang sesuai.

---

## 4.2.3 Dashboard Utama (Overview)

**File Sumber:** [Dashboard.jsx](file:///c:/Users/faizk/Desktop/Skripsi/frontend/src/pages/Dashboard.jsx)

### 4.2.3.1 Pengambilan Data Real-Time

```jsx
// Dashboard.jsx, baris 7-20
export default function Dashboard(){
  const [latest, setLatest] = useState(null);         // State harga terbaru
  const [history, setHistory] = useState([]);          // State riwayat harga intraday
  const [loading, setLoading] = useState(false);       // Indikator loading
  const [error, setError] = useState(null);            // State error
  const prevPriceRef = useRef(null);                   // Menyimpan harga sebelumnya (antar render)
  const [dir, setDir] = useState(null);                // Arah perubahan harga: 'up' | 'down'

  const refresh = async () => {
    try {
      setError(null); setLoading(true);
      const p = await fetchGold({period:'1d', interval:'1m'});  // Ambil harga terbaru per menit
      setLatest(p);
    } catch(e){ setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    refresh(); loadHist();                             // Muat data awal saat komponen di-mount
    const id = setInterval(refresh, 5000);             // Polling harga setiap 5 detik
    return () => clearInterval(id);                    // Bersihkan interval saat unmount
  }, []);
```

**Penjelasan:** Dashboard menggunakan *polling* setiap 5 detik untuk memperbarui harga emas secara *near-real-time*. `useRef(prevPriceRef)` digunakan alih-alih `useState` karena perubahan nilai *ref* tidak memicu *re-render* — ref hanya berfungsi sebagai memori internal untuk membandingkan harga sekarang dengan sebelumnya dan menentukan arah pergerakan (`dir`). Hook `useEffect` dengan dependency kosong `[]` memastikan setup polling hanya dijalankan sekali saat komponen pertama kali di-mount, dan fungsi *cleanup* `clearInterval()` menghentikan polling saat halaman berpindah.

### 4.2.3.2 Panel Informasi Dashboard

```jsx
// Dashboard.jsx, baris 34-100
<div className="dash-grid">
  {/* Panel Gold Spot — harga real-time dengan sparkline */}
  <div className="panel col-span-3">
    <div className="panel-header"><h2>Gold Spot</h2><span className="badge-small">LIVE</span></div>
    <div className="kpi-value">
      <span style={{color: dir==='down'?'#ef4444':'#22c55e'}}>
        {latest ? format(Number(latest.price)) : loading ? '…' : '—'}
      </span>
      {delta !== null && (
        <span className={`kpi-delta ${delta>=0?'up':'down'}`}>
          {formatSigned(delta, { maximumFractionDigits: 2 })}
        </span>
      )}
    </div>
    <Sparkline period="1d" interval="1m" />            {/* Grafik mini intraday */}
  </div>

  {/* Panel Watchlist — menampilkan 4 item pertama dari localStorage */}
  <div className="panel col-span-3">
    {watchlist.slice(0,4).map(w => (
      <div key={w.id}><span>{w.symbol}</span></div>
    ))}
  </div>

  {/* Panel Alerts — jumlah alert aktif */}
  {/* Panel System Status — info polling dan viewport */}
</div>
```

**Penjelasan:** Dashboard menampilkan grid 12 kolom dengan panel-panel informatif. Panel "Gold Spot" menampilkan harga terkini yang diformat sesuai preferensi mata uang pengguna (`format()` dari `useCurrencyFormatter`), dengan warna dinamis berdasarkan arah pergerakan — hijau untuk naik dan merah untuk turun. Panel "Watchlist" dan "Alerts" membaca data dari `localStorage` menggunakan `useMemo` agar parsing JSON hanya dilakukan sekali. Komponen `<Sparkline>` merender grafik mini menggunakan data intraday terpisah.

---

## 4.2.4 Implementasi Visualisasi Tren Harga Historis

**File Sumber:** [Gold.jsx](file:///c:/Users/faizk/Desktop/Skripsi/frontend/src/pages/Gold.jsx), [api/views.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/api/views.py)

### 4.2.4.1 Backend Pengambilan Data Historis

```python
# api/views.py, baris 154-185
@require_GET
def gold_history(request):
    ticker = request.GET.get('ticker', 'GC=F')    # Default ticker: COMEX Gold Futures
    period = request.GET.get('period', '1mo')       # Default periode: 1 bulan
    interval = request.GET.get('interval', '1d')    # Default interval: harian

    data = yf.Ticker(ticker).history(period=period, interval=interval)  # Unduh dari Yahoo Finance

    if data is None or data.empty:
        return JsonResponse({'error': 'no data'}, status=502)  # Kembalikan 502 jika kosong

    # Konversi DataFrame ke list of dict untuk JSON response
    points = [
        {'t': idx.to_pydatetime().isoformat(), 'close': float(row['Close'])}
        for idx, row in data.iterrows() if row['Close'] is not None
    ]
    return JsonResponse({'ticker': ticker, 'period': period, 'interval': interval, 'points': points})
```

**Penjelasan:** Endpoint `/api/gold/history/` menerima parameter `ticker`, `period`, dan `interval` melalui query string, lalu menggunakan library `yfinance` untuk mengunduh data historis OHLCV dari Yahoo Finance. Data yang diterima berupa Pandas DataFrame dikonversi menjadi list of dictionary dengan dua field: `t` (timestamp ISO 8601) dan `close` (harga penutupan). Jika Yahoo Finance tidak mengembalikan data (ticker tidak valid atau kombinasi period/interval tidak didukung), API merespons dengan status HTTP 502 (Bad Gateway).

### 4.2.4.2 Kontrol Periode dan Interval di Frontend

```jsx
// Gold.jsx, baris 34-43
const allowedIntervalsByPeriod = useMemo(() => ({
  '1d': ['1m'],                                    // 1 hari hanya mendukung interval 1 menit
  '5d': ['1m','5m','15m','30m','1h'],              // 5 hari: interval 1m–1h
  '1mo': ['5m','15m','30m','1h','1d'],             // 1 bulan: interval 5m–1d
  '3mo': ['1h','1d'],                              // 3 bulan: per jam atau harian
  '6mo': ['1d','1wk'],                             // 6 bulan: harian atau mingguan
  '1y': ['1d','1wk','1mo'],                        // 1 tahun: harian, mingguan, bulanan
  '5y': ['1d','1wk','1mo'],                        // 5 tahun: idem
  'max': ['1d','1wk','1mo'],                       // Maksimum: idem
}), []);

// Auto-koreksi interval saat periode berubah
useEffect(() => {
  const allowed = allowedIntervalsByPeriod[period] || ['1d'];
  if (!allowed.includes(histInterval)) {
    setHistInterval(allowed[0]);                    // Reset ke interval pertama yang valid
  }
}, [period, histInterval]);
```

**Penjelasan:** Objek `allowedIntervalsByPeriod` memetakan setiap periode ke daftar interval yang kompatibel, sesuai batasan Yahoo Finance (misal: interval 1 menit hanya tersedia untuk 1-7 hari terakhir). Hook `useEffect` memantau perubahan `period` dan `histInterval` — jika pengguna memilih periode yang tidak kompatibel dengan interval saat ini, sistem secara otomatis me-reset interval ke opsi pertama yang valid. Pendekatan ini mencegah kombinasi yang menghasilkan data kosong dari Yahoo Finance.

### 4.2.4.3 Rendering Grafik Real-Time dengan Chart.js

```jsx
// Gold.jsx, baris 162-219
const chartData = useMemo(() => {
  const labels = series.map(p => p.t);              // Array timestamp sebagai label sumbu X
  const data = series.map(p => p.close);            // Array harga penutupan sebagai sumbu Y

  // Jika ada harga terbaru yang belum masuk series, tambahkan/perbarui titik terakhir
  if (latest && latest.timestamp && typeof latest.price === 'number' && labels.length) {
    const lastBucket = bucketStart(new Date(labels[labels.length-1]), histInterval);
    const curBucket = bucketStart(new Date(latest.timestamp), histInterval);
    if (curBucket > lastBucket) {
      labels.push(new Date(curBucket).toISOString());  // Tambah titik baru pada bucket baru
      data.push(Number(latest.price));
    } else if (curBucket === lastBucket) {
      data[data.length - 1] = Number(latest.price);    // Update harga di bucket yang sama
    }
  }

  // Warna garis ditentukan oleh tren: merah jika turun, hijau jika naik
  const trendDown = data.length > 1 ? (data[data.length-1] < data[0]) : false;
  const lineColor = trendDown ? '#ef4444' : '#22c55e';
  const fillColor = trendDown ? 'rgba(239,68,68,0.18)' : 'rgba(34,197,94,0.18)';

  return {
    labels,
    datasets: [{
      label: 'Gold (Close)',
      data,
      borderColor: lineColor,
      backgroundColor: fillColor,
      fill: true,                                   // Isi area di bawah garis
      pointRadius: 0,                               // Sembunyikan titik data
      tension: 0.25,                                // Kelengkungan garis
    }]
  };
}, [series, latest, histInterval]);
```

**Penjelasan:** Grafik dirender menggunakan `react-chartjs-2` (wrapper Chart.js untuk React). Kalkulasi `chartData` di-*memoize* dengan `useMemo` untuk menghindari komputasi ulang yang tidak perlu. Mekanisme *bucket* mengagregasi data berdasarkan interval — misalnya pada interval 1 jam, semua harga dalam 1 jam yang sama di-*bucket* ke satu titik. Jika ada pembaruan harga baru (`latest`) yang jatuh pada bucket yang sama, harga titik terakhir diperbarui in-place; jika jatuh pada bucket baru, titik baru ditambahkan ke ujung array. Warna garis bersifat dinamis: hijau untuk tren naik dan merah untuk tren turun, dihitung dengan membandingkan harga pertama dan terakhir.

---

## 4.2.5 Output Model Machine Learning dan Rekomendasi

**File Sumber:** [Recommendation.jsx](file:///c:/Users/faizk/Desktop/Skripsi/frontend/src/pages/Recommendation.jsx), [api/views.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/api/views.py), [api/ml_gold.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/api/ml_gold.py)

### 4.2.5.1 Proses Inferensi Prediksi di Backend

```python
# api/views.py, baris 188-247
def _run_gold_prediction(request, mode: str):
    spec = MODEL_SPECS.get(mode) or MODEL_SPECS['swing']   # Ambil spesifikasi berdasarkan mode
    ticker = request.GET.get('ticker', 'GC=F')
    period = request.GET.get('period', spec['default_period'])
    interval = request.GET.get('interval', spec['default_interval'])
    forecast_steps = int(request.GET.get('forecast_steps', spec['forecast_steps']))

    data = yf.Ticker(ticker).history(period=period, interval=interval)  # Unduh data historis

    # Standarisasi kolom ke huruf kecil dan pilih OHLCV saja
    raw = data.rename(columns=str.lower)[['open','high','low','close','volume']].copy()
    raw['timestamp'] = pd.to_datetime(raw['timestamp'], utc=True)

    # Bangun feature frame menggunakan profil fitur yang sesuai
    features, feature_cols = build_feature_frame(
        raw, forecast_steps, feature_profile=spec['feature_profile']
    )

    current_price = float(raw['close'].iloc[-1])      # Harga penutupan terakhir
    delta = predict_delta(features, mode=mode, current_price=current_price)  # Prediksi delta
    predicted_price = current_price + delta             # Harga prediksi = harga saat ini + delta

    return JsonResponse({
        'ticker': ticker, 'current': current_price,
        'predicted': float(predicted_price), 'delta': float(delta),
        'model_mode': mode,
    })
```

**Penjelasan:** Fungsi `_run_gold_prediction()` adalah *shared handler* yang digunakan oleh ketiga endpoint prediksi (`swing`, `intraday`, `weekly`). Proses dimulai dengan mengambil spesifikasi model berdasarkan parameter `mode`, kemudian mengunduh data historis dari Yahoo Finance. Data OHLCV distandarkan dan diteruskan ke `build_feature_frame()` yang menjalankan *feature engineering* sesuai profil yang ditentukan. Fungsi `predict_delta()` memuat model XGBoost yang sudah dilatih, mengambil baris fitur terakhir, dan mengembalikan prediksi delta (perubahan harga). Harga akhir prediksi dihitung sebagai `current_price + delta`.

### 4.2.5.2 Loading dan Inferensi Model

```python
# api/ml_gold.py, baris 69-106
@lru_cache(maxsize=None)                              # Cache model agar tidak dimuat ulang
def load_model(mode: str = "swing"):
    spec = MODEL_SPECS.get(mode)
    model_path, meta_path = _artifact_paths(spec["artifact_prefix"])
    if not model_path.exists():
        raise FileNotFoundError(f"{model_path.name} missing.")  # Error jika model belum ada
    model = XGBRegressor()
    model.load_model(model_path)                       # Load model dari file JSON
    meta = json.loads(meta_path.read_text()) if meta_path.exists() else {}
    return model, meta


def predict_delta(features, mode="swing", current_price=None):
    model, meta = load_model(mode)                     # Ambil model dari cache
    last_row = features.tail(1)                        # Ambil baris fitur terakhir (kondisi terkini)
    prediction = float(model.predict(last_row.values)[0])  # Jalankan prediksi
    target_mode = (meta or {}).get("target_mode", "delta")

    if target_mode == "return":
        # Konversi log return → delta harga: current * (e^prediction - 1)
        return current_price * (np.exp(prediction) - 1)
    return prediction                                   # Jika mode delta, langsung kembalikan
```

**Penjelasan:** Fungsi `load_model()` menggunakan dekorator `@lru_cache(maxsize=None)` untuk men-*cache* model yang telah dimuat, sehingga file JSON model hanya dibaca dari disk sekali selama siklus hidup server — pemanggilan berikutnya langsung mengembalikan model dari memori. Pada `predict_delta()`, baris fitur terakhir dari DataFrame diambil dengan `tail(1)` karena merepresentasikan kondisi pasar terkini. Jika model dilatih dalam mode `return` (log return), prediksi dikonversi ke delta harga menggunakan rumus `current_price * (exp(prediction) - 1)` — invers dari fungsi `log(future/current)` yang digunakan saat training.

### 4.2.5.3 Integrasi Prediksi ML dengan Metrik Heuristik di Frontend

```jsx
// Recommendation.jsx, baris 180-201
const metrics = useMemo(() => {
  if(!latest || !closes.length) return null;
  const base = deriveMetrics(latest.price, closes);    // Hitung metrik berbasis heuristik

  if(activeMlPrediction?.predicted){                   // Jika prediksi ML tersedia
    const delta = activeMlPrediction.delta;
    base.predicted = activeMlPrediction.predicted;     // Timpa harga prediksi dengan ML
    base.expectedChange = delta;                       // Timpa perubahan harapan
    base.mlTag = {                                     // Tandai sumber = ML
      trainedAt: activeMlPrediction.trained_at,
      metrics: activeMlPrediction.model_metrics,
      source: 'XGBoost',
      mode: activeMlPrediction.model_mode
    };
    // Sesuaikan confidence berdasarkan delta prediksi ML
    if(typeof delta === 'number'){
      const bias = Math.min(10, Math.max(-10, delta / base.current * 1200));
      base.confidence = Math.max(30, Math.min(95, base.confidence + bias));
    }
  }
  return base;
}, [latest, closes, activeMlPrediction]);
```

**Penjelasan:** Sistem menggunakan pendekatan *hybrid*: pertama, metrik dasar (momentum, volatilitas, tingkat risiko) dihitung secara heuristik dari data harga via `deriveMetrics()`. Jika prediksi model ML (XGBoost) tersedia, nilai prediksi dan delta dari model menimpa (*override*) hasil heuristik, dan objek `mlTag` ditambahkan untuk menandai bahwa output berasal dari model ML. Tingkat *confidence* disesuaikan berdasarkan besarnya delta prediksi ML — delta lebih besar meningkatkan confidence (hingga batas 95%) dan sebaliknya. Pendekatan ini memastikan sistem tetap memberikan output meskipun model ML tidak tersedia (fallback ke heuristik).

### 4.2.5.4 Kalkulasi Heuristik (Momentum + Volatilitas)

```jsx
// Recommendation.jsx, baris 44-90
const deriveMetrics = (currentPrice, closes) => {
  const shortWindow = closes.slice(-20);               // 20 data terakhir
  const longWindow = closes.slice(-80);                // 80 data terakhir
  const shortMean = shortWindow.reduce((s,v)=>s+v,0)/shortWindow.length;
  const longMean = longWindow.reduce((s,v)=>s+v,0)/longWindow.length;
  const rawMomentum = shortMean - longMean;            // Momentum = SMA pendek - SMA panjang

  const emaFast = computeEMA(closes.slice(-60), 8);   // EMA cepat (8 periode)
  const emaSlow = computeEMA(closes, 34);             // EMA lambat (34 periode)
  const emaSpread = emaFast - emaSlow;                 // Spread EMA (indikator tren)

  const regression = regressionSlope(closes.slice(-60)); // Slope regresi linier
  const slopeProjection = regression * 10;             // Proyeksi 10 langkah ke depan

  const blendedMomentum = rawMomentum * 0.4 + emaSpread * 0.6;  // Bobot momentum campuran
  const std = Math.sqrt(closes.reduce((s,v)=>s+Math.pow(v-mean,2),0)/closes.length);
  const volatilityPct = std / currentPrice;            // Volatilitas relatif
  const volatilityDrag = 1 - Math.min(0.65, volatilityPct * 8);  // Dampening volatilitas

  const directionalDelta = blendedMomentum * 0.7 + slopeProjection;
  const predicted = currentPrice + directionalDelta * volatilityDrag;

  // Kategorisasi risiko berdasarkan volatilitas
  let risk = 'low';
  if(volatilityPct > 0.018) risk = 'medium';
  if(volatilityPct > 0.032) risk = 'high';

  // Tentukan stance (sikap) berdasarkan momentum dan risiko
  let stance = 'Hold';
  if(blendedMomentum > 0 && risk !== 'high') stance = 'Accumulate';
  if(blendedMomentum < 0 && risk === 'high') stance = 'Wait';

  return { current: currentPrice, predicted, risk, stance, confidence, scenarios: [...] };
};
```

**Penjelasan:** Fungsi `deriveMetrics()` mengimplementasikan logika rekomendasi heuristik yang menggabungkan beberapa indikator teknikal. *Momentum* dihitung sebagai campuran dua komposisi: selisih SMA pendek-panjang (bobot 40%) dan spread EMA cepat-lambat (bobot 60%). *Slope regresi linier* memberikan estimasi tren lokal yang diproyeksikan 10 langkah ke depan. Volatilitas relatif (`std/currentPrice`) mengontrol *dampening* — semakin tinggi volatilitas, semakin besar penalti terhadap prediksi perubahan harga (maksimal 65% dampening). Kategorisasi risiko menggunakan ambang batas volatilitas: < 1.8% = Low, 1.8-3.2% = Medium, > 3.2% = High.

---

## 4.2.6 Evaluasi Akurasi Retrospektif

**File Sumber:** [evaluation_system.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/evaluation_system.py), [api/views.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/api/views.py), [api/heuristic.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/api/heuristic.py), [Recommendation.jsx](file:///c:/Users/faizk/Desktop/Skripsi/frontend/src/pages/Recommendation.jsx)

### 4.2.6.1 Sistem Evaluasi Metrik Regresi

```python
# evaluation_system.py, baris 46-203
def evaluate_model(y_true, y_pred):
    y_true_arr = _to_1d_float_array(y_true)            # Konversi input ke array 1D float
    y_pred_arr = _to_1d_float_array(y_pred)

    if y_true_arr.shape[0] != y_pred_arr.shape[0]:     # Validasi panjang array sama
        raise ValueError("y_true and y_pred must have the same length")

    valid_mask = np.isfinite(y_true_arr) & np.isfinite(y_pred_arr)  # Tandai data valid
    y_true_arr = y_true_arr[valid_mask]                # Buang NaN dan Inf
    y_pred_arr = y_pred_arr[valid_mask]

    errors = y_true_arr - y_pred_arr                   # Selisih aktual - prediksi
    abs_errors = np.abs(errors)                        # Error absolut
    squared_errors = errors**2                         # Error kuadrat

    # Metrik inti
    mae = float(np.mean(abs_errors))                   # Mean Absolute Error
    mse = float(np.mean(squared_errors))               # Mean Squared Error
    rmse = float(np.sqrt(mse))                         # Root Mean Squared Error
    r2 = float(r2_score(y_true_arr, y_pred_arr))       # Koefisien Determinasi R²

    # MAPE — handle pembagian dengan nol
    denom = np.where(np.isclose(y_true_arr, 0.0), np.nan, y_true_arr)
    ape = np.abs(errors / denom) * 100.0               # Absolute Percentage Error per titik
    mape = float(np.nanmean(ape))                      # Mean APE (abaikan NaN)

    # sMAPE — Symmetric MAPE
    smape_denom = np.abs(y_true_arr) + np.abs(y_pred_arr)
    smape = float(np.nanmean(
        np.where(np.isclose(smape_denom, 0.0), np.nan,
                 (2.0 * abs_errors / smape_denom) * 100.0)
    ))

    # Directional Accuracy — persentase prediksi yang arahnya benar
    if y_true_arr.size > 1:
        actual_dir = np.sign(np.diff(y_true_arr))      # Arah perubahan aktual (+1/-1/0)
        pred_dir = np.sign(np.diff(y_pred_arr))         # Arah perubahan prediksi
        directional_accuracy = float(np.mean(actual_dir == pred_dir) * 100.0)

    return {
        "N": float(y_true_arr.size), "MAPE": mape, "RMSE": rmse,
        "MAE": mae, "R2": r2, "MSE": mse, "sMAPE": smape,
        "DirectionalAccuracy": directional_accuracy, ...  # + 10 metrik tambahan
    }
```

**Penjelasan:** Fungsi `evaluate_model()` menghitung 22 metrik evaluasi regresi. Proses dimulai dengan konversi dan pembersihan data — NaN dan Inf dibuang menggunakan `np.isfinite()`. MAPE dihitung dengan penanganan khusus: jika `y_true` mendekati nol, pembagi diganti NaN agar tidak menghasilkan infinity, lalu `np.nanmean()` mengabaikan NaN tersebut saat merata-ratakan. sMAPE menggunakan formula simetris `2|y-ŷ|/(|y|+|ŷ|)×100` yang lebih adil terhadap *over-prediction* dan *under-prediction*. *Directional Accuracy* mengukur seberapa sering model benar dalam memprediksi arah (naik/turun) — metrik ini penting untuk keputusan trading karena arah pergerakan sering lebih relevan dari besarnya error.

### 4.2.6.2 Analisis Risiko Bisnis

```python
# evaluation_system.py, baris 206-262
def analyze_risk(predicted_prices):
    preds = _to_1d_float_array(predicted_prices)       # Konversi ke array
    expected_return = float(np.mean(preds))             # E(R) = rata-rata prediksi
    risk_sigma = float(np.std(preds, ddof=0))           # σ = standar deviasi populasi

    # Risk Ratio = σ / E(R) — mengukur dispersi relatif
    risk_ratio = float(risk_sigma / expected_return) if not np.isclose(expected_return, 0.0) else float("inf")

    # Interval prediksi 90% menggunakan persentil
    p10 = float(np.percentile(preds, 10))               # Batas pesimistis (persentil 10)
    p90 = float(np.percentile(preds, 90))               # Batas optimistis (persentil 90)

    # Aturan rekomendasi berdasarkan Risk Ratio
    if risk_ratio < 0.5:
        risk_category = "LOW"                           # Risiko rendah
        recommendation = "BUY"                          # Rekomendasi: Beli
    elif risk_ratio < 1.0:
        risk_category = "MEDIUM"                        # Risiko sedang
        recommendation = "HOLD"                         # Rekomendasi: Tahan
    else:
        risk_category = "HIGH"                          # Risiko tinggi
        recommendation = "SELL"                         # Rekomendasi: Jual

    return {
        "ExpectedReturn": expected_return, "RiskSigma": risk_sigma,
        "RiskRatio": risk_ratio, "RiskCategory": risk_category,
        "Recommendation": recommendation, "P10": p10, "P90": p90,
    }
```

**Penjelasan:** Fungsi `analyze_risk()` mengimplementasikan logika keputusan bisnis sederhana berdasarkan distribusi prediksi harga masa depan. *Expected Return* E(R) adalah rata-rata dari seluruh prediksi, sedangkan *Risk Sigma* (σ) mengukur sebaran/volatilitas prediksi. *Risk Ratio* (Rr = σ/E(R)) membandingkan tingkat ketidakpastian terhadap ekspektasi — semakin besar Rr, semakin tidak menentu prediksi. Ambang batas keputusan: Rr < 0.5 → BUY (prediksi stabil, aman membeli), Rr 0.5–1.0 → HOLD (tunggu sinyal lebih jelas), Rr ≥ 1.0 → SELL (ketidakpastian terlalu tinggi). Interval P10–P90 memberikan batas 90% prediksi.

### 4.2.6.3 Backend Riwayat Prediksi Retrospektif

```python
# api/views.py, baris 268-378
@require_GET
def gold_prediction_history(request):
    mode = request.GET.get('mode', 'swing')             # Mode model
    strategy = request.GET.get('strategy', 'model')     # Strategi: 'model' atau 'heuristic'
    limit = int(request.GET.get('limit', '200'))        # Batas jumlah baris

    # Unduh data historis dari Yahoo Finance
    data = yf.Ticker(ticker).history(period=period, interval=interval)
    raw = data.rename(columns=str.lower)[['open','high','low','close','volume']].copy()

    # Jika strategi heuristik, gunakan build_heuristic_history()
    if strategy == 'heuristic':
        rows, accuracy = build_heuristic_history(raw[['timestamp','close']], forecast_steps, limit)
        return JsonResponse({'strategy': strategy, 'accuracy': accuracy, 'rows': rows})

    # Jika strategi model ML:
    features, _, enriched = build_feature_frame(raw, forecast_steps, return_enriched=True)
    model, meta = load_model(mode)                      # Muat model XGBoost
    preds = model.predict(features.values)               # Prediksi seluruh dataset

    closes = enriched['close'].to_numpy(dtype='float64')
    actual_delta = enriched['target'].to_numpy(dtype='float64')

    # Konversi log return → delta harga jika model dilatih dalam mode 'return'
    target_mode = (meta or {}).get('target_mode', 'delta')
    if target_mode == 'return':
        preds = closes * (np.exp(preds) - 1)            # Konversi: close × (e^pred - 1)

    predicted_price = closes + preds                     # Harga prediksi = close + delta_prediksi
    actual_price = closes + actual_delta                 # Harga aktual = close + delta_aktual

    # Bangun baris-baris hasil evaluasi
    hit_count = 0
    for idx in range(start, len(preds)):
        # Hit = arah prediksi sama dengan arah aktual
        hit = bool((preds[idx] >= 0 and actual_delta[idx] >= 0)
                    or (preds[idx] < 0 and actual_delta[idx] < 0))
        if hit: hit_count += 1
        rows.append({
            'timestamp': timestamps.iloc[idx].isoformat(),
            'current': float(closes[idx]),
            'predicted': float(predicted_price[idx]),
            'actual': float(actual_price[idx]),
            'pred_delta': float(preds[idx]),
            'actual_delta': float(actual_delta[idx]),
            'hit': hit,                                 # True jika arah benar
        })

    accuracy = (hit_count / len(rows) * 100) if rows else None  # Akurasi keseluruhan
    return JsonResponse({'accuracy': accuracy, 'rows': rows})
```

**Penjelasan:** Endpoint `/api/gold/predict/history/` menghasilkan evaluasi retrospektif — menerapkan model pada data historis dan membandingkan prediksi dengan kenyataan. Untuk setiap titik data, sistem menghitung apakah arah prediksi (*pred_delta* positif/negatif) sejalan dengan arah pergerakan aktual (*actual_delta*). Jika keduanya memiliki tanda yang sama (keduanya positif ATAU keduanya negatif), titik tersebut dihitung sebagai "hit" (benar). Akurasi total = jumlah hit / total prediksi × 100%. Endpoint ini mendukung dua strategi: `model` (XGBoost) dan `heuristic` (metode perhitungan manual berbasis EMA/regresi).

### 4.2.6.4 Prediksi Heuristik untuk Retrospektif

```python
# api/heuristic.py, baris 42-105
def _heuristic_predict(history):
    if len(history) < 40: return None                   # Minimal 40 data poin
    closes = np.asarray(history, dtype=float)
    current = closes[-1]

    short_window = closes[-20:]                         # 20 data terakhir
    long_window = closes[-80:] if len(closes) >= 80 else closes[-20:]
    short_mean = float(short_window.mean())
    raw_momentum = short_mean - float(long_window.mean())

    ema_fast = _compute_ema(closes[-60:], 8)           # EMA cepat (8 periode)
    ema_slow = _compute_ema(closes, 34)                # EMA lambat (34 periode)
    ema_spread = ema_fast - ema_slow

    regression = _regression_slope(closes[-60:])       # Slope regresi
    blended = raw_momentum * 0.4 + ema_spread * 0.6   # Campuran momentum

    std = float(np.std(closes, ddof=0))
    volatility_drag = 1 - min(0.65, (std/current) * 8) # Dampening volatilitas

    directional_delta = blended * 0.7 + regression * 10
    predicted = current + directional_delta * volatility_drag
    return HeuristicResult(predicted=predicted, expected_change=predicted-current)


def build_heuristic_history(frame, forecast_steps, limit):
    closes = frame["close"].to_numpy(dtype=float)
    rows = []
    for idx in range(120, len(closes) - horizon):       # Mulai dari data ke-120
        history = closes[:idx]                          # Gunakan data hingga titik ini
        result = _heuristic_predict(history)            # Prediksi heuristik
        current_price = history[-1]
        future_price = closes[idx + horizon - 1]        # Harga aktual di masa depan
        pred_delta = result.predicted - current_price
        actual_delta = future_price - current_price
        hit = bool((pred_delta >= 0 and actual_delta >= 0) or ...)  # Cek arah
        rows.append({ 'timestamp': ..., 'current': ..., 'predicted': ..., 'hit': hit })
    accuracy = sum(1 for row in rows if row["hit"]) / len(rows) * 100
    return rows, accuracy
```

**Penjelasan:** Modul heuristik menyediakan metode prediksi alternatif tanpa *machine learning*. Fungsi `_heuristic_predict()` menggabungkan: (1) EMA crossover untuk mendeteksi tren, (2) regresi linier untuk proyeksi arah, dan (3) dampening volatilitas untuk mengurangi prediksi berlebihan saat pasar volatile. `build_heuristic_history()` mensimulasikan prediksi pada setiap titik historis secara *walk-forward* (menggunakan hanya data yang tersedia hingga titik tersebut) untuk menghasilkan tabel retrospektif yang adil — mirip *backtesting*.

### 4.2.6.5 Tampilan Retrospektif di Frontend

```jsx
// Recommendation.jsx, baris 259-289
const retrospective = useMemo(() => {
  const mode = accuracyModes.find(entry => entry.key === retroInterval);
  let source = retroIntraday;                          // Default: data intraday
  if(retroInterval === 'day') source = retroSwingDay;  // Data harian
  if(retroInterval === 'week') source = weeklyMode === 'legacy' ? retroWeeklyLegacy : retroWeekly;

  const rows = source?.rows || [];
  if(!rows.length) return { accuracy:null, rows:[] };

  const slice = rows.slice(-retroWindow);              // Ambil N baris terakhir sesuai window
  const mapped = slice.map((row, index) => ({
    horizon: `${mode.prefix}-${slice.length - index}`, // Label horizion (H-10, D-5, W-3, ...)
    label: labelDate ? labelDate.toLocaleTimeString() : `${mode.prefix}-${...}`,
    expectedChange: row.pred_delta,                    // Delta prediksi
    actualChange: row.actual_delta,                    // Delta aktual
    hit: !!row.hit,                                    // Status hit/miss
    predicted: row.predicted,                          // Harga prediksi
    actual: row.actual                                 // Harga aktual
  }));

  const accuracy = mapped.length ? (mapped.filter(r => r.hit).length / mapped.length) * 100 : null;
  const mape = mapped.length
    ? (mapped.reduce((sum, r) => sum + Math.abs((r.actual-r.predicted)/r.actual), 0) / mapped.length) * 100
    : null;

  return { accuracy, mape, rows: mapped };
}, [retroIntraday, retroSwingDay, retroWeekly, retroWeeklyLegacy, retroInterval, retroWindow, weeklyMode]);
```

**Penjelasan:** `useMemo` hook menghitung data retrospektif secara reaktif berdasarkan beberapa state: interval waktu (`hour`/`day`/`week`), ukuran window, dan mode mingguan (`model`/`legacy`). Sumber data dipilih berdasarkan `retroInterval` — masing-masing berasal dari panggilan API yang berbeda saat halaman dimuat. Data dipotong sesuai `retroWindow` (misal: 10 jam terakhir atau 120 hari terakhir) menggunakan `slice(-retroWindow)`. Akurasi dan MAPE dihitung *on-the-fly* dari data yang terpotong, memungkinkan pengguna mengevaluasi performa model pada berbagai jangka waktu tanpa meminta data baru dari server.

---

## 4.2.7 Manajemen Tugas dan Notifikasi Harga

**File Sumber:** [Todos.jsx](file:///c:/Users/faizk/Desktop/Skripsi/frontend/src/pages/Todos.jsx), [Alerts.jsx](file:///c:/Users/faizk/Desktop/Skripsi/frontend/src/pages/Alerts.jsx), [Watchlist.jsx](file:///c:/Users/faizk/Desktop/Skripsi/frontend/src/pages/Watchlist.jsx), [api/views.py](file:///c:/Users/faizk/Desktop/Skripsi/myproject/api/views.py)

### 4.2.7.1 CRUD Todo — Frontend

```jsx
// Todos.jsx, baris 36-106
const handleSubmit = async (e) => {
  e.preventDefault();                                  // Cegah reload halaman
  const title = newTitle.trim();                       // Hapus spasi di awal/akhir
  if (!title) return;                                  // Tolak jika kosong setelah trim
  setSaving(true);
  try {
    const created = await createTodo({ title });       // POST /api/todos/ body: {title}
    setTodos((prev) => [...prev, created]);            // Tambahkan ke state lokal
    setNewTitle('');                                    // Kosongkan form input
  } catch (err) { setError(err.message); }
  finally { setSaving(false); }
};

const handleToggle = async (todo) => {
  const updated = await updateTodo(todo.id, { completed: !todo.completed }); // PATCH toggle
  setTodos((prev) => prev.map((t) => (t.id === todo.id ? updated : t)));     // Update di state
};

const handleEditSubmit = async (e, todo) => {
  const title = editValue.trim();
  if (!title) return;                                  // Tolak edit kosong
  const updated = await updateTodo(todo.id, { title }); // PATCH update judul
  setTodos((prev) => prev.map((t) => (t.id === todo.id ? updated : t)));
  cancelEdit();                                        // Keluar mode edit
};

const handleDelete = async (todo) => {
  const confirmDelete = window.confirm('Remove this task?');  // Dialog konfirmasi
  if (!confirmDelete) return;                          // Batalkan jika user pilih Cancel
  await deleteTodo(todo.id);                           // DELETE /api/todos/:id/
  setTodos((prev) => prev.filter((t) => t.id !== todo.id));  // Hapus dari state lokal
};
```

**Penjelasan:** Modul Todo mengimplementasikan operasi CRUD penuh. `handleSubmit()` membuat todo baru — input ditrim untuk menghilangkan spasi berlebih, dan jika kosong, fungsi langsung me-*return* tanpa melakukan apa-apa. Setelah berhasil menyimpan ke backend, state `todos` diperbarui secara *optimistic* dengan menambahkan objek baru ke array. `handleToggle()` membalik status `completed` menggunakan operator `!`. `handleEditSubmit()` memperbarui judul — validasi kosong dilakukan di frontend sebelum memanggil API. `handleDelete()` menampilkan dialog `window.confirm()` sebagai perlindungan terhadap penghapusan tidak sengaja.

### 4.2.7.2 CRUD Todo — Backend

```python
# api/views.py, baris 15-76
@csrf_exempt
@require_http_methods(["GET", "POST"])
def todos_list(request):
    if request.method == 'POST':
        try:
            payload = json.loads(request.body or '{}')   # Parse body JSON
        except json.JSONDecodeError:
            return JsonResponse({'error': 'invalid JSON body'}, status=400)
        title = (payload.get('title') or '').strip()     # Ambil title, strip spasi
        if not title:
            return JsonResponse({'error': 'title is required'}, status=400)
        todo = Todo.objects.create(title=title, completed=bool(payload.get('completed', False)))
        return JsonResponse({'id': todo.id, 'title': todo.title, 'completed': todo.completed}, status=201)

    # GET: kembalikan seluruh todo, diurutkan berdasarkan ID
    qs = Todo.objects.order_by('id').values('id', 'title', 'completed')
    return JsonResponse(list(qs), safe=False)


@csrf_exempt
@require_http_methods(["GET", "PUT", "PATCH", "DELETE"])
def todo_detail(request, pk):
    try:
        todo = Todo.objects.get(pk=pk)                   # Cari todo berdasarkan PK
    except Todo.DoesNotExist:
        return JsonResponse({'error': 'todo not found'}, status=404)  # 404 jika tidak ada

    if request.method == 'DELETE':
        todo.delete()                                    # Hapus dari database
        return JsonResponse({'status': 'deleted', 'id': deleted_id})

    # PUT/PATCH: update title dan/atau completed
    if title is not None:
        title = title.strip()
        if not title:
            return JsonResponse({'error': 'title cannot be empty'}, status=400)
        todo.title = title
    if completed is not None:
        todo.completed = bool(completed)
    todo.save()                                          # Simpan perubahan ke DB
    return JsonResponse({'id': todo.id, 'title': todo.title, 'completed': todo.completed})
```

**Penjelasan:** Backend Todo API menggunakan dua *view function*: `todos_list()` untuk operasi pada koleksi (GET list, POST create) dan `todo_detail()` untuk operasi pada item tunggal (GET, PUT, PATCH, DELETE). Dekorator `@csrf_exempt` menonaktifkan proteksi CSRF karena frontend menggunakan JSON API (bukan form HTML). Validasi dilakukan di sisi backend: body JSON yang tidak valid menghasilkan 400, title kosong (termasuk setelah `.strip()`) ditolak dengan pesan error spesifik, dan PK yang tidak ditemukan menghasilkan 404. Pendekatan ini memastikan integritas data meskipun validasi frontend di-*bypass*.

### 4.2.7.3 Notifikasi Harga (Alerts)

```jsx
// Alerts.jsx, baris 4-29
export default function Alerts(){
  const [alerts, setAlerts] = useState(() => {
    try {
      const raw = localStorage.getItem('alerts');       // Baca dari localStorage saat mount
      if(raw) return JSON.parse(raw);
    } catch {}
    return [                                            // Data default jika belum ada
      { id:1, symbol:'XAUUSD', type:'Above', level:4000, enabled:true },
      { id:2, symbol:'BTCUSD', type:'Below', level:60000, enabled:false }
    ];
  });

  const persist = (next) => {
    setAlerts(next);                                    // Update state React
    try { localStorage.setItem('alerts', JSON.stringify(next)); } catch {}  // Simpan ke localStorage
  };

  const addAlert = () => {
    if(!symbol.trim() || !level) return;                // Validasi: simbol dan level wajib ada
    persist([...alerts, {
      id: Date.now(),                                   // ID unik dari timestamp
      symbol: symbol.trim().toUpperCase(),              // Normalisasi ke uppercase
      type,                                             // 'Above' atau 'Below'
      level: Number(level),                             // Konversi string ke number
      enabled: true                                     // Aktif secara default
    }]);
    setSymbol(''); setLevel('');                         // Reset form input
  };

  const toggle = id => persist(alerts.map(a => a.id===id ? {...a, enabled:!a.enabled} : a));
  const remove = id => persist(alerts.filter(a => a.id!==id));
}
```

**Penjelasan:** Modul Alerts menggunakan `localStorage` sebagai persistent storage — data alert tersimpan di browser pengguna dan bertahan setelah halaman di-*refresh*. Fungsi `persist()` berfungsi ganda: memperbarui state React (memicu re-render) DAN menulis ke `localStorage` secara sinkron. `addAlert()` melakukan normalisasi input: `trim()` menghapus spasi, `toUpperCase()` mengubah simbol ke huruf kapital untuk konsistensi, dan `Number()` mengonversi level dari string input ke tipe numerik. `toggle()` menggunakan *immutable update pattern* (`map` + spread operator) — membuat array baru dengan satu item yang di-*toggle* status `enabled`-nya. `remove()` menggunakan `filter()` untuk membuat array baru tanpa item yang dihapus.

### 4.2.7.4 Daftar Pantauan (Watchlist)

```jsx
// Watchlist.jsx, baris 4-24
export default function Watchlist(){
  const [items, setItems] = useState(() => {
    try { const raw = localStorage.getItem('watchlist'); if(raw) return JSON.parse(raw); } catch {}
    return [{ id:1, symbol:'XAUUSD', note:'Gold spot' }, { id:2, symbol:'BTCUSD', note:'Bitcoin' }];
  });

  const persist = (next) => { setItems(next); localStorage.setItem('watchlist', JSON.stringify(next)); };

  const addItem = () => {
    if(!symbol.trim()) return;                         // Validasi simbol tidak kosong
    persist([...items, {
      id: Date.now(),                                  // Timestamp sebagai ID unik
      symbol: symbol.trim().toUpperCase(),             // Format simbol ke UPPERCASE
      note: note.trim()                                // Catatan opsional, di-trim
    }]);
    setSymbol(''); setNote('');                         // Reset form
  };

  const remove = id => persist(items.filter(p => p.id !== id));  // Hapus berdasarkan ID
}
```

**Penjelasan:** Watchlist menggunakan pola yang identik dengan Alerts — data di-persist ke `localStorage` dan diinisialisasi dari sana saat komponen pertama kali di-mount. Perbedaannya, Watchlist menyimpan field `note` (opsional) sebagai catatan pengguna dan tidak memiliki status `enabled/disabled`. Fungsi `addItem()` menerima input kosong untuk `note` (note bersifat opsional), tetapi memvalidasi bahwa `symbol` tidak boleh kosong. Penghapusan menggunakan `filter()` yang bersifat *immutable* — array baru dibuat tanpa item yang dihapus.

---

## 4.2.8 Pengaturan Preferensi Sistem

**File Sumber:** [Settings.jsx](file:///c:/Users/faizk/Desktop/Skripsi/frontend/src/pages/Settings.jsx), [PreferencesContext.jsx](file:///c:/Users/faizk/Desktop/Skripsi/frontend/src/context/PreferencesContext.jsx)

### 4.2.8.1 Context Provider untuk Preferensi Global

```jsx
// PreferencesContext.jsx, baris 22-101
const currencyConfig = {
  USD: { rate: 1, locale: 'en-US', decimals: 2 },       // USD: tanpa konversi, 2 desimal
  EUR: { rate: 0.92, locale: 'de-DE', decimals: 2 },    // EUR: kurs ×0.92
  IDR: { rate: 15450, locale: 'id-ID', decimals: 0 },   // IDR: kurs ×15.450, 0 desimal
  JPY: { rate: 150, locale: 'ja-JP', decimals: 0 },     // JPY: kurs ×150, 0 desimal
};

export function PreferencesProvider({ children }) {
  // Inisialisasi dari localStorage, default USD/en jika belum ada
  const [currency, setCurrency] = useState(() => readStorage('prefCurrency', 'USD'));
  const [language, setLanguage] = useState(() => readStorage('prefLanguage', 'en'));

  useEffect(() => { writeStorage('prefCurrency', currency); }, [currency]); // Persist saat berubah
  useEffect(() => { writeStorage('prefLanguage', language); }, [language]);
  useEffect(() => {
    document.documentElement.lang = language === 'id' ? 'id' : 'en';  // Update atribut HTML lang
  }, [language]);

  const value = useMemo(() => ({
    currency, setCurrency, language, setLanguage
  }), [currency, language]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
```

**Penjelasan:** `PreferencesProvider` mengimplementasikan pola *Context API* React untuk menyediakan preferensi pengguna (mata uang dan bahasa) ke seluruh komponen tanpa *prop drilling*. State diinisialisasi dari `localStorage` menggunakan *lazy initializer* (`useState(() => readStorage(...))`) yang hanya berjalan sekali saat mount. Setiap kali preferensi berubah, `useEffect` secara otomatis mempersistenkan nilai baru ke `localStorage` dan memperbarui atribut `lang` pada elemen `<html>` — penting untuk aksesibilitas dan SEO. Objek `value` di-*memoize* dengan `useMemo` agar *child component* tidak melakukan *re-render* yang tidak perlu.

### 4.2.8.2 Formatter Mata Uang dan Terjemahan

```jsx
// PreferencesContext.jsx, baris 116-142
export const useCurrencyFormatter = () => {
  const { currency, language } = usePreferences();
  const meta = currencyConfig[currency] || currencyConfig.USD;
  const locale = language === 'id' ? 'id-ID' : meta.locale;

  const format = (value, options = {}) => {
    if (typeof value !== 'number' || Number.isNaN(value)) return '—';
    const converted = value * (meta.rate || 1);          // Konversi dengan kurs
    const formatter = new Intl.NumberFormat(options.locale || locale, {
      style: 'currency',
      currency,                                          // Simbol mata uang
      maximumFractionDigits: options.maximumFractionDigits ?? meta.decimals,
    });
    return formatter.format(converted);                  // Format: "$3,200.00" atau "Rp49.440.000"
  };

  const formatSigned = (value, options = {}) => {
    const magnitude = Math.abs(value);
    const rendered = format(magnitude, { ...options, signDisplay: 'never' });
    return `${value >= 0 ? '+' : '-'}${rendered}`;       // "+$50.00" atau "-Rp770.250"
  };

  return { format, formatSigned };
};

// Hook terjemahan
export const useTranslation = () => {
  const { language } = usePreferences();
  const dict = translations[language] || translations.en;  // Fallback ke English
  return (key) => dict[key] || translations.en[key] || key; // Cari terjemahan atau kembalikan key
};
```

**Penjelasan:** Hook `useCurrencyFormatter()` mengembalikan dua fungsi format. `format()` mengonversi harga USD ke mata uang terpilih menggunakan kurs statis dari `currencyConfig`, lalu memformat menggunakan `Intl.NumberFormat` — API bawaan browser yang menangani separator ribuan, desimal, dan simbol mata uang sesuai *locale*. `formatSigned()` menambahkan tanda `+` atau `-` secara eksplisit, digunakan untuk menampilkan perubahan harga. Hook `useTranslation()` mengimplementasikan *internationalization* (i18n) sederhana menggunakan dictionary lookup — setiap *key* dipetakan ke teks dalam bahasa yang aktif, dengan fallback ke English jika kunci tidak ditemukan.

### 4.2.8.3 Halaman Pengaturan

```jsx
// Settings.jsx, baris 5-52
export default function Settings(){
  const { currency, setCurrency, language, setLanguage } = usePreferences(); // Akses context
  const [accent, setAccent] = useState(() => localStorage.getItem('accentColor') || 'green');
  const [compact, setCompact] = useState(() => localStorage.getItem('layoutCompact') === '1');
  const t = useTranslation();                          // Hook terjemahan

  // Effect: perbarui CSS custom property saat warna aksen berubah
  useEffect(() => {
    localStorage.setItem('accentColor', accent);
    document.documentElement.style.setProperty('--accent', accent==='green' ? '#22c55e' : '#3b82f6');
    document.documentElement.style.setProperty('--accent-2', accent==='green' ? '#16a34a' : '#1d4ed8');
  }, [accent]);

  // Effect: perbarui dataset body untuk mode compact
  useEffect(() => {
    localStorage.setItem('layoutCompact', compact ? '1' : '0');
    document.body.dataset.compact = compact ? '1' : '0';  // CSS selector: body[data-compact="1"]
  }, [compact]);

  return (
    <div>
      <h1>{t('settings.title')}</h1>                   {/* Judul diterjemahkan */}
      <select value={currency} onChange={e => setCurrency(e.target.value)}>
        <option value="USD">USD</option>
        <option value="EUR">EUR</option>
        <option value="IDR">IDR</option>
        <option value="JPY">JPY</option>
      </select>
      <select value={language} onChange={e => setLanguage(e.target.value)}>
        {supportedLanguages.map(opt => (
          <option key={opt.value} value={opt.value}>{t(opt.labelKey)}</option>
        ))}
      </select>
      <select value={accent} onChange={e => setAccent(e.target.value)}>
        <option value="green">Green</option>
        <option value="blue">Blue</option>
      </select>
      <input type="checkbox" checked={compact} onChange={e => setCompact(e.target.checked)} />
    </div>
  );
}
```

**Penjelasan:** Halaman Settings mengelola empat preferensi pengguna: mata uang, bahasa, warna aksen, dan mode compact. Mata uang dan bahasa menggunakan Context API (mempengaruhi seluruh aplikasi secara global), sedangkan aksen dan compact menggunakan state lokal dengan `localStorage` langsung. Perubahan aksen langsung memodifikasi *CSS custom properties* (`--accent`, `--accent-2`) pada elemen `<html>` — semua elemen UI yang mereferensikan variabel ini akan otomatis berubah warna tanpa re-render. Mode compact menggunakan `data-compact` attribute pada `<body>` yang ditargetkan oleh CSS rule khusus (`body[data-compact="1"]`) untuk mengubah spacing dan ukuran elemen. Seluruh label UI menggunakan fungsi `t()` dari hook terjemahan sehingga teks berubah secara reaktif saat bahasa diganti.
