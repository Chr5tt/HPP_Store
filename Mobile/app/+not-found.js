import { Redirect } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';

/**
 * Setelah login/logout, penjaga rute menutup grup lama dan rute saat ini jadi tidak cocok.
 * Layar ini langsung mengarahkan ke tempat yang benar: Dashboard bila sudah login, Masuk bila belum.
 */
export default function NotFound() {
  const { user } = useAuth();
  return <Redirect href={user ? '/' : '/login'} />;
}
