<div align="center">

# LAPORAN PROYEK SEMESTER III

**WARUNGKU HPP: SISTEM PERHITUNGAN HPP, STOK, DAN PENJUALAN BERBASIS WEB DAN MOBILE UNTUK WARUNG**

Disusun untuk memenuhi tugas proyek mata kuliah Perancangan Web Berbasis Platform

**Disusun oleh:**

<table align="center">
  <tbody>
    <tr>
      <td align="left"><strong>Christian Lombu</strong></td>
      <td align="left"><strong>2532076</strong></td>
    </tr>
    <tr>
      <td align="left"><strong>Yondiakses Ferdi Tampubolon</strong></td>
      <td align="left"><strong>2532079</strong></td>
    </tr>
    <tr>
      <td align="left"><strong>Mhd Aidil Fitra</strong></td>
      <td align="left"><strong>2532033</strong></td>
    </tr>
    <tr>
      <td align="left"><strong>Pieter Vachrelio Immanuel Nicolaas</strong></td>
      <td align="left"><strong>2532060</strong></td>
    </tr>
    <tr>
      <td align="left"><strong>M. Farhan Hidayat</strong></td>
      <td align="left">2532041</td>
    </tr>
  </tbody>
</table>


Dosen Pengampu / Pembimbing:

Misriyadi, S.Kom.

![Logo Universitas Internasional Batam](media/image2.png)

**PROGRAM SARJANA TEKNOLOGI INFORMASI  
FAKULTAS ILMU KOMPUTER  
UNIVERSITAS INTERNASIONAL BATAM**

**SEMESTER GANJIL TAHUN AKADEMIK 2026/2027**

</div>

---

<div align="center">

# ANALISIS KEBUTUHAN SISTEM

**WarungKu HPP – Sistem Perhitungan HPP, Stok, dan Penjualan untuk Warung**

*Dokumen Analisis Kebutuhan untuk Pengembangan Sistem Informasi*

</div>

# 1. Identitas Proyek

| **Komponen**        | **Keterangan**                                                                                   |
|---------------------|--------------------------------------------------------------------------------------------------|
| Nama Sistem         | WarungKu HPP (HPP Store) – tersedia sebagai website, aplikasi Android, dan aplikasi Expo Go      |
| Instansi/Organisasi | Program Sarjana Teknologi Informasi, Fakultas Ilmu Komputer, Universitas Internasional Batam     |
| Pemilik Sistem      | Pemilik warung/UMKM kuliner sebagai pengguna utama; administrator mengelola akun dan konfigurasi |
| Project Manager     | Christian Lombu                                                                                  |
| System Analyst      | Christian Lombu, Yondiakses Ferdi Tampubolon, dan Mhd Aidil Fitra                                |
| Developer           | SeptaByte (Tim WarungKu HPP)                                                                     |
| Tanggal Analisis    | 20-21 Desember 2026                                                                              |
| Versi Dokumen       | 1.0                                                                                              |

# 2. Latar Belakang

Banyak pelaku usaha warung dan UMKM kuliner menentukan harga jual berdasarkan perkiraan. Harga Pokok Penjualan (HPP) per porsi, yaitu total biaya bahan baku dan biaya tambahan dibagi jumlah porsi yang dihasilkan, sering dihitung secara manual atau tidak dihitung sama sekali. Akibatnya harga jual bisa terlalu rendah sehingga laba tipis atau bahkan rugi tanpa disadari, terutama ketika harga bahan baku berubah.

Pencatatan penjualan, stok porsi, dan laporan biasanya dilakukan terpisah di buku, nota, atau spreadsheet. Kondisi tersebut membuat proses pencatatan, pencarian data, dan penyusunan laporan membutuhkan waktu yang cukup lama serta berpotensi menimbulkan kesalahan. Perubahan HPP dan margin dari waktu ke waktu juga tidak terdokumentasi, sehingga pemilik warung sulit menilai kapan sebuah produk mulai kurang menguntungkan.

Karena itu dibutuhkan sistem informasi terintegrasi, WarungKu HPP, yang menghitung HPP, laba, dan margin secara otomatis, menyarankan harga jual berdasarkan target margin, mencatat penjualan dan stok, serta menyajikan dashboard dan laporan yang dapat diunduh. Sistem dapat diakses melalui website dan aplikasi mobile, dan datanya tersinkron secara realtime di semua perangkat.

# 3. Identifikasi Masalah

| **No** | **Permasalahan**                                      | **Dampak**                                            |
|--------|-------------------------------------------------------|-------------------------------------------------------|
| 1      | HPP per porsi dihitung manual atau hanya diperkirakan | Harga jual tidak berdasar dan margin tidak terkontrol |
| 2      | Perubahan harga bahan baku tidak tercatat             | Sulit mengetahui kapan HPP dan margin berubah         |
| 3      | Stok porsi dicatat terpisah dari penjualan            | Penjualan dapat melebihi stok yang tersedia           |
| 4      | Penjualan dicatat di buku atau nota                   | Rekap membutuhkan waktu lama dan rawan salah catat    |
| 5      | Laporan omzet, HPP, dan laba dibuat manual            | Membutuhkan waktu tambahan dan tidak real-time        |
| 6      | Belum ada riwayat dan monitoring aktivitas            | Perubahan penting sulit ditelusuri                    |

# 4. Tujuan Sistem

## Tujuan Umum

Membangun sistem informasi yang membantu pemilik warung menghitung HPP, mengelola stok dan penjualan, serta memperoleh laporan secara terintegrasi, efektif, dan efisien melalui website dan aplikasi mobile.

## Tujuan Khusus

- Menghitung HPP per porsi, laba, dan margin secara otomatis serta memberi saran harga jual berdasarkan target margin.

- Mempermudah input dan pengelolaan produk, bahan baku, dan biaya tambahan.

- Mencatat penjualan dan stok porsi secara akurat, termasuk harga jual dan HPP saat transaksi terjadi.

- Menyediakan dashboard dan laporan penjualan per periode yang dapat diunduh dalam format Excel, PDF, dan CSV.

- Menyediakan notifikasi dan pembaruan data secara realtime di semua perangkat.

- Meningkatkan keamanan dan pengendalian akses data berdasarkan peran pengguna.

- Menyediakan riwayat perubahan HPP dan audit log aktivitas pengguna.

# 5. Ruang Lingkup Sistem

## 5.1 Ruang Lingkup

- Pengelolaan akun: registrasi, login, reset dan ganti password, profil, dan data toko

- Pengelolaan produk, bahan baku, biaya tambahan, kategori, dan ikon produk

- Kalkulator HPP dan saran harga jual

- Pengelolaan stok dan pencatatan penjualan

- Pencarian, penyaringan, dan pengurutan data

- Dashboard dan laporan penjualan (Excel, PDF, CSV)

- Notifikasi dan pembaruan realtime

- Pengaturan pengguna (bahasa, mode gelap, animasi, preferensi notifikasi)

- Administrasi: pengguna, kategori, notifikasi massal, audit log, dan pengaturan aplikasi

- Platform: website, aplikasi Android (Java), dan aplikasi Expo Go (React Native)

## 5.2 Di Luar Ruang Lingkup

- Integrasi pembayaran online (payment gateway)

- Integrasi WhatsApp API dan API pihak ketiga lainnya (WhatsApp hanya berupa tautan kontak)

- Pencatatan stok bahan baku per item (stok dihitung per porsi produk jadi)

- Pengelolaan banyak cabang atau banyak toko dalam satu akun

- Fitur kasir (POS) dan pencetakan struk

- Publikasi ke toko aplikasi (Google Play dan App Store)

# 6. Stakeholder

| **No** | **Stakeholder** | **Peran**        | **Kebutuhan**                                                                            |
|--------|-----------------|------------------|------------------------------------------------------------------------------------------|
| 1      | Pemilik Warung  | Pengguna utama   | Menghitung HPP, mencatat penjualan dan stok, melihat dashboard dan laporan               |
| 2      | Administrator   | Pengelola sistem | Mengelola akun pengguna, kategori, notifikasi massal, audit log, dan pengaturan aplikasi |
| 3      | Developer       | Pengembang       | Dokumentasi kebutuhan sistem, kode terstruktur, dan pengujian                            |
| 4      | Dosen Pengampu  | Penilai proyek   | Laporan sesuai template dan sistem yang berfungsi                                        |

# 7. Analisis Proses Bisnis Saat Ini (AS-IS)

Pemilik warung → Menghitung HPP di buku atau kalkulator → Menentukan harga jual berdasarkan perkiraan → Mencatat penjualan di buku/nota → Menghitung sisa stok secara manual → Menyusun rekap laporan di spreadsheet

| **Proses**           | **Kendala**                                |
|----------------------|--------------------------------------------|
| Perhitungan HPP      | Dilakukan manual dan mudah salah           |
| Penentuan harga jual | Berdasarkan perkiraan, bukan target margin |
| Pencatatan penjualan | Buku atau nota yang terpisah               |
| Pengelolaan stok     | Dihitung manual setiap hari                |
| Pelaporan            | Rekap manual dan membutuhkan waktu         |

# 8. Analisis Proses Bisnis yang Diusulkan (TO-BE)

Pemilik warung → Login/Akses sistem → Input produk, bahan baku, dan biaya → Sistem menghitung HPP, laba, margin, dan saran harga → Catat penjualan (stok berkurang otomatis) → Dashboard dan laporan otomatis → Notifikasi realtime

| **Kondisi Saat Ini**             | **Kondisi Setelah Sistem**                     |
|----------------------------------|------------------------------------------------|
| HPP dihitung manual              | HPP, laba, dan margin dihitung otomatis        |
| Harga jual berdasarkan perkiraan | Saran harga jual dari target margin            |
| Catatan terpisah-pisah           | Database terpusat dengan riwayat perubahan HPP |
| Stok dihitung manual             | Stok berkurang dan bertambah otomatis          |
| Laporan manual                   | Laporan otomatis dan dapat diunduh             |
| Data hanya di satu tempat        | Website dan mobile, tersinkron realtime        |

# 9. Kebutuhan Fungsional

| **ID** | **Modul**    | **Kebutuhan Fungsional**                                                                                     | **Prioritas** |
|--------|--------------|--------------------------------------------------------------------------------------------------------------|---------------|
| FR-001 | Autentikasi  | Sistem dapat melakukan autentikasi pengguna dengan email dan password                                        | High          |
| FR-002 | Autentikasi  | Pemilik warung dapat mendaftar akun baru (pendaftaran dapat ditutup administrator)                           | High          |
| FR-003 | Autentikasi  | Sistem mengunci akun selama 15 menit setelah 5 kali gagal login                                              | Medium        |
| FR-004 | Autentikasi  | Pengguna dapat mengatur ulang password melalui link email yang berlaku 30 menit                              | Medium        |
| FR-005 | Autentikasi  | Pengguna dapat mengganti password; password sementara wajib diganti                                          | High          |
| FR-006 | Profil       | Pengguna dapat mengubah profil akun dan data toko                                                            | Medium        |
| FR-007 | Produk       | Pemilik dapat menambah produk (nama, ikon, kategori, porsi, harga jual, target margin)                       | High          |
| FR-008 | Produk       | Pemilik dapat menambah bahan baku dan biaya tambahan pada produk                                             | High          |
| FR-009 | Produk       | Sistem menghitung HPP per porsi, laba per porsi, dan margin secara otomatis                                  | High          |
| FR-010 | Produk       | Sistem menampilkan harga jual saran berdasarkan target margin                                                | Medium        |
| FR-011 | Produk       | Pemilik dapat mengubah produk dan sistem menyimpan riwayat perubahan HPP dan margin                          | High          |
| FR-012 | Produk       | Pemilik dapat menghapus produk tanpa menghilangkan riwayat penjualannya                                      | High          |
| FR-013 | Produk       | Pengguna dapat mencari, memfilter kategori, dan mengurutkan produk                                           | Medium        |
| FR-014 | Kalkulator   | Pengguna dapat menghitung HPP tanpa menyimpan produk                                                         | Medium        |
| FR-015 | Stok         | Pemilik dapat menambah stok porsi produk                                                                     | High          |
| FR-016 | Penjualan    | Pemilik dapat mencatat penjualan; stok berkurang otomatis dan ditolak bila stok kurang                       | High          |
| FR-017 | Penjualan    | Sistem menyimpan harga jual dan HPP saat transaksi (snapshot)                                                | High          |
| FR-018 | Penjualan    | Pemilik dapat menghapus catatan penjualan dengan alasan; stok dikembalikan                                   | Medium        |
| FR-019 | Penjualan    | Pengguna dapat menyaring riwayat penjualan (hari ini, 7 hari, 30 hari, semua) dan mencari                    | Medium        |
| FR-020 | Dashboard    | Sistem menampilkan ringkasan: produk, omzet, laba, unit terjual, grafik, produk terlaris, aktivitas          | Medium        |
| FR-021 | Laporan      | Sistem menghasilkan laporan penjualan per periode harian, mingguan, bulanan, atau beberapa bulan             | Medium        |
| FR-022 | Laporan      | Pengguna dapat mengunduh laporan dalam format Excel, PDF, dan CSV                                            | Medium        |
| FR-023 | Notifikasi   | Sistem mengirim notifikasi (penjualan, perubahan margin, ringkasan mingguan) sesuai preferensi               | Medium        |
| FR-024 | Notifikasi   | Pengguna dapat menandai notifikasi sebagai dibaca dan menghapusnya                                           | Low           |
| FR-025 | Realtime     | Perubahan data tersinkron ke semua perangkat pengguna secara realtime                                        | Medium        |
| FR-026 | Pengaturan   | Pengguna dapat mengatur bahasa (Indonesia/Inggris), mode gelap, animasi, dan preferensi notifikasi           | Low           |
| FR-027 | Administrasi | Admin dapat menambah, mengubah, menonaktifkan, mereset password, dan menghapus pengguna                      | High          |
| FR-028 | Administrasi | Admin dapat mengelola kategori produk                                                                        | Medium        |
| FR-029 | Administrasi | Admin dapat melihat, mengubah, dan menghapus produk semua toko serta melihat laporan semua atau per pengguna | Medium        |
| FR-030 | Administrasi | Admin dapat mengirim notifikasi massal atau ke satu pengguna                                                 | Low           |
| FR-031 | Log          | Sistem mencatat audit log aktivitas penting dan admin dapat melihatnya                                       | Medium        |
| FR-032 | Administrasi | Admin dapat mengatur pendaftaran terbuka/tertutup dan informasi kontak aplikasi                              | Low           |

# 10. Detail Kebutuhan Fungsional

**Detail FR-001: Login**

| **Komponen**  | **Detail**                                                                                                                                                      |
|---------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------|
| ID            | FR-001                                                                                                                                                          |
| Nama Fitur    | Login                                                                                                                                                           |
| Aktor         | Pemilik Warung, Administrator                                                                                                                                   |
| Tujuan        | Memastikan hanya pengguna terdaftar dan aktif yang dapat mengakses sistem                                                                                       |
| Input         | Email dan password                                                                                                                                              |
| Proses        | Sistem memvalidasi format input, memeriksa akun terkunci atau nonaktif, memverifikasi password terhadap hash (scrypt), lalu membuat sesi dan mencatat audit log |
| Output        | Token sesi dan dashboard sesuai peran (Pemilik Warung atau Administrator)                                                                                       |
| Validasi      | Email dan password wajib diisi                                                                                                                                  |
| Kondisi Gagal | Sistem menampilkan pesan kesalahan; setelah 5 kali gagal akun dikunci 15 menit; permintaan login dibatasi (rate limiting)                                       |
| Prioritas     | High                                                                                                                                                            |

**Detail FR-009: Perhitungan HPP**

| **Komponen**  | **Detail**                                                                                                                                                                                                                                    |
|---------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| ID            | FR-009                                                                                                                                                                                                                                        |
| Nama Fitur    | Perhitungan HPP, laba, dan margin                                                                                                                                                                                                             |
| Aktor         | Pemilik Warung                                                                                                                                                                                                                                |
| Tujuan        | Membantu pemilik menentukan harga jual yang menguntungkan                                                                                                                                                                                     |
| Input         | Jumlah porsi, daftar bahan baku dan biaya tambahan (nama dan nominal), harga jual, target margin                                                                                                                                              |
| Proses        | Total biaya = total bahan baku + total biaya tambahan. HPP per porsi = total biaya / jumlah porsi. Laba = harga jual − HPP. Margin = laba / harga jual × 100%. Harga saran = HPP / (1 − target margin), dibulatkan ke atas ke kelipatan Rp500 |
| Output        | HPP per porsi, laba per porsi, margin beserta tingkatnya (Good ≥ 50%, Fair 30–\<50%, Low 0–\<30%, Loss \< 0%), dan harga jual saran                                                                                                           |
| Validasi      | Jumlah porsi minimal 1; nominal berupa angka; jenis biaya hanya bahan atau biaya                                                                                                                                                              |
| Kondisi Gagal | Sistem menolak input dengan pesan validasi (HTTP 422)                                                                                                                                                                                         |
| Prioritas     | High                                                                                                                                                                                                                                          |

**Detail FR-016: Pencatatan Penjualan**

| **Komponen**  | **Detail**                                                                                                                                                                                   |
|---------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| ID            | FR-016                                                                                                                                                                                       |
| Nama Fitur    | Catat penjualan                                                                                                                                                                              |
| Aktor         | Pemilik Warung                                                                                                                                                                               |
| Tujuan        | Mencatat transaksi dan memperbarui stok secara otomatis                                                                                                                                      |
| Input         | Produk, jumlah porsi, tanggal dan waktu (otomatis atau dipilih)                                                                                                                              |
| Proses        | Sistem memeriksa stok, menyimpan penjualan beserta harga jual dan HPP saat itu, mengurangi stok dalam satu transaksi database, mengirim notifikasi, dan memperbarui tampilan secara realtime |
| Output        | Catatan penjualan baru, stok terbaru, dan ringkasan penjualan diperbarui                                                                                                                     |
| Validasi      | Jumlah bilangan bulat minimal 1; produk harus milik pengguna                                                                                                                                 |
| Kondisi Gagal | Bila stok kurang, sistem menolak dan menampilkan sisa porsi (kode STOCK_INSUFFICIENT)                                                                                                        |
| Prioritas     | High                                                                                                                                                                                         |

# 11. Kebutuhan Non-Fungsional

| **ID**  | **Kategori**    | **Kebutuhan**                                                                                     | **Target**              |
|---------|-----------------|---------------------------------------------------------------------------------------------------|-------------------------|
| NFR-001 | Performance     | Sistem memberikan respons dengan cepat pada operasi umum                                          | ≤ 3 detik               |
| NFR-002 | Security        | Password disimpan sebagai hash ber-salt (scrypt); token sesi disimpan sebagai hash SHA-256        | Wajib                   |
| NFR-003 | Security        | Percobaan login, registrasi, dan reset password dibatasi; akun dikunci setelah 5 kali gagal login | Wajib                   |
| NFR-004 | Availability    | Sistem dapat digunakan selama jam operasional warung                                              | ≥ 99%                   |
| NFR-005 | Usability       | Tampilan mudah digunakan, responsif, mendukung mode gelap dan dua bahasa                          | Responsive              |
| NFR-006 | Compatibility   | Berjalan di browser modern, Android, serta iOS/Android melalui Expo Go                            | Chrome, Edge, Firefox   |
| NFR-007 | Realtime        | Perubahan data muncul di perangkat lain tanpa memuat ulang halaman                                | Beberapa detik          |
| NFR-008 | Backup          | Database dapat dicadangkan secara berkala                                                         | Harian                  |
| NFR-009 | Scalability     | Sistem dapat menangani peningkatan jumlah pengguna                                                | Sesuai kapasitas server |
| NFR-010 | Maintainability | Kode terstruktur per modul dan memiliki pengujian otomatis                                        | ≤ 25 pengujian          |

# 12. Kebutuhan Data

| **No** | **Data**                     | **Sumber Data** | **Pengguna**   | **Keterangan**                                            |
|--------|------------------------------|-----------------|----------------|-----------------------------------------------------------|
| 1      | Data Pengguna dan Toko       | Pemilik/Admin   | Admin, Pemilik | Tabel users dan stores                                    |
| 2      | Data Kategori                | Admin           | Admin, Pemilik | Tabel categories                                          |
| 3      | Data Produk dan Biaya        | Pemilik         | Pemilik, Admin | Tabel products, product_costs, hpp_histories              |
| 4      | Data Penjualan               | Pemilik         | Pemilik, Admin | Tabel sales (menyimpan harga jual dan HPP saat transaksi) |
| 5      | Data Notifikasi              | Sistem/Admin    | Pemilik        | Tabel notifications dan pengaturan pengguna               |
| 6      | Data Sesi dan Reset Password | Sistem          | Sistem         | Tabel sessions dan password_resets                        |
| 7      | Data Laporan                 | Sistem          | Pemilik, Admin | Hasil olahan data penjualan, tidak disimpan terpisah      |
| 8      | Data Log                     | Sistem          | Admin          | Tabel audit_logs                                          |

Hubungan antar data utama digambarkan pada diagram relasi berikut.

![](media/image3.png)

*Gambar 1. Diagram relasi entitas (ERD) WarungKu HPP*

# 13. Hak Akses Pengguna

| **Fitur**                               | **Administrator**      | **Pemilik Warung** |
|-----------------------------------------|------------------------|--------------------|
| Login                                   | ✓                      | ✓                  |
| Registrasi akun                         | \-                     | ✓                  |
| Dashboard                               | ✓ (seluruh sistem)     | ✓ (milik sendiri)  |
| Tambah produk                           | \-                     | ✓                  |
| Ubah dan hapus produk                   | ✓ (semua toko)         | ✓ (milik sendiri)  |
| Kalkulator HPP                          | \-                     | ✓                  |
| Tambah stok                             | \-                     | ✓                  |
| Catat dan hapus penjualan               | \-                     | ✓                  |
| Laporan dan unduh file                  | ✓ (semua/per pengguna) | ✓ (milik sendiri)  |
| Notifikasi                              | ✓                      | ✓                  |
| Ubah profil, ganti password, pengaturan | ✓                      | ✓                  |
| Data toko                               | \-                     | ✓                  |
| Kelola pengguna                         | ✓                      | \-                 |
| Kelola kategori                         | ✓                      | \-                 |
| Notifikasi massal                       | ✓                      | \-                 |
| Audit log                               | ✓                      | \-                 |
| Pengaturan aplikasi (Sistem)            | ✓                      | \-                 |

# 14. Use Case dan Flowchart

| **ID** | **Use Case**                            | **Aktor**                     |
|--------|-----------------------------------------|-------------------------------|
| UC-001 | Login / Registrasi                      | Pemilik Warung, Administrator |
| UC-002 | Kelola Produk dan HPP                   | Pemilik Warung                |
| UC-003 | Hitung HPP (Kalkulator)                 | Pemilik Warung                |
| UC-004 | Catat dan Hapus Penjualan               | Pemilik Warung                |
| UC-005 | Kelola Stok                             | Pemilik Warung                |
| UC-006 | Lihat Dashboard                         | Pemilik Warung, Administrator |
| UC-007 | Lihat Laporan (dan unduh Excel/PDF/CSV) | Pemilik Warung, Administrator |
| UC-008 | Kelola Notifikasi                       | Pemilik Warung                |
| UC-009 | Ubah Profil dan Pengaturan              | Pemilik Warung                |
| UC-010 | Kelola Pengguna                         | Administrator                 |
| UC-011 | Kelola Kategori                         | Administrator                 |
| UC-012 | Kirim Notifikasi Massal                 | Administrator                 |
| UC-013 | Lihat Audit Log                         | Administrator                 |
| UC-014 | Atur Aplikasi (pendaftaran dan kontak)  | Administrator                 |

![](media/image4.png)

*Gambar 2. Use case diagram WarungKu HPP*

## Flowchart Login

Alur autentikasi: input divalidasi, akun terkunci diperiksa, kredensial diverifikasi, lalu sesi dibuat dan pengguna diarahkan sesuai peran.

![](media/image5.png)

*Gambar 3. Flowchart proses login*

## Flowchart Pengelolaan Produk dan Perhitungan HPP

Alur membuat produk: sistem menghitung HPP, laba, dan margin, menawarkan harga saran bila margin di bawah target, lalu menyimpan produk dan riwayat HPP.

![](media/image6.png)

*Gambar 4. Flowchart pengelolaan produk dan perhitungan HPP*

## Flowchart Pencatatan Penjualan

Alur penjualan: stok diperiksa, penjualan disimpan dengan snapshot harga dan HPP, stok dikurangi, dan penghapusan penjualan mengembalikan stok.

![](media/image7.png)

*Gambar 5. Flowchart pencatatan penjualan*

# 15. Business Rules

| **ID** | **Business Rule**                                                                                                                    |
|--------|--------------------------------------------------------------------------------------------------------------------------------------|
| BR-001 | Setiap pengguna harus memiliki akun dengan email yang unik                                                                           |
| BR-002 | Pengguna hanya dapat mengakses fitur dan data sesuai hak akses; pemilik warung hanya melihat produk, penjualan, dan laporan miliknya |
| BR-003 | Data wajib diisi dan valid sebelum disimpan (nama produk, jumlah porsi minimal 1, harga jual, dan nominal biaya)                     |
| BR-004 | Produk yang dihapus tidak menghilangkan riwayat penjualannya (penghapusan lunak)                                                     |
| BR-005 | Penjualan menyimpan harga jual dan HPP saat transaksi, sehingga perubahan berikutnya tidak mengubah laporan lama                     |
| BR-006 | Penjualan tidak boleh melebihi stok; penghapusan penjualan wajib disertai alasan (minimal 5 huruf/kata) dan mengembalikan stok       |
| BR-007 | Password minimal 8 karakter berisi huruf dan angka; password sementara wajib diganti                                                 |
| BR-008 | Lima kali gagal login mengunci akun 15 menit; link reset password berlaku 30 menit dan hanya dapat dipakai sekali                    |
| BR-009 | Perubahan penting (login, produk, penjualan, akun) tercatat dalam audit log                                                          |
| BR-010 | Penghapusan akun permanen oleh admin harus dikonfirmasi dengan mengetik HAPUS                                                        |

# 16. Laporan yang Dibutuhkan

| **ID**  | **Nama Laporan**                                         | **Periode**                                | **Pengguna**   |
|---------|----------------------------------------------------------|--------------------------------------------|----------------|
| RPT-001 | Laporan Penjualan (omzet, HPP, laba, tren)               | Harian, mingguan, bulanan, hingga 24 bulan | Pemilik, Admin |
| RPT-002 | Ringkasan Dashboard (omzet, laba, unit, produk terlaris) | 7 hari, 30 hari, 3 bulan, 1 tahun          | Pemilik, Admin |
| RPT-003 | Laporan Per Pengguna                                     | Sesuai periode yang dipilih                | Admin          |
| RPT-004 | Ringkasan Mingguan (notifikasi otomatis)                 | Mingguan                                   | Pemilik        |
| RPT-005 | Audit Log Aktivitas (200 terbaru)                        | Terbaru                                    | Admin          |

Laporan penjualan dapat diunduh dalam tiga format: Excel (.xlsx), PDF, dan CSV.

# 17. Kebutuhan Integrasi

| **No** | **Sistem/API**  | **Jenis Integrasi** | **Tujuan**                        | **Status**                        |
|--------|-----------------|---------------------|-----------------------------------|-----------------------------------|
| 1      | Email           | SMTP (Nodemailer)   | Pengiriman link reset password    | Tersedia (perlu konfigurasi SMTP) |
| 2      | Realtime        | Server-Sent Events  | Sinkronisasi data antar perangkat | Tersedia                          |
| 3      | GraphQL         | API                 | Akses data alternatif selain REST | Tersedia                          |
| 4      | WhatsApp        | Tautan kontak       | Kontak bantuan (bukan API)        | API tidak termasuk tahap 1        |
| 5      | Payment Gateway | API                 | Pembayaran                        | Tidak termasuk tahap 1            |

# 18. Kebutuhan Teknologi

| **Komponen**       | **Teknologi**                                                                                   |
|--------------------|-------------------------------------------------------------------------------------------------|
| Frontend Web       | React 18, Vite, React Router, Axios                                                             |
| Mobile Android     | Java (Android Studio), Retrofit, OkHttp (termasuk SSE), Gson, Material Components, RecyclerView |
| Mobile Expo Go     | React Native (Expo SDK 58), TypeScript, React Navigation                                        |
| Backend            | Node.js 22 + Express 5                                                                          |
| Database           | MySQL 8 dengan Sequelize ORM (mysql2)                                                           |
| API                | REST API dan GraphQL (Apollo Server)                                                            |
| Authentication     | Sesi berbasis token (disimpan sebagai hash SHA-256); password di-hash dengan scrypt             |
| Realtime dan Email | Server-Sent Events; Nodemailer (SMTP)                                                           |
| Pengujian          | Node.js test runner (node --test)                                                               |
| Version Control    | Git + GitHub                                                                                    |
| Server             | Cloud AWS (Lightsail), rencana penerapan                                                        |
| Web Server dan OS  | Nginx (HTTPS dan reverse proxy); Linux Ubuntu                                                   |

Arsitektur sistem secara garis besar ditunjukkan pada gambar berikut.

![](media/image8.png)

*Gambar 6. Arsitektur sistem WarungKu HPP*

# 19. Keamanan Sistem

- Authentication/login dengan email dan password

- Authorization/hak akses berdasarkan peran (Administrator dan Pemilik Warung)

- Password hashing menggunakan scrypt dengan salt acak

- Validasi input di sisi server pada setiap endpoint

- Proteksi SQL Injection melalui ORM Sequelize (query berparameter)

- Proteksi XSS: antarmuka React/React Native tidak menyisipkan HTML mentah; header X-Content-Type-Options, X-Frame-Options, dan Referrer-Policy diterapkan

- Proteksi permintaan lintas situs: POST berbasis cookie tanpa header X-Requested-With ditolak

- HTTPS/SSL melalui Nginx (rencana penerapan di server AWS)

- Session/token management: token disimpan sebagai hash, memiliki masa berlaku, dan dapat dicabut saat logout atau akun dinonaktifkan

- Pembatasan percobaan login, registrasi, dan reset password (rate limiting) serta penguncian akun

- Audit log aktivitas penting

- Backup database secara berkala (rencana: mysqldump harian)

- Pembatasan akses berdasarkan role

# 20. Kebutuhan Infrastruktur

| **Komponen**       | **Spesifikasi**                                             |
|--------------------|-------------------------------------------------------------|
| Server             | Cloud (AWS Lightsail), Linux                                |
| CPU                | 2 vCPU (minimum)                                            |
| RAM                | 2 GB (minimum, karena Node.js dan MySQL berjalan bersamaan) |
| Storage            | ≥ 40 GB SSD                                                 |
| Database           | MySQL 8                                                     |
| OS                 | Ubuntu Server                                               |
| Runtime dan Proses | Node.js 22.5 atau lebih baru, dijalankan dengan PM2         |
| Backup             | Daily backup (mysqldump) dan snapshot server                |
| Domain             | chr5tt.my.id / hppstore.com (perencanaan)                   |
| SSL                | HTTPS (Let's Encrypt)                                       |

# 21. Prioritas Pengembangan

| **Prioritas** | **Keterangan**                                             |
|---------------|------------------------------------------------------------|
| Must Have     | Fitur wajib agar sistem dapat berjalan                     |
| Should Have   | Penting tetapi sistem masih dapat berjalan tanpa fitur ini |
| Could Have    | Fitur tambahan                                             |
| Won't Have    | Tidak dikembangkan pada tahap ini                          |

| **Fitur**                             | **Prioritas** |
|---------------------------------------|---------------|
| Login dan hak akses                   | Must Have     |
| Kelola produk dan perhitungan HPP     | Must Have     |
| Penjualan dan stok                    | Must Have     |
| Dashboard                             | Should Have   |
| Laporan dan export Excel/PDF/CSV      | Should Have   |
| Aplikasi mobile (Android dan Expo Go) | Should Have   |
| Notifikasi dan pembaruan realtime     | Could Have    |
| Notifikasi WhatsApp                   | Won't Have    |
| Pembayaran online                     | Won't Have    |
| Publikasi Google Play / App Store     | Won't Have    |

# 22. Persetujuan Kebutuhan

| **Nama**                     | **Jabatan**         | **Persetujuan**                                                                                                        | **Tanggal** |
|------------------------------|---------------------|------------------------------------------------------------------------------------------------------------------------|-------------|
| Naufal                       | Project Owner       | ☑ Setuju | 28-Okt-2026 |
| Christian Lombu              | Project Manager     | ☑ Setuju                                                                                     | 01-Nov-2026 |
| Tim WarungKu HPP (SeptaByte) | System Analyst      | ☑ Setuju                                                                                     | 01-Nov-2026 |
| Habibilah                    | User Representative | ☑ Setuju                                                                                     | 08-Des-2026 |

---

# Lampiran Panduan Penggunaan Sistem

Panduan berikut menjelaskan empat modul utama pada aplikasi Website WarungKu HPP: login, pengelolaan produk dan HPP, pencatatan penjualan, dan notifikasi. Angka berwarna oranye pada gambar menunjukkan bagian atau tombol yang dijelaskan pada keterangan di bawahnya. Tampilan pada website dan aplikasi Expo Go memiliki alur yang sama.

## Login dan Registrasi

Modul ini digunakan untuk masuk ke akun atau membuat akun baru sebelum memakai fitur lain.

1. Buka aplikasi WarungKu. Layar sambutan akan tampil setelah layar pembuka.

2. Jika belum memiliki akun, ketuk Registrasi, isi nama, nama warung, email, dan password (minimal 8 karakter berisi huruf dan angka), lalu ketuk Daftar.

3. Jika sudah memiliki akun, ketuk Login, lalu isi email dan password. Ketuk ikon mata untuk menampilkan atau menyembunyikan password.

4. Ketuk Login. Bila berhasil, Dashboard sesuai peran akan terbuka. Bila lupa password, ketuk Lupa password? dan ikuti link reset yang dikirim ke email.

![Gambar 7. Layar sambutan](media/gambar-7.png)

*Gambar 7. Layar sambutan*

**Keterangan Gambar 7:**

1. Tombol Login untuk masuk ke akun.

2. Tombol Registrasi untuk membuat akun baru.

3. Ikon kontak bantuan (WhatsApp, email, Instagram).

![Gambar 8. Layar login](media/gambar-8.png)

*Gambar 8. Layar login*

**Keterangan Gambar 8:**

1. Kolom email.

2. Kolom password dan ikon mata untuk menampilkan atau menyembunyikan password.

3. Tautan Lupa password? untuk mengatur ulang password.

4. Tombol Login.

5. Tombol Daftar sekarang jika belum memiliki akun

## Mengelola Produk dan Menghitung HPP

Modul ini digunakan untuk menambah produk beserta bahan baku dan biaya, melihat HPP, laba, dan margin, mengubah, serta menghapus produk.

1. Buka menu Produk dari Dashboard atau menu Menu. Daftar produk tampil dengan harga jual, HPP, margin, dan sisa porsi.

2. Gunakan kolom pencarian, filter kategori, atau urutan (Terbaru, Terlaris, Margin tinggi, Margin rendah) untuk menemukan produk.

3. Ketuk tombol +Produk Baru di sudut kanan atas untuk menambah produk. Isi nama, ikon, kategori, jumlah porsi, harga jual, dan target margin, lalu tambahkan bahan baku dan biaya tambahan.

4. Periksa Ringkasan HPP (HPP per porsi, laba, margin, dan harga jual saran), lalu ketuk Simpan Produk.

5. Ketuk sebuah produk untuk melihat detail, komponen biaya, dan riwayat perubahan HPP. Dari sini produk dapat diubah (Edit Produk) atau dihapus (Hapus).

![Gambar 9. Daftar produk](media/gambar-9.png)

*Gambar 9. Daftar produk*

**Keterangan Gambar 9:**

1. Tombol +Produk Baru untuk menambah produk baru.

2. Kolom pencarian produk.

3. Filter kategori.

4. Pilihan urutan produk.

5. Ketuk produk untuk melihat detail

6. Ikon garis 3 untuk pilihan cepat.

![Gambar 10. Detail produk](media/gambar-10.png)

*Gambar 10. Detail produk*

**Keterangan Gambar 10:**

1. Tombol Kembali.

2. Hapus produk.

3. Edit Produk.

4. Margin beserta tingkatnya (Good, Fair, Low, atau Loss).

5. Catat penjualan.

## Mencatat Penjualan

Modul ini digunakan untuk mencatat transaksi; stok porsi berkurang otomatis dan harga jual serta HPP saat itu tersimpan bersama transaksi.

1. Buka menu Penjualan.

2. Pada Catat penjualan baru, pilih produk dari daftar, lalu atur jumlah porsi.

3. Tanggal dan waktu terisi otomatis. Untuk transaksi sebelumnya, ketuk ikon kalender dan pilih tanggal serta jam.

4. Ketuk Catat. Bila stok kurang, sistem menampilkan sisa porsi dan penjualan tidak disimpan.

5. Pantau Total Penjualan, jumlah transaksi, dan laba pada ringkasan. Ubah periode dengan tombol Hari ini, 7 Hari, 30 Hari, atau Semua, atau cari penjualan tertentu.

6. Untuk membatalkan transaksi, ketuk ikon sampah, isi alasan (minimal 5 huruf), lalu konfirmasi; stok akan dikembalikan.

![Gambar 11. Halaman Penjualan](media/gambar-11.png)

*Gambar 11. Halaman Penjualan*

**Keterangan Gambar 11:**

1. Pilihan produk.

2. Jumlah porsi.

3. Tanggal dan waktu (ikon kalender untuk memilih jika manual).

4. Tombol Catat.

5. Riwayat penjualan

6. Tombol hapus pencatatan (misal karena salah catat)

Cara cepat: pada detail produk, ketuk Catat penjualan lalu isi jumlah porsi; Tambah stok digunakan untuk menambah sisa porsi.

## Notifikasi

Notifikasi memberi tahu aktivitas penting seperti penjualan baru dan perubahan margin produk.

1. Ketuk ikon lonceng pada Dashboard atau buka menu Notifikasi.

2. Pilih tab Belum dibaca atau Semua. Ketuk Tandai semua dibaca untuk menandai seluruh notifikasi (tombol aktif hanya bila ada yang belum dibaca).

3. Untuk menghapus, ketuk ikon sampah, lalu ketuk Hapus pada popup konfirmasi. Ketuk Tidak untuk membatalkan

4. Ketuk salah satu pesan untuk melihat isi pesan Notifikasi.

![Gambar 12. Halaman notifikasi dan Popup konfirmasi hapus notifikasi](media/gambar-12.png)

*Gambar 12. Halaman notifikasi dan Popup konfirmasi hapus notifikasi*

**Keterangan Gambar 12:**

1. Tombol Tandai semua dibaca

2. Tombol hapus Notifikasi

3. Tidak: membatalkan penghapusan.

4. Hapus: menghapus notifikasi.
