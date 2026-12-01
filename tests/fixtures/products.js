// tests/fixtures/products.js
module.exports = {
  sampleProducts: [
    {
      id: 1,
      nama: 'Urban Runner X1',
      kategori: 'Lari',
      harga: 550000,
      ukuran: [39, 40, 41, 42, 43],
      stok: 12,
      label: 'Terlaris',
      gambar: '',
    },
    {
      id: 2,
      nama: 'Classic White Sneaker',
      kategori: 'Kasual',
      harga: 420000,
      ukuran: [38, 39, 40, 41, 42],
      stok: 8,
      label: 'Baru',
      gambar: '',
    },
  ],
  newProductPayload: {
    nama: 'Speed Pro 2026',
    kategori: 'Lari',
    harga: 650000,
    ukuran: [40, 41, 42],
    stok: 10,
    label: 'Baru',
    gambar: '',
  },
};
