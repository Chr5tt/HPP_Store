import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loading from '../components/Loading';
import Layout from '../components/Layout';
import Home from '../pages/Home';

/** Belum login: "/" menampilkan Homepage, halaman lain diarahkan ke /login. Sudah login: Layout aplikasi. */
export default function RootGate() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (user) return <Layout />;
  if (location.pathname === '/') return <Home />;
  return <Navigate to="/login" replace state={{ from: location }} />;
}
