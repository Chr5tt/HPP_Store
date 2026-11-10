import React, { useState, useEffect } from 'react';
import AuthWrapper from './AuthWrapper';

const INITIAL_PRODUCTS = [
  { id: 1, sku: 'KOP-001', name: 'Kopi Susu Gula Aren', materialCost: 8000, overheadCost: 2000, desiredMargin: 50, stock: 25 },
  { id: 2, sku: 'ROT-002', name: 'Roti Bakar Coklat', materialCost: 5000, overheadCost: 1500, desiredMargin: 40, stock: 4 },
  { id: 3, sku: 'TEA-003', name: 'Teh Hijau Matcha', materialCost: 9000, overheadCost: 2000, desiredMargin: 45, stock: 3 }
];

const INITIAL_SALES = [
  { day: 'Sen', sales: 120000, hpp: 75000 },
  { day: 'Sel', sales: 185000, hpp: 110000 },
  { day: 'Rab', sales: 150000, hpp: 92000 },
  { day: 'Kam', sales: 240000, hpp: 145000 },
  { day: 'Jum', sales: 310000, hpp: 190000 },
  { day: 'Sab', sales: 409000, hpp: 249000 },
];

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem('hpp_store_logged_in') === 'true';
  });

  const [activeTab, setActiveTab] = useState('dashboard');

  const [products, setProducts] = useState(() => {
    const saved = localStorage.getItem('hpp_store_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [salesHistory, setSalesHistory] = useState(() => {
    const saved = localStorage.getItem('hpp_store_sales');
    return saved ? JSON.parse(saved) : INITIAL_SALES;
  });

  const [form, setForm] = useState({
    sku: '',
    name: '',
    materialCost: '',
    overheadCost: '',
    desiredMargin: '',
    stock: ''
  });

  const [editingId, setEditingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);

  useEffect(() => {
    localStorage.setItem('hpp_store_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('hpp_store_sales', JSON.stringify(salesHistory));
  }, [salesHistory]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.materialCost) return;

    const productData = {
      sku: form.sku || `PRD-${Math.floor(100 + Math.random() * 900)}`,
      name: form.name,
      materialCost: Number(form.materialCost),
      overheadCost: Number(form.overheadCost) || 0,
      desiredMargin: Number(form.desiredMargin) || 0,
      stock: Number(form.stock) || 0
    };

    if (editingId) {
      setProducts(products.map(p => (p.id === editingId ? { ...productData, id: editingId } : p)));
      setEditingId(null);
    } else {
      setProducts([...products, { ...productData, id: Date.now() }]);
    }
    setForm({ sku: '', name: '', materialCost: '', overheadCost: '', desiredMargin: '', stock: '' });
  };

  const handleEdit = (product) => {
    setForm({
      sku: product.sku || '',
      name: product.name,
      materialCost: product.materialCost,
      overheadCost: product.overheadCost,
      desiredMargin: product.desiredMargin,
      stock: product.stock
    });
    setEditingId(product.id);
    setActiveTab('inventory');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm({ sku: '', name: '', materialCost: '', overheadCost: '', desiredMargin: '', stock: '' });
  };

  const handleDelete = (id) => {
    setProducts(products.filter(p => p.id !== id));
    if (editingId === id) handleCancelEdit();
  };

  const handleStockChange = (id, delta) => {
    setProducts(products.map(p => (p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p)));
  };

  const handleExportCSV = () => {
    const headers = ['SKU', 'Nama Produk', 'Biaya Bahan', 'Biaya Overhead', 'HPP', 'Margin (%)', 'Harga Jual', 'Stok'];
    const rows = products.map(p => {
      const hpp = p.materialCost + p.overheadCost;
      const sellingPrice = hpp + (hpp * p.desiredMargin) / 100;
      return [p.sku || '-', p.name, p.materialCost, p.overheadCost, hpp, p.desiredMargin, sellingPrice, p.stock];
    });
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", "data_hpp_store.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const addToCart = (product) => {
    if (product.stock <= 0) return;
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      if (existing.qty >= product.stock) return;
      setCart(cart.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item));
    } else {
      setCart([...cart, { ...product, qty: 1 }]);
    }
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;

    let totalSale = 0;
    let totalHpp = 0;

    const updatedProducts = products.map(p => {
      const cartItem = cart.find(c => c.id === p.id);
      if (cartItem) {
        const hpp = p.materialCost + p.overheadCost;
        const price = hpp + (hpp * p.desiredMargin) / 100;
        totalSale += price * cartItem.qty;
        totalHpp += hpp * cartItem.qty;
        return { ...p, stock: Math.max(0, p.stock - cartItem.qty) };
      }
      return p;
    });

    setProducts(updatedProducts);

    const updatedSales = [...salesHistory];
    const lastIdx = updatedSales.length - 1;
    updatedSales[lastIdx] = {
      ...updatedSales[lastIdx],
      sales: updatedSales[lastIdx].sales + totalSale,
      hpp: updatedSales[lastIdx].hpp + totalHpp
    };
    setSalesHistory(updatedSales);
    setCart([]);
    alert(`Transaksi berhasil! Total: Rp ${totalSale.toLocaleString('id-ID')}`);
  };

  const lowStockProducts = products.filter(p => p.stock <= 5);
  const totalSales = salesHistory.reduce((sum, d) => sum + d.sales, 0);
  const totalHPP = salesHistory.reduce((sum, d) => sum + d.hpp, 0);
  const grossProfit = totalSales - totalHPP;
  const avgMargin = totalSales > 0 ? ((grossProfit / totalSales) * 100).toFixed(1) : 0;
  const maxChartValue = Math.max(...salesHistory.map(d => d.sales), 1);

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.sku && p.sku.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Jika belum login, tampilkan AuthWrapper
  if (!isLoggedIn) {
    return (
      <AuthWrapper
        onLoginSuccess={() => {
          setIsLoggedIn(true);
          localStorage.setItem('hpp_store_logged_in', 'true');
        }}
      />
    );
  }

  // Jika sudah login, tampilkan Dashboard Utama
  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col md:flex-row font-sans">

      {/* SIDEBAR */}
      <aside className="w-full md:w-64 bg-[#0B1120] border-b md:border-b-0 md:border-r border-slate-800/80 flex flex-col justify-between shrink-0">
        <div className="p-5">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-lg">
              🧮
            </div>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">
                HPP Store <span className="text-emerald-400">Pro</span>
              </h1>
              <p className="text-[11px] text-slate-400">Analisis HPP & Penjualan</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {[
              { id: 'dashboard', label: 'Dashboard Overview', icon: '📊' },
              { id: 'inventory', label: 'Stok & HPP Barang', icon: '📦' },
              { id: 'pos', label: 'Kasir / Penjualan', icon: '🛒' },
              { id: 'report', label: 'Laporan Laba Rugi', icon: '📄' },
            ].map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${activeTab === item.id
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'
                  }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Bagian bawah sidebar (muncul di HP maupun PC) */}
        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center text-xs font-bold text-emerald-400">
              HS
            </div>
            <div>
              <p className="text-xs font-semibold text-white">HPP Store Utama</p>
              <p className="text-[10px] text-emerald-400">Mode: Front-End Lokal</p>
            </div>
          </div>
          <button
            onClick={() => {
              setIsLoggedIn(false);
              localStorage.removeItem('hpp_store_logged_in');
            }}
            className="w-full py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-xl text-xs font-medium transition cursor-pointer"
          >
            Logout / Keluar
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-5 md:p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto space-y-6">

          {/* TAB 1: DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-white">Dashboard Overview</h2>
                  <p className="text-sm text-slate-400">Pantau margin laba bersih & HPP barang secara akurat</p>
                </div>
                <div className="flex items-center gap-3">
                  {lowStockProducts.length > 0 && (
                    <button
                      onClick={() => setActiveTab('inventory')}
                      className="px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-medium flex items-center gap-2 cursor-pointer hover:bg-amber-500/20 transition"
                    >
                      <span>⚠️</span> {lowStockProducts.length} Barang Stok Menipis
                    </button>
                  )}
                  <button
                    onClick={() => setActiveTab('inventory')}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition cursor-pointer"
                  >
                    + Hitung HPP Baru
                  </button>
                </div>
              </div>

              {/* 4 Statistik Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#0B1120] border border-slate-800/80 rounded-2xl p-5">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs text-slate-400">Total Penjualan</p>
                      <p className="text-2xl font-bold text-white mt-1.5">Rp {totalSales.toLocaleString('id-ID')}</p>
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold">$</div>
                  </div>
                  <p className="text-[11px] text-emerald-400 mt-3">↗ Akumulasi 6 hari terakhir</p>
                </div>

                <div className="bg-[#0B1120] border border-slate-800/80 rounded-2xl p-5">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs text-slate-400">Total HPP (Modal Barang)</p>
                      <p className="text-2xl font-bold text-white mt-1.5">Rp {totalHPP.toLocaleString('id-ID')}</p>
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold">📦</div>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-3">Berdasarkan kalkulasi modal produk</p>
                </div>

                <div className="bg-[#0B1120] border border-slate-800/80 rounded-2xl p-5">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs text-slate-400">Laba Kotor (Gross Profit)</p>
                      <p className="text-2xl font-bold text-emerald-400 mt-1.5">Rp {grossProfit.toLocaleString('id-ID')}</p>
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold">📈</div>
                  </div>
                  <p className="text-[11px] text-emerald-400 mt-3">✨ Keuntungan Bersih Produk</p>
                </div>

                <div className="bg-[#0B1120] border border-slate-800/80 rounded-2xl p-5">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs text-slate-400">Rata-rata Margin Laba</p>
                      <p className="text-2xl font-bold text-sky-400 mt-1.5">{avgMargin}%</p>
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-sky-500/10 text-sky-400 flex items-center justify-center font-bold">%</div>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-3">Target bisnis: &gt; 30%</p>
                </div>
              </div>

              {/* Grafik & Panel Peringatan Stok */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-[#0B1120] border border-slate-800/80 rounded-2xl p-6 flex flex-col justify-between">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-8">
                    <div>
                      <h3 className="text-base font-bold text-white">Perbandingan Penjualan vs HPP</h3>
                      <p className="text-xs text-slate-400">Grafik margin keuntungan 6 hari terakhir</p>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <span className="flex items-center gap-1.5 text-slate-300">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> Penjualan
                      </span>
                      <span className="flex items-center gap-1.5 text-slate-300">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> HPP (Modal)
                      </span>
                    </div>
                  </div>

                  <div className="h-56 flex items-end justify-between gap-2 sm:gap-4 pt-4 border-b border-slate-800 pb-2">
                    {salesHistory.map((item, idx) => {
                      const salesHeight = Math.round((item.sales / maxChartValue) * 100);
                      const hppHeight = Math.round((item.hpp / maxChartValue) * 100);
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                          <div className="w-full flex items-end justify-center gap-1.5 h-full">
                            <div
                              style={{ height: `${salesHeight}%` }}
                              title={`Penjualan: Rp ${item.sales.toLocaleString('id-ID')}`}
                              className="w-4 sm:w-7 bg-gradient-to-t from-blue-600 to-blue-400 rounded-t-md transition-all duration-300"
                            ></div>
                            <div
                              style={{ height: `${hppHeight}%` }}
                              title={`HPP: Rp ${item.hpp.toLocaleString('id-ID')}`}
                              className="w-4 sm:w-7 bg-gradient-to-t from-amber-600 to-amber-400 rounded-t-md transition-all duration-300"
                            ></div>
                          </div>
                          <span className="text-xs text-slate-400">{item.day}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-4 bg-[#0B1120] border border-slate-800/80 rounded-2xl p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <span className="text-amber-400">⚠️</span> Peringatan Stok
                      </h3>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        {lowStockProducts.length} Item
                      </span>
                    </div>

                    <div className="space-y-3">
                      {lowStockProducts.length === 0 ? (
                        <p className="text-xs text-slate-400 py-8 text-center">Semua stok produk dalam kondisi aman.</p>
                      ) : (
                        lowStockProducts.map(p => (
                          <div key={p.id} className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex justify-between items-center">
                            <div>
                              <p className="text-sm font-medium text-white">{p.name}</p>
                              <p className="text-[11px] text-slate-400 mt-0.5">SKU: {p.sku || '-'}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs font-bold text-amber-400">{p.stock} unit</p>
                              <p className="text-[10px] text-slate-500">Min: 5</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => setActiveTab('inventory')}
                    className="w-full mt-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition cursor-pointer"
                  >
                    Kelola Inventaris & Restok
                  </button>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: STOK & HPP BARANG */}
          {activeTab === 'inventory' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 bg-[#0B1120] p-6 rounded-2xl border border-slate-800/80">
                <h2 className="text-lg font-semibold mb-4 text-emerald-400">
                  {editingId ? 'Edit Data Produk' : 'Tambah Produk Baru'}
                </h2>
                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Kode SKU (Opsional)</label>
                    <input type="text" name="sku" value={form.sku} onChange={handleChange} placeholder="Contoh: KOP-001" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Nama Produk</label>
                    <input type="text" name="name" value={form.name} onChange={handleChange} placeholder="Contoh: Es Teh Manis" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500" required />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Biaya Bahan Baku (Rp)</label>
                    <input type="number" name="materialCost" value={form.materialCost} onChange={handleChange} placeholder="5000" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500" required />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Biaya Overhead (Rp)</label>
                    <input type="number" name="overheadCost" value={form.overheadCost} onChange={handleChange} placeholder="1000" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Margin (%)</label>
                      <input type="number" name="desiredMargin" value={form.desiredMargin} onChange={handleChange} placeholder="30" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500" />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Stok Awal</label>
                      <input type="number" name="stock" value={form.stock} onChange={handleChange} placeholder="10" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500" />
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm py-2.5 rounded-xl transition cursor-pointer">
                      {editingId ? 'Simpan Perubahan' : 'Hitung & Simpan'}
                    </button>
                    {editingId && (
                      <button type="button" onClick={handleCancelEdit} className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm px-4 py-2.5 rounded-xl cursor-pointer">
                        Batal
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="lg:col-span-8 bg-[#0B1120] p-6 rounded-2xl border border-slate-800/80">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
                  <h2 className="text-lg font-semibold text-white">Daftar Kalkulasi HPP</h2>
                  <div className="flex w-full sm:w-auto gap-2">
                    <input type="text" placeholder="Cari produk / SKU..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full sm:w-48 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-sm text-white focus:outline-none focus:border-emerald-500" />
                    <button onClick={handleExportCSV} className="bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium px-3.5 py-2 rounded-xl transition cursor-pointer whitespace-nowrap">
                      📥 Export CSV
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                        <th className="py-3 px-2">Produk</th>
                        <th className="py-3 px-2">HPP</th>
                        <th className="py-3 px-2">Harga Jual</th>
                        <th className="py-3 px-2">Stok</th>
                        <th className="py-3 px-2 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-sm">
                      {filteredProducts.map((p) => {
                        const hpp = p.materialCost + p.overheadCost;
                        const sellingPrice = hpp + (hpp * p.desiredMargin) / 100;
                        return (
                          <tr key={p.id} className="hover:bg-slate-800/30">
                            <td className="py-3.5 px-2">
                              <p className="font-medium text-white">{p.name}</p>
                              <p className="text-[11px] text-slate-500">{p.sku}</p>
                            </td>
                            <td className="py-3.5 px-2 text-slate-300">Rp {hpp.toLocaleString('id-ID')}</td>
                            <td className="py-3.5 px-2 text-emerald-400 font-semibold">
                              Rp {sellingPrice.toLocaleString('id-ID')}
                              <span className="text-xs text-slate-400 font-normal ml-1">({p.desiredMargin}%)</span>
                            </td>
                            <td className="py-3.5 px-2">
                              <div className="flex items-center gap-1.5">
                                <button onClick={() => handleStockChange(p.id, -1)} className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-white flex items-center justify-center cursor-pointer">-</button>
                                <span className={`font-semibold w-7 text-center text-xs ${p.stock <= 5 ? 'text-rose-400 bg-rose-500/10 rounded py-0.5' : 'text-slate-200'}`}>{p.stock}</span>
                                <button onClick={() => handleStockChange(p.id, 1)} className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-white flex items-center justify-center cursor-pointer">+</button>
                              </div>
                            </td>
                            <td className="py-3.5 px-2 text-center">
                              <div className="flex justify-center gap-1.5">
                                <button onClick={() => handleEdit(p)} className="bg-amber-500/10 text-amber-400 hover:bg-amber-500 hover:text-white px-2.5 py-1 rounded-lg text-xs cursor-pointer">Edit</button>
                                <button onClick={() => handleDelete(p.id)} className="bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white px-2.5 py-1 rounded-lg text-xs cursor-pointer">Hapus</button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: KASIR / PENJUALAN */}
          {activeTab === 'pos' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bg-[#0B1120] p-6 rounded-2xl border border-slate-800/80">
                <h2 className="text-lg font-bold text-white mb-4">Pilih Produk untuk Dijual</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {products.map(p => {
                    const hpp = p.materialCost + p.overheadCost;
                    const price = hpp + (hpp * p.desiredMargin) / 100;
                    return (
                      <button
                        key={p.id}
                        disabled={p.stock <= 0}
                        onClick={() => addToCart(p)}
                        className="text-left bg-slate-900/90 hover:bg-slate-800 border border-slate-800 rounded-xl p-4 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <p className="font-semibold text-white text-sm">{p.name}</p>
                        <p className="text-emerald-400 font-bold text-base mt-1">Rp {price.toLocaleString('id-ID')}</p>
                        <p className="text-xs text-slate-400 mt-2">Stok tersisa: {p.stock}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-4 bg-[#0B1120] p-6 rounded-2xl border border-slate-800/80 flex flex-col justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white mb-4">Keranjang Kasir</h2>
                  {cart.length === 0 ? (
                    <p className="text-sm text-slate-400 py-8 text-center">Belum ada item dipilih.</p>
                  ) : (
                    <div className="space-y-3">
                      {cart.map(item => {
                        const hpp = item.materialCost + item.overheadCost;
                        const price = hpp + (hpp * item.desiredMargin) / 100;
                        return (
                          <div key={item.id} className="flex justify-between items-center text-sm border-b border-slate-800 pb-2">
                            <div>
                              <p className="text-white font-medium">{item.name}</p>
                              <p className="text-xs text-slate-400">{item.qty} x Rp {price.toLocaleString('id-ID')}</p>
                            </div>
                            <p className="text-emerald-400 font-semibold">Rp {(price * item.qty).toLocaleString('id-ID')}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-800 mt-6">
                  <button
                    onClick={handleCheckout}
                    disabled={cart.length === 0}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold py-3 rounded-xl transition cursor-pointer"
                  >
                    Proses Pembayaran
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: LAPORAN LABA RUGI */}
          {activeTab === 'report' && (
            <div className="bg-[#0B1120] p-6 rounded-2xl border border-slate-800/80">
              <h2 className="text-lg font-bold text-white mb-2">Laporan Laba Rugi Ringkas</h2>
              <p className="text-xs text-slate-400 mb-6">Rekapitulasi pendapatan kotor, modal HPP, dan profit bersih 6 hari terakhir.</p>
              <div className="space-y-3 max-w-xl">
                <div className="flex justify-between p-3.5 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-sm text-slate-300">Total Pendapatan Penjualan</span>
                  <span className="text-sm font-bold text-white">Rp {totalSales.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between p-3.5 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-sm text-slate-300">Total Harga Pokok Penjualan (HPP)</span>
                  <span className="text-sm font-bold text-rose-400">- Rp {totalHPP.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/30">
                  <span className="text-sm font-bold text-emerald-300">Laba Kotor (Gross Profit)</span>
                  <span className="text-base font-bold text-emerald-400">Rp {grossProfit.toLocaleString('id-ID')}</span>
                </div>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}