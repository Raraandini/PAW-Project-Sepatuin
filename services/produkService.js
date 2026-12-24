// Service: aturan bisnis produk (validasi input) + teks katalog produk
// Teks katalog dipakai bersama oleh chatbot Gemini dan command /stok Telegram (DRY)
const Produk = require('../models/produkModel');
const formatRupiah = require('../utils/formatRupiah');
const AppError = require('../utils/appError');

const MAKS_HARGA = 100000000;
const MAKS_STOK = 100000;

// Validasi field wajib saat menambah produk baru. Lempar AppError(400) bila tidak valid
function validasiProdukBaru(body) {
  const { nama, kategori, harga, stok } = body || {};

  if (!nama || !kategori || harga === undefined || harga === null || harga === '') {
    throw new AppError(400, 'nama, kategori, dan harga wajib diisi');
  }

  const hargaNum = Number(harga);
  if (typeof harga === 'boolean' || !Number.isFinite(hargaNum) || hargaNum < 0 || hargaNum > MAKS_HARGA) {
    throw new AppError(400, 'harga harus berupa angka valid antara 0 sampai 100.000.000');
  }

  if (stok !== undefined && stok !== null && stok !== '') {
    const stokNum = Number(stok);
    if (typeof stok === 'boolean' || !Number.isInteger(stokNum) || stokNum < 0 || stokNum > MAKS_STOK) {
      throw new AppError(400, 'stok harus berupa bilangan bulat antara 0 sampai 100.000');
    }
  }
}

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

module.exports = { validasiProdukBaru, buatTeksKatalog };
