//  operasi komentar produk ke MySQL menggunakan Sequelize, mengembalikan objek JSON siap pakai
const { Komentar, Produk } = require('./db_model');

// Konversi hasil model Sequelize menjadi format JSON aplikasi
function formatRow(row) {
  return {
    id: row.id,
    produk_id: row.produk_id,
    user_id: row.user_id ?? null,
    nama: row.nama,
    rating: row.rating,
    isi: row.isi,
    createdAt: row.createdAt,
  };
}

// Cek apakah produk ada (dipakai controller sebelum membaca/menambah komentar)
async function produkAda(produkId) {
  const row = await Produk.findByPk(Number(produkId), { attributes: ['id'] });
  return Boolean(row);
}

// Ambil semua komentar milik satu produk, yang terbaru di atas
async function getByProduk(produkId) {
  const rows = await Komentar.findAll({
    where: { produk_id: Number(produkId) },
    order: [['id', 'DESC']],
  });
  return rows.map(formatRow);
}

// Tambah komentar baru pada produk
async function create(produkId, { userId, nama, isi, rating }) {
  const created = await Komentar.create({
    produk_id: Number(produkId),
    user_id: Number(userId) || null,
    nama: nama && String(nama).trim() ? String(nama).trim().slice(0, 50) : 'Anonim',
    rating: Number(rating) || 5,
    isi: String(isi).trim(),
  });
  return formatRow(created);
}

// Ambil satu komentar berdasarkan ID (untuk cek pemilik sebelum dihapus)
async function getById(id) {
  const row = await Komentar.findByPk(Number(id));
  return row ? formatRow(row) : null;
}

// Hapus komentar berdasarkan ID. Return false kalau tidak ketemu
async function remove(id) {
  const deletedCount = await Komentar.destroy({ where: { id: Number(id) } });
  return deletedCount > 0;
}

module.exports = { produkAda, getByProduk, getById, create, remove };