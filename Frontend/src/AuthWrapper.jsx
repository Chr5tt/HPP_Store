import React, { useState } from 'react';
import Login from './components/Login'; // Sesuaikan path jika Login.jsx ada di tempat lain
import App from './App'; // Mengimport Dashboard Anda

const AuthWrapper = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Jika belum login, tampilkan halaman Login
  if (!isLoggedIn) {
    return <Login onLoginSuccess={() => setIsLoggedIn(true)} />;
  }

  // Jika sudah login, tampilkan App.jsx (Dashboard)
  return <App />;
};

export default AuthWrapper;