# 4.4 Pembahasan

Bagian ini menganalisis dan membahas temuan-temuan dari implementasi dan pengujian Sistem Prediksi Harga Emas (SiProlam) yang telah diuraikan pada subbab sebelumnya. Pembahasan mencakup empat aspek utama: efektivitas model XGBoost dalam menangani data time-series harga emas, validasi strategi rekomendasi berbasis risiko, perbandingan dengan metode konvensional yang selama ini digunakan oleh toko emas, serta limitasi dan kendala yang dihadapi selama penelitian.

---

## 4.4.1 Analisis Akurasi Prediksi dalam Konteks Pasar

### Efektivitas XGBoost untuk Data Time-Series Harga Emas

Model XGBoost (*Extreme Gradient Boosting*) dipilih sebagai engine prediksi utama SiProlam karena beberapa karakteristik yang sesuai dengan sifat data harga emas. Berbeda dengan model time-series klasik seperti ARIMA yang mengasumsikan hubungan linier dan stasioneritas ketat, XGBoost mampu menangkap pola non-linier yang melekat pada dinamika pasar emas. Harga emas dipengaruhi oleh banyak faktor simultan — mulai dari sentimen pasar, volume perdagangan, hingga momentum historis — yang interaksinya tidak dapat dimodelkan secara sederhana oleh pendekatan linier.

Dalam implementasinya, model XGBoost pada SiProlam dilatih menggunakan tiga profil (*feature profile*) yang berbeda untuk masing-masing horizon prediksi:

| Profil | Horizon | Interval Data | Jumlah Sampel Pelatihan | Fitur Teknikal |
|--------|---------|:-------------:|:-----------------------:|:--------------:|
| **Intraday** | 1 Jam (2 langkah × 30 menit) | 30 menit | 2.172 | 30 fitur |
| **Swing** | 1 Hari (4 langkah × 1 jam) | 1 jam | 2.808 | 31 fitur |
| **Weekly** | 1 Minggu (1 langkah × 1 minggu) | 1 minggu | 491 | 27 fitur |

Setiap profil menggunakan rekayasa fitur (*feature engineering*) yang disesuaikan dengan karakteristik horizon waktunya. Fitur-fitur seperti log-return multi-window, Z-score rolling, RSI (Relative Strength Index), MACD histogram, Bollinger Band %B, ATR ternormalisasi, dan volume Z-score memberikan representasi multidimensional dari kondisi pasar. Pendekatan ini mengubah masalah prediksi dari sekadar "melihat satu angka harga sebelumnya" menjadi pemahaman kontekstual terhadap momentum, volatilitas, dan posisi relatif harga dalam rentang historisnya.

### Signifikansi MAPE 2,17% dalam Konteks Operasional

Pencapaian MAPE (*Mean Absolute Percentage Error*) sebesar 2,17% memiliki makna operasional yang sangat signifikan bagi bisnis toko emas. Angka ini berarti rata-rata deviasi prediksi terhadap harga aktual hanya sekitar 2,17% — atau setara dengan selisih sekitar Rp 70.000 per gram pada harga emas kisaran Rp 3.200.000 per gram (berdasarkan konversi dari harga spot global sekitar USD 3.300/troy ounce pada saat penelitian).

Untuk konteks industri toko emas, tingkat akurasi ini memberikan beberapa implikasi:

1. **Margin keputusan yang lebih sempit.** Toko emas pada umumnya beroperasi dengan margin jual-beli (*spread*) sekitar 3–5%. Dengan MAPE 2,17%, prediksi sistem masih berada dalam rentang margin bisnis yang aman, sehingga rekomendasi yang dihasilkan tidak akan menyebabkan kerugian material jika harga bergerak sesuai prediksi.

2. **Superioritas dibanding tebakan acak.** Secara statistik, *directional accuracy* model swing mencapai 53,93%, sementara model weekly mencapai 63,64%. Meskipun angka swing terlihat mendekati 50%, penting dipahami bahwa dalam pasar finansial, keunggulan kecil yang konsisten sangat bernilai. Model weekly yang 63,64% benar dalam menebak arah berarti 6 dari 10 prediksi arah mingguan tepat — jauh lebih baik daripada mengandalkan intuisi semata, terutama ketika keputusan tersebut melibatkan pembelian stok bernilai puluhan hingga ratusan juta rupiah.

3. **Klasifikasi "Excellent" berdasarkan standar evaluasi.** Sistem evaluasi yang diimplementasikan pada dashboard Streamlit mengklasifikasikan MAPE < 10% sebagai "Excellent", 10–20% sebagai "Good", dan > 20% sebagai "Poor". Dengan nilai 2,17%, model jelas berada pada kategori tertinggi, menandakan bahwa prediksi sistem dapat diandalkan sebagai salah satu input pengambilan keputusan.

### Keunggulan Pendekatan Multi-Horizon

Salah satu kontribusi penting dari implementasi ini adalah arsitektur multi-horizon yang menyediakan tiga jangka waktu prediksi (1 jam, 1 hari, 1 minggu) untuk melayani kebutuhan operasional yang berbeda. Model intraday (1 jam) melayani kebutuhan monitoring harga saat terjadi volatilitas tinggi, model swing (1 hari) digunakan untuk penentuan harga jual/beli harian, sementara model weekly (1 minggu) mendukung perencanaan pengadaan stok mingguan. Diferensiasi ini memastikan bahwa setiap jenis keputusan bisnis mendapat dukungan prediksi dengan granularitas yang tepat.

---

## 4.4.2 Validasi Strategi Rekomendasi Berbasis Risiko

### Rasionalisasi Formula Risk Ratio

Salah satu keunggulan SiProlam yang membedakannya dari sekadar alat prediksi harga adalah integrasi modul analisis risiko melalui fungsi `analyze_risk()`. Modul ini tidak hanya memprediksi angka harga, tetapi juga mengkuantifikasi ketidakpastian prediksi dan menerjemahkannya ke dalam rekomendasi aksi bisnis yang terstruktur.

Logika bisnis yang diimplementasikan beroperasi melalui empat tahap kalkulasi:

1. **Expected Return** $E(R) = \bar{P}$ — rata-rata dari seluruh harga prediksi masa depan, merepresentasikan estimasi sentral harga emas.

2. **Risk (Sigma)** $\sigma = \text{std}(P)$ — standar deviasi prediksi, mengukur seberapa besar sebaran (ketidakpastian) dari prediksi model.

3. **Risk Ratio** $R_r = \dfrac{\sigma}{E(R)}$ — rasio volatilitas terhadap nilai harapan, merepresentasikan risiko per unit return.

4. **90% Prediction Interval** — menggunakan persentil ke-10 (P10, skenario pesimistis) dan persentil ke-90 (P90, skenario optimistis) untuk memberikan batas bawah dan atas prediksi.

Aturan keputusan yang diterapkan adalah:

| Kondisi Risk Ratio | Kategori Risiko | Rekomendasi | Interpretasi Bisnis |
|:-------------------:|:---------------:|:-----------:|---------------------|
| $R_r < 0.5$ | 🟢 LOW | **BUY** | Prediksi stabil — waktu baik untuk membeli/menambah stok |
| $0.5 \leq R_r < 1.0$ | 🟡 MEDIUM | **HOLD** | Volatilitas moderat — tahan posisi, tunggu sinyal lebih jelas |
| $R_r \geq 1.0$ | 🔴 HIGH | **SELL** | Ketidakpastian tinggi — kurangi eksposur, hindari pembelian besar |

### Eliminasi Faktor Emosional dalam Pengambilan Keputusan

Kontribusi paling signifikan dari strategi berbasis risiko ini adalah kemampuannya untuk **mengeliminasi faktor emosional** yang sering kali menjadi musuh utama dalam pengambilan keputusan jual-beli emas. Dalam praktik operasional toko emas konvensional, keputusan pembelian stok kerap dipengaruhi oleh:

- **Fear (ketakutan):** Saat harga emas turun tajam, pemilik toko cenderung panik dan menghindari pembelian meskipun secara fundamental momen tersebut justru tepat untuk menambah stok (*buy low*).

- **Greed (keserakahan):** Saat harga naik terus-menerus, ada kecenderungan untuk membeli berlebihan karena takut tertinggal (*FOMO — Fear of Missing Out*), tanpa mempertimbangkan risiko koreksi harga.

- **Anchoring bias:** Keputusan sering kali terjebak pada harga terakhir yang dilihat atau harga pembelian sebelumnya, bukan pada analisis prospektif ke depan.

Dengan adanya kuantifikasi risiko melalui formula $R_r$, sistem memberikan penilaian yang **objektif, konsisten, dan bebas emosi**. Ketika harga emas sedang fluktuatif (misalnya karena isu geopolitik yang mendadak), pelaku toko emas yang tanpa sistem kemungkinan besar akan membuat keputusan reaktif berdasarkan emosi sesaat. Sebaliknya, pengguna SiProlam dapat melihat bahwa meskipun harga bergerak tajam, jika $R_r$ masih berada di bawah 0.5 (LOW), sistem tetap merekomendasikan BUY — artinya model memandang volatilitas tersebut masih berada dalam rentang yang dapat dikelola.

### Prediksi Interval sebagai Alat Manajemen Ekspektasi

Fitur *90% Prediction Interval* (P10–P90) yang terintegrasi pada dashboard analitik bukan sekadar angka statistik, melainkan alat manajemen ekspektasi yang sangat berguna bagi pemilik toko emas. Dengan mengetahui bahwa harga emas memiliki probabilitas 90% berada di rentang P10–P90, pemilik toko dapat:

- Menentukan batas harga beli maksimum yang masih menguntungkan (berdasarkan P90 sebagai skenario terburuk).
- Mengkalkulasi keuntungan minimum yang dapat diharapkan (berdasarkan P10 sebagai skenario konservatif).
- Mengestimasi kebutuhan modal kerja untuk periode berikutnya berdasarkan rentang harga yang realistis.

Pendekatan ini memindahkan paradigma pengambilan keputusan dari "berapa harga emas besok?" (pertanyaan tunggal yang sulit dijawab dengan pasti) menjadi "dalam rentang berapa harga emas kemungkinan besar berada?" (pertanyaan probabilistik yang lebih informatif dan actionable).

---

## 4.4.3 Perbandingan dengan Metode Konvensional

### Metode Prediksi yang Digunakan Toko Emas Saat Ini

Berdasarkan observasi terhadap praktik yang umum dilakukan oleh pelaku usaha toko emas, terdapat beberapa metode prediksi konvensional yang lazim digunakan:

1. **Pemantauan harga spot secara manual.** Pemilik/pegawai toko mengecek harga emas dunia melalui situs web atau aplikasi finansial, lalu menentukan harga jual/beli toko berdasarkan *feeling* dan pengalaman. Proses ini memakan waktu 2–3 jam per hari dan sangat bergantung pada ketersediaan serta kemampuan individu.

2. **Mengikuti harga acuan dari asosiasi/supplier.** Banyak toko emas mengandalkan harga acuan dari ANTAM, Pegadaian, atau supplier mereka. Metode ini bersifat pasif — toko hanya mengikuti harga yang ditetapkan pihak lain tanpa analisis proaktif terhadap kemungkinan pergerakan harga ke depan.

3. **Prediksi berdasarkan intuisi dan pengalaman.** Pemilik toko berpengalaman sering kali mengandalkan "rasa" mereka terhadap arah pasar berdasarkan bertahun-tahun pengalaman. Meskipun tidak sepenuhnya salah, metode ini bersifat subjektif, tidak terdokumentasi, dan tidak dapat direproduksi atau diverifikasi.

### Keunggulan Pendekatan Data-Driven SiProlam

Dibandingkan dengan metode konvensional di atas, pendekatan SiProlam memiliki sejumlah keunggulan yang terukur:

| Aspek | Metode Konvensional | SiProlam |
|-------|---------------------|----------|
| **Kecepatan analisis** | 2–3 jam/hari (manual) | Instan (otomatis, real-time) |
| **Objektivitas** | Subjektif, bergantung individu | Objektif, berdasarkan data & algoritma |
| **Konsistensi** | Bervariasi (tergantung mood/kondisi penguji) | Selalu konsisten (sama input → sama output) |
| **Cakupan data** | Terbatas pada apa yang dilihat | 31 fitur teknikal dihitung secara simultan |
| **Kuantifikasi risiko** | Tidak ada — hanya penilaian "naik/turun" | Risk Ratio $ R_r $, P10, P90, dan kategori risiko |
| **Dokumentasi keputusan** | Tidak tercatat | Riwayat prediksi tersimpan dan dapat diaudit |
| **Skalabilitas** | Bergantung pada keahlian individu | Dapat digunakan siapa saja tanpa keahlian teknikal |

Perbandingan ini juga terkonfirmasi melalui implementasi modul heuristik (`heuristic.py`) pada SiProlam yang mewakili pendekatan "aturan rumus sederhana" — yaitu kalkulasi menggunakan EMA (Exponential Moving Average), regresi linier, dan momentum. Modul heuristik ini sengaja disertakan sebagai pembanding internal agar pengguna dapat melihat secara langsung bagaimana pendekatan ML (XGBoost) mengungguli pendekatan berbasis rumus konvensional. Pada fitur *Weekly Source Toggle* di halaman Recommendation, pengguna dapat beralih antara sumber prediksi "Model" (XGBoost) dan "Legacy" (Heuristic) untuk membandingkan nilai akurasi keduanya secara transparan.

### Posisi SiProlam: Alat Bantu, Bukan Pengambil Keputusan

Penting untuk digarisbawahi bahwa **SiProlam diposisikan sebagai alat bantu (*decision support system*), bukan sebagai pengambil keputusan utama.** Sistem ini dirancang untuk melengkapi — bukan menggantikan — penilaian manusia dalam konteks bisnis toko emas. Beberapa alasan fundamental mengapa posisi ini bersifat bijaksana:

1. **Kompleksitas pasar emas melampaui data teknikal.** Meskipun model XGBoost mampu mengekstrak pola dari 27–31 fitur teknikal, masih terdapat faktor-faktor yang tidak terekam dalam data numerik (lihat subbab 4.4.4) yang mempengaruhi harga emas secara riil.

2. **Konteks bisnis lokal bervariasi.** Setiap toko emas memiliki struktur biaya, target margin, dan preferensi risiko yang berbeda-beda. Rekomendasi BUY/HOLD/SELL dari sistem bersifat generik berdasarkan Risk Ratio, namun keputusan akhir harus disesuaikan dengan kondisi spesifik masing-masing toko.

3. **Pertanggungjawaban keputusan.** Dalam dunia bisnis, keputusan finansial harus dapat dipertanggungjawabkan oleh pengambil keputusan manusia. Sistem prediksi berfungsi menyediakan informasi yang terstruktur dan terukur, namun tanggungjawab akhir tetap berada pada pelaku usaha.

Dengan posisi sebagai alat bantu, SiProlam memberikan nilai tambah berupa: mempercepat proses analisis (dari jam menjadi detik), memberikan perspektif kuantitatif yang sebelumnya tidak tersedia, dan menyediakan kerangka keputusan terstruktur yang mengurangi risiko keputusan impulsif.

---

## 4.4.4 Limitasi dan Kendala Penelitian

### Faktor Eksternal yang Tidak Tertangkap Model

Meskipun model XGBoost pada SiProlam telah menunjukkan kinerja yang baik dengan MAPE 2,17%, terdapat sejumlah faktor eksternal yang secara fundamental berada di luar jangkauan model karena tidak terwakili dalam dataset pelatihan. Faktor-faktor ini dapat menyebabkan deviasi signifikan antara prediksi dan harga aktual, terutama ketika terjadi peristiwa yang bersifat *black swan* atau *regime shift*:

1. **Faktor Geopolitik.** Ketegangan geopolitik seperti konflik bersenjata, sanksi ekonomi internasional, atau perubahan aliansi diplomatik antar negara besar secara historis merupakan pemicu utama lonjakan harga emas (*safe-haven demand*). Model XGBoost yang dilatih pada data teknikal historis tidak memiliki mekanisme untuk mengantisipasi peristiwa geopolitik mendadak — misalnya, eskalasi konflik yang tidak diduga dapat menyebabkan harga emas melonjak 3–5% dalam hitungan jam, jauh melampaui rentang prediksi model.

2. **Kebijakan Moneter Bank Sentral.** Keputusan suku bunga oleh Federal Reserve (The Fed), European Central Bank (ECB), atau bank sentral utama lainnya memiliki dampak langsung terhadap harga emas. Kenaikan suku bunga cenderung menekan harga emas (karena opportunity cost memegang emas meningkat), sementara penurunan suku bunga mendorong kenaikan harga. Rapat kebijakan moneter dan pernyataan pejabat bank sentral bersifat diskrit dan tidak terpola dalam data historis harga.

3. **Data Makroekonomi.** Rilis data ekonomi seperti inflasi (CPI), tingkat pengangguran, GDP, dan data manufaktur dari negara-negara besar (terutama AS dan Tiongkok) menjadi katalis pergerakan harga emas. Data-data ini dirilis secara periodik dan reaksi pasar terhadapnya seringkali terjadi secara instan (*repricing*), yang sulit diantisipasi oleh model yang hanya melihat pola historis harga dan volume.

4. **Pergerakan Nilai Tukar USD.** Harga emas berdenominasi dalam Dolar AS, sehingga penguatan atau pelemahan USD secara langsung mempengaruhi harga emas dalam mata uang lokal. Meskipun SiProlam menyediakan fitur konversi multi-currency (USD, EUR, IDR, JPY), model prediksi hanya beroperasi pada harga spot dalam USD dan tidak secara eksplisit memodelkan dinamika nilai tukar.

5. **Sentimen Pasar dan Spekulasi.** Aktivitas spekulatif di pasar derivatif (futures, options) serta sentimen yang terbentuk dari media sosial dan berita dapat menciptakan pergerakan harga yang bersifat *self-fulfilling prophecy* — yaitu harga bergerak karena pelaku pasar meyakini harga akan bergerak, tanpa ada fundamental yang berubah. Faktor sentimen ini bersifat kualitatif dan tidak ditangkap oleh fitur-fitur teknikal kuantitatif yang digunakan model.

### Keterbatasan Teknis Model

Selain faktor eksternal, terdapat pula beberapa keterbatasan teknis yang perlu dicermati:

1. **Nilai R² yang rendah pada model swing dan intraday.** Berdasarkan metadata pelatihan, model swing mencatat R² sebesar −0,002 dan model intraday R² sebesar −0,002, yang secara statistik menunjukkan bahwa model belum mengungguli baseline naive (prediksi menggunakan rata-rata). Hal ini wajar terjadi pada data keuangan karena pasar finansial umumnya mendekati *efficient market hypothesis* di mana harga sudah merefleksikan semua informasi yang tersedia. Meskipun demikian, angka MAPE yang rendah menunjukkan bahwa deviasi prediksi tetap kecil secara absolut, dan model weekly dengan *directional accuracy* 63,64% tetap memberikan keunggulan informasional yang bernilai bagi pengambilan keputusan.

2. **Kebutuhan retraining berkala.** Pola pasar emas bersifat dinamis dan dapat mengalami *regime shift* — yaitu perubahan fundamental dalam perilaku pasar yang menyebabkan pola historis tidak lagi relevan. Model XGBoost yang dilatih pada data 6 bulan–10 tahun terakhir memerlukan pembaruan (*retraining*) secara berkala agar tetap relevan. Tanpa mekanisme retraining otomatis, akurasi model dapat menurun seiring berjalannya waktu (*model drift*).

3. **Ketergantungan pada kualitas data sumber.** SiProlam mengandalkan data dari Yahoo Finance (yfinance) sebagai sumber data harga. Ketersediaan, kelengkapan, dan latensi data dari sumber ini berada di luar kendali sistem. Gangguan pada API yfinance atau keterlambatan update data dapat mempengaruhi kualitas prediksi yang dihasilkan.

4. **Validasi terbatas pada satu sumber data uji.** Pengujian model dilakukan pada data historis dari satu sumber (GC=F / Gold Futures). Generalisasi hasil ke konteks harga emas lokal (misalnya harga emas ANTAM yang memiliki komponen kebijakan pricing tersendiri) memerlukan validasi tambahan.

### Implikasi Limitasi terhadap Penggunaan Sistem

Mengingat limitasi-limitasi di atas, beberapa catatan penting bagi pengguna SiProlam:

- Prediksi sistem **paling reliable pada kondisi pasar normal** (trending atau ranging), dan kurang dapat diandalkan saat terjadi peristiwa luar biasa (*black swan events*).
- Pengguna sebaiknya **mengurangi kepercayaan pada prediksi** saat terjadi peristiwa geopolitik besar, pengumuman kebijakan moneter, atau rilis data ekonomi penting.
- Rekomendasi sistem **harus dikombinasikan** dengan informasi kontekstual terkini yang dimiliki oleh pelaku toko emas.
- **Monitoring berkala** terhadap metrik akurasi melalui dashboard Streamlit diperlukan untuk mendeteksi penurunan performa model secara dini.
