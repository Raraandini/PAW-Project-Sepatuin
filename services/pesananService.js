// Service: aturan bisnis pesanan (validasi input lalu simpan transaksi lewat Model)
const Pesanan = require('../models/pesananModel');
const AppError = require('../utils/appError');

const MAKS_JUMLAH = 10;

// Ubah input menjadi bilangan bulat. Return null kalau bukan bilangan bulat
function bilanganBulat(nilai) {
  if (typeof nilai === 'boolean' || nilai === null || nilai === '') return null;
  const angka = Number(nilai);
  return Number.isInteger(angka) ? angka : null;
}

// Buat pesanan untuk user yang sedang login
async function buatPesanan(body, user) {
  const produkId = bilanganBulat(body?.produk_id);
  const ukuran = bilanganBulat(body?.ukuran);
  const jumlah = bilanganBulat(body?.jumlah);

  if (produkId === null || ukuran === null || jumlah === null) {
    throw new AppError(400, 'Produk, ukuran, dan jumlah wajib diisi dengan angka');
  }
  if (jumlah < 1 || jumlah > MAKS_JUMLAH) {
    throw new AppError(400, `Jumlah pesanan minimal 1 dan maksimal ${MAKS_JUMLAH}`);
  }

  return Pesanan.create({
    userId: user.id,
    namaPembeli: user.nama,
    produkId,
    ukuran,
    jumlah,
  });
}

module.exports = { buatPesanan, MAKS_JUMLAH };
