5. Activity Diagram: Analisis Risiko Bisnis (User)
Diagram ini menggambarkan alur pengambilan keputusan bisnis berbasis risiko bagi pemilik Toko Mas AYANG berdasarkan sebaran volatilitas harga prediksi emas di masa depan.
Start: User mengakses Tab "Analisis Risiko" di Dashboard atau halaman Rekomendasi.
Input Data Prediksi: Sistem memuat data prediksi harga emas masa depan (baik dari Django REST API maupun unggahan berkas CSV).
Hitung Expected Return: Sistem menghitung nilai harapan atau rata-rata dari seluruh data prediksi harga emas ($E(R)$).
Hitung Risk Sigma: Sistem menghitung standar deviasi ($\sigma$) dari sebaran data prediksi untuk mengukur tingkat ketidakpastian.
Kalkulasi Rasio Risiko: Sistem menghitung Rasio Risiko ($R_r$) berdasarkan pembagian standar deviasi terhadap rata-rata prediksi ($R_r = \frac{\sigma}{E(R)}$).
Kalkulasi Prediction Interval: Sistem menghitung batas pesimistis ($P_{10}$) dan batas optimistis ($P_{90}$) berbasis persentil 10 dan 90.
Penentuan Rekomendasi:
Jika $R_r < 0.5$: Kategori Risiko LOW, Rekomendasi BUY (Beli stok emas).
Jika $0.5 \le R_r < 1.0$: Kategori Risiko MEDIUM, Rekomendasi HOLD (Tahan posisi/stok emas).
Jika $R_r \ge 1.0$: Kategori Risiko HIGH, Rekomendasi SELL / Hindari (Jual/kurangi stok emas).
Visualisasi: Menampilkan metrik ringkasan risiko ($E(R)$, $\sigma$, $R_r$, $P_{10}$, $P_{90}$), teks rekomendasi berkode warna (Hijau/Kuning/Merah), serta grafik histogram distribusi prediksi harga masa depan secara interaktif.
End.
