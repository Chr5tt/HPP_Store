import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import Layout from '../components/Layout';
import Login from '../pages/Login';
import Register from '../pages/Register';
import Dashboard from '../pages/Dashboard';
import NotFound from '../pages/NotFound';
import ProdukList from '../pages/produk/ProdukList';
import ProdukForm from '../pages/produk/ProdukForm';
import ProdukDetail from '../pages/produk/ProdukDetail';
import Kalkulator from '../pages/kalkulator/Kalkulator';
import Penjualan from '../pages/penjualan/Penjualan';
import Laporan from '../pages/laporan/Laporan';
import Notifikasi from '../pages/notifikasi/Notifikasi';
import Pengaturan from '../pages/pengaturan/Pengaturan';
import Pengguna from '../pages/admin/Pengguna';
import PenggunaDetail from '../pages/admin/PenggunaDetail';
import Kategori from '../pages/admin/Kategori';
import Broadcast from '../pages/admin/Broadcast';
import AppSettings from '../pages/admin/AppSettings';
import AuditLog from '../pages/admin/AuditLog';
import SemuaProduk from '../pages/admin/SemuaProduk';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="notifikasi" element={<Notifikasi />} />
        <Route path="pengaturan" element={<Pengaturan />} />

        <Route element={<ProtectedRoute roles={['user']} />}>
          <Route path="produk" element={<ProdukList />} />
          <Route path="produk/baru" element={<ProdukForm />} />
          <Route path="produk/:id" element={<ProdukDetail />} />
          <Route path="produk/:id/ubah" element={<ProdukForm />} />
          <Route path="kalkulator" element={<Kalkulator />} />
          <Route path="penjualan" element={<Penjualan />} />
          <Route path="laporan" element={<Laporan />} />
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="admin/produk" element={<SemuaProduk />} />
          <Route path="admin/produk/:id" element={<ProdukDetail />} />
          <Route path="admin/produk/:id/ubah" element={<ProdukForm />} />
          <Route path="admin/pengguna" element={<Pengguna />} />
          <Route path="admin/pengguna/:id" element={<PenggunaDetail />} />
          <Route path="admin/kategori" element={<Kategori />} />
          <Route path="admin/broadcast" element={<Broadcast />} />
          <Route path="admin/aplikasi" element={<AppSettings />} />
          <Route path="admin/audit" element={<AuditLog />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
