// Service: teks katalog produk, dipakai bersama oleh chatbot Gemini dan command /stok Telegram (DRY)
const Produk = require('../models/produkModel');
const formatRupiah = require('../utils/formatRupiah');

async function buatTeksKatalog(pemisah = ' | ') {
  const produkList = await Produk.getAll();
  return produkList
    .map((p) =>
      [
        `- ${p.nama}`,
        `Kategori: ${p.kategori}`,
        `Harga: ${formatRupiah(p.harga)}`,
        `Ukuran: ${p.ukuran.join(', ')}`,
        `Stok: ${p.stok}`,
        ...(p.label ? [`Label: ${p.label}`] : []),
      ].join(pemisah)
    )
    .join('\n');
}

module.exports = { buatTeksKatalog };