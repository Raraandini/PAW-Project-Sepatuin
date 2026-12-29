// Command /pesanan: menampilkan 5 pesanan terbaru (khusus admin)
const Pesanan = require('../../models/pesananModel');
const formatRupiah = require('../../utils/formatRupiah');

module.exports = {
  nama: '/pesanan',
  khususAdmin: true,
  jalankan: async () => {
    const daftar = await Pesanan.getTerbaru(5);
    if (daftar.length === 0) return 'Belum ada pesanan.';
    const baris = daftar.map(
      (p) => `${p.kode} | ${p.namaPembeli}\n   ${p.produk} uk. ${p.ukuran} x${p.jumlah} | ${formatRupiah(p.total)}`
    );
    return `5 PESANAN TERBARU\n\n${baris.join('\n')}`;
  },
};
