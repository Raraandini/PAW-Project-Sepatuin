// Command /stok: menampilkan stok produk terbaru (khusus admin)
const { buatTeksKatalog } = require('../../services/produkService');

module.exports = {
  nama: '/stok',
  khususAdmin: true,
  jalankan: async () => {
    const teks = await buatTeksKatalog('\n   ');
    return teks ? `STOK PRODUK SEPATUIN\n\n${teks}` : 'Belum ada produk tersedia.';
  },
};
