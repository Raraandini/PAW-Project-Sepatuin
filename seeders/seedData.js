// Seeder data awal kategori dan produk (aman dijalankan berulang kali)
const { Kategori, Produk } = require('../models');

async function insertData() {
  const totalKategori = await Kategori.count();
  if (totalKategori === 0) {
    await Kategori.bulkCreate([
      { id: 1, namaKategori: 'Lari' },
      { id: 2, namaKategori: 'Kasual' },
      { id: 3, namaKategori: 'Formal' },
    ]);
  }

  const totalProduk = await Produk.count();
  if (totalProduk === 0) {
    await Produk.bulkCreate([
      {
        id: 1,
        kategori_id: 1,
        nama: 'Urban Runner X1',
        harga: 550000.0,
        ukuran: '39,40,41,42,43',
        stok: 12,
        label: 'Terlaris',
        gambar: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=400',
      },
      {
        id: 2,
        kategori_id: 2,
        nama: 'Classic White Sneaker',
        harga: 420000.0,
        ukuran: '38,39,40,41,42',
        stok: 8,
        label: 'Baru',
        gambar: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&q=80&w=400',
      },
      {
        id: 3,
        kategori_id: 3,
        nama: 'Vintage Leather Boots',
        harga: 890000.0,
        ukuran: '40,41,42,43,44',
        stok: 5,
        label: null,
        gambar: 'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&q=80&w=400',
      },
      {
        id: 4,
        kategori_id: 1,
        nama: 'Aero Sprint Black',
        harga: 600000.0,
        ukuran: '39,40,41,42,43',
        stok: 10,
        label: 'Diskon 20%',
        gambar: 'https://images.unsplash.com/photo-1605348532760-6753d2c43329?auto=format&fit=crop&q=80&w=400',
      },
      {
        id: 5,
        kategori_id: 1,
        nama: 'Cloud Cushion Pro',
        harga: 750000.0,
        ukuran: '39,40,41,42,43,44',
        stok: 7,
        label: 'Bantalan empuk',
        gambar: '',
      },
      {
        id: 6,
        kategori_id: 1,
        nama: 'Starter Run Lite',
        harga: 380000.0,
        ukuran: '38,39,40,41,42',
        stok: 15,
        label: 'Cocok pemula',
        gambar: '',
      },
    ]);
  }
}

module.exports = { insertData };
