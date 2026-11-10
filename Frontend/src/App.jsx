import React, { useState } from 'react';

export default function App() {
  const [products, setProducts] = useState([
    { id: 1, name: 'Kopi Susu Gula Aren', materialCost: 8000, overheadCost: 2000, desiredMargin: 50, stock: 25 },
    { id: 2, name: 'Roti Bakar Coklat', materialCost: 5000, overheadCost: 1500, desiredMargin: 40, stock: 15 }
  ]);

  const [form, setForm] = useState({
    name: '',
    materialCost: '',
    overheadCost: '',
    desiredMargin: '',
    stock: ''
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.materialCost) return;

    const newProduct = {
      id: Date.now(),
      name: form.name,
      materialCost: Number(form.materialCost),
      overheadCost: Number(form.overheadCost) || 0,
      desiredMargin: Number(form.desiredMargin) || 0,
      stock: Number(form.stock) || 0
    };

    setProducts([...products, newProduct]);
    setForm({ name: '', materialCost: '', overheadCost: '', desiredMargin: '', stock: '' });
  };

  const handleDelete = (id) => {
    setProducts(products.filter(p => p.id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-6 font-sans">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-wider text-emerald-400">HPP STORE</h1>
          <p className="text-gray-400 mt-1">Aplikasi Penghitung Harga Pokok Penjualan & Manajemen Produk</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Form Input Produk */}
          <div className="bg-gray-800 p-6 rounded-2xl shadow-lg border border-gray-700 h-fit">
            <h2 className="text-xl font-semibold mb-4 text-emerald-300">Tambah Produk Baru</h2>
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

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 rounded-lg transition duration-200 cursor-pointer shadow-md"
              >
                Hitung & Simpan Produk
              </button>
            </form>
          </div>

          {/* Tabel Daftar Produk & Kalkulasi HPP */}
          <div className="lg:col-span-2 bg-gray-800 p-6 rounded-2xl shadow-lg border border-gray-700 overflow-x-auto">
            <h2 className="text-xl font-semibold mb-4 text-emerald-300">Daftar Kalkulasi HPP</h2>

            {products.length === 0 ? (
              <p className="text-gray-400 text-center py-8">Belum ada produk yang ditambahkan.</p>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-700 text-gray-400 text-sm">
                    <th className="py-3 px-2">Produk</th>
                    <th className="py-3 px-2">HPP (Modal)</th>
                    <th className="py-3 px-2">Harga Jual Rekomendasi</th>
                    <th className="py-3 px-2">Stok</th>
                    <th className="py-3 px-2 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700 text-sm">
                  {products.map((p) => {
                    const hpp = p.materialCost + p.overheadCost;
                    const sellingPrice = hpp + (hpp * p.desiredMargin) / 100;

                    return (
                      <tr key={p.id} className="hover:bg-gray-750">
                        <td className="py-3 px-2 font-medium text-white">{p.name}</td>
                        <td className="py-3 px-2 text-gray-300">Rp {hpp.toLocaleString()}</td>
                        <td className="py-3 px-2 text-emerald-400 font-semibold">Rp {sellingPrice.toLocaleString()}</td>
                        <td className="py-3 px-2 text-gray-300">{p.stock}</td>
                        <td className="py-3 px-2 text-center">
                          <button
                            onClick={() => handleDelete(p.id)}
                            className="bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white px-3 py-1 rounded-md transition duration-150 text-xs cursor-pointer"
                          >
                            Hapus
                          </button>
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