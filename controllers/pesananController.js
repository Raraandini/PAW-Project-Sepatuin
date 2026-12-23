// Controller: request pesanan -> simpan lewat Model -> kirim response JSON -> notifikasi admin
const Pesanan = require('../models/pesananModel');
const telegramService = require('../services/telegram.service');

const MAKS_JUMLAH = 10;

// Ubah input menjadi bilangan bulat. Return null kalau bukan bilangan bulat
function bilanganBulat(nilai) {
  if (typeof nilai === 'boolean' || nilai === null || nilai === '') return null;
  const angka = Number(nilai);
  return Number.isInteger(angka) ? angka : null;
}

// POST /api/pesanan
exports.createPesanan = async (req, res) => {
  const produkId = bilanganBulat(req.body?.produk_id);
  const ukuran = bilanganBulat(req.body?.ukuran);
  const jumlah = bilanganBulat(req.body?.jumlah);

  if (produkId === null || ukuran === null || jumlah === null) {
    return res.status(400).json({ status: 'error', message: 'Produk, ukuran, dan jumlah wajib diisi dengan angka' });
  }
  if (jumlah < 1 || jumlah > MAKS_JUMLAH) {
    return res.status(400).json({ status: 'error', message: `Jumlah pesanan minimal 1 dan maksimal ${MAKS_JUMLAH}` });
  }

  try {
    const pesanan = await Pesanan.create({
      userId: req.user.id,
      namaPembeli: req.user.nama,
      produkId,
      ukuran,
      jumlah,
    });
    res.status(201).json({ status: 'ok', message: `Pesanan ${pesanan.kode} berhasil dibuat`, data: pesanan });

    // Dikirim setelah pesanan tersimpan, tanpa membuat pembeli menunggu Telegram
    telegramService.notifikasiPesananBaru(pesanan);
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ status: 'error', message: err.message });
    }
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Server error' });
  }
};