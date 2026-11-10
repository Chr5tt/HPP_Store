import React, { useState, useEffect } from 'react';

const INITIAL_PRODUCTS = [
  { id: 1, name: 'Kopi Susu Gula Aren', materialCost: 8000, overheadCost: 2000, desiredMargin: 50, stock: 25 },
  { id: 2, name: 'Roti Bakar Coklat', materialCost: 5000, overheadCost: 1500, desiredMargin: 40, stock: 4 }
];

export default function App() {
  const [products, setProducts] = useState(() => {
    const saved = localStorage.getItem('hpp_store_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [form, setForm] = useState({
    name: '',
    materialCost: '',
    overheadCost: '',
    desiredMargin: '',
    stock: ''
  });

  const [editingId, setEditingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    localStorage.setItem('hpp_store_products', JSON.stringify(products));
  }, [products]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.materialCost) return;

    const productData = {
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

    setForm({ name: '', materialCost: '', overheadCost: '', desiredMargin: '', stock: '' });
  };

  const handleEdit = (product) => {
    setForm({
      name: product.name,
      materialCost: product.materialCost,
      overheadCost: product.overheadCost,
      desiredMargin: product.desiredMargin,
      stock: product.stock
    });
    setEditingId(product.id);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm({ name: '', materialCost: '', overheadCost: '', desiredMargin: '', stock: '' });
  };

  const handleDelete = (id) => {
    setProducts(products.filter(p => p.id !== id));
    if (editingId === id) handleCancelEdit();
  };

  // Update stok cepat (+1 atau -1)
  const handleStockChange = (id, delta) => {
    setProducts(products.map(p => {
      if (p.id === id) {
        const newStock = Math.max(0, p.stock + delta);
        return { ...p, stock: newStock };
      }
      return p;
    }));
  };

  // Export data tabel ke file CSV (bisa dibuka di Excel)
  const handleExportCSV = () => {
    const headers = ['Nama Produk', 'Biaya Bahan', 'Biaya Overhead', 'HPP', 'Margin (%)', 'Harga Jual', 'Stok'];
    const rows = products.map(p => {
      const hpp = p.materialCost + p.overheadCost;
      const sellingPrice = hpp + (hpp * p.desiredMargin) / 100;
      return [p.name, p.materialCost, p.overheadCost, hpp, p.desiredMargin, sellingPrice, p.stock];
    });

    const csvContent = "data:text/csv;charset=utf-8,"
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "data_hpp_store.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Kalkulasi Ringkasan
  const totalProducts = products.length;
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const totalPotentialValue = products.reduce((sum, p) => {
    const hpp = p.materialCost + p.overheadCost;
    const sellingPrice = hpp + (hpp * p.desiredMargin) / 100;
    return sum + sellingPrice * p.stock;
  }, 0);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-6 font-sans">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-wider text-emerald-400">HPP STORE</h1>
          <p className="text-gray-400 mt-1">Aplikasi Penghitung Harga Pokok Penjualan & Manajemen Produk</p>
        </header>

        {/* Kartu Ringkasan */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 shadow">
            <p className="text-sm text-gray-400">Total Jenis Produk</p>
            <p className="text-2xl font-bold text-white mt-1">{totalProducts}</p>
          </div>
          <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 shadow">
            <p className="text-sm text-gray-400">Total Stok Barang</p>
            <p className="text-2xl font-bold text-white mt-1">{totalStock} pcs</p>
          </div>
          <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 shadow">
            <p className="text-sm text-gray-400">Potensi Nilai Jual (Total Stok)</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">Rp {totalPotentialValue.toLocaleString('id-ID')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Form Input / Edit Produk */}
          <div className="bg-gray-800 p-6 rounded-2xl shadow-lg border border-gray-700 h-fit">
            <h2 className="text-xl font-semibold mb-4 text-emerald-300">
              {editingId ? 'Edit Produk' : 'Tambah Produk Baru'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Nama Produk</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Contoh: Es Teh Manis"
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Biaya Bahan Baku (Rp)</label>
                <input
                  type="number"
                  name="materialCost"
                  value={form.materialCost}
                  onChange={handleChange}
                  placeholder="5000"
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Biaya Overhead / Operasional (Rp)</label>
                <input
                  type="number"
                  name="overheadCost"
                  value={form.overheadCost}
                  onChange={handleChange}
                  placeholder="1000"
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Target Keuntungan / Margin (%)</label>
                <input
                  type="number"
                  name="desiredMargin"
                  value={form.desiredMargin}
                  onChange={handleChange}
                  placeholder="30"
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Stok Awal</label>
                <input
                  type="number"
                  name="stock"
                  value={form.stock}
                  onChange={handleChange}
                  placeholder="10"
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 rounded-lg transition duration-200 cursor-pointer shadow-md"
                >
                  {editingId ? 'Simpan Perubahan' : 'Hitung & Simpan'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="bg-gray-700 hover:bg-gray-600 text-gray-200 font-medium px-4 py-2.5 rounded-lg transition duration-200 cursor-pointer"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Tabel Daftar Produk & Kalkulasi HPP */}
          <div className="lg:col-span-2 bg-gray-800 p-6 rounded-2xl shadow-lg border border-gray-700 overflow-x-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
              <h2 className="text-xl font-semibold text-emerald-300">Daftar Kalkulasi HPP</h2>
              <div className="flex flex-col sm:flex-row w-full sm:w-auto gap-2">
                <input
                  type="text"
                  placeholder="Cari produk..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full sm:w-48 bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={handleExportCSV}
                  className="bg-sky-600 hover:bg-sky-500 text-white text-sm px-3 py-1.5 rounded-lg transition cursor-pointer whitespace-nowrap shadow"
                >
                  Export CSV
                </button>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <p className="text-gray-400 text-center py-8">
                {searchQuery ? 'Produk tidak ditemukan.' : 'Belum ada produk yang ditambahkan.'}
              </p>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-700 text-gray-400 text-sm">
                    <th className="py-3 px-2">Produk</th>
                    <th className="py-3 px-2">HPP (Modal)</th>
                    <th className="py-3 px-2">Harga Jual</th>
                    <th className="py-3 px-2">Stok</th>
                    <th className="py-3 px-2 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700 text-sm">
                  {filteredProducts.map((p) => {
                    const hpp = p.materialCost + p.overheadCost;
                    const sellingPrice = hpp + (hpp * p.desiredMargin) / 100;

                    return (
                      <tr key={p.id} className="hover:bg-gray-700/30">
                        <td className="py-3 px-2 font-medium text-white">{p.name}</td>
                        <td className="py-3 px-2 text-gray-300">Rp {hpp.toLocaleString('id-ID')}</td>
                        <td className="py-3 px-2 text-emerald-400 font-semibold">
                          Rp {sellingPrice.toLocaleString('id-ID')}
                          <span className="text-xs text-gray-400 font-normal ml-1">({p.desiredMargin}%)</span>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleStockChange(p.id, -1)}
                              className="w-6 h-6 bg-gray-700 hover:bg-gray-600 rounded text-white flex items-center justify-center cursor-pointer font-bold"
                            >-</button>
                            <span className={`font-semibold w-8 text-center ${p.stock <= 5 ? 'text-rose-400 bg-rose-500/10 rounded py-0.5' : 'text-gray-200'}`}>
                              {p.stock}
                            </span>
                            <button
                              onClick={() => handleStockChange(p.id, 1)}
                              className="w-6 h-6 bg-gray-700 hover:bg-gray-600 rounded text-white flex items-center justify-center cursor-pointer font-bold"
                            >+</button>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-center">
                          <div className="flex justify-center gap-2">
                            <button
                              onClick={() => handleEdit(p)}
                              className="bg-amber-500/20 text-amber-400 hover:bg-amber-500 hover:text-white px-2.5 py-1 rounded-md transition duration-150 text-xs cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(p.id)}
                              className="bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white px-2.5 py-1 rounded-md transition duration-150 text-xs cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}