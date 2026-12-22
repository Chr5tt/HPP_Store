# WarungKu HPP, aplikasi Android (Java)

Memakai REST API dan database MySQL yang sama dengan website, dengan pembaruan realtime.

## Cara menjalankan
1. Nyalakan MySQL. Di folder `Backend` website: `npm install`, `npm run bootstrap`, `npm start`.
2. Buka folder ini di Android Studio, atur **Gradle JDK 17**, tunggu Gradle Sync, lalu Run.
3. Emulator memakai `http://10.0.2.2:3000/`. Di HP fisik: layar awal > Atur alamat server > `http://IP-LAPTOP:3000`.

## Navigasi
Tiga tab bawah: **Dashboard**, **Menu** (semua fitur sesuai peran pengguna atau admin), **Profil**. Baris daftar bisa digeser untuk menghapus (muncul popup konfirmasi).

## Fitur
- Akun: login, registrasi, lupa/reset password, ganti password (termasuk password sementara), logout.
- Pemilik: beranda (ringkasan, grafik, ringkasan keuangan, pintasan, produk terlaris, notifikasi, aktivitas terbaru),
  produk (cari, kategori, urutkan, tambah, ubah, hapus, stok, riwayat HPP, pilih ikon), kalkulator HPP, penjualan
  (catat dengan tanggal/waktu, filter, hapus dengan alasan), laporan (harian/mingguan/bulanan/beberapa bulan, PDF/Excel/CSV),
  profil, data toko, riwayat aktivitas.
- Admin: dashboard, semua produk, pengguna (tambah, ubah, reset password, nonaktifkan, hapus), kategori, notifikasi massal,
  audit log, pengaturan aplikasi, laporan per pengguna (lihat dan unduh).
- Umum: notifikasi, pengaturan (mode gelap, animasi, suara klik, bahasa Indonesia/English), bantuan dan kontak, realtime.
- Ikon: semua ikon UI dan ikon produk diambil dari website (vector drawable).

## Penjelasan logika (bahan video)
- **MVVM:** halaman `Page` (Fragment) mengamati `LiveData` di `DataViewModel`; data diambil lewat `ApiService` (Retrofit).
- **Login:** POST `/api/auth/login` membalas token; `Session` menyimpannya terenkripsi; interceptor di `Api` menambah `Authorization: Bearer`.
- **CRUD:** GET/POST `/api/products`, PUT/DELETE `/api/products/{id}`; penjualan lewat `/api/products/{id}/sales`.
- **GSON:** JSON `{ "data": ... }` diubah menjadi kelas di `Models` atau `JsonObject`.
- **RecyclerView:** MySQL > API > Retrofit > GSON > LiveData > `RowAdapter` (ViewHolder) dengan tombol aksi yang selalu terlihat.
- **Realtime:** `LiveSync` mendengarkan `/api/events`; saat data berubah di web atau HP, halaman aktif memuat ulang. Berhenti di `onStop`.
- **Lifecycle dan Intent:** data dimuat di `onStart`; Intent eksplisit membuka `PageActivity`; Intent implisit membagikan laporan dan membuka kontak.
- **Error:** 401 kembali ke login, pesan server ditampilkan, timeout diberi pesan jelas; log di Logcat.
- **Kelebihan:** sinkron dengan website, HPP dan saran harga dihitung langsung, sesi terenkripsi, laporan siap unduh.

## Uji sebelum dikumpulkan
Login > tambah produk (cek ringkasan HPP) > catat penjualan > hapus penjualan > export PDF > ubah data di web dan lihat di HP >
login admin > laporan per pengguna > logout. Jangan upload `.env` backend ke GitHub.
