import React, { useState } from 'react';

export default function AuthWrapper({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Username dan password wajib diisi.');
      return;
    }

    if (username === 'admin' && password === 'admin123') {
      setError('');
      onLoginSuccess();
    } else {
      setError('Username atau password salah. (Coba: admin / admin123)');
    }
  };

  return (
    <div className="relative min-h-screen bg-[#070B14] text-slate-100 flex items-center justify-center p-4 overflow-hidden font-sans">
      {/* Animasi Keyframes untuk Bangun Datar */}
      <style>{`
        @keyframes floatMorph {
          0% {
            transform: translate(0px, 0px) rotate(0deg) scale(1);
          }
          50% {
            transform: translate(25px, -30px) rotate(18deg) scale(1.08);
          }
          100% {
            transform: translate(-15px, 20px) rotate(-12deg) scale(0.95);
          }
        }
        .geo-shape {
          position: absolute;
          filter: blur(2px);
          opacity: 0.7;
          animation: floatMorph 10s infinite ease-in-out alternate;
          pointer-events: none;
        }
      `}</style>

      {/* Bangun Datar 1: Kotak Miring Hijau (Kiri Atas) */}
      <div
        className="geo-shape w-52 h-52 rounded-[30%] -top-12 -left-12"
        style={{
          background: 'linear-gradient(45deg, #10b981, #047857)',
          animationDelay: '0s',
        }}
      />

      {/* Bangun Datar 2: Lingkaran Biru (Kanan Bawah) */}
      <div
        className="geo-shape w-72 h-72 rounded-full -bottom-24 -right-20"
        style={{
          background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
          animationDelay: '2s',
        }}
      />

      {/* Bangun Datar 3: Segitiga Ungu/Indigo (Kanan Atas) */}
      <div
        className="geo-shape w-44 h-44 top-16 right-[18%]"
        style={{
          background: 'linear-gradient(135deg, #8b5cf6, #4f46e5)',
          clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
          animationDelay: '4s',
        }}
      />

      {/* Kartu Login Glassmorphism */}
      <div className="relative z-10 w-full max-w-md bg-slate-900/65 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8 shadow-2xl">
        <div className="text-center mb-7">
          <h1 className="text-2xl font-extrabold tracking-wide text-sky-400">
            HPP STORE
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Masuk untuk melanjutkan
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              className="w-full bg-slate-950/70 border border-slate-700/70 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          <div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full bg-slate-950/70 border border-slate-700/70 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          <button
            type="submit"
            className="w-full mt-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm py-3 rounded-xl transition cursor-pointer shadow-lg shadow-emerald-500/20"
          >
            LOGIN
          </button>
        </form>

        <p className="text-[11px] text-slate-500 text-center mt-6">
          Akun demo: <span className="text-slate-300">admin</span> / <span className="text-slate-300">admin123</span>
        </p>
      </div>
    </div>
  );
}