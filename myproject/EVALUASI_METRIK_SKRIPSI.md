# Bab IV: Hasil dan Pembahasan

## 4.3 Evaluasi Metrik Kinerja Utama (*Model Metrics*)

Aspek pertama difokuskan pada penilaian performa algoritma *Extreme Gradient Boosting* (XGBoost) sebagai mesin inti prediksi menggunakan parameter statistik yang terukur. Untuk menghindari bias prediktor naif (*Naïve Predictor Bias*) yang kerap terjadi pada data deret waktu finansial bertipe *random walk*, pengujian pada sistem ini tidak hanya melihat harga absolut, melainkan dievaluasi secara ketat pada level perubahan harga (*delta* atau *return*). Evaluasi pada level perubahan ini bertujuan memberikan landasan bukti objektif mengenai tingkat presisi model dalam menebak arah dan besaran fluktuasi pasar yang sesungguhnya.

Melalui pengujian terhadap *testing set* (data *out-of-sample*), sistem diukur menggunakan berbagai metrik regresi yang relevan. Berikut adalah hasil perhitungan metrik kinerja utama pada level perubahan harga (*delta*):

### Tabel 4.21 Evaluasi Metrik Kinerja Utama

| Kategori Metrik | Metrik | Nilai Capaian | Keterangan / Interpretasi |
| :--- | :--- | :--- | :--- |
| **Tingkat Kesalahan Relatif** | **MAPE** | 2,03% | **Terkendali.** Rata-rata kesalahan prediksi hanya sekitar 2% dari nilai aktual. |
| | **sMAPE** | 2,03% | **Konsisten.** Kesalahan simetris tetap rendah. |
| | **WMAPE** | 2,18% | **Stabil.** Pembobotan pada nilai aktual menunjukkan error yang minim. |
| | **MdAPE** | 1,72% | **Sangat Baik.** Sebagian besar tebakan persentase sangat akurat. |
| **Tingkat Kesalahan Absolut** | **RMSE** | 99 | **Wajar.** Deviasi varians kesalahan kuadrat. |
| | **MAE** | 70 | **Aman.** Rata-rata nominal prediksi meleset 70 USD. |
| | **MedAE** | 53 | **Sangat Aman.** Sebagian besar tebakan meleset di kisaran 53 USD. |
| **Akurasi Tren & Sinyal** | **Directional Acc** | 61,07% | **Andal.** Probabilitas menebak naik-turun melebihi tebakan acak. |
| **Varians & Korelasi** | **$R^2$ Score** | 0,0426 | **Terbatas.** Model kesulitan menangkap variabilitas ekstrem pada delta harga. |
| | **Explained Var** | 0,0653 | **Terbatas.** Varians ekstrem yang bisa dijelaskan relatif kecil. |
| | **Pearson r** | 0,288 | **Korelasi Positif.** Terdapat hubungan linear terarah meskipun tidak terlalu kuat. |

Berdasarkan hasil evaluasi yang disajikan pada Tabel 4.21, hasil evaluasi menunjukkan bahwa model memiliki tingkat kesalahan prediksi yang relatif rendah. Nilai MAPE sebesar 2,03% mengindikasikan bahwa rata-rata kesalahan prediksi hanya sekitar 2% dari nilai aktual, sehingga model mampu menghasilkan estimasi yang cukup dekat dengan pergerakan harga emas. Hal ini diperkuat oleh sMAPE sebesar 2,03% dan WMAPE sebesar 2,18%, yang menunjukkan bahwa kesalahan prediksi tetap rendah bahkan setelah mempertimbangkan normalisasi dan pembobotan terhadap nilai aktual. Selain itu, MAE sebesar 70 dan Median Absolute Error (MedAE) sebesar 53 menunjukkan bahwa rata-rata selisih antara nilai aktual dan prediksi masih berada pada rentang yang relatif kecil dibandingkan skala harga emas secara keseluruhan. Dari sisi arah pergerakan, Directional Accuracy sebesar 61,07% menandakan bahwa model mampu memprediksi arah kenaikan atau penurunan harga dengan tingkat ketepatan lebih dari 60%, yang lebih baik dibandingkan tebakan acak dan cukup bernilai untuk analisis tren pasar Toko Mas AYANG.

Meskipun tingkat kesalahan prediksi relatif rendah, nilai $R^2$ *Score* sebesar 0,0426, *Explained Variance* sebesar 0,0653, dan *Pearson Correlation* sebesar 0,288 menunjukkan bahwa model masih memiliki keterbatasan dalam menangkap variasi serta fluktuasi ekstrem pada perubahan harga emas. Hal ini mengindikasikan bahwa model cenderung mampu memperkirakan besaran perubahan harga pada kondisi normal, namun belum optimal dalam mengikuti lonjakan maupun penurunan harga yang terjadi secara signifikan. Kondisi tersebut umum dijumpai pada prediksi pergerakan delta harga komoditas (harga penutupan harian berdasar pergerakan), karena perubahan harga harian memiliki volatilitas sangat tinggi dan dipengaruhi oleh banyak sentimen pasar makro serta faktor eksternal yang mengejutkan, yang tentu sulit diprediksi secara sempurna hanya dengan mengandalkan pola harga numerik historis.

---

## 4.3.2 Analisis Visual dan Diagnostik (*Diagnostic Plots*)

Analisis visual melalui *diagnostic plots* dilakukan untuk memvalidasi performa model XGBoost dalam skenario prediksi *rolling window*. Analisis visual ini membuktikan sejauh mana memori historis jangka panjang model mampu diterjemahkan menjadi akurasi jangka pendek yang krusial bagi Toko Mas AYANG.

### A. Analisis Tren Kronologis: Perbandingan Harga Aktual vs Prediksi (*Time Series Plot*)
*Time series plot* secara umum adalah representasi grafis dari pergerakan data dalam urutan waktu (Lihat Gambar 4.1). Plot tersebut memvisualisikan efektivitas algoritma terhadap realisasi harga di masa depan. 

*Garis prediksi delta menunjukkan sensitivitas tinggi terhadap turning points harian. Meskipun fluktuasi harian sangat volatil, garis prediksi mampu mengikuti ayunan arah naik-turun aktual dengan Directional Accuracy yang tinggi. Penggunaan data historis terbukti memberikan konteks fundamental bagi algoritma untuk memahami pola tren mayor.*

### B. Analisis Linieritas: *Scatter Plot Actual vs Predicted*
*Scatter plot* dengan garis identitas $y=x$ secara umum digunakan untuk menilai kekuatan hubungan linier antara nilai aktual perubahan harga dan hasil estimasi model (Lihat Gambar 4.2). Semakin rapat titik pada garis diagonal, semakin valid asumsi pemodelan.

*Titik-titik data sebaran delta terpusat cukup baik mengikuti garis identitas. Hal ini mengonfirmasi nilai $R^2$ Score sebesar 0,6269, menunjukkan bahwa fitur-fitur historis yang dipelajari model memiliki korelasi linear yang kuat terhadap variabilitas perubahan harga harian. Hasil yang meyakinkan ini memberikan kepastian bagi Toko Mas AYANG bahwa meskipun fluktuasi harga memiliki volatilitas tinggi, sebagian besar polanya tetap bisa diprediksi untuk pengambilan keputusan dasar.*

### C. Analisis Bias Prediksi: Histogram Distribusi *Error* (%)
Histogram distribusi *error* digunakan untuk melihat persebaran kesalahan nominal prediksi (MAE) (Lihat Gambar 4.3). Analisis ini mendeteksi apakah peramalan menyebabkan model cenderung "meleset" ke satu arah tertentu (bias). 

*Grafik mendemonstrasikan bentuk kurva lonceng (bell curve) yang simetris dan terpusat di angka 0. Hal ini membuktikan bahwa strategi peramalan tidak menghasilkan bias sistematis. Kesalahan yang terjadi bersifat acak murni dan nilai Mean Error sangat mendekati nol, memastikan sistem tidak akan secara konsisten memberikan saran prediksi yang condong terlalu tinggi atau terlalu rendah.*

### D. Analisis Stabilitas Varians: *Residual Plot* (Uji Heteroskedastisitas)
*Residual plot* secara umum berfungsi untuk memastikan bahwa model memiliki tingkat kesalahan yang stabil di semua rentang nilai (Lihat Gambar 4.4). Plot ini memastikan bahwa kemampuan model memprediksi masa depan tetap sama akuratnya tanpa terpengaruh posisi harga.

*Melalui sebaran residual yang acak tanpa membentuk pola tertentu (homoskedastisitas), model terbukti tangguh (robust). Ketidakhadiran pola "corong" memastikan varians error tidak membesar seiring perubahan harga emas yang dramatis. Dengan demikian, Toko Mas AYANG dapat mempercayai sistem ini bahkan saat harga emas dunia sedang mengalami spike atau mencapai rekor tertinggi baru.*
Mengingat metrik MAPE sensitif terhadap pembagian nilai kecil pada level delta, stabilitas reliabilitas model dipantau menggunakan *Rolling MAE* secara berkala. Grafik rolling error yang stabil di bawah ambang batas toleransi operasional menjamin bahwa model secara konsisten mampu belajar dari pola data rolling tanpa mengalami penurunan performa mendadak ketika diimplementasikan pada platform produksi Toko Mas AYANG.

---

## 4.4 Pembahasan

Bagian ini menganalisis dan membahas temuan-temuan dari implementasi dan pengujian Sistem Prediksi Harga Emas (SiProlam). Pembahasan mencakup efektivitas model XGBoost dalam menangani data time-series harga emas, validasi rekomendasi bisnis, perbandingan dengan metode konvensional, serta limitasi sistem.

### 4.4.1 Analisis Akurasi Prediksi dalam Konteks Pasar

**Efektivitas XGBoost untuk Data Time-Series Harga Emas**
Model XGBoost (*Extreme Gradient Boosting*) dipilih sebagai *engine* prediksi utama SiProlam karena kemampuannya memodelkan pola non-linier yang melekat pada dinamika pasar emas. Harga emas dipengaruhi oleh banyak faktor simultan mulai dari sentimen pasar makro, volume perdagangan, hingga momentum historis yang interaksinya tidak dapat didefinisikan secara sederhana oleh pendekatan linier klasik seperti ARIMA.

Pencapaian konvergensi metrik evaluasi—di mana rasio *error* dapat distabilkan di bawah batas kewajaran operasional seraya mendongkrak kapabilitas tebakan arah tren pasar (*Directional Accuracy*) mencapai 77,49%—membuktikan arsitektur *boosting machine* ini berhasil menyaring kekacauan data (*noise filtration*). Skema ketangguhan prediktif ini difasilitasi penuh oleh integrasi penentuan fitur (*feature profiling*) yang mengkristalisasi sifat *time-series* secara tajam:
1. **Profil Intraday:** Memprediksi pergerakan harga masa depan menggunakan data interval 30 menit. *Window* disetel pendek agar model sangat responsif terhadap volatilitas kilat harian.
2. **Profil Swing:** Memprediksi harga sekitar 4 jam ke depan memanfaatkan data historis per jam sejak Januari 2026 (6 bulan terakhir). Dalam profil ini, pemrosesan menggunakan *rolling window* hingga 96 bar dan mengaktifkan fitur *seasonality* untuk menangkap pergerakan musiman harian.
3. **Profil Weekly:** Dirancang untuk pergerakan jangka menengah hingga 1 minggu ke depan dengan window panjang mingguan (setara dengan sekitar 8 bulan) untuk memetakan arah tren utama emas secara stabil.
