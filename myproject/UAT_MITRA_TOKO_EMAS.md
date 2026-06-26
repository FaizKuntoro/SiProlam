# Dokumen User Acceptance Testing (UAT)
# Sistem Prediksi Harga Emas — SiProlam
## Untuk Mitra Toko Emas

---

> **Versi Dokumen:** 1.0
>
> **Tanggal Penyusunan:** 16 April 2026
>
> **Penyusun:** Faiz Kuntoro
>
> **Ditujukan Kepada:** Mitra Toko Emas (Penguji Eksternal)

---

## Informasi Umum

### Tujuan Pengujian
Dokumen ini bertujuan untuk memvalidasi bahwa **Sistem Prediksi Harga Emas (SiProlam)** telah memenuhi kebutuhan dan harapan pengguna akhir yaitu **pemilik/pegawai toko emas** dalam kegiatan operasional sehari-hari, khususnya dalam memantau harga emas dan mengambil keputusan jual/beli berdasarkan prediksi AI.

### Profil Penguji

| Item | Detail |
|------|--------|
| **Nama Penguji** | *(diisi oleh mitra)* |
| **Nama Toko** | *(diisi oleh mitra)* |
| **Jabatan** | *(Pemilik / Pegawai / Manager)* |
| **Tanggal Pengujian** | *(diisi oleh mitra)* |
| **Perangkat yang Digunakan** | *(PC / Laptop / Tablet / Smartphone)* |
| **Browser** | *(Chrome / Firefox / Edge / Safari)* |

### Petunjuk Pengisian

1. Baca setiap **skenario pengujian** dan ikuti **langkah-langkah** yang diberikan
2. Isi kolom **Hasil** dengan apa yang terjadi di layar Anda
3. Isi kolom **Status** dengan:
   - ✅ **Diterima** — jika fitur berjalan sesuai harapan
   - ❌ **Ditolak** — jika fitur tidak berjalan / ada masalah
4. Isi kolom **Catatan** jika ada saran, feedback, atau masalah yang ditemui
5. **Tidak perlu memiliki pengetahuan teknis** — cukup ikuti langkah-langkah sebagai pengguna biasa

### Skala Penilaian Keseluruhan

Di akhir pengujian, mitra diminta memberikan penilaian keseluruhan:

| Skala | Keterangan |
|:-----:|-----------|
| 1 | Sangat Tidak Setuju |
| 2 | Tidak Setuju |
| 3 | Netral |
| 4 | Setuju |
| 5 | Sangat Setuju |

---

## BAGIAN A: Skenario Pengujian Fungsional

---

### Modul 1 — Dashboard Harga Emas (Gold Price)

Modul ini menampilkan grafik pergerakan harga emas secara real-time dengan berbagai pilihan rentang waktu dan interval.

#### UAT-01: Melihat Harga Emas Terkini

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat melihat harga emas terkini saat membuka halaman Gold Price |
| **Langkah** | 1. Buka aplikasi SiProlam di browser<br>2. Klik menu **"Gold Price"** pada navigasi samping |
| **Harapan** | Halaman menampilkan grafik harga emas beserta harga terkini (dalam USD atau mata uang yang dipilih) |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-02: Memilih Rentang Waktu Grafik

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat melihat pergerakan harga dalam berbagai rentang waktu |
| **Langkah** | 1. Di halaman Gold Price, klik tombol **"1D"** (1 Hari)<br>2. Perhatikan grafik berubah<br>3. Ulangi dengan menekan tombol **"1MO"** (1 Bulan)<br>4. Ulangi dengan menekan tombol **"1Y"** (1 Tahun)<br>5. Ulangi dengan menekan tombol **"MAX"** |
| **Harapan** | Grafik berubah sesuai rentang waktu yang dipilih. Semakin panjang rentang, semakin banyak data yang ditampilkan |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-03: Mengubah Interval Data Grafik

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat mengubah detail data (per jam, per hari, per minggu) |
| **Langkah** | 1. Pilih rentang waktu **"5D"** (5 Hari)<br>2. Klik interval **"1H"** (per jam)<br>3. Ganti rentang waktu ke **"1Y"** (1 Tahun)<br>4. Klik interval **"1D"** (per hari) |
| **Harapan** | Titik data pada grafik berubah kepadatannya sesuai interval. Interval otomatis menyesuaikan jika tidak cocok dengan rentang waktu |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

---

### Modul 2 — Prediksi & Rekomendasi AI (Recommendation)

Modul ini menampilkan hasil prediksi harga emas menggunakan model Machine Learning (XGBoost) beserta rekomendasi aksi dan histori akurasi.

#### UAT-04: Melihat Prediksi Harga 1 Jam Kedepan

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan sistem menampilkan prediksi harga emas untuk 1 jam kedepan |
| **Langkah** | 1. Klik menu **"Recommendation"** pada navigasi samping<br>2. Klik tombol horizon **"1H"** (1 Jam) |
| **Harapan** | Sistem menampilkan: harga saat ini, harga prediksi 1 jam kedepan, perubahan (naik/turun), dan rekomendasi aksi (Buy/Sell/Hold) |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-05: Melihat Prediksi Harga 1 Hari Kedepan

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan sistem menampilkan prediksi harga emas untuk 1 hari kedepan |
| **Langkah** | 1. Di halaman Recommendation, klik tombol horizon **"1D"** (1 Hari) |
| **Harapan** | Sistem menampilkan prediksi harga 1 hari kedepan beserta rekomendasi aksi yang relevan untuk keputusan harian toko |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-06: Melihat Prediksi Harga 1 Minggu Kedepan

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan sistem menampilkan prediksi harga emas untuk 1 minggu kedepan |
| **Langkah** | 1. Di halaman Recommendation, klik tombol horizon **"1W"** (1 Minggu) |
| **Harapan** | Sistem menampilkan prediksi harga 1 minggu kedepan — berguna untuk perencanaan stok emas toko |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-07: Melihat Histori Akurasi Prediksi

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat mengevaluasi seberapa akurat prediksi sistem di masa lalu |
| **Langkah** | 1. Di halaman Recommendation, scroll ke bagian **Retrospective Accuracy**<br>2. Pilih interval **"Hours"**, lalu pilih window **"24h"**<br>3. Ganti interval ke **"Days"**, lalu pilih window **"120d"**<br>4. Ganti interval ke **"Weeks"**, lalu pilih window **"48w"** |
| **Harapan** | Tabel akurasi menampilkan perbandingan harga prediksi vs harga aktual sesuai interval dan window yang dipilih. Terdapat nilai akurasi (%) yang dapat dijadikan acuan kepercayaan |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-08: Membandingkan Sumber Prediksi (AI vs Heuristic)

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat membandingkan prediksi dari model AI dan rumus manual |
| **Langkah** | 1. Di bagian Retrospective Accuracy, pilih interval **"Weeks"**<br>2. Pilih sumber **"Model"** (AI)<br>3. Perhatikan nilai akurasi<br>4. Ganti ke **"Legacy"** (Heuristic)<br>5. Bandingkan nilai akurasi |
| **Harapan** | Kedua sumber menampilkan data akurasi masing-masing. Opsi "Weekly Source" hanya muncul saat interval "Weeks" dipilih |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

---

### Modul 3 — Pengaturan & Personalisasi (Settings)

Modul ini memungkinkan pengguna menyesuaikan tampilan sistem sesuai preferensi.

#### UAT-09: Mengubah Mata Uang ke Rupiah (IDR)

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna toko emas Indonesia dapat melihat harga dalam Rupiah |
| **Langkah** | 1. Klik menu **"Settings"** pada navigasi samping<br>2. Pada bagian Currency, pilih **"IDR"**<br>3. Kembali ke halaman Gold Price atau Recommendation |
| **Harapan** | Semua harga berubah format menjadi **Rupiah (Rp)** dengan konversi yang sesuai |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-10: Mengubah Mata Uang ke USD

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat kembali ke tampilan harga dalam Dolar AS |
| **Langkah** | 1. Di halaman Settings, pilih mata uang **"USD"**<br>2. Kembali ke halaman Gold Price |
| **Harapan** | Semua harga berubah format menjadi **Dolar AS ($)** |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-11: Mengubah Bahasa ke Bahasa Indonesia

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan antarmuka sistem mendukung Bahasa Indonesia |
| **Langkah** | 1. Di halaman Settings, pada bagian Language, pilih **"Bahasa Indonesia"**<br>2. Perhatikan semua label dan teks di seluruh halaman |
| **Harapan** | Seluruh label, tombol, dan teks navigasi berubah ke Bahasa Indonesia |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-12: Mengubah Bahasa ke English

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan antarmuka juga dapat kembali ke Bahasa Inggris |
| **Langkah** | 1. Di halaman Settings, pilih **"English"** |
| **Harapan** | Seluruh label dan teks kembali ke Bahasa Inggris |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-13: Mengubah Warna Tema Aplikasi

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat memilih warna tema sesuai selera |
| **Langkah** | 1. Di halaman Settings, pada bagian Accent Color, pilih **"Green"**<br>2. Perhatikan perubahan warna pada tombol dan elemen utama<br>3. Ganti ke **"Blue"**<br>4. Perhatikan perubahan warna |
| **Harapan** | Warna aksen (tombol, highlight, dll.) berubah sesuai pilihan |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-14: Mengaktifkan Mode Compact

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan tampilan ringkas berfungsi untuk layar yang lebih kecil |
| **Langkah** | 1. Di halaman Settings, centang opsi **"Compact"**<br>2. Perhatikan perubahan layout<br>3. Hapus centang **"Compact"** untuk kembali normal |
| **Harapan** | Saat diaktifkan, tampilan menjadi lebih padat (mengurangi jarak antar elemen). Saat dinonaktifkan, kembali ke ukuran standar |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-15: Persistensi Pengaturan (Tetap Tersimpan)

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengaturan tetap tersimpan meskipun halaman di-refresh |
| **Langkah** | 1. Ubah mata uang ke **IDR** dan bahasa ke **Bahasa Indonesia**<br>2. Tutup browser<br>3. Buka kembali aplikasi SiProlam |
| **Harapan** | Pengaturan mata uang (IDR) dan bahasa (Indonesia) masih tersimpan — tidak kembali ke default |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

---

### Modul 4 — Notifikasi Harga (Price Alerts)

Modul ini memungkinkan pengguna membuat alert/notifikasi ketika harga emas mencapai level tertentu.

#### UAT-16: Membuat Alert Harga "Di Atas" (Above)

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat membuat notifikasi saat harga naik di atas target |
| **Langkah** | 1. Klik menu **"Alerts"** pada navigasi samping<br>2. Isi Symbol: **XAUUSD**<br>3. Pilih Type: **Above**<br>4. Isi Level: **3500**<br>5. Klik tombol **"Add"** |
| **Harapan** | Alert baru muncul di daftar dengan informasi: XAUUSD, Above, 3500 |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-17: Membuat Alert Harga "Di Bawah" (Below)

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat membuat notifikasi saat harga turun di bawah target |
| **Langkah** | 1. Isi Symbol: **XAUUSD**<br>2. Pilih Type: **Below**<br>3. Isi Level: **3200**<br>4. Klik tombol **"Add"** |
| **Harapan** | Alert baru muncul di daftar: XAUUSD, Below, 3200 |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-18: Validasi Input Alert Kosong

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan sistem tidak mengizinkan alert tanpa data yang lengkap |
| **Langkah** | 1. Kosongkan field Symbol (biarkan kosong)<br>2. Kosongkan field Level (biarkan kosong)<br>3. Perhatikan tombol **"Add"** |
| **Harapan** | Tombol "Add" dalam keadaan **disabled** (tidak bisa diklik) selama field Symbol atau Level masih kosong |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-19: Mengaktifkan & Menonaktifkan Alert

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat mengaktifkan/menonaktifkan alert tanpa menghapus |
| **Langkah** | 1. Pada alert yang sudah dibuat, klik tombol **"Disable"**<br>2. Perhatikan status alert berubah<br>3. Klik tombol **"Enable"** untuk mengaktifkan kembali |
| **Harapan** | Alert dapat dinonaktifkan dan diaktifkan kembali. Status visual berubah sesuai kondisi |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-20: Menghapus Alert

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat menghapus alert yang tidak dibutuhkan |
| **Langkah** | 1. Pada alert yang sudah dibuat, klik tombol **"Delete"** |
| **Harapan** | Alert terhapus dari daftar secara permanen |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-21: Persistensi Data Alert

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan daftar alert tetap tersimpan setelah refresh halaman |
| **Langkah** | 1. Buat 2-3 alert baru<br>2. Refresh halaman (tekan F5) |
| **Harapan** | Semua alert yang sudah dibuat masih ada di daftar |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

---

### Modul 5 — Daftar Pantauan (Watchlist)

Modul ini untuk menyimpan daftar simbol/aset yang ingin dipantau oleh pengguna.

#### UAT-22: Menambah Simbol ke Watchlist

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat menambahkan aset yang dipantau |
| **Langkah** | 1. Klik menu **"Watchlist"** pada navigasi samping<br>2. Isi Symbol: **XAUUSD**<br>3. Isi Note: **Emas spot utama**<br>4. Klik tombol **"Add"** |
| **Harapan** | Simbol XAUUSD muncul di daftar pantauan dengan catatan "Emas spot utama" |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-23: Menambah Simbol Tanpa Catatan

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan catatan bersifat opsional |
| **Langkah** | 1. Isi Symbol: **XAGUSD** (Silver)<br>2. Biarkan field Note kosong<br>3. Klik tombol **"Add"** |
| **Harapan** | Simbol XAGUSD muncul di daftar tanpa catatan |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-24: Validasi Input Simbol Kosong

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan sistem tidak mengizinkan simbol kosong |
| **Langkah** | 1. Kosongkan field Symbol<br>2. Perhatikan tombol **"Add"** |
| **Harapan** | Tombol "Add" dalam keadaan **disabled** |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-25: Format Otomatis ke Huruf Besar

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan simbol otomatis diubah ke huruf kapital |
| **Langkah** | 1. Isi Symbol dengan huruf kecil: **xauusd**<br>2. Klik **"Add"**<br>3. Perhatikan simbol yang tersimpan |
| **Harapan** | Simbol tersimpan sebagai **XAUUSD** (huruf besar otomatis) |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-26: Menghapus Simbol dari Watchlist

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat menghapus simbol yang tidak dipantau lagi |
| **Langkah** | 1. Pada salah satu simbol di daftar, klik tombol **"Remove"** |
| **Harapan** | Simbol terhapus dari daftar. Jika semua dihapus, muncul pesan "No symbols yet." |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-27: Persistensi Data Watchlist

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan daftar pantauan tetap tersimpan setelah refresh |
| **Langkah** | 1. Tambahkan beberapa simbol<br>2. Refresh halaman (tekan F5) |
| **Harapan** | Semua simbol yang sudah ditambahkan masih ada di daftar |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

---

### Modul 6 — Manajemen Tugas (Todos)

Modul ini untuk mencatat tugas/agenda yang berkaitan dengan operasional toko emas.

#### UAT-28: Menambah Tugas Baru

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat menambahkan tugas harian toko |
| **Langkah** | 1. Klik menu **"Todos"** pada navigasi samping<br>2. Ketik judul tugas: **"Cek harga buyback emas hari ini"**<br>3. Klik tombol **"Add Task"** |
| **Harapan** | Tugas baru muncul di daftar, field input dikosongkan |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-29: Validasi Tugas Kosong

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan sistem tidak mengizinkan tugas tanpa judul |
| **Langkah** | 1. Biarkan field input kosong<br>2. Perhatikan tombol **"Add Task"** |
| **Harapan** | Tombol "Add Task" dalam keadaan **disabled** |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-30: Mengedit Judul Tugas

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat mengubah judul tugas yang sudah dibuat |
| **Langkah** | 1. Klik tombol **"Edit"** pada salah satu tugas<br>2. Ubah judul menjadi: **"Cek harga buyback emas sore ini"**<br>3. Klik **"Save"** |
| **Harapan** | Judul tugas berubah sesuai perubahan, mode edit tertutup |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-31: Membatalkan Edit Tugas

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat membatalkan perubahan |
| **Langkah** | 1. Klik **"Edit"** pada salah satu tugas<br>2. Ubah judul<br>3. Klik **"Cancel"** |
| **Harapan** | Mode edit tertutup, judul tugas tetap seperti semula (tidak berubah) |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-32: Menandai Tugas Selesai

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat menandai tugas sebagai selesai |
| **Langkah** | 1. Klik checkbox pada salah satu tugas yang belum selesai |
| **Harapan** | Tugas ditandai sebagai selesai (visual: teks dicoret atau berubah warna) |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-33: Menghapus Tugas

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat menghapus tugas yang sudah tidak relevan |
| **Langkah** | 1. Klik tombol **"Delete"** pada salah satu tugas<br>2. Pada dialog konfirmasi, klik **"OK"** |
| **Harapan** | Tugas terhapus dari daftar secara permanen |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-34: Membatalkan Penghapusan Tugas

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat membatalkan penghapusan tugas |
| **Langkah** | 1. Klik tombol **"Delete"** pada salah satu tugas<br>2. Pada dialog konfirmasi, klik **"Cancel"** |
| **Harapan** | Tugas tetap ada di daftar (tidak terhapus) |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

---

### Modul 7 — Dashboard Analitik (Streamlit)

Dashboard terpisah untuk menganalisis performa model prediksi secara mendalam.

#### UAT-35: Menggunakan Data Demo

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan dashboard dapat menampilkan data contoh untuk demo |
| **Langkah** | 1. Buka Dashboard Analitik (Streamlit) di browser<br>2. Di sidebar, klik tombol **"Data Contoh (Demo)"** |
| **Harapan** | Dashboard menampilkan metrik evaluasi (MAPE, RMSE, MAE, R²), grafik perbandingan harga aktual vs prediksi, dan analisis risiko |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-36: Upload File CSV Evaluasi

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan pengguna dapat mengupload data evaluasi sendiri |
| **Langkah** | 1. Di sidebar, pilih **"Upload CSV"**<br>2. Upload file `sample_evaluation_data.csv` atau `sample_data_with_forecast.csv` |
| **Harapan** | Dashboard memproses file dan menampilkan metrik evaluasi serta grafik |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-37: Melihat Rekomendasi Risiko Bisnis

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan dashboard menampilkan rekomendasi bisnis (BUY/HOLD/SELL) |
| **Langkah** | 1. Setelah data dimuat, klik tab **"Analisis Risiko"**<br>2. Perhatikan informasi: Expected Return, Risk Sigma, Risk Ratio<br>3. Perhatikan rekomendasi yang diberikan (BUY/HOLD/SELL) |
| **Harapan** | Rekomendasi ditampilkan dengan warna kode: Hijau (BUY), Kuning (HOLD), Merah (SELL). Informasi risiko lengkap dan mudah dipahami |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-38: Penanganan File Tidak Valid

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan sistem menangani file yang salah dengan pesan error yang jelas |
| **Langkah** | 1. Coba upload file yang **bukan CSV** (misal: file gambar atau PDF)<br>2. Atau upload CSV dengan kolom yang tidak sesuai |
| **Harapan** | Sistem menampilkan pesan error yang jelas dan informatif, bukan crash/error teknis |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

---

### Modul 8 — Keandalan & Performa Sistem

Skenario pengujian tambahan untuk memastikan sistem secara keseluruhan andal.

#### UAT-39: Kecepatan Muat Halaman

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan halaman utama dimuat dalam waktu yang wajar |
| **Langkah** | 1. Buka aplikasi SiProlam<br>2. Klik setiap menu navigasi satu per satu (Gold Price, Recommendation, Settings, Alerts, Watchlist, Todos) |
| **Harapan** | Setiap halaman dimuat dalam waktu **kurang dari 5 detik** |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-40: Kecepatan Memuat Prediksi

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan hasil prediksi AI ditampilkan dalam waktu yang reasonable |
| **Langkah** | 1. Buka halaman Recommendation<br>2. Klik setiap horizon (1H, 1D, 1W)<br>3. Hitung berapa lama sampai prediksi muncul |
| **Harapan** | Hasil prediksi muncul dalam waktu **kurang dari 10 detik** per horizon |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-41: Navigasi Antar Halaman

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan navigasi antara semua fitur berjalan lancar |
| **Langkah** | 1. Mulai dari halaman Gold Price<br>2. Pindah ke Recommendation<br>3. Pindah ke Settings<br>4. Pindah ke Alerts<br>5. Pindah ke Watchlist<br>6. Pindah ke Todos<br>7. Kembali ke Gold Price |
| **Harapan** | Semua perpindahan halaman berjalan mulus tanpa error, halaman kosong, atau loading tak berujung |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-42: Tampilan di Layar Kecil (Responsif)

| Item | Detail |
|------|--------|
| **Tujuan** | Memastikan tampilan tetap rapi di layar kecil (tablet/smartphone) |
| **Langkah** | 1. Buka aplikasi pada perangkat mobile **atau** perkecil jendela browser<br>2. Navigasikan ke beberapa halaman<br>3. Perhatikan layout, tombol, dan grafik |
| **Harapan** | Tidak ada elemen yang terpotong, bertumpuk, atau sulit diklik. Grafik tetap terlihat dengan baik |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

---

## BAGIAN B: Skenario Bisnis Toko Emas

Skenario berikut mensimulasikan alur kerja harian seorang pemilik/pegawai toko emas yang menggunakan SiProlam.

---

#### UAT-43: Skenario — Pengecekan Harga Pagi Hari

| Item | Detail |
|------|--------|
| **Tujuan** | Mensimulasikan kegiatan pagi hari pegawai toko emas untuk mengecek harga |
| **Langkah** | 1. Buka SiProlam<br>2. Buka halaman **Gold Price** → lihat harga emas terkini<br>3. Pilih periode **1D** untuk melihat pergerakan harga sejak kemarin<br>4. Buka halaman **Recommendation** → pilih horizon **1D**<br>5. Catat prediksi apakah harga akan naik/turun hari ini |
| **Harapan** | Pengguna mendapatkan informasi lengkap: harga terkini, trend, dan prediksi arah harga hari ini — cukup untuk menentukan harga jual/beli toko |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-44: Skenario — Perencanaan Stok Mingguan

| Item | Detail |
|------|--------|
| **Tujuan** | Mensimulasikan perencanaan pembelian stok emas mingguan |
| **Langkah** | 1. Buka halaman **Recommendation** → pilih horizon **1W** (1 Minggu)<br>2. Perhatikan prediksi harga 1 minggu ke depan<br>3. Buka tab **Retrospective Accuracy** → pilih interval **Weeks** → window **48w**<br>4. Evaluasi akurasi prediksi mingguan sebelumnya<br>5. Tentukan apakah akan menambah stok atau tidak |
| **Harapan** | Pengguna memiliki data prediksi dan riwayat akurasi yang cukup untuk membuat keputusan pembelian stok emas |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-45: Skenario — Monitoring Harga Saat Volatil

| Item | Detail |
|------|--------|
| **Tujuan** | Mensimulasikan monitoring intensif saat harga emas bergerak tajam |
| **Langkah** | 1. Buka halaman **Gold Price** → pilih periode **1D**, interval **1H**<br>2. Perhatikan pergerakan harga intraday<br>3. Buka halaman **Recommendation** → pilih horizon **1H**<br>4. Lihat prediksi jangka pendek (1 jam)<br>5. Buka halaman **Alerts** → buat alert:<br>&nbsp;&nbsp;&nbsp;- XAUUSD, Above, 3500 (untuk peringatan jika harga melonjak)<br>&nbsp;&nbsp;&nbsp;- XAUUSD, Below, 3200 (untuk peringatan jika harga anjlok) |
| **Harapan** | Pengguna dapat memantau harga secara detail dan menyiapkan alert untuk titik-titik harga kritis |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-46: Skenario — Mengatur Sistem untuk Pegawai Baru

| Item | Detail |
|------|--------|
| **Tujuan** | Mensimulasikan setup awal sistem oleh pemilik toko untuk pegawai baru |
| **Langkah** | 1. Buka halaman **Settings**<br>2. Ubah bahasa ke **Bahasa Indonesia**<br>3. Ubah mata uang ke **IDR** (Rupiah)<br>4. Pilih warna tema yang disukai<br>5. Tutup browser, lalu buka kembali<br>6. Pastikan semua pengaturan masih tersimpan |
| **Harapan** | Pegawai baru dapat langsung menggunakan sistem dalam Bahasa Indonesia dengan harga dalam Rupiah tanpa konfigurasi ulang |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-47: Skenario — Pencatatan Tugas Harian Toko

| Item | Detail |
|------|--------|
| **Tujuan** | Mensimulasikan penggunaan modul To-Do untuk tugas operasional toko |
| **Langkah** | 1. Buka halaman **Todos**<br>2. Tambahkan tugas: **"Update harga display etalase"**<br>3. Tambahkan tugas: **"Hubungi supplier untuk restock"**<br>4. Tambahkan tugas: **"Cek sertifikat emas baru"**<br>5. Selesaikan tugas pertama (klik checkbox)<br>6. Edit tugas kedua menjadi: **"Hubungi supplier besok pagi"**<br>7. Hapus tugas ketiga |
| **Harapan** | Semua operasi (tambah, selesaikan, edit, hapus) berjalan dengan lancar. Daftar tugas mencerminkan perubahan yang dilakukan |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

#### UAT-48: Skenario — Evaluasi Performa Model Bulanan

| Item | Detail |
|------|--------|
| **Tujuan** | Mensimulasikan evaluasi akurasi model prediksi untuk laporan bulanan toko |
| **Langkah** | 1. Buka **Dashboard Analitik (Streamlit)**<br>2. Upload data evaluasi (CSV) atau gunakan data demo<br>3. Di tab **Metrik Evaluasi**, catat nilai MAPE<br>4. Di tab **Plot Actual vs Predicted**, amati seberapa dekat garis prediksi dengan garis aktual<br>5. Di tab **Analisis Risiko**, baca rekomendasi BUY/HOLD/SELL |
| **Harapan** | Pemilik toko mendapatkan gambaran akurasi model (MAPE < 10% = baik) dan rekomendasi yang actionable |
| **Hasil** | *(diisi oleh mitra)* |
| **Status** | *(Diterima / Ditolak)* |
| **Catatan** | *(diisi oleh mitra)* |

---

## BAGIAN C: Kuesioner Kepuasan Pengguna

Berikan penilaian Anda (1–5) untuk setiap pernyataan berikut:

### C.1 Kemudahan Penggunaan (Usability)

| No | Pernyataan | Skor (1-5) |
|:--:|-----------|:----------:|
| 1 | Tampilan aplikasi mudah dipahami sejak pertama kali digunakan | |
| 2 | Navigasi antar halaman jelas dan intuitif | |
| 3 | Informasi harga emas mudah ditemukan dan dibaca | |
| 4 | Saya tidak memerlukan bantuan teknis untuk menggunakan fitur-fitur utama | |
| 5 | Fitur prediksi AI mudah dimengerti hasilnya | |

### C.2 Kegunaan (Usefulness)

| No | Pernyataan | Skor (1-5) |
|:--:|-----------|:----------:|
| 6 | Fitur grafik harga emas membantu saya memantau pergerakan pasar | |
| 7 | Prediksi harga AI berguna untuk pengambilan keputusan jual/beli | |
| 8 | Fitur alert harga berguna untuk memantau titik harga penting | |
| 9 | Fitur to-do/tugas membantu mengelola pekerjaan harian toko | |
| 10 | Informasi akurasi prediksi membantu saya menilai keandalan sistem | |

### C.3 Tampilan & Desain (UI/UX)

| No | Pernyataan | Skor (1-5) |
|:--:|-----------|:----------:|
| 11 | Desain tampilan aplikasi menarik dan profesional | |
| 12 | Warna dan font nyaman untuk dilihat | |
| 13 | Grafik dan chart mudah dibaca dan dipahami | |
| 14 | Tampilan responsif dan tetap rapi di berbagai ukuran layar | |

### C.4 Performa & Keandalan

| No | Pernyataan | Skor (1-5) |
|:--:|-----------|:----------:|
| 15 | Halaman dimuat dengan cepat (tidak lambat) | |
| 16 | Data prediksi ditampilkan tanpa error | |
| 17 | Pengaturan tetap tersimpan setelah browser ditutup dan dibuka kembali | |
| 18 | Sistem tidak pernah crash/error selama pengujian | |

### C.5 Kepuasan Keseluruhan

| No | Pernyataan | Skor (1-5) |
|:--:|-----------|:----------:|
| 19 | Secara keseluruhan, saya puas dengan aplikasi SiProlam | |
| 20 | Saya akan merekomendasikan aplikasi ini kepada rekan sesama pemilik toko emas | |

---

## BAGIAN D: Feedback Terbuka

### D.1 Apa fitur yang paling bermanfaat menurut Anda?

> *(diisi oleh mitra)*

### D.2 Apa fitur yang perlu diperbaiki atau ditingkatkan?

> *(diisi oleh mitra)*

### D.3 Apakah ada fitur tambahan yang Anda harapkan dari sistem ini?

> *(diisi oleh mitra)*

### D.4 Saran atau komentar lainnya:

> *(diisi oleh mitra)*

---

## Ringkasan UAT

### Rekap Skenario Pengujian

| Bagian | Modul | Jumlah Skenario | Diterima | Ditolak |
|--------|-------|:---------------:|:--------:|:-------:|
| A | Dashboard Harga Emas | 3 | | |
| A | Prediksi & Rekomendasi AI | 5 | | |
| A | Pengaturan & Personalisasi | 7 | | |
| A | Notifikasi Harga | 6 | | |
| A | Daftar Pantauan | 6 | | |
| A | Manajemen Tugas | 7 | | |
| A | Dashboard Analitik | 4 | | |
| A | Keandalan & Performa | 4 | | |
| B | Skenario Bisnis Toko Emas | 6 | | |
| | **TOTAL** | **48** | | |

### Hasil Kuesioner

| Kategori | Rata-rata Skor |
|----------|:--------------:|
| Kemudahan Penggunaan (5 item) | |
| Kegunaan (5 item) | |
| Tampilan & Desain (4 item) | |
| Performa & Keandalan (4 item) | |
| Kepuasan Keseluruhan (2 item) | |
| **Rata-rata Total (20 item)** | |

---

### Kesimpulan Akhir UAT

| Item | Detail |
|------|--------|
| **Status Keseluruhan** | *(Diterima / Diterima dengan Catatan / Ditolak)* |
| **Tanggal Penyelesaian** | *(diisi oleh mitra)* |
| **Tanda Tangan Penguji** | *(diisi oleh mitra)* |

---

> **Catatan:** Dokumen ini merupakan bagian dari proses pengujian skripsi dan hasil UAT akan didokumentasikan sebagai bukti validasi sistem oleh pengguna akhir (mitra toko emas).
