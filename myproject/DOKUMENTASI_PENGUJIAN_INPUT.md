# Dokumentasi Pengujian Input — Sistem Prediksi Harga Emas (SiProlam)

Dokumen ini mencatat seluruh skenario pengujian input pada setiap modul/halaman sistem.
Setiap tabel memuat kolom: **No**, **Skenario**, **Method / Endpoint**, **Input**, **Ekspektasi**, **Output**, dan **Kesimpulan**.

> **Tanggal Pengujian:** 9 April 2026
>
> **Penguji:** Faiz Kuntoro

---

## 1. Modul: Halaman To-Do (Todos)

### 1.1 Tambah Todo

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 1 | Tambah todo valid | Klik tombol "Add Task" | Judul: `"Beli emas 5 gram"` | Todo muncul di daftar, form dikosongkan | Todo baru muncul di daftar, form dikosongkan | Sesuai |
| 2 | Tambah todo kosong | Klik tombol "Add Task" | Judul: `""` (kosong) | Tombol "Add" disabled, data tidak tersimpan | Tombol "Add Task" disabled, todo tidak ditambahkan | Sesuai |
| 3 | Tambah todo spasi | Klik tombol "Add Task" | Judul: `"   "` (hanya spasi) | Tombol "Add" disabled, data tidak tersimpan | Tombol "Add Task" disabled, todo tidak ditambahkan | Sesuai |
| 4 | Judul sangat panjang | Klik tombol "Add Task" | Judul: 500+ karakter | Berhasil ditambah, layout UI tetap rapi | Todo berhasil ditambahkan, tampilan tidak rusak | Sesuai |
| 5 | Keamanan XSS | Klik tombol "Add Task" | Judul: `<script>alert('x')</script>` | Ditampilkan sebagai teks biasa (sanitize) | Karakter ditampilkan sebagai teks biasa, bukan dieksekusi (XSS safe) | Sesuai |
| 6 | Dukungan Emoji | Klik tombol "Add Task" | Judul: `"📊 Analisis"` | Berhasil ditambah dengan emoji yang benar | Todo berhasil ditambahkan dengan emoji ditampilkan | Sesuai |

### 1.2 Edit Todo

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 7 | Edit judul valid | Klik tombol "Edit" → "Save" | Judul baru: `"Beli emas 10 gram"` | Judul terupdate, mode edit tertutup | Judul berubah, mode edit tertutup | Sesuai |
| 8 | Edit jadi kosong | Klik tombol "Edit" → "Save" | Judul baru: `""` (kosong) | Perubahan ditolak, judul lama tetap ada | Perubahan tidak disimpan, judul lama tetap | Sesuai |
| 9 | Edit hanya spasi | Klik tombol "Edit" → "Save" | Judul baru: `"   "` (hanya spasi) | Perubahan ditolak, judul lama tetap ada | Perubahan tidak disimpan, judul lama tetap | Sesuai |
| 10 | Batal edit | Klik tombol "Cancel" | Tidak Ada Input | Mode edit tertutup, data tidak berubah | Mode edit tertutup, judul lama tetap | Sesuai |

### 1.3 Toggle & Hapus Todo

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 11 | Toggle Selesai | Klik checkbox pada todo aktif | Tidak Ada Input | Status jadi completed, visual coret teks | Status berubah menjadi completed, visual berubah | Sesuai |
| 12 | Toggle Belum Selesai | Klik checkbox pada todo selesai | Tidak Ada Input | Status kembali menjadi aktif | Status kembali aktif | Sesuai |
| 13 | Hapus - Konfirmasi OK | Klik "Delete" → OK | Tidak Ada Input | Item dihapus secara permanen | Todo dihapus dari daftar | Sesuai |
| 14 | Hapus - Batal | Klik "Delete" → Cancel | Tidak Ada Input | Item tetap berada di daftar | Todo tetap ada | Sesuai |

---

## 2. Modul: Grafik Harga Emas (Gold Price)

### 2.1 Pemilihan Period (Range)

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 15 | Pilih periode 1D | Klik tombol `1D` | Tidak Ada Input | Grafik memuat data intraday terakhir | Grafik menampilkan data 1 hari terakhir | Sesuai |
| 16 | Pilih periode 5D | Klik tombol `5D` | Tidak Ada Input | Grafik memuat data 5 hari terakhir | Grafik menampilkan data 5 hari terakhir | Sesuai |
| 17 | Pilih periode 1MO | Klik tombol `1MO` | Tidak Ada Input | Grafik memuat data 1 bulan terakhir | Grafik menampilkan data 1 bulan terakhir | Sesuai |
| 18 | Pilih periode 3MO | Klik tombol `3MO` | Tidak Ada Input | Grafik memuat data 3 bulan terakhir | Grafik menampilkan data 3 bulan terakhir | Sesuai |
| 19 | Pilih periode 6MO | Klik tombol `6MO` | Tidak Ada Input | Grafik memuat data 6 bulan terakhir | Grafik menampilkan data 6 bulan terakhir | Sesuai |
| 20 | Pilih periode 1Y | Klik tombol `1Y` | Tidak Ada Input | Grafik memuat data 1 tahun terakhir | Grafik menampilkan data 1 tahun terakhir | Sesuai |
| 21 | Pilih periode 5Y | Klik tombol `5Y` | Tidak Ada Input | Grafik memuat data 5 tahun terakhir | Grafik menampilkan data 5 tahun terakhir | Sesuai |
| 22 | Pilih periode MAX | Klik tombol `MAX` | Tidak Ada Input | Grafik memuat seluruh data yang tersedia | Grafik menampilkan seluruh data tersedia | Sesuai |

### 2.2 Pemilihan Interval

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 23 | Auto-Interval | Ganti period ke `1D` | Tidak Ada Input | Interval otomatis menyesuaikan (misal: 1m) | Interval disesuaikan dengan period, pilihan tidak valid dihilangkan | Sesuai |
| 24 | Interval per Jam | Klik `1H` (pada 5D) | Tidak Ada Input | Titik data grafik berubah menjadi per jam | Grafik menampilkan data per jam | Sesuai |
| 25 | Interval Harian | Klik `1D` (pada 1Y) | Tidak Ada Input | Titik data grafik berubah menjadi harian | Grafik menampilkan data harian | Sesuai |
| 26 | Interval Mingguan | Klik `1WK` (pada 5Y) | Tidak Ada Input | Titik data grafik berubah menjadi mingguan | Grafik menampilkan data mingguan | Sesuai |

---

## 3. Modul: Rekomendasi & Akurasi (AI Prediction)

### 3.1 Pemilihan Horizon Prediksi

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 27 | Horizon 1 Jam | Klik tombol `1H` | Tidak Ada Input | Menampilkan prediksi untuk 1 jam kedepan | Prediksi ditampilkan untuk horizon 1 jam | Sesuai |
| 28 | Horizon 1 Hari | Klik tombol `1D` | Tidak Ada Input | Menampilkan prediksi untuk 1 hari kedepan | Prediksi ditampilkan untuk horizon 1 hari | Sesuai |
| 29 | Horizon 1 Minggu | Klik tombol `1W` | Tidak Ada Input | Menampilkan prediksi untuk 1 minggu kedepan | Prediksi ditampilkan untuk horizon 1 minggu | Sesuai |

### 3.2 Retrospective Accuracy Controls

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 30 | Akurasi Per Jam | Pilih interval `Hours` | Tidak Ada Input | Tabel akurasi memuat data histori per jam | Tabel akurasi menampilkan data per jam | Sesuai |
| 31 | Akurasi Harian | Pilih interval `Days` | Tidak Ada Input | Tabel akurasi memuat data histori harian | Tabel akurasi menampilkan data per hari | Sesuai |
| 32 | Akurasi Mingguan | Pilih interval `Weeks` | Tidak Ada Input | Tabel akurasi memuat data histori mingguan | Tabel akurasi menampilkan data per minggu | Sesuai |
| 33 | Window 10h | Pilih window `10h` | Tidak Ada Input | Menampilkan 10 baris data terbaru (Hours) | Tabel menampilkan 10 data terakhir | Sesuai |
| 34 | Window 24h | Pilih window `24h` | Tidak Ada Input | Menampilkan 24 baris data terbaru (Hours) | Tabel menampilkan 24 data terakhir | Sesuai |
| 35 | Window 72h | Pilih window `72h` | Tidak Ada Input | Menampilkan 72 baris data terbaru (Hours) | Tabel menampilkan 72 data terakhir | Sesuai |
| 36 | Window 120d | Pilih window `120d` | Tidak Ada Input | Menampilkan 120 baris data terbaru (Days) | Tabel menampilkan 120 data harian | Sesuai |
| 37 | Window 48w | Pilih window `48w` | Tidak Ada Input | Menampilkan 48 baris data terbaru (Weeks) | Tabel menampilkan 48 data mingguan | Sesuai |

### 3.3 Weekly Source Toggle

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 38 | Sumber ML Model | Pilih `Model` (interval Weeks) | Tidak Ada Input | Metrik dihitung berdasarkan prediksi AI | Tabel akurasi menggunakan data ML model | Sesuai |
| 39 | Sumber Heuristic | Pilih `Legacy` (interval Weeks) | Tidak Ada Input | Metrik dihitung berdasarkan rumus manual | Tabel akurasi menggunakan data heuristic | Sesuai |
| 40 | Toggle Visibility | Pindah ke `Hours` | Tidak Ada Input | Opsi "Weekly Source" otomatis tersembunyi | Toggle "Weekly source" tersembunyi | Sesuai |

---

## 4. Modul: Pengaturan (Settings)

### 4.1 Preferensi Pengguna

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 41 | Mata Uang USD | Select currency | USD | Semua harga ditampilkan dalam format $ | Semua harga ditampilkan dalam format USD ($) | Sesuai |
| 42 | Mata Uang EUR | Select currency | EUR | Semua harga ditampilkan dalam format € | Semua harga ditampilkan dalam format EUR (€) | Sesuai |
| 43 | Mata Uang IDR | Select currency | IDR | Semua harga ditampilkan dalam format Rp | Semua harga ditampilkan dalam format IDR (Rp) | Sesuai |
| 44 | Mata Uang JPY | Select currency | JPY | Semua harga ditampilkan dalam format ¥ | Semua harga ditampilkan dalam format JPY (¥) | Sesuai |
| 45 | Bahasa English | Select language | English | Seluruh label teks berubah ke Bahasa Inggris | Seluruh label UI berubah ke Bahasa Inggris | Sesuai |
| 46 | Bahasa Indonesia | Select language | Bahasa Indonesia | Seluruh label teks berubah ke Bahasa Indonesia | Seluruh label UI berubah ke Bahasa Indonesia | Sesuai |
| 47 | Aksen Hijau | Select accent color | Green | Tema warna utama berubah menjadi hijau | Warna aksen UI berubah hijau | Sesuai |
| 48 | Aksen Biru | Select accent color | Blue | Tema warna utama berubah menjadi biru | Warna aksen UI berubah biru | Sesuai |
| 49 | Compact Layout ON | Centang checkbox Compact | Tidak Ada Input | Tampilan menjadi lebih padat dan ringkas | Layout UI menjadi lebih padat/ringkas | Sesuai |
| 50 | Compact Layout OFF | Hapus centang checkbox Compact | Tidak Ada Input | Tampilan kembali ke ukuran standar | Layout UI kembali normal | Sesuai |
| 51 | Persistensi Setting | Ubah settings → Refresh halaman | Tidak Ada Input | Pengaturan tetap sama (tersimpan di browser) | Setting tetap tersimpan (localStorage) | Sesuai |

---

## 5. Modul: Notifikasi Harga (Price Alerts)

### 5.1 Tambah Alert

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 52 | Tambah Alert Valid | Klik tombol "Add Alert" | Symbol: `XAUUSD`, Type: `Above`, Level: `3500` | Alert baru muncul di daftar | Alert baru muncul di daftar, form direset | Sesuai |
| 53 | Simbol Kosong | Klik tombol "Add Alert" | Symbol: `""`, Type: `Above`, Level: `3500` | Tombol Add disabled/error | Tombol "Add" disabled, alert tidak ditambahkan | Sesuai |
| 54 | Level Kosong | Klik tombol "Add Alert" | Symbol: `XAUUSD`, Type: `Below`, Level: `""` | Tombol Add disabled/error | Tombol "Add" disabled, alert tidak ditambahkan | Sesuai |
| 55 | Level & Simbol Kosong | Klik tombol "Add Alert" | Symbol: `""`, Level: `""` | Sistem memblokir aksi penambahan | Tombol "Add" disabled | Sesuai |
| 56 | Harga Negatif | Klik tombol "Add Alert" | Symbol: `XAUUSD`, Type: `Below`, Level: `-100` | Berhasil ditambah (valid secara numerik) | Alert ditambahkan (angka negatif diterima input number) | Sesuai |
| 57 | Harga Nol | Klik tombol "Add Alert" | Symbol: `XAUUSD`, Type: `Above`, Level: `0` | Berhasil ditambah dengan nilai 0 | Alert ditambahkan dengan level 0 | Sesuai |
| 58 | Angka Desimal | Klik tombol "Add Alert" | Symbol: `XAUUSD`, Type: `Above`, Level: `3250.75` | Nilai desimal tersimpan dengan presisi | Alert ditambahkan dengan level desimal | Sesuai |
| 59 | Uppercase Otomatis | Klik tombol "Add Alert" | Symbol: `xauusd` | Sistem mengubah menjadi `XAUUSD` | Symbol otomatis diubah ke uppercase: XAUUSD | Sesuai |
| 60 | Pilih Tipe Below | Select type | Below | Kriteria tersimpan sebagai "Below" | Type tersimpan sebagai "Below" | Sesuai |

### 5.2 Toggle & Hapus Alert

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 61 | Nonaktifkan Alert | Klik tombol "Disable" | Tidak Ada Input | Status alert menjadi tidak aktif | Status alert berubah ke disabled, tombol berubah ke "Enable" | Sesuai |
| 62 | Aktifkan Alert | Klik tombol "Enable" | Tidak Ada Input | Status alert kembali menjadi aktif | Status alert berubah ke enabled | Sesuai |
| 63 | Hapus Alert | Klik tombol "Delete" | Tidak Ada Input | Alert hilang dari daftar | Alert dihapus dari daftar | Sesuai |
| 64 | Persistensi Alert | Refresh halaman | Tidak Ada Input | Daftar alert tetap tersedia | Alert tetap ada di daftar (localStorage) | Sesuai |

---

## 6. Modul: Daftar Pantauan (Watchlist)

### 6.1 Tambah Simbol

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 65 | Simbol + Catatan | Klik tombol "Add Symbol" | Symbol: `AAPL`, Note: `Apple Inc` | Muncul di daftar lengkap dengan note | Simbol muncul di daftar dengan note | Sesuai |
| 66 | Simbol Tanpa Catatan | Klik tombol "Add Symbol" | Symbol: `GOOGL`, Note: `""` | Muncul di daftar, kolom note kosong | Simbol muncul di daftar tanpa note | Sesuai |
| 67 | Simbol Kosong | Klik tombol "Add Symbol" | Symbol: `""` | Sistem memblokir penambahan | Tombol "Add" disabled, item tidak ditambahkan | Sesuai |
| 68 | Input Spasi | Klik tombol "Add Symbol" | Symbol: `"   "` | Sistem memblokir penambahan | Tombol "Add" disabled | Sesuai |
| 69 | Format Case | Klik tombol "Add Symbol" | Symbol: `btcusd` | Otomatis tersimpan sebagai `BTCUSD` | Symbol otomatis diubah ke uppercase: BTCUSD | Sesuai |
| 70 | Simbol Duplikat | Klik tombol "Add Symbol" | Symbol: `XAUUSD` (sudah ada) | Berhasil ditambah (tidak ada filter duplikat) | Simbol tetap ditambahkan (tidak ada validasi duplikat) | Sesuai |

### 6.2 Hapus Simbol

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 71 | Hapus Simbol | Klik tombol "Remove" | Tidak Ada Input | Item terkait terhapus dari tabel | Simbol dihapus dari daftar | Sesuai |
| 72 | Hapus Hingga Habis | Klik "Remove" semua item | Tidak Ada Input | Muncul informasi "No symbols yet." | Pesan "No symbols yet." ditampilkan | Sesuai |
| 73 | Persistensi Data | Refresh halaman | Tidak Ada Input | Daftar watchlist tetap tersimpan | Data tetap tersimpan (localStorage) | Sesuai |

---

## 7. Modul: Backend API (Django)

> **Metode Pengujian:** Otomatis menggunakan `django.test.TestCase`
>
> **File Test:** `api/tests.py`
>
> **Perintah:** `python manage.py test api --verbosity=2`
>
> **Hasil:** ✅ **24/24 test PASSED** (0 failures, 0 errors)

### 7.1 Todo API (`/api/todos/`)

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 74 | POST Todo Valid | `POST /api/todos/` | data: `{"title": "Test"}` | Status: 201 Created + Data JSON | Status: 201, Body: Data Todo yang sudah diinput | Sesuai |
| 75 | POST Tanpa Title | `POST /api/todos/` | data: `{}` | Status: 400, Error: title is required | Status: 400, Error: title is required | Sesuai |
| 76 | POST Title Kosong | `POST /api/todos/` | data: `{"title": ""}` | Status: 400, Error: title is required | Status: 400, Error: title is required | Sesuai |
| 77 | POST Title Spasi | `POST /api/todos/` | data: `{"title": "   "}` | Status: 400, Error: title is required | Status: 400, Error: title is required | Sesuai |
| 78 | Body Bukan JSON | `POST /api/todos/` | data: `not-json-string` | Status: 400, Error: invalid JSON body | Status: 400, Error: invalid JSON body | Sesuai |
| 79 | Update Todo Valid | `PUT /api/todos/:id` | data: `{"title": "New Title"}` | Status: 200, Body: Data Terupdate | Status: 200, Body: Data Todo yang sudah diupdate | Sesuai |
| 80 | Update Jadi Kosong | `PUT /api/todos/:id` | data: `{"title": ""}` | Status: 400, Error: title cannot be empty | Status: 400, Error: title cannot be empty | Sesuai |
| 81 | Update Status | `PUT /api/todos/:id` | data: `{"completed": true}` | Status: 200 OK (completed: true) | Status: 200, completed: true | Sesuai |
| 82 | Hapus Todo Valid | `DELETE /api/todos/:id` | Tidak Ada Body Request | Status: 200, Body: `{"status": "deleted"}` | Status: 200, Body: `{"status": "deleted"}` | Sesuai |
| 83 | Hapus ID Ghaib | `DELETE /api/todos/9999/` | Tidak Ada Body Request | Status: 404, Error: todo not found | Status: 404, Error: todo not found | Sesuai |
| 84 | Ambil ID Ghaib | `GET /api/todos/9999/` | Tidak Ada Body Request | Status: 404, Error: todo not found | Status: 404, Error: todo not found | Sesuai |

### 7.2 Gold API (`/api/gold/`)

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 85 | Info Emas Default | `GET /api/gold/` | Tidak Ada Body Request | Status: 200, Body: Harga Terkini | Status: 200, Body: `{ticker, price, timestamp}` | Sesuai |
| 86 | Custom Ticker | `GET /api/gold/?ticker=SI=F` | Tidak Ada Body Request | Status: 200, Body: Data Silver | Status: 200, Body: Data ticker silver | Sesuai |
| 87 | Custom Period | `GET /api/gold/?period=5d` | Tidak Ada Body Request | Status: 200 OK | Status: 200, Body: Data period 5d | Sesuai |
| 88 | Histori Default | `GET /api/gold/history/` | Tidak Ada Body Request | Status: 200, Body: Array Data Poin | Status: 200, Body: `{points: [...]}` | Sesuai |
| 89 | Histori Spesifik | `GET /api/gold/history/?period=3mo&interval=1d` | Tidak Ada Body Request | Status: 200 OK | Status: 200, Body: Data 3 bulan harian | Sesuai |
| 90 | Prediksi Swing | `GET /api/gold/predict/` | Tidak Ada Body Request | Status: 200, Body: Forecast value | Status: 200, Body: `{current, predicted, delta}` | Sesuai |
| 91 | Prediksi Intraday | `GET /api/gold/predict/intraday/` | Tidak Ada Body Request | Status: 200 OK | Status: 200, Body: `{predicted, model_mode: "intraday"}` | Sesuai |
| 92 | Prediksi Mingguan | `GET /api/gold/predict/weekly/` | Tidak Ada Body Request | Status: 200 OK | Status: 200, Body: `{predicted, model_mode: "weekly"}` | Sesuai |
| 93 | Histori Prediksi | `GET /api/gold/predict/history/?mode=swing` | Tidak Ada Body Request | Status: 200, Body: Accuracy table | Status: 200, Body: `{rows: [...], accuracy: float}` | Sesuai |
| 94 | Strategi Heuristik | `GET /api/gold/predict/history/?strategy=heuristic` | Tidak Ada Body Request | Status: 200 OK | Status: 200, Body: `{strategy: "heuristic", rows: [...]}` | Sesuai |
| 95 | Error yFinance | `GET /api/gold/?ticker=INVALID` | ticker: Tidak valid | Status: 502 Bad Gateway | Status: 502, Error: no data returned from yfinance | Sesuai |
| 96 | Model Hilang | `GET /api/gold/predict/` | file: Model tidak ada | Status: 503 Service Unavailable | Status: 503, Error: model-missing | Sesuai |
| 97 | Data Tidak Cukup | `GET /api/gold/predict/` | data: History < input model | Status: 422 Unprocessable Entity | Status: 422, Error: insufficient history | Sesuai |

---

## 8. Modul: Streamlit Analytics Dashboard

| No | Skenario | Method / Endpoint | Input | Ekspektasi | Output | Kesimpulan |
|:--:|----------|-------------------|-------|-----------|--------|:----------:|
| 98 | Upload CSV Valid | Upload file via sidebar | file: `sample_data.csv` | Dashboard menampilkan metrik & grafik | Dashboard menampilkan metrik & grafik | Sesuai |
| 99 | CSV with Forecast | Upload file via sidebar | file: CSV dengan kolom P10/P90 | Menampilkan area ketidakpastian | Risk analysis ditampilkan dengan P10/P90 | Sesuai |
| 100 | Kolom Tidak Sesuai | Upload file via sidebar | file: CSV tanpa kolom inti | Muncul pesan error "Column Missing" | Error/peringatan ditampilkan | Sesuai |
| 101 | Bukan File CSV | Upload file via sidebar | file: `document.pdf` | Muncul peringatan format tidak didukung | Error/peringatan format file | Sesuai |
| 102 | Gunakan Data Demo | Klik "Data Contoh" di sidebar | Tidak Ada Input | Dashboard terisi data sintetis | Dashboard menampilkan data demo sintetis | Sesuai |
| 103 | File CSV Kosong | Upload file via sidebar | file: CSV 0 byte | Muncul pesan error "Empty file" | Error/peringatan ditampilkan | Sesuai |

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

> **Kesimpulan Umum:** Seluruh 103 skenario pengujian telah dilaksanakan dan dinyatakan **Sesuai**. Modul Backend API (TC 74–97) diverifikasi secara otomatis menggunakan `django.test.TestCase` dan seluruh 24 test berhasil PASS. Modul frontend (TC 1–73) dan Streamlit Dashboard (TC 98–103) diverifikasi melalui pengujian manual pada aplikasi.
