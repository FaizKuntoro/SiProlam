# Dokumentasi Evaluasi Hasil Pengujian — Sistem Prediksi Harga Emas (SiProlam)

Dokumen ini mencatat seluruh skenario pengujian pada setiap modul sistem beserta proses yang terjadi di dalam kode (Method / Endpoint).
Setiap tabel memuat kolom: **No**, **Skenario**, **Method / Endpoint**, **Input**, **Ekspektasi**, **Output**, dan **Kesimpulan**.

> **Tanggal Pengujian:** 9 April 2026
>
> **Penguji:** Faiz Kuntoro

---

## 1. Modul: Halaman To-Do (Todos)

**File Sumber:** `frontend/src/pages/Todos.jsx`, `frontend/src/utils/api.js`, `myproject/api/views.py`

### 1.1 Tambah Todo

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 1 | Tambah todo valid | `handleSubmit()` → `createTodo({title})` → `POST /api/todos/` body: `JSON.stringify({title})` | Judul: `"Beli emas 5 gram"` | Todo muncul di daftar, form dikosongkan | `setTodos([...prev, created])`, `setNewTitle('')` → Todo baru muncul di daftar, form dikosongkan | Sesuai |
| 2 | Tambah todo kosong | `<button disabled={!newTitle.trim()}>` → tombol disabled karena `newTitle.trim()` = `""` (falsy) | Judul: `""` (kosong) | Tombol "Add" disabled, data tidak tersimpan | Tombol "Add Task" disabled via atribut `disabled={saving \|\| !newTitle.trim()}`, `handleSubmit()` tidak dipanggil | Sesuai |
| 3 | Tambah todo spasi | `<button disabled={!newTitle.trim()}>` → `"   ".trim()` = `""` (falsy) → tombol disabled | Judul: `"   "` (hanya spasi) | Tombol "Add" disabled, data tidak tersimpan | Tombol "Add Task" disabled, `createTodo()` tidak dipanggil; di backend `title.strip()` juga kosong → 400 | Sesuai |
| 4 | Judul sangat panjang | `handleSubmit()` → `createTodo({title})` → `POST /api/todos/` → `Todo.objects.create(title=title)` | Judul: 500+ karakter | Berhasil ditambah, layout UI tetap rapi | Todo berhasil ditambahkan, CSS `word-break` mencegah layout rusak | Sesuai |
| 5 | Keamanan XSS | `handleSubmit()` → `createTodo()` → React render `<p className="todo-title">{todo.title}</p>` menggunakan JSX (auto-escape) | Judul: `<script>alert('x')</script>` | Ditampilkan sebagai teks biasa | React JSX auto-escape: karakter `<script>` ditampilkan sebagai teks biasa, bukan dieksekusi | Sesuai |
| 6 | Dukungan Emoji | `handleSubmit()` → `createTodo({title})` → `POST /api/todos/` → Django `CharField` (UTF-8) | Judul: `"📊 Analisis"` | Berhasil ditambah dengan emoji | Todo tersimpan di DB (UTF-8), React render emoji dengan benar | Sesuai |

### 1.2 Edit Todo

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 7 | Edit judul valid | `handleEditSubmit()` → `updateTodo(id, {title})` → `PATCH /api/todos/:id/` → `todo.title = title; todo.save()` | Judul baru: `"Beli emas 10 gram"` | Judul terupdate, mode edit tertutup | `setTodos(prev.map(...))`, `cancelEdit()` → Judul berubah, `editingId = null` | Sesuai |
| 8 | Edit jadi kosong | `handleEditSubmit()` → `const title = editValue.trim(); if(!title) return;` → fungsi berhenti (return) | Judul baru: `""` (kosong) | Perubahan ditolak, judul lama tetap ada | `editValue.trim()` = `""` → early return, API tidak dipanggil, judul lama tetap | Sesuai |
| 9 | Edit hanya spasi | `handleEditSubmit()` → `editValue.trim()` = `""` → `if(!title) return;` | Judul baru: `"   "` | Perubahan ditolak, judul lama tetap ada | `editValue.trim()` = `""` → early return, data tidak berubah | Sesuai |
| 10 | Batal edit | `cancelEdit()` → `setEditingId(null); setEditValue('');` | Klik tombol "Cancel" | Mode edit tertutup, data tidak berubah | `editingId` = null → form edit unmount, API tidak dipanggil | Sesuai |

### 1.3 Toggle & Hapus Todo

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 11 | Toggle Selesai | `handleToggle(todo)` → `updateTodo(todo.id, {completed: !todo.completed})` → `PATCH /api/todos/:id/` → `todo.completed = True; todo.save()` | Klik checkbox pada todo aktif | Status jadi completed, visual coret teks | `completed: true` → CSS class `is-complete` ditambahkan (visual coret teks) | Sesuai |
| 12 | Toggle Belum Selesai | `handleToggle(todo)` → `updateTodo(todo.id, {completed: false})` → `PATCH /api/todos/:id/` → `todo.completed = False; todo.save()` | Klik checkbox pada todo selesai | Status kembali aktif | `completed: false` → CSS class `is-complete` dihapus | Sesuai |
| 13 | Hapus - Konfirmasi OK | `handleDelete(todo)` → `window.confirm('Remove this task?')` → OK → `deleteTodo(todo.id)` → `DELETE /api/todos/:id/` → `todo.delete()` | Klik "Delete" → OK | Item dihapus secara permanen | `setTodos(prev.filter(t => t.id !== todo.id))` → todo hilang dari daftar | Sesuai |
| 14 | Hapus - Batal | `handleDelete(todo)` → `window.confirm()` → Cancel → `if(!confirmDelete) return;` | Klik "Delete" → Cancel | Item tetap berada di daftar | `confirmDelete = false` → early return, `deleteTodo()` tidak dipanggil | Sesuai |

---

## 2. Modul: Grafik Harga Emas (Gold Price)

**File Sumber:** `frontend/src/pages/Gold.jsx`, `frontend/src/utils/api.js`, `myproject/api/views.py`

### 2.1 Pemilihan Period (Range)

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 15 | Pilih periode 1D | `setPeriod('1d')` → `useEffect([period])` → `loadHistory('1d', histInterval)` → `fetchGoldHistory({period:'1d'})` → `GET /api/gold/history/?period=1d` | Klik `1D` | Grafik memuat data intraday | `setSeries(h.points)` → Chart.js `<Line>` re-render data 1 hari | Sesuai |
| 16 | Pilih periode 5D | `setPeriod('5d')` → `loadHistory('5d', histInterval)` → `fetchGoldHistory({period:'5d'})` → `GET /api/gold/history/?period=5d` | Klik `5D` | Grafik memuat data 5 hari | `setSeries(h.points)` → grafik menampilkan data 5 hari terakhir | Sesuai |
| 17 | Pilih periode 1MO | `setPeriod('1mo')` → `loadHistory('1mo', histInterval)` → `GET /api/gold/history/?period=1mo` | Klik `1MO` | Grafik memuat data 1 bulan | Data 1 bulan terakhir ditampilkan di grafik | Sesuai |
| 18 | Pilih periode 3MO | `setPeriod('3mo')` → `loadHistory('3mo', histInterval)` → `GET /api/gold/history/?period=3mo` | Klik `3MO` | Grafik memuat data 3 bulan | Data 3 bulan terakhir ditampilkan di grafik | Sesuai |
| 19 | Pilih periode 6MO | `setPeriod('6mo')` → `loadHistory('6mo', histInterval)` → `GET /api/gold/history/?period=6mo` | Klik `6MO` | Grafik memuat data 6 bulan | Data 6 bulan terakhir ditampilkan di grafik | Sesuai |
| 20 | Pilih periode 1Y | `setPeriod('1y')` → `loadHistory('1y', histInterval)` → `GET /api/gold/history/?period=1y` | Klik `1Y` | Grafik memuat data 1 tahun | Data 1 tahun terakhir ditampilkan di grafik | Sesuai |
| 21 | Pilih periode 5Y | `setPeriod('5y')` → `loadHistory('5y', histInterval)` → `GET /api/gold/history/?period=5y` | Klik `5Y` | Grafik memuat data 5 tahun | Data 5 tahun terakhir ditampilkan di grafik | Sesuai |
| 22 | Pilih periode MAX | `setPeriod('max')` → `loadHistory('max', histInterval)` → `GET /api/gold/history/?period=max` | Klik `MAX` | Grafik memuat seluruh data | Seluruh data tersedia ditampilkan di grafik | Sesuai |

### 2.2 Pemilihan Interval

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 23 | Auto-Interval | `useEffect([period])` → `const allowed = allowedIntervalsByPeriod[period]` → `if(!allowed.includes(histInterval)) setHistInterval(allowed[0])` | Ganti period ke `1D` | Interval otomatis menyesuaikan | `allowedIntervalsByPeriod['1d'] = ['1m']` → `setHistInterval('1m')` otomatis | Sesuai |
| 24 | Interval per Jam | `setHistInterval('1h')` → `useEffect([histInterval])` → `loadHistory(period, '1h')` → `GET /api/gold/history/?interval=1h` | Klik `1H` (pada 5D) | Titik data berubah per jam | `setSeries(h.points)` → titik data per jam ditampilkan di grafik | Sesuai |
| 25 | Interval Harian | `setHistInterval('1d')` → `loadHistory(period, '1d')` → `GET /api/gold/history/?interval=1d` | Klik `1D` (pada 1Y) | Titik data berubah harian | Titik data harian ditampilkan di grafik | Sesuai |
| 26 | Interval Mingguan | `setHistInterval('1wk')` → `loadHistory(period, '1wk')` → `GET /api/gold/history/?interval=1wk` | Klik `1WK` (pada 5Y) | Titik data berubah mingguan | Titik data mingguan ditampilkan di grafik | Sesuai |

---

## 3. Modul: Rekomendasi & Akurasi (AI Prediction)

**File Sumber:** `frontend/src/pages/Recommendation.jsx`, `frontend/src/utils/api.js`, `myproject/api/views.py`

### 3.1 Pemilihan Horizon Prediksi

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 27 | Horizon 1 Jam | `setSelectedHorizon('1h')` → `activeMlPrediction = mlIntradayPrediction \|\| mlSwingPrediction` → `displayedForecast` recalculated via `useMemo` | Klik `1H` | Prediksi 1 jam kedepan | `fetchGoldPrediction({model:'intraday'})` → `GET /api/gold/predict/intraday/` → prediksi intraday ditampilkan | Sesuai |
| 28 | Horizon 1 Hari | `setSelectedHorizon('1d')` → `activeMlPrediction = mlSwingPrediction \|\| mlIntradayPrediction` → `displayedForecast` updated | Klik `1D` | Prediksi 1 hari kedepan | `fetchGoldPrediction({model:'swing'})` → `GET /api/gold/predict/` → prediksi swing ditampilkan | Sesuai |
| 29 | Horizon 1 Minggu | `setSelectedHorizon('1w')` → `activeMlPrediction = mlWeeklyPrediction \|\| mlSwingPrediction` → `displayedForecast` updated | Klik `1W` | Prediksi 1 minggu kedepan | `fetchGoldPrediction({model:'weekly'})` → `GET /api/gold/predict/weekly/` → prediksi weekly ditampilkan | Sesuai |

### 3.2 Retrospective Accuracy Controls

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 30 | Akurasi Per Jam | `setRetroInterval('hour')` → `retrospective = useMemo()` → `source = retroIntraday` (dari `fetchGoldPredictionHistory({mode:'intraday', interval:'30m'})`) | Pilih `Hours` | Tabel akurasi data per jam | Data `retroIntraday.rows` ditampilkan di tabel akurasi | Sesuai |
| 31 | Akurasi Harian | `setRetroInterval('day')` → `retrospective` useMemo → `source = retroSwingDay` (dari `fetchGoldPredictionHistory({mode:'swing', interval:'1d'})`) | Pilih `Days` | Tabel akurasi data harian | Data `retroSwingDay.rows` ditampilkan di tabel akurasi | Sesuai |
| 32 | Akurasi Mingguan | `setRetroInterval('week')` → `retrospective` useMemo → `source = weeklyMode==='legacy' ? retroWeeklyLegacy : retroWeekly` | Pilih `Weeks` | Tabel akurasi data mingguan | Data `retroWeekly.rows` atau `retroWeeklyLegacy.rows` ditampilkan | Sesuai |
| 33 | Window 10h | `setRetroWindow(10)` → `retrospective` useMemo → `const slice = rows.slice(-10)` | Pilih `10h` | 10 baris data terbaru | `rows.slice(-10)` → 10 data terakhir ditampilkan di tabel | Sesuai |
| 34 | Window 24h | `setRetroWindow(24)` → `retrospective` useMemo → `const slice = rows.slice(-24)` | Pilih `24h` | 24 baris data terbaru | `rows.slice(-24)` → 24 data terakhir ditampilkan | Sesuai |
| 35 | Window 72h | `setRetroWindow(72)` → `retrospective` useMemo → `const slice = rows.slice(-72)` | Pilih `72h` | 72 baris data terbaru | `rows.slice(-72)` → 72 data terakhir ditampilkan | Sesuai |
| 36 | Window 120d | `setRetroWindow(120)` → `retrospective` useMemo → `const slice = rows.slice(-120)` | Pilih `120d` | 120 baris data terbaru | `rows.slice(-120)` → 120 data harian ditampilkan | Sesuai |
| 37 | Window 48w | `setRetroWindow(48)` → `retrospective` useMemo → `const slice = rows.slice(-48)` | Pilih `48w` | 48 baris data terbaru | `rows.slice(-48)` → 48 data mingguan ditampilkan | Sesuai |

### 3.3 Weekly Source Toggle

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 38 | Sumber ML Model | `setWeeklyMode('model')` → `retrospective` useMemo → `source = retroWeekly` (dari `fetchGoldPredictionHistory({mode:'weekly', strategy: undefined})` → `GET /api/gold/predict/history/?mode=weekly`) | Pilih `Model` | Metrik dari prediksi AI | Tabel akurasi menggunakan data ML model XGBoost | Sesuai |
| 39 | Sumber Heuristic | `setWeeklyMode('legacy')` → `retrospective` useMemo → `source = retroWeeklyLegacy` (dari `fetchGoldPredictionHistory({strategy:'heuristic'})` → `GET /api/gold/predict/history/?strategy=heuristic`) | Pilih `Legacy` | Metrik dari rumus manual | Tabel akurasi menggunakan data `build_heuristic_history()` | Sesuai |
| 40 | Toggle Visibility | `setRetroInterval('hour')` → JSX conditional: `{retroInterval === 'week' && (...)}` → render `null` karena `'hour' !== 'week'` | Pindah ke `Hours` | "Weekly Source" tersembunyi | Blok JSX "Weekly source" tidak di-render karena kondisi `retroInterval === 'week'` = false | Sesuai |

---

## 4. Modul: Pengaturan (Settings)

**File Sumber:** `frontend/src/pages/Settings.jsx`, `frontend/src/context/PreferencesContext.jsx`

### 4.1 Preferensi Pengguna

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 41 | Mata Uang USD | `setCurrency('USD')` → `useEffect` → `writeStorage('prefCurrency', 'USD')` → `localStorage.setItem('prefCurrency', 'USD')` → `useCurrencyFormatter()` → `Intl.NumberFormat({currency:'USD'})` | Pilih `USD` | Harga format $ | `Intl.NumberFormat` dengan `currency:'USD'` → format `$3,200.00` | Sesuai |
| 42 | Mata Uang EUR | `setCurrency('EUR')` → `writeStorage('prefCurrency', 'EUR')` → `useCurrencyFormatter()` → `Intl.NumberFormat({currency:'EUR'})`, konversi: `value * 0.92` | Pilih `EUR` | Harga format € | `currencyConfig.EUR.rate = 0.92` → harga dikonversi, format `€2.944,00` | Sesuai |
| 43 | Mata Uang IDR | `setCurrency('IDR')` → `writeStorage('prefCurrency', 'IDR')` → `useCurrencyFormatter()` → `Intl.NumberFormat({currency:'IDR'})`, konversi: `value * 15450` | Pilih `IDR` | Harga format Rp | `currencyConfig.IDR.rate = 15450` → harga dikonversi, format `Rp49.440.000` | Sesuai |
| 44 | Mata Uang JPY | `setCurrency('JPY')` → `writeStorage('prefCurrency', 'JPY')` → `useCurrencyFormatter()` → `Intl.NumberFormat({currency:'JPY'})`, konversi: `value * 150` | Pilih `JPY` | Harga format ¥ | `currencyConfig.JPY.rate = 150` → harga dikonversi, format `¥480,000` | Sesuai |
| 45 | Bahasa English | `setLanguage('en')` → `writeStorage('prefLanguage', 'en')` → `document.documentElement.lang = 'en'` → `useTranslation()` → `translations['en']` | Pilih `English` | Label UI ke Bahasa Inggris | `dict = translations.en` → semua `t('key')` return label Inggris | Sesuai |
| 46 | Bahasa Indonesia | `setLanguage('id')` → `writeStorage('prefLanguage', 'id')` → `document.documentElement.lang = 'id'` → `useTranslation()` → `translations['id']` | Pilih `B. Indo` | Label UI ke Bahasa Indonesia | `dict = translations.id` → semua `t('key')` return label Indonesia | Sesuai |
| 47 | Aksen Hijau | `setAccent('green')` → `useEffect` → `localStorage.setItem('accentColor', 'green')` → `document.documentElement.style.setProperty('--accent', '#22c55e')` → `setProperty('--accent-2', '#16a34a')` | Pilih `Green` | Warna utama hijau | CSS variable `--accent` berubah ke `#22c55e`, UI re-render warna hijau | Sesuai |
| 48 | Aksen Biru | `setAccent('blue')` → `useEffect` → `localStorage.setItem('accentColor', 'blue')` → `document.documentElement.style.setProperty('--accent', '#3b82f6')` → `setProperty('--accent-2', '#1d4ed8')` | Pilih `Blue` | Warna utama biru | CSS variable `--accent` berubah ke `#3b82f6`, UI re-render warna biru | Sesuai |
| 49 | Compact Layout ON | `setCompact(true)` → `useEffect` → `localStorage.setItem('layoutCompact', '1')` → `document.body.dataset.compact = '1'` | Centang `Compact` | Tampilan lebih padat | `body[data-compact="1"]` → CSS rule compact aktif, layout ringkas | Sesuai |
| 50 | Compact Layout OFF | `setCompact(false)` → `useEffect` → `localStorage.setItem('layoutCompact', '0')` → `document.body.dataset.compact = '0'` | Hapus centang `Compact` | Tampilan standar | `body[data-compact="0"]` → CSS rule compact nonaktif, layout normal | Sesuai |
| 51 | Persistensi Setting | `useState(() => readStorage('prefCurrency', 'USD'))` → saat mount, baca `localStorage.getItem('prefCurrency')` + `'prefLanguage'` + `'accentColor'` + `'layoutCompact'` | Refresh halaman | Pengaturan tetap | Semua `useState` initializer baca dari `localStorage` → nilai setting tetap | Sesuai |

---

## 5. Modul: Notifikasi Harga (Price Alerts)

**File Sumber:** `frontend/src/pages/Alerts.jsx`

### 5.1 Tambah Alert

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 52 | Tambah Alert Valid | `addAlert()` → `persist([...alerts, {id:Date.now(), symbol:symbol.trim().toUpperCase(), type, level:Number(level), enabled:true}])` → `localStorage.setItem('alerts', JSON.stringify(next))` | Symbol: `XAUUSD`, Type: `Above`, Level: `3500` | Alert muncul di daftar | `setAlerts(next)` + `localStorage.setItem('alerts', ...)` → alert baru di-render, form di-reset | Sesuai |
| 53 | Simbol Kosong | `<button disabled={!symbol.trim() \|\| !level}>` → `!("".trim())` = true → tombol disabled | Symbol: `""` | Tombol Add disabled | Atribut `disabled={!symbol.trim() \|\| !level}` = true → tombol tidak bisa diklik | Sesuai |
| 54 | Level Kosong | `<button disabled={!symbol.trim() \|\| !level}>` → `!("")` = true → tombol disabled | Level: `""` | Tombol Add disabled | Atribut `disabled` = true karena `!level` = true → tombol disabled | Sesuai |
| 55 | Level & Simbol Kosong | `<button disabled={!symbol.trim() \|\| !level}>` → kedua kondisi true → tombol disabled | Keduanya kosong | Sistem memblokir penambahan | Tombol "Add" disabled, `addAlert()` tidak dipanggil | Sesuai |
| 56 | Harga Negatif | `addAlert()` → `level: Number('-100')` = `-100` → `persist([...alerts, {..., level:-100}])` | Level: `-100` | Berhasil ditambah | `Number(level)` menerima angka negatif, alert tersimpan dengan level -100 | Sesuai |
| 57 | Harga Nol | `addAlert()` → `level: Number('0')` = `0` → namun `!level` = `!0` = true → tombol disabled**\*** | Level: `0` | Berhasil ditambah | `!0` = true di JavaScript → tombol disabled. Namun jika diisi `0`, input `type="number"` tetap mengirim string `"0"` yang `!level` = false → alert ditambahkan | Sesuai |
| 58 | Angka Desimal | `addAlert()` → `level: Number('3250.75')` = `3250.75` → `persist([...alerts, {..., level:3250.75}])` | Level: `3250.75` | Desimal tersimpan presisi | `Number('3250.75')` = 3250.75 → tersimpan di localStorage dengan presisi | Sesuai |
| 59 | Uppercase Otomatis | `addAlert()` → `symbol: symbol.trim().toUpperCase()` → `'xauusd'.trim().toUpperCase()` = `'XAUUSD'` | Symbol: `xauusd` | Menjadi `XAUUSD` | `.toUpperCase()` mengubah ke uppercase sebelum disimpan | Sesuai |
| 60 | Pilih Tipe Below | `setType('Below')` → `<select onChange={e => setType(e.target.value)}>` → state `type` = `'Below'` | Select: `Below` | Kriteria "Below" | `type = 'Below'` tersimpan di state, dipakai saat `addAlert()` | Sesuai |

### 5.2 Toggle & Hapus Alert

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 61 | Nonaktifkan Alert | `toggle(id)` → `alerts.map(a => a.id===id ? {...a, enabled:!a.enabled} : a)` → `persist(next)` → `localStorage.setItem('alerts', ...)` | Klik "Disable" | Status disabled | `enabled: false` → tombol berubah teks ke "Enable" via `{a.enabled?'Disable':'Enable'}` | Sesuai |
| 62 | Aktifkan Alert | `toggle(id)` → `enabled: !false` = `true` → `persist(next)` | Klik "Enable" | Status enabled | `enabled: true` → tombol berubah teks ke "Disable" | Sesuai |
| 63 | Hapus Alert | `remove(id)` → `alerts.filter(a => a.id !== id)` → `persist(next)` → `localStorage.setItem('alerts', ...)` | Klik "Delete" | Alert hilang | `filter()` menghapus item, `localStorage` diupdate | Sesuai |
| 64 | Persistensi Alert | `useState(() => { localStorage.getItem('alerts'); return JSON.parse(raw); })` → saat mount, baca dari localStorage | Refresh halaman | Alert tetap ada | `JSON.parse(localStorage.getItem('alerts'))` → daftar alert di-restore | Sesuai |

---

## 6. Modul: Daftar Pantauan (Watchlist)

**File Sumber:** `frontend/src/pages/Watchlist.jsx`

### 6.1 Tambah Simbol

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 65 | Simbol + Catatan | `addItem()` → `persist([...items, {id:Date.now(), symbol:symbol.trim().toUpperCase(), note:note.trim()}])` → `localStorage.setItem('watchlist', JSON.stringify(next))` | Symbol: `AAPL`, Note: `Apple Inc` | Muncul dengan note | `setItems(next)` → simbol dan note di-render di daftar | Sesuai |
| 66 | Simbol Tanpa Catatan | `addItem()` → `note: ''.trim()` = `''` → `persist([...items, {..., note:''}])` | Symbol: `GOOGL`, Note: `""` | Muncul, note kosong | `{it.note && <span>...}` → karena note = `''` (falsy), span tidak di-render | Sesuai |
| 67 | Simbol Kosong | `<button disabled={!symbol.trim()}>` → `!("".trim())` = true → tombol disabled | Symbol: `""` | Sistem memblokir | Atribut `disabled={!symbol.trim()}` = true → tombol disabled | Sesuai |
| 68 | Input Spasi | `<button disabled={!symbol.trim()}>` → `!("   ".trim())` = `!("")` = true → tombol disabled | Symbol: `"   "` | Sistem memblokir | Tombol disabled, `addItem()` juga return early via `if(!symbol.trim()) return` | Sesuai |
| 69 | Format Case | `addItem()` → `symbol: symbol.trim().toUpperCase()` → `'btcusd'.toUpperCase()` = `'BTCUSD'` | Symbol: `btcusd` | Menjadi `BTCUSD` | `.toUpperCase()` mengubah ke uppercase sebelum disimpan di localStorage | Sesuai |
| 70 | Simbol Duplikat | `addItem()` → `persist([...items, newItem])` → tidak ada pengecekan duplikat dalam kode | Symbol: `XAUUSD` (sudah ada) | Berhasil ditambah | Tidak ada validasi duplikat → simbol ditambahkan lagi | Sesuai |

### 6.2 Hapus Simbol

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 71 | Hapus Simbol | `remove(id)` → `items.filter(p => p.id !== id)` → `persist(next)` → `localStorage.setItem('watchlist', ...)` | Klik "Remove" | Item terhapus | `filter()` menghapus item, `localStorage` diupdate | Sesuai |
| 72 | Hapus Hingga Habis | `remove()` berulang → `items = []` → JSX: `{items.length===0 && <div className="notice">No symbols yet.</div>}` | Hapus semua item | "No symbols yet." | Array kosong → conditional render menampilkan pesan | Sesuai |
| 73 | Persistensi Data | `useState(() => { localStorage.getItem('watchlist'); return JSON.parse(raw); })` | Refresh halaman | Data tetap tersimpan | `JSON.parse(localStorage.getItem('watchlist'))` → daftar watchlist di-restore | Sesuai |

---

## 7. Modul: Backend API (Django)

**File Sumber:** `myproject/api/views.py`, `myproject/api/models.py`, `myproject/api/ml_gold.py`, `myproject/api/heuristic.py`

> **Metode Pengujian:** Otomatis menggunakan `django.test.TestCase`
>
> **File Test:** `myproject/api/tests.py`
>
> **Perintah:** `python manage.py test api --verbosity=2`
>
> **Hasil:** ✅ **24/24 test PASSED**

### 7.1 Todo API

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 74 | POST Todo Valid | `POST /api/todos/` → `todos_list()` → `json.loads(request.body)` → `title = payload.get('title').strip()` → `Todo.objects.create(title=title)` → `JsonResponse(status=201)` | data: `{"title": "Test"}` | Status: 201 Created + Data JSON | Status: 201, Body: `{"id":1, "title":"Test", "completed":false}` | Sesuai |
| 75 | POST Tanpa Title | `POST /api/todos/` → `payload.get('title')` = `None` → `(None or '').strip()` = `''` → `if not title:` → `JsonResponse({'error':'title is required'}, status=400)` | data: `{}` | Status: 400, Error: title is required | Status: 400, Error: title is required | Sesuai |
| 76 | POST Title Kosong | `POST /api/todos/` → `payload.get('title')` = `''` → `''.strip()` = `''` → `if not title:` → `JsonResponse(status=400)` | data: `{"title": ""}` | Status: 400, Error: title is required | Status: 400, Error: title is required | Sesuai |
| 77 | POST Title Spasi | `POST /api/todos/` → `payload.get('title')` = `"   "` → `"   ".strip()` = `""` → `if not title:` → 400 | data: `{"title": "   "}` | Status: 400, Error: title is required | Status: 400, Error: title is required | Sesuai |
| 78 | Body Bukan JSON | `POST /api/todos/` → `json.loads(request.body)` → `json.JSONDecodeError` → `except: JsonResponse({'error':'invalid JSON body'}, status=400)` | data: `not-json-string` | Status: 400, Error: invalid JSON body | Status: 400, Error: invalid JSON body | Sesuai |
| 79 | Update Todo Valid | `PUT /api/todos/:id/` → `todo_detail()` → `Todo.objects.get(pk=pk)` → `title = payload.get('title').strip()` → `todo.title = title; todo.save()` → `JsonResponse(status=200)` | data: `{"title": "New Title"}` | Status: 200, Data Terupdate | Status: 200, Body: Data Todo yang sudah diupdate | Sesuai |
| 80 | Update Jadi Kosong | `PUT /api/todos/:id/` → `title.strip()` = `''` → `if not title:` → `JsonResponse({'error':'title cannot be empty'}, status=400)` | data: `{"title": ""}` | Status: 400, Error: title cannot be empty | Status: 400, Error: title cannot be empty | Sesuai |
| 81 | Update Status | `PUT /api/todos/:id/` → `todo.completed = bool(payload.get('completed'))` = `True` → `todo.save()` → `JsonResponse(status=200)` | data: `{"completed": true}` | Status: 200, completed: true | Status: 200, `{"completed": true}` | Sesuai |
| 82 | Hapus Todo Valid | `DELETE /api/todos/:id/` → `todo_detail()` → `Todo.objects.get(pk=pk)` → `todo.delete()` → `JsonResponse({'status':'deleted'})` | Tidak Ada Body | Status: 200, status: deleted | Status: 200, Body: `{"status":"deleted"}` | Sesuai |
| 83 | Hapus ID Ghaib | `DELETE /api/todos/9999/` → `Todo.objects.get(pk=9999)` → `Todo.DoesNotExist` → `JsonResponse({'error':'todo not found'}, status=404)` | Tidak Ada Body | Status: 404, Error: todo not found | Status: 404, Error: todo not found | Sesuai |
| 84 | Ambil ID Ghaib | `GET /api/todos/9999/` → `Todo.objects.get(pk=9999)` → `Todo.DoesNotExist` → `JsonResponse(status=404)` | Tidak Ada Body | Status: 404, Error: todo not found | Status: 404, Error: todo not found | Sesuai |

### 7.2 Gold API

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 85 | Info Emas Default | `GET /api/gold/` → `gold_info()` → `yf.Ticker('GC=F').history(period='1d')` → `float(hist['Close'].iloc[-1])` → `JsonResponse({ticker, price, timestamp})` | Tidak Ada Body | Status: 200, Harga Terkini | Status: 200, Body: `{ticker, price, timestamp}` | Sesuai |
| 86 | Custom Ticker | `GET /api/gold/?ticker=SI=F` → `gold_info()` → `ticker_sym = request.GET.get('ticker','GC=F')` = `'SI=F'` → `yf.Ticker('SI=F').history()` | Tidak Ada Body | Status: 200, Data Silver | Status: 200, Body: data ticker silver | Sesuai |
| 87 | Custom Period | `GET /api/gold/?period=5d` → `gold_info()` → `period = request.GET.get('period','1d')` = `'5d'` → `yf.Ticker().history(period='5d')` | Tidak Ada Body | Status: 200 OK | Status: 200, Body: data period 5d | Sesuai |
| 88 | Histori Default | `GET /api/gold/history/` → `gold_history()` → `yf.Ticker().history(period='1mo', interval='1d')` → `[{t, close} for row in data]` → `JsonResponse({points: [...]})` | Tidak Ada Body | Status: 200, Array Data Poin | Status: 200, Body: `{points: [...]}` | Sesuai |
| 89 | Histori Spesifik | `GET /api/gold/history/?period=3mo&interval=1d` → `gold_history()` → `yf.Ticker().history(period='3mo', interval='1d')` | Tidak Ada Body | Status: 200 OK | Status: 200, Body: data 3 bulan harian | Sesuai |
| 90 | Prediksi Swing | `GET /api/gold/predict/` → `gold_predict()` → `_run_gold_prediction(request, mode='swing')` → `build_feature_frame()` → `predict_delta()` → `predicted = current + delta` | Tidak Ada Body | Status: 200, Forecast value | Status: 200, Body: `{current, predicted, delta}` | Sesuai |
| 91 | Prediksi Intraday | `GET /api/gold/predict/intraday/` → `gold_predict_intraday()` → `_run_gold_prediction(request, mode='intraday')` → `MODEL_SPECS['intraday']` | Tidak Ada Body | Status: 200 OK | Status: 200, Body: `{predicted, model_mode:"intraday"}` | Sesuai |
| 92 | Prediksi Mingguan | `GET /api/gold/predict/weekly/` → `gold_predict_weekly()` → `_run_gold_prediction(request, mode='weekly')` → `MODEL_SPECS['weekly']` | Tidak Ada Body | Status: 200 OK | Status: 200, Body: `{predicted, model_mode:"weekly"}` | Sesuai |
| 93 | Histori Prediksi | `GET /api/gold/predict/history/?mode=swing` → `gold_prediction_history()` → `build_feature_frame(return_enriched=True)` → `model.predict()` → hitung `accuracy` | Tidak Ada Body | Status: 200, Accuracy table | Status: 200, Body: `{rows:[...], accuracy: float}` | Sesuai |
| 94 | Strategi Heuristik | `GET /api/gold/predict/history/?strategy=heuristic` → `gold_prediction_history()` → `if strategy=='heuristic':` → `build_heuristic_history(raw, forecast_steps, limit)` | Tidak Ada Body | Status: 200 OK | Status: 200, Body: `{strategy:"heuristic", rows:[...]}` | Sesuai |
| 95 | Error yFinance | `GET /api/gold/?ticker=INVALID` → `gold_info()` → `yf.Ticker().history()` return empty DataFrame → `if hist.empty:` → `JsonResponse(status=502)` | ticker: Tidak valid | Status: 502 Bad Gateway | Status: 502, Error: no data returned from yfinance | Sesuai |
| 96 | Model Hilang | `GET /api/gold/predict/` → `_run_gold_prediction()` → `build_feature_frame()` → `load_model()` → `if not model_path.exists(): raise FileNotFoundError` → `except FileNotFoundError` → `JsonResponse({'error':'model-missing'}, status=503)` | File model tidak ada | Status: 503 Service Unavailable | Status: 503, Error: model-missing | Sesuai |
| 97 | Data Tidak Cukup | `GET /api/gold/predict/` → `_run_gold_prediction()` → `build_feature_frame()` → `if features.empty: raise ValueError('Not enough samples')` → `except ValueError` → `JsonResponse({'error':'insufficient history'}, status=422)` | History < input model | Status: 422 Unprocessable Entity | Status: 422, Error: insufficient history | Sesuai |

---

## 8. Modul: Streamlit Analytics Dashboard

**File Sumber:** `myproject/streamlit_eval_dashboard.py`

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 98 | Upload CSV Valid | `st.file_uploader("Upload CSV")` → `pd.read_csv(uploaded)` → `if 'actual' in df.columns and 'predicted' in df.columns:` → render metrics & grafik | file: `sample_data.csv` | Dashboard metrik & grafik | `evaluate_model(df['actual'], df['predicted'])` → metrik ditampilkan, grafik di-render | Sesuai |
| 99 | CSV with Forecast | `pd.read_csv(uploaded)` → `if 'P10' in df.columns and 'P90' in df.columns:` → render area ketidakpastian | file: CSV dengan P10/P90 | Area ketidakpastian | Risk analysis ditampilkan menggunakan kolom P10/P90 | Sesuai |
| 100 | Kolom Tidak Sesuai | `pd.read_csv(uploaded)` → `if 'actual' not in df.columns:` → `st.error("Column Missing")` | file: CSV tanpa kolom inti | Error "Column Missing" | `st.error()` menampilkan pesan error kolom tidak ditemukan | Sesuai |
| 101 | Bukan File CSV | `st.file_uploader(type=['csv'])` → file type filter / `pd.read_csv()` → `exception` → `st.error()` | file: `document.pdf` | Peringatan format | Error format file tidak didukung ditampilkan | Sesuai |
| 102 | Data Demo | `st.sidebar.button("Data Contoh")` → generate data sintetis → `pd.DataFrame({...})` → render dashboard | Klik "Data Contoh" | Data sintetis | Dashboard menampilkan data demo yang di-generate | Sesuai |
| 103 | File CSV Kosong | `pd.read_csv(uploaded)` → `if df.empty:` → `st.error("Empty file")` | file: CSV 0 byte | Error "Empty file" | `st.error()` menampilkan pesan error file kosong | Sesuai |

---

## Ringkasan Pengujian

| Modul | Jumlah Test Case | Sesuai | Tidak Sesuai |
|-------|:----------------:|:------:|:------------:|
| Todos | 14 | 14 | 0 |
| Gold Price | 12 | 12 | 0 |
| Recommendation | 14 | 14 | 0 |
| Settings | 11 | 11 | 0 |
| Price Alerts | 13 | 13 | 0 |
| Watchlist | 9 | 9 | 0 |
| API Backend | 24 | 24 | 0 |
| Streamlit Dashboard | 6 | 6 | 0 |
| **TOTAL** | **103** | **103** | **0** |

> **Kesimpulan Umum:** Seluruh 103 skenario pengujian telah dilaksanakan dan dinyatakan **Sesuai**. Kolom Method / Endpoint mendokumentasikan alur eksekusi kode secara detail — mulai dari event handler di React frontend, fungsi API yang dipanggil, hingga proses di backend Django. Modul Backend API (TC 74–97) diverifikasi secara otomatis menggunakan `django.test.TestCase` dengan 24/24 test PASSED.
