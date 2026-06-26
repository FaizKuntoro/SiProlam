# Rencana Pengujian (Test Case) — Sistem Prediksi Harga Emas (SiProlam)

Dokumen ini berisi rencana skenario pengujian yang akan dilakukan pada setiap modul sistem.
Kolom **Output** dan **Kesimpulan** dikosongkan dan akan diisi setelah pengujian dilaksanakan.

> **Versi:** 1.0
>
> **Tanggal Penyusunan:** 9 April 2026
>
> **Penyusun:** Faiz Kuntoro

---

## 1. Modul: Halaman To-Do (Todos)

**File Sumber:** `Todos.jsx`, `api.js`, `api/views.py`

Fokus pada validasi input penambahan, pengeditan, toggle status, dan penghapusan item to-do.

### 1.1 Tambah Todo

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 1 | Tambah todo valid | `handleSubmit()` → `createTodo({title})` → `POST /api/todos/` | Judul: `"Beli emas 5 gram"` | Todo muncul di daftar, form dikosongkan | | |
| 2 | Tambah todo kosong | `<button disabled={!newTitle.trim()}>` → tombol disabled karena `"".trim()` = `""` (falsy) | Judul: `""` (kosong) | Tombol "Add" disabled, data tidak tersimpan | | |
| 3 | Tambah todo spasi | `<button disabled={!newTitle.trim()}>` → `"   ".trim()` = `""` (falsy) → tombol disabled | Judul: `"   "` | Tombol "Add" disabled, data tidak tersimpan | | |
| 4 | Judul sangat panjang | `handleSubmit()` → `createTodo({title})` → `POST /api/todos/` → `Todo.objects.create(title=title)` | Judul: 500+ karakter | Berhasil ditambah, layout UI tetap rapi | | |
| 5 | Keamanan XSS | `handleSubmit()` → `createTodo()` → React render `<p>{todo.title}</p>` menggunakan JSX (auto-escape) | Judul: `<script>alert('x')</script>` | Ditampilkan sebagai teks biasa (sanitize) | | |
| 6 | Dukungan Emoji | `handleSubmit()` → `createTodo({title})` → `POST /api/todos/` → Django `CharField` (UTF-8) | Judul: `"📊 Analisis"` | Berhasil ditambah dengan emoji yang benar | | |

### 1.2 Edit Todo

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 7 | Edit judul valid | `handleEditSubmit()` → `updateTodo(id, {title})` → `PATCH /api/todos/:id/` → `todo.title = title; todo.save()` | Judul baru: `"Beli emas 10 gram"` | Judul terupdate, mode edit tertutup | | |
| 8 | Edit jadi kosong | `handleEditSubmit()` → `editValue.trim()` = `""` → `if(!title) return;` → early return | Judul baru: `""` | Perubahan ditolak, judul lama tetap ada | | |
| 9 | Edit hanya spasi | `handleEditSubmit()` → `editValue.trim()` = `""` → `if(!title) return;` → early return | Judul baru: `"   "` | Perubahan ditolak, judul lama tetap ada | | |
| 10 | Batal edit | `cancelEdit()` → `setEditingId(null); setEditValue('');` → form edit unmount | Klik tombol "Cancel" | Mode edit tertutup, data tidak berubah | | |

### 1.3 Toggle & Hapus Todo

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 11 | Toggle Selesai | `handleToggle(todo)` → `updateTodo(id, {completed: !todo.completed})` → `PATCH /api/todos/:id/` → `todo.completed = True; todo.save()` | Klik checkbox pada todo aktif | Status jadi completed, visual coret teks | | |
| 12 | Toggle Belum Selesai | `handleToggle(todo)` → `updateTodo(id, {completed: false})` → `PATCH /api/todos/:id/` → `todo.completed = False; todo.save()` | Klik checkbox pada todo selesai | Status kembali menjadi aktif | | |
| 13 | Hapus - Konfirmasi OK | `handleDelete(todo)` → `window.confirm('Remove this task?')` → OK → `deleteTodo(id)` → `DELETE /api/todos/:id/` → `todo.delete()` | Klik "Delete" → OK | Item dihapus secara permanen | | |
| 14 | Hapus - Batal | `handleDelete(todo)` → `window.confirm()` → Cancel → `if(!confirmDelete) return;` → early return | Klik "Delete" → Cancel | Item tetap berada di daftar | | |

---

## 2. Modul: Grafik Harga Emas (Gold Price)

**File Sumber:** `Gold.jsx`, `api.js`, `api/views.py`

Fokus pada interaktivitas chart dan pemuatan data historis secara real-time.

### 2.1 Pemilihan Period (Range)

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 15 | Pilih periode 1D | `setPeriod('1d')` → `useEffect([period])` → `loadHistory('1d', histInterval)` → `fetchGoldHistory({period:'1d'})` → `GET /api/gold/history/?period=1d` | Klik `1D` | Grafik memuat data intraday terakhir | | |
| 16 | Pilih periode 5D | `setPeriod('5d')` → `loadHistory('5d', histInterval)` → `fetchGoldHistory({period:'5d'})` → `GET /api/gold/history/?period=5d` | Klik `5D` | Grafik memuat data 5 hari terakhir | | |
| 17 | Pilih periode 1MO | `setPeriod('1mo')` → `loadHistory('1mo', histInterval)` → `GET /api/gold/history/?period=1mo` | Klik `1MO` | Grafik memuat data 1 bulan terakhir | | |
| 18 | Pilih periode 3MO | `setPeriod('3mo')` → `loadHistory('3mo', histInterval)` → `GET /api/gold/history/?period=3mo` | Klik `3MO` | Grafik memuat data 3 bulan terakhir | | |
| 19 | Pilih periode 6MO | `setPeriod('6mo')` → `loadHistory('6mo', histInterval)` → `GET /api/gold/history/?period=6mo` | Klik `6MO` | Grafik memuat data 6 bulan terakhir | | |
| 20 | Pilih periode 1Y | `setPeriod('1y')` → `loadHistory('1y', histInterval)` → `GET /api/gold/history/?period=1y` | Klik `1Y` | Grafik memuat data 1 tahun terakhir | | |
| 21 | Pilih periode 5Y | `setPeriod('5y')` → `loadHistory('5y', histInterval)` → `GET /api/gold/history/?period=5y` | Klik `5Y` | Grafik memuat data 5 tahun terakhir | | |
| 22 | Pilih periode MAX | `setPeriod('max')` → `loadHistory('max', histInterval)` → `GET /api/gold/history/?period=max` | Klik `MAX` | Grafik memuat seluruh data yang tersedia | | |

### 2.2 Pemilihan Interval

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 23 | Auto-Interval | `useEffect([period])` → `allowedIntervalsByPeriod[period]` → `if(!allowed.includes(histInterval)) setHistInterval(allowed[0])` | Ganti period ke `1D` | Interval otomatis menyesuaikan (misal: 1m) | | |
| 24 | Interval per Jam | `setHistInterval('1h')` → `useEffect([histInterval])` → `loadHistory(period, '1h')` → `GET /api/gold/history/?interval=1h` | Klik `1H` (pada 5D) | Titik data grafik berubah menjadi per jam | | |
| 25 | Interval Harian | `setHistInterval('1d')` → `loadHistory(period, '1d')` → `GET /api/gold/history/?interval=1d` | Klik `1D` (pada 1Y) | Titik data grafik berubah menjadi harian | | |
| 26 | Interval Mingguan | `setHistInterval('1wk')` → `loadHistory(period, '1wk')` → `GET /api/gold/history/?interval=1wk` | Klik `1WK` (pada 5Y) | Titik data grafik berubah menjadi mingguan | | |

---

## 3. Modul: Rekomendasi & Akurasi (AI Prediction)

**File Sumber:** `Recommendation.jsx`, `api.js`, `api/views.py`, `api/ml_gold.py`, `api/heuristic.py`

Fokus pada logika horizon prediksi dan filter evaluasi performa model ML.

### 3.1 Pemilihan Horizon Prediksi

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 27 | Horizon 1 Jam | `setSelectedHorizon('1h')` → `activeMlPrediction = mlIntradayPrediction` → `fetchGoldPrediction({model:'intraday'})` → `GET /api/gold/predict/intraday/` | Klik `1H` | Menampilkan prediksi untuk 1 jam kedepan | | |
| 28 | Horizon 1 Hari | `setSelectedHorizon('1d')` → `activeMlPrediction = mlSwingPrediction` → `fetchGoldPrediction({model:'swing'})` → `GET /api/gold/predict/` | Klik `1D` | Menampilkan prediksi untuk 1 hari kedepan | | |
| 29 | Horizon 1 Minggu | `setSelectedHorizon('1w')` → `activeMlPrediction = mlWeeklyPrediction` → `fetchGoldPrediction({model:'weekly'})` → `GET /api/gold/predict/weekly/` | Klik `1W` | Menampilkan prediksi untuk 1 minggu kedepan | | |

### 3.2 Retrospective Accuracy Controls

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 30 | Akurasi Per Jam | `setRetroInterval('hour')` → `retrospective` useMemo → `source = retroIntraday` (dari `fetchGoldPredictionHistory({mode:'intraday', interval:'30m'})`) | Pilih interval `Hours` | Tabel akurasi memuat data histori per jam | | |
| 31 | Akurasi Harian | `setRetroInterval('day')` → `retrospective` useMemo → `source = retroSwingDay` (dari `fetchGoldPredictionHistory({mode:'swing', interval:'1d'})`) | Pilih interval `Days` | Tabel akurasi memuat data histori harian | | |
| 32 | Akurasi Mingguan | `setRetroInterval('week')` → `retrospective` useMemo → `source = weeklyMode==='legacy' ? retroWeeklyLegacy : retroWeekly` | Pilih interval `Weeks` | Tabel akurasi memuat data histori mingguan | | |
| 33 | Window 10h | `setRetroWindow(10)` → `retrospective` useMemo → `rows.slice(-10)` | Pilih `10h` | Menampilkan 10 baris data terbaru (Hours) | | |
| 34 | Window 24h | `setRetroWindow(24)` → `retrospective` useMemo → `rows.slice(-24)` | Pilih `24h` | Menampilkan 24 baris data terbaru (Hours) | | |
| 35 | Window 72h | `setRetroWindow(72)` → `retrospective` useMemo → `rows.slice(-72)` | Pilih `72h` | Menampilkan 72 baris data terbaru (Hours) | | |
| 36 | Window 120d | `setRetroWindow(120)` → `retrospective` useMemo → `rows.slice(-120)` | Pilih `120d` | Menampilkan 120 baris data terbaru (Days) | | |
| 37 | Window 48w | `setRetroWindow(48)` → `retrospective` useMemo → `rows.slice(-48)` | Pilih `48w` | Menampilkan 48 baris data terbaru (Weeks) | | |

### 3.3 Weekly Source Toggle

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 38 | Sumber ML Model | `setWeeklyMode('model')` → `source = retroWeekly` → `fetchGoldPredictionHistory({mode:'weekly'})` → `GET /api/gold/predict/history/?mode=weekly` | Pilih `Model` | Metrik dihitung berdasarkan prediksi AI | | |
| 39 | Sumber Heuristic | `setWeeklyMode('legacy')` → `source = retroWeeklyLegacy` → `fetchGoldPredictionHistory({strategy:'heuristic'})` → `GET /api/gold/predict/history/?strategy=heuristic` | Pilih `Legacy` | Metrik dihitung berdasarkan rumus manual | | |
| 40 | Toggle Visibility | `setRetroInterval('hour')` → JSX: `{retroInterval === 'week' && (...)}` → render `null` karena `'hour' !== 'week'` | Pindah ke `Hours` | Opsi "Weekly Source" otomatis tersembunyi | | |

---

## 4. Modul: Pengaturan (Settings)

**File Sumber:** `Settings.jsx`, `PreferencesContext.jsx`

Fokus pada kustomisasi UI dan persistensi preferensi pengguna pada local storage.

### 4.1 Preferensi Pengguna

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 41 | Mata Uang USD | `setCurrency('USD')` → `writeStorage('prefCurrency', 'USD')` → `localStorage.setItem('prefCurrency', 'USD')` → `useCurrencyFormatter()` → `Intl.NumberFormat({currency:'USD'})` | Pilih `USD` | Semua harga ditampilkan dalam format $ | | |
| 42 | Mata Uang EUR | `setCurrency('EUR')` → `writeStorage('prefCurrency', 'EUR')` → `useCurrencyFormatter()` → `Intl.NumberFormat({currency:'EUR'})`, konversi: `value * 0.92` | Pilih `EUR` | Semua harga ditampilkan dalam format € | | |
| 43 | Mata Uang IDR | `setCurrency('IDR')` → `writeStorage('prefCurrency', 'IDR')` → `useCurrencyFormatter()` → `Intl.NumberFormat({currency:'IDR'})`, konversi: `value * 15450` | Pilih `IDR` | Semua harga ditampilkan dalam format Rp | | |
| 44 | Mata Uang JPY | `setCurrency('JPY')` → `writeStorage('prefCurrency', 'JPY')` → `useCurrencyFormatter()` → `Intl.NumberFormat({currency:'JPY'})`, konversi: `value * 150` | Pilih `JPY` | Semua harga ditampilkan dalam format ¥ | | |
| 45 | Bahasa English | `setLanguage('en')` → `writeStorage('prefLanguage', 'en')` → `document.documentElement.lang = 'en'` → `useTranslation()` → `translations['en']` | Pilih `English` | Seluruh label teks berubah ke Bahasa Inggris | | |
| 46 | Bahasa Indonesia | `setLanguage('id')` → `writeStorage('prefLanguage', 'id')` → `document.documentElement.lang = 'id'` → `useTranslation()` → `translations['id']` | Pilih `B. Indo` | Seluruh label teks berubah ke Bahasa Indonesia | | |
| 47 | Aksen Hijau | `setAccent('green')` → `useEffect` → `localStorage.setItem('accentColor', 'green')` → `document.documentElement.style.setProperty('--accent', '#22c55e')` → `setProperty('--accent-2', '#16a34a')` | Pilih `Green` | Tema warna utama berubah menjadi hijau | | |
| 48 | Aksen Biru | `setAccent('blue')` → `useEffect` → `localStorage.setItem('accentColor', 'blue')` → `document.documentElement.style.setProperty('--accent', '#3b82f6')` → `setProperty('--accent-2', '#1d4ed8')` | Pilih `Blue` | Tema warna utama berubah menjadi biru | | |
| 49 | Compact Layout ON | `setCompact(true)` → `useEffect` → `localStorage.setItem('layoutCompact', '1')` → `document.body.dataset.compact = '1'` | Centang `Compact` | Tampilan menjadi lebih padat dan ringkas | | |
| 50 | Compact Layout OFF | `setCompact(false)` → `useEffect` → `localStorage.setItem('layoutCompact', '0')` → `document.body.dataset.compact = '0'` | Uncheck `Compact` | Tampilan kembali ke ukuran standar | | |
| 51 | Persistensi Setting | `useState(() => readStorage('prefCurrency', 'USD'))` → saat mount, baca `localStorage.getItem('prefCurrency')` + `'prefLanguage'` + `'accentColor'` + `'layoutCompact'` | Ubah settings → Refresh | Pengaturan tetap sama (tersimpan di browser) | | |

---

## 5. Modul: Notifikasi Harga (Price Alerts)

**File Sumber:** `Alerts.jsx`

Fokus pada validasi kriteria pemicu alert harga.

### 5.1 Tambah Alert

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 52 | Tambah Alert Valid | `addAlert()` → `persist([...alerts, {id:Date.now(), symbol:symbol.trim().toUpperCase(), type, level:Number(level), enabled:true}])` → `localStorage.setItem('alerts', JSON.stringify(next))` | `XAUUSD`, `Above`, `3500` | Alert baru muncul di daftar | | |
| 53 | Simbol Kosong | `<button disabled={!symbol.trim() \|\| !level}>` → `!("".trim())` = true → tombol disabled | Simbol: `""` | Tombol Add disabled/error | | |
| 54 | Level Kosong | `<button disabled={!symbol.trim() \|\| !level}>` → `!("")` = true → tombol disabled | Level: `""` | Tombol Add disabled/error | | |
| 55 | Level & Simbol Kosong | `<button disabled={!symbol.trim() \|\| !level}>` → kedua kondisi true → tombol disabled | Keduanya kosong | Sistem memblokir aksi penambahan | | |
| 56 | Harga Negatif | `addAlert()` → `level: Number('-100')` = `-100` → `persist([...alerts, {..., level:-100}])` | Level: `-100` | Berhasil ditambah (valid secara numerik) | | |
| 57 | Harga Nol | `addAlert()` → `level: Number('0')` = `0` → input `type="number"` mengirim string `"0"` → `!level` = false | Level: `0` | Berhasil ditambah dengan nilai 0 | | |
| 58 | Angka Desimal | `addAlert()` → `level: Number('3250.75')` = `3250.75` → `persist([...alerts, {..., level:3250.75}])` | Level: `3250.75` | Nilai desimal tersimpan dengan presisi | | |
| 59 | Uppercase Otomatis | `addAlert()` → `symbol: symbol.trim().toUpperCase()` → `'xauusd'.toUpperCase()` = `'XAUUSD'` | Input: `xauusd` | Sistem mengubah menjadi `XAUUSD` | | |
| 60 | Pilih Tipe Below | `setType('Below')` → `<select onChange={e => setType(e.target.value)}>` → state `type` = `'Below'` | Select: `Below` | Kriteria tersimpan sebagai "Below" | | |

### 5.2 Toggle & Hapus Alert

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 61 | Nonaktifkan Alert | `toggle(id)` → `alerts.map(a => a.id===id ? {...a, enabled:!a.enabled} : a)` → `persist(next)` → `localStorage.setItem('alerts', ...)` | Klik "Disable" | Status alert menjadi tidak aktif | | |
| 62 | Aktifkan Alert | `toggle(id)` → `enabled: !false` = `true` → `persist(next)` → `localStorage.setItem('alerts', ...)` | Klik "Enable" | Status alert kembali menjadi aktif | | |
| 63 | Hapus Alert | `remove(id)` → `alerts.filter(a => a.id !== id)` → `persist(next)` → `localStorage.setItem('alerts', ...)` | Klik "Delete" | Alert hilang dari daftar | | |
| 64 | Persistensi Alert | `useState(() => { localStorage.getItem('alerts'); return JSON.parse(raw); })` → saat mount, baca dari localStorage | Refresh halaman | Daftar alert tetap tersedia | | |

---

## 6. Modul: Daftar Pantauan (Watchlist)

**File Sumber:** `Watchlist.jsx`

Fokus pada manajemen data aset favorit pengguna.

### 6.1 Tambah Simbol

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 65 | Simbol + Catatan | `addItem()` → `persist([...items, {id:Date.now(), symbol:symbol.trim().toUpperCase(), note:note.trim()}])` → `localStorage.setItem('watchlist', JSON.stringify(next))` | `AAPL`, `Apple Inc` | Muncul di daftar lengkap dengan note | | |
| 66 | Simbol Tanpa Catatan | `addItem()` → `note: ''.trim()` = `''` → `persist([...items, {..., note:''}])` → JSX: `{it.note && <span>...}` → tidak di-render | `GOOGL`, `""` | Muncul di daftar, kolom note kosong | | |
| 67 | Simbol Kosong | `<button disabled={!symbol.trim()}>` → `!("".trim())` = true → tombol disabled | Simbol: `""` | Sistem memblokir penambahan | | |
| 68 | Input Spasi | `<button disabled={!symbol.trim()}>` → `!("   ".trim())` = true → tombol disabled; `addItem()` juga `if(!symbol.trim()) return` | Simbol: `"   "` | Sistem memblokir penambahan | | |
| 69 | Format Case | `addItem()` → `symbol: symbol.trim().toUpperCase()` → `'btcusd'.toUpperCase()` = `'BTCUSD'` | Input: `btcusd` | Otomatis tersimpan sebagai `BTCUSD` | | |
| 70 | Simbol Duplikat | `addItem()` → `persist([...items, newItem])` → tidak ada pengecekan duplikat dalam kode | Input `XAUUSD` lagi | Berhasil ditambah (tidak ada filter duplikat) | | |

### 6.2 Hapus Simbol

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 71 | Hapus Simbol | `remove(id)` → `items.filter(p => p.id !== id)` → `persist(next)` → `localStorage.setItem('watchlist', ...)` | Klik "Remove" | Item terkait terhapus dari tabel | | |
| 72 | Hapus Hingga Habis | `remove()` berulang → `items = []` → JSX: `{items.length===0 && <div>No symbols yet.</div>}` | Hapus semua item | Muncul informasi "No symbols yet." | | |
| 73 | Persistensi Data | `useState(() => { localStorage.getItem('watchlist'); return JSON.parse(raw); })` → saat mount, baca dari localStorage | Refresh halaman | Daftar watchlist tetap tersimpan | | |

---

## 7. Modul: Backend API (Django)

**File Sumber:** `api/views.py`, `api/models.py`, `api/ml_gold.py`, `api/heuristic.py`

Fokus pada integritas data server, endpoint keamanan, dan penanganan error.

### 7.1 Todo API (`/api/todos/`)

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 74 | POST Todo Valid | `POST /api/todos/` → `todos_list()` → `json.loads(request.body)` → `title = payload.get('title').strip()` → `Todo.objects.create(title=title)` → `JsonResponse(status=201)` | data: `{"title": "Test"}` | Status: 201 Created + Data JSON | | |
| 75 | POST Tanpa Title | `POST /api/todos/` → `payload.get('title')` = `None` → `(None or '').strip()` = `''` → `if not title:` → `JsonResponse({'error':'title is required'}, status=400)` | data: `{}` | Status: 400 Bad Request | | |
| 76 | POST Title Kosong | `POST /api/todos/` → `payload.get('title')` = `''` → `''.strip()` = `''` → `if not title:` → `JsonResponse(status=400)` | data: `{"title": ""}` | Status: 400 Bad Request | | |
| 77 | POST Title Spasi | `POST /api/todos/` → `"   ".strip()` = `""` → `if not title:` → `JsonResponse({'error':'title is required'}, status=400)` | data: `{"title": "   "}` | Status: 400 Bad Request | | |
| 78 | Body Bukan JSON | `POST /api/todos/` → `json.loads(request.body)` → `json.JSONDecodeError` → `except: JsonResponse({'error':'invalid JSON body'}, status=400)` | data: `not-json-string` | Status: 400 Bad Request | | |
| 79 | Update Todo Valid | `PUT /api/todos/:id/` → `todo_detail()` → `Todo.objects.get(pk=pk)` → `title.strip()` → `todo.title = title; todo.save()` → `JsonResponse(status=200)` | data: `{"title": "New Title"}` | Status: 200 OK + Data Terupdate | | |
| 80 | Update Jadi Kosong | `PUT /api/todos/:id/` → `title.strip()` = `''` → `if not title:` → `JsonResponse({'error':'title cannot be empty'}, status=400)` | data: `{"title": ""}` | Status: 400 Bad Request | | |
| 81 | Update Status | `PUT /api/todos/:id/` → `todo.completed = bool(payload.get('completed'))` = `True` → `todo.save()` → `JsonResponse(status=200)` | data: `{"completed": true}` | Status: 200 OK (completed: true) | | |
| 82 | Hapus Todo Valid | `DELETE /api/todos/:id/` → `Todo.objects.get(pk=pk)` → `todo.delete()` → `JsonResponse({'status':'deleted'})` | Tidak Ada Body | Status: 200 OK (status: deleted) | | |
| 83 | Hapus ID Ghaib | `DELETE /api/todos/9999/` → `Todo.objects.get(pk=9999)` → `Todo.DoesNotExist` → `JsonResponse({'error':'todo not found'}, status=404)` | Tidak Ada Body | Status: 404 Not Found | | |
| 84 | Ambil ID Ghaib | `GET /api/todos/9999/` → `Todo.objects.get(pk=9999)` → `Todo.DoesNotExist` → `JsonResponse(status=404)` | Tidak Ada Body | Status: 404 Not Found | | |

### 7.2 Gold API (`/api/gold/`)

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 85 | Info Emas Default | `GET /api/gold/` → `gold_info()` → `yf.Ticker('GC=F').history(period='1d')` → `float(hist['Close'].iloc[-1])` → `JsonResponse({ticker, price, timestamp})` | Tidak Ada Body | Status: 200 OK (Harga Terkini) | | |
| 86 | Custom Ticker | `GET /api/gold/?ticker=SI=F` → `gold_info()` → `ticker_sym = request.GET.get('ticker')` = `'SI=F'` → `yf.Ticker('SI=F').history()` | Tidak Ada Body | Status: 200 OK (Data Silver) | | |
| 87 | Custom Period | `GET /api/gold/?period=5d` → `gold_info()` → `period = request.GET.get('period')` = `'5d'` → `yf.Ticker().history(period='5d')` | Tidak Ada Body | Status: 200 OK | | |
| 88 | Histori Default | `GET /api/gold/history/` → `gold_history()` → `yf.Ticker().history(period='1mo', interval='1d')` → `[{t, close} for row in data]` → `JsonResponse({points})` | Tidak Ada Body | Status: 200 OK (Array Data Poin) | | |
| 89 | Histori Spesifik | `GET /api/gold/history/?period=3mo&interval=1d` → `gold_history()` → `yf.Ticker().history(period='3mo', interval='1d')` | Tidak Ada Body | Status: 200 OK | | |
| 90 | Prediksi Swing | `GET /api/gold/predict/` → `gold_predict()` → `_run_gold_prediction(request, mode='swing')` → `build_feature_frame()` → `predict_delta()` → `predicted = current + delta` | Tidak Ada Body | Status: 200 OK (Forecast value) | | |
| 91 | Prediksi Intraday | `GET /api/gold/predict/intraday/` → `gold_predict_intraday()` → `_run_gold_prediction(request, mode='intraday')` → `MODEL_SPECS['intraday']` | Tidak Ada Body | Status: 200 OK | | |
| 92 | Prediksi Mingguan | `GET /api/gold/predict/weekly/` → `gold_predict_weekly()` → `_run_gold_prediction(request, mode='weekly')` → `MODEL_SPECS['weekly']` | Tidak Ada Body | Status: 200 OK | | |
| 93 | Histori Prediksi | `GET /api/gold/predict/history/?mode=swing` → `gold_prediction_history()` → `build_feature_frame(return_enriched=True)` → `model.predict()` → hitung `accuracy` | Tidak Ada Body | Status: 200 OK (Accuracy table) | | |
| 94 | Strategi Heuristik | `GET /api/gold/predict/history/?strategy=heuristic` → `if strategy=='heuristic':` → `build_heuristic_history(raw, forecast_steps, limit)` | Tidak Ada Body | Status: 200 OK | | |
| 95 | Error yFinance | `GET /api/gold/?ticker=INVALID` → `yf.Ticker().history()` return empty → `if hist.empty:` → `JsonResponse(status=502)` | Ticker tidak valid | Status: 502 Bad Gateway | | |
| 96 | Model Hilang | `GET /api/gold/predict/` → `build_feature_frame()` → `load_model()` → `if not model_path.exists(): raise FileNotFoundError` → `except` → `JsonResponse({'error':'model-missing'}, status=503)` | File model tidak ada | Status: 503 Service Unavailable | | |
| 97 | Data Tidak Cukup | `GET /api/gold/predict/` → `build_feature_frame()` → `if features.empty: raise ValueError` → `except ValueError` → `JsonResponse({'error':'insufficient history'}, status=422)` | History < input model | Status: 422 Unprocessable Entity | | |

---

## 8. Modul: Streamlit Analytics Dashboard

**File Sumber:** `streamlit_eval_dashboard.py`

Fokus pada pengolahan data eksternal (CSV) dan keandalan visualisasi.

| No | Skenario Pengujian | Method / Endpoint | Input | Ekspektasi Hasil | Output | Kesimpulan |
|:--:|-------------------|-------------------|-------|-----------------|--------|:----------:|
| 98 | Upload CSV Valid | `st.file_uploader("Upload CSV")` → `pd.read_csv(uploaded)` → `evaluate_model(df['actual'], df['predicted'])` → render metrics & grafik | `sample_data.csv` | Dashboard menampilkan metrik & grafik | | |
| 99 | CSV with Forecast | `pd.read_csv(uploaded)` → `if 'P10' in df.columns and 'P90' in df.columns:` → render area ketidakpastian | File dengan P10/P90 | Menampilkan area ketidakpastian | | |
| 100 | Kolom Tidak Sesuai | `pd.read_csv(uploaded)` → `if 'actual' not in df.columns:` → `st.error("Column Missing")` | CSV tanpa kolom inti | Muncul pesan error "Column Missing" | | |
| 101 | Bukan File CSV | `st.file_uploader(type=['csv'])` → file type filter / `pd.read_csv()` → `exception` → `st.error()` | `document.pdf` | Muncul peringatan format tidak didukung | | |
| 102 | Gunakan Data Demo | `st.sidebar.button("Data Contoh")` → generate data sintetis → `pd.DataFrame({...})` → render dashboard | Klik "Data Contoh" | Dashboard terisi data sintetis | | |
| 103 | File CSV Kosong | `pd.read_csv(uploaded)` → `if df.empty:` → `st.error("Empty file")` | File 0 byte | Muncul pesan error "Empty file" | | |

---

## Ringkasan Rencana Pengujian

| Modul | Jumlah Test Case | Status |
|-------|:----------------:|:------:|
| Todos | 14 | Belum Diuji |
| Gold Price | 12 | Belum Diuji |
| Recommendation | 14 | Belum Diuji |
| Settings | 11 | Belum Diuji |
| Price Alerts | 13 | Belum Diuji |
| Watchlist | 9 | Belum Diuji |
| API Backend | 24 | Belum Diuji |
| Streamlit Dashboard | 6 | Belum Diuji |
| **TOTAL** | **103** | **Belum Diuji** |

> **Catatan:** Kolom "Output" dan "Kesimpulan" akan dilengkapi setelah pengujian dilaksanakan. Hasil pengujian didokumentasikan di file terpisah: `DOKUMENTASI_EVALUASI_PENGUJIAN.md`.
