const BASE_URL = 'http://localhost:3000/api'; // Ganti dengan URL backend nanti

export const getProducts = async () => {
    const res = await fetch(`${BASE_URL}/products`);
    if (!res.ok) throw new Error('Gagal mengambil data produk');
    return res.json();
};

export const createProduct = async (productData) => {
    const res = await fetch(`${BASE_URL}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData),
    });
    if (!res.ok) throw new Error('Gagal menambah produk');
    return res.json();
};

export const updateProduct = async (id, productData) => {
    const res = await fetch(`${BASE_URL}/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData),
    });
    if (!res.ok) throw new Error('Gagal mengubah produk');
    return res.json();
};

export const deleteProduct = async (id) => {
    const res = await fetch(`${BASE_URL}/products/${id}`, {
        method: 'DELETE',
    });
    if (!res.ok) throw new Error('Gagal menghapus produk');
    return res.json();
};