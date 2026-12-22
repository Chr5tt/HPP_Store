// Daftar halaman/fitur yang bisa dicari di kolom cari header. `kw` = kata kunci tambahan (sinonim, nama fitur di dalam halaman).
export const USER_PAGES = [
  { to: '/dashboard', icon: 'dashboard', label: 'Dashboard', kw: 'beranda ringkasan statistik grafik omzet performa produk terlaris aktivitas' },
  { to: '/produk', icon: 'box', label: 'Produk', kw: 'daftar produk menu barang bahan harga jual hpp margin stok kategori ikon' },
  { to: '/produk/baru', icon: 'box', label: 'Tambah Produk', kw: 'buat produk baru tambah menu bahan biaya komponen' },
  { to: '/kalkulator', icon: 'calc', label: 'Kalkulator HPP', kw: 'hitung harga pokok produksi biaya margin target saran harga jual' },
  { to: '/penjualan', icon: 'receipt', label: 'Penjualan', kw: 'catat penjualan transaksi riwayat jual hapus catatan porsi stok' },
  { to: '/laporan', icon: 'chart', label: 'Laporan', kw: 'laporan penjualan export excel pdf unduh omzet laba harian mingguan bulanan' },
  { to: '/notifikasi', icon: 'bell', label: 'Notifikasi', kw: 'pemberitahuan pesan info tandai dibaca' },
  { to: '/pengaturan', icon: 'gear', label: 'Pengaturan', kw: 'profil toko warung alamat jam buka preferensi password kata sandi bahasa animasi suara klik akun' },
];

export const ADMIN_PAGES = [
  { to: '/dashboard', icon: 'dashboard', label: 'Dashboard', kw: 'beranda ringkasan statistik grafik omzet seluruh toko aktivitas' },
  { to: '/admin/produk', icon: 'box', label: 'Semua Produk', kw: 'produk seluruh pengguna pemilik warung hapus' },
  { to: '/laporan', icon: 'chart', label: 'Laporan', kw: 'laporan penjualan per pengguna export excel pdf omzet laba harian mingguan bulanan' },
  { to: '/notifikasi', icon: 'bell', label: 'Notifikasi', kw: 'pemberitahuan pesan info tandai dibaca' },
  { to: '/pengaturan', icon: 'gear', label: 'Pengaturan', kw: 'profil preferensi notifikasi admin password kata sandi bahasa animasi suara klik akun' },
  { to: '/admin/pengguna', icon: 'users', label: 'Pengguna', kw: 'akun pemilik warung tambah ubah nonaktifkan hapus reset password' },
  { to: '/admin/kategori', icon: 'tag', label: 'Kategori', kw: 'kategori produk tambah hapus urutan' },
  { to: '/admin/broadcast', icon: 'megaphone', label: 'Broadcast', kw: 'notifikasi massal pengumuman kirim pesan promo pengguna' },
  { to: '/admin/aplikasi', icon: 'gear', label: 'App Settings', kw: 'pengaturan aplikasi pendaftaran buka tutup kontak whatsapp email instagram website' },
  { to: '/admin/audit', icon: 'clipboard', label: 'Audit Log', kw: 'riwayat aktivitas log perangkat login ip' },
];
