import { Link } from 'react-router-dom';
import Brand from '../components/Brand';
import Icon from '../components/Icon';
import ContactLinks from '../components/ContactLinks';
import './Home.css';

const FITUR = [
  { icon: 'box', judul: 'Kelola Produk', isi: 'Simpan semua menu dan produk warung lengkap dengan kategori, harga jual, dan komponen biaya.' },
  { icon: 'calc', judul: 'Kalkulator HPP', isi: 'Hitung Harga Pokok Produksi dari bahan baku, tenaga kerja, dan overhead secara otomatis.' },
  { icon: 'receipt', judul: 'Catat Penjualan', isi: 'Rekam transaksi harian dan pantau margin keuntungan tiap produk.' },
  { icon: 'chart', judul: 'Laporan Lengkap', isi: 'Lihat ringkasan omzet dan laba, lalu unduh laporan dalam bentuk PDF.' },
];

const LANGKAH = [
  ['Daftar akun', 'Buat akun gratis dalam hitungan detik.'],
  ['Input produk & biaya', 'Masukkan bahan dan biaya produksi tiap produk.'],
  ['Pantau keuntungan', 'Catat penjualan dan lihat laba warungmu tumbuh.'],
];

export default function Home() {
  return (
    <div className="home">
      <header className="home-header">
        <div className="home-wrap home-nav">
          <Brand to="/" />
          <nav className="home-links">
            <a href="#fitur">Fitur</a>
            <a href="#cara">Cara Kerja</a>
          </nav>
          <div className="home-actions">
            <Link to="/register" className="home-reg">Daftar</Link>
            <Link to="/login" className="btn btn-sm home-login">Masuk</Link>
          </div>
        </div>
      </header>

      <section className="home-hero">
        <div className="home-wrap">
          <span className="home-pill">Untuk UMKM & warung Indonesia</span>
          <h1>Hitung HPP dan keuntungan warung tanpa ribet</h1>
          <p>WarungKu HPP membantu kamu menentukan harga jual yang tepat, mencatat penjualan, dan memantau laba, semuanya di satu tempat.</p>
          <div className="home-cta">
            <Link to="/register" className="btn btn-lg home-primary">Mulai Gratis</Link>
            <Link to="/login" className="btn btn-lg home-outline">Sudah punya akun? Masuk</Link>
          </div>
        </div>
      </section>

      <section id="fitur" className="home-section">
        <div className="home-wrap">
          <h2>Semua yang warungmu butuhkan</h2>
          <div className="home-grid">
            {FITUR.map((f) => (
              <div key={f.judul} className="home-card">
                <div className="home-icon"><Icon name={f.icon} size={22} /></div>
                <h3>{f.judul}</h3>
                <p>{f.isi}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="cara" className="home-section home-alt">
        <div className="home-wrap">
          <h2>Mulai dalam 3 langkah</h2>
          <div className="home-grid home-steps">
            {LANGKAH.map(([j, i], n) => (
              <div key={j} className="home-card">
                <div className="home-num">{n + 1}</div>
                <h3>{j}</h3>
                <p>{i}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="home-banner">
        <div className="home-wrap">
          <h2>Siap bikin warungmu lebih untung?</h2>
          <Link to="/register" className="btn btn-lg home-primary">Daftar Sekarang</Link>
        </div>
      </section>

      <footer className="home-foot">
        <ContactLinks />
        <div>© {new Date().getFullYear()} WarungKu HPP Store</div>
      </footer>
    </div>
  );
}
