// Controller request komentar ambil/ubah data di Model (MySQL) -> kirim response JSON
const Komentar = require('../models/komentarModel');
const telegramService = require('../services/telegram.service');

const MAKS_ISI = 500;

function handleError(res, err) {
  console.error(err);
  res.status(500).json({ status: 'error', message: 'Server error' });
}

// Ubah id dari URL (string) jadi angka. Return null kalau bukan angka
function parseId(raw) {
  const id = parseInt(raw, 10);
  return Number.isNaN(id) ? null : id;
}

// GET /api/produk/:id/komentar
exports.getKomentarByProduk = async (req, res) => {
  try {
    const produkId = parseId(req.params.id);
    if (produkId === null) {
      return res.status(400).json({ status: 'error', message: 'ID harus berupa angka' });
    }
    if (!(await Komentar.produkAda(produkId))) {
      return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
    }

    const items = await Komentar.getByProduk(produkId);
    res.json(items);
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/produk/:id/komentar
exports.createKomentar = async (req, res) => {
  try {
    const produkId = parseId(req.params.id);
    if (produkId === null) {
      return res.status(400).json({ status: 'error', message: 'ID harus berupa angka' });
    }

    const { isi, rating } = req.body || {};
    // Nama pengomentar diambil dari akun yang sedang login, bukan dari input form
    const nama = (req.user?.nama && String(req.user.nama).trim()) || 'Anonim';

    if (!isi || !String(isi).trim()) {
      return res.status(400).json({ status: 'error', message: 'Isi komentar wajib diisi' });
    }
    if (/[<>]/.test(String(isi))) {
      return res.status(400).json({ status: 'error', message: 'Komentar tidak boleh mengandung karakter < atau >' });
    }
    if (String(isi).trim().length > MAKS_ISI) {
      return res.status(400).json({ status: 'error', message: `Komentar maksimal ${MAKS_ISI} karakter` });
    }
    if (!(await Komentar.produkAda(produkId))) {
      return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
    }

    const item = await Komentar.create(produkId, { userId: req.user?.id, nama, isi, rating });
    res.status(201).json({ status: 'ok', message: 'Komentar berhasil ditambahkan', data: item });
    
    // Dikirim setelah komentar tersimpan, tanpa membuat pengguna menunggu Telegram
    telegramService.notifikasiKomentarBaru(item);
  } catch (err) {
    handleError(res, err);
  }
};

// DELETE /api/komentar/:id
exports.deleteKomentar = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ status: 'error', message: 'ID harus berupa angka' });
    }

    const komentar = await Komentar.getById(id);
    if (!komentar) {
      return res.status(404).json({ status: 'error', message: 'Komentar tidak ditemukan' });
    }

    // Admin boleh menghapus semua komentar, pengguna biasa hanya komentar miliknya
    const isAdmin = req.user?.role === 'admin';
    const isPemilik = komentar.user_id !== null && komentar.user_id === Number(req.user?.id);
    if (!isAdmin && !isPemilik) {
      return res.status(403).json({ status: 'error', message: 'Kamu hanya boleh menghapus komentar milikmu sendiri' });
    }

    const ok = await Komentar.remove(id);
    if (!ok) {
      return res.status(404).json({ status: 'error', message: 'Komentar tidak ditemukan' });
    }
    res.json({ status: 'ok', message: 'Komentar berhasil dihapus' });
  } catch (err) {
    handleError(res, err);
  }
};