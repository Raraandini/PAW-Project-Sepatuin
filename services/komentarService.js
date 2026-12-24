// Service: aturan bisnis komentar produk (validasi isi, nama pengomentar, hak hapus)
const Komentar = require('../models/komentarModel');
const AppError = require('../utils/appError');

const MAKS_ISI = 500;

// Nama pengomentar diambil dari akun yang sedang login, bukan dari input form
function namaPengomentar(user) {
  return (user?.nama && String(user.nama).trim()) || 'Anonim';
}

async function pastikanProdukAda(produkId) {
  if (!(await Komentar.produkAda(produkId))) {
    throw new AppError(404, 'Produk tidak ditemukan');
  }
}

// Daftar komentar milik satu produk
async function daftarKomentar(produkId) {
  await pastikanProdukAda(produkId);
  return Komentar.getByProduk(produkId);
}

// Tambah komentar baru setelah lolos validasi
async function tambahKomentar(produkId, body, user) {
  const { isi, rating } = body || {};

  if (!isi || !String(isi).trim()) {
    throw new AppError(400, 'Isi komentar wajib diisi');
  }
  if (/[<>]/.test(String(isi))) {
    throw new AppError(400, 'Komentar tidak boleh mengandung karakter < atau >');
  }
  if (String(isi).trim().length > MAKS_ISI) {
    throw new AppError(400, `Komentar maksimal ${MAKS_ISI} karakter`);
  }
  await pastikanProdukAda(produkId);

  return Komentar.create(produkId, {
    userId: user?.id,
    nama: namaPengomentar(user),
    isi,
    rating,
  });
}

// Hapus komentar: admin boleh semua, pengguna biasa hanya komentar miliknya
async function hapusKomentar(id, user) {
  const komentar = await Komentar.getById(id);
  if (!komentar) {
    throw new AppError(404, 'Komentar tidak ditemukan');
  }

  const isAdmin = user?.role === 'admin';
  const isPemilik = komentar.user_id !== null && komentar.user_id === Number(user?.id);
  if (!isAdmin && !isPemilik) {
    throw new AppError(403, 'Kamu hanya boleh menghapus komentar milikmu sendiri');
  }

  const ok = await Komentar.remove(id);
  if (!ok) {
    throw new AppError(404, 'Komentar tidak ditemukan');
  }
  return komentar;
}

module.exports = { daftarKomentar, tambahKomentar, hapusKomentar, MAKS_ISI };
