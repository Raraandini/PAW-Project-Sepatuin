// Model: operasi CRUD produk ke MySQL menggunakan Sequelize, mengembalikan objek JSON siap pakai
const { Op } = require('sequelize');
const { Produk, Kategori, sequelize } = require('./db_model');

// Ubah ukuran menjadi array angka. Terima array atau string "39,40,41"
function parseUkuran(ukuran) {
  if (Array.isArray(ukuran)) {
    return ukuran.map(Number).filter((n) => !Number.isNaN(n));
  }
  if (typeof ukuran === 'string' && ukuran.trim() !== '') {
    return ukuran
      .split(',')
      .map((u) => Number(u.trim()))
      .filter((n) => !Number.isNaN(n));
  }
  return [];
}

// Ubah ukuran menjadi string terpisah koma untuk disimpan di kolom VARCHAR
function serializeUkuran(ukuran) {
  return parseUkuran(ukuran).join(',');
}

// Konversi hasil model Sequelize menjadi format JSON aplikasi
function formatRow(row) {
  return {
    id: row.id,
    nama: row.nama,
    kategori: row.Kategori ? row.Kategori.namaKategori : null,
    harga: Number(row.harga),
    ukuran: parseUkuran(row.ukuran),
    stok: Number(row.stok),
    label: row.label || null,
    gambar: row.gambar || '',
  };
}

// Cari kategori_id berdasarkan nama kategori; buat kategori baru jika belum ada
async function resolveKategoriId(namaKategori, fallbackId = null) {
  if (!namaKategori && fallbackId) return fallbackId;

  const nama = String(namaKategori).trim();

  // Cari kategori tanpa mempedulikan huruf besar/kecil (case-insensitive)
  const existing = await Kategori.findOne({
    where: sequelize.where(
      sequelize.fn('LOWER', sequelize.col('namaKategori')),
      nama.toLowerCase()
    ),
  });

  if (existing) {
    return existing.id;
  }

  // Jika belum ada, buat kategori baru
  const created = await Kategori.create({ namaKategori: nama });
  return created.id;
}

// READ: Ambil semua produk beserta nama kategorinya, urut dari ID terkecil
async function getAll() {
  const rows = await Produk.findAll({
    include: [{ model: Kategori, attributes: ['namaKategori'] }],
    order: [['id', 'ASC']],
  });
  return rows.map(formatRow);
}

// SEARCH: Cari produk di MySQL berdasarkan nama, kategori, ukuran, atau label
async function search(keyword) {
  const term = String(keyword || '').trim();
  if (!term) {
    return getAll();
  }

  const pattern = `%${term}%`;
  const rows = await Produk.findAll({
    include: [{ model: Kategori, attributes: ['namaKategori'] }],
    where: {
      [Op.or]: [
        { nama: { [Op.like]: pattern } },
        { label: { [Op.like]: pattern } },
        { ukuran: { [Op.like]: pattern } },
        { '$Kategori.namaKategori$': { [Op.like]: pattern } },
      ],
    },
    order: [['id', 'ASC']],
  });
  return rows.map(formatRow);
}

// READ: Ambil satu produk berdasarkan ID. Return null kalau tidak ketemu
async function getById(id) {
  const row = await Produk.findByPk(Number(id), {
    include: [{ model: Kategori, attributes: ['namaKategori'] }],
  });
  return row ? formatRow(row) : null;
}

// READ: Ambil daftar semua nama kategori unik
async function getKategori() {
  const rows = await Kategori.findAll({
    attributes: ['namaKategori'],
    order: [['id', 'ASC']],
  });
  return rows.map((r) => r.namaKategori);
}

// CREATE: Tambah produk baru ke database
async function create(data) {
  const kategoriId = await resolveKategoriId(data.kategori, data.kategori_id);

  const created = await Produk.create({
    kategori_id: kategoriId,
    nama: data.nama,
    harga: Number(data.harga) || 0,
    ukuran: serializeUkuran(data.ukuran),
    stok: Number(data.stok) || 0,
    label: data.label ? String(data.label).trim() : null,
    gambar: data.gambar ? String(data.gambar).trim() : '',
  });

  return getById(created.id);
}

// UPDATE: Ubah data produk berdasarkan ID. Return null kalau tidak ketemu
async function update(id, data) {
  const current = await Produk.findByPk(Number(id));
  if (!current) return null;

  const kategoriId =
    data.kategori !== undefined || data.kategori_id !== undefined
      ? await resolveKategoriId(data.kategori, data.kategori_id || current.kategori_id)
      : current.kategori_id;

  await current.update({
    kategori_id: kategoriId,
    nama: data.nama !== undefined ? data.nama : current.nama,
    harga: data.harga !== undefined ? Number(data.harga) : Number(current.harga),
    ukuran: data.ukuran !== undefined ? serializeUkuran(data.ukuran) : current.ukuran,
    stok: data.stok !== undefined ? Number(data.stok) : Number(current.stok),
    label:
      data.label !== undefined
        ? (data.label ? String(data.label).trim() : null)
        : current.label,
    gambar:
      data.gambar !== undefined
        ? (data.gambar ? String(data.gambar).trim() : '')
        : current.gambar,
  });

  return getById(id);
}

// DELETE: Hapus produk berdasarkan ID. Return false kalau tidak ketemu
async function remove(id) {
  const deletedCount = await Produk.destroy({
    where: { id: Number(id) },
  });
  return deletedCount > 0;
}

module.exports = { getAll, search, getById, getKategori, create, update, remove };
