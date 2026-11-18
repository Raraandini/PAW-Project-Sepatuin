// Model: operasi CRUD produk ke MySQL, mengembalikan objek JSON siap pakai
const db = require('../config/db');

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

// Konversi baris hasil query MySQL menjadi format JSON aplikasi
function formatRow(row) {
  return {
    id: row.id,
    nama: row.nama,
    kategori: row.kategori,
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
  const [existing] = await db.query(
    'SELECT id FROM kategori WHERE LOWER(namaKategori) = LOWER(?) LIMIT 1',
    [nama]
  );
  if (existing.length > 0) {
    return existing[0].id;
  }

  const [inserted] = await db.query(
    'INSERT INTO kategori (namaKategori) VALUES (?)',
    [nama]
  );
  return inserted.insertId;
}

const SELECT_PRODUK = `
  SELECT p.id, p.kategori_id, p.nama, p.harga, p.ukuran, p.stok, p.label, p.gambar,
         k.namaKategori AS kategori
  FROM produk p
  JOIN kategori k ON p.kategori_id = k.id
`;

// Ambil semua produk
async function getAll() {
  const [rows] = await db.query(`${SELECT_PRODUK} ORDER BY p.id ASC`);
  return rows.map(formatRow);
}

// Ambil satu produk berdasarkan id. Return null kalau tidak ketemu
async function getById(id) {
  const [rows] = await db.query(`${SELECT_PRODUK} WHERE p.id = ? LIMIT 1`, [
    Number(id),
  ]);
  return rows.length > 0 ? formatRow(rows[0]) : null;
}

// Ambil daftar kategori unik
async function getKategori() {
  const [rows] = await db.query(
    'SELECT namaKategori FROM kategori ORDER BY id ASC'
  );
  return rows.map((r) => r.namaKategori);
}

// Tambah produk baru
async function create(data) {
  const kategoriId = await resolveKategoriId(data.kategori, data.kategori_id);
  const [result] = await db.query(
    `INSERT INTO produk (kategori_id, nama, harga, ukuran, stok, label, gambar)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      kategoriId,
      data.nama,
      Number(data.harga) || 0,
      serializeUkuran(data.ukuran),
      Number(data.stok) || 0,
      data.label ? String(data.label).trim() : null,
      data.gambar ? String(data.gambar).trim() : '',
    ]
  );
  return getById(result.insertId);
}

// Update produk berdasarkan id. Return null kalau tidak ketemu
async function update(id, data) {
  const [existingRows] = await db.query(
    'SELECT * FROM produk WHERE id = ? LIMIT 1',
    [Number(id)]
  );
  if (existingRows.length === 0) return null;

  const current = existingRows[0];
  const kategoriId =
    data.kategori !== undefined || data.kategori_id !== undefined
      ? await resolveKategoriId(data.kategori, data.kategori_id || current.kategori_id)
      : current.kategori_id;

  const nama = data.nama !== undefined ? data.nama : current.nama;
  const harga = data.harga !== undefined ? Number(data.harga) : Number(current.harga);
  const ukuran =
    data.ukuran !== undefined ? serializeUkuran(data.ukuran) : current.ukuran;
  const stok = data.stok !== undefined ? Number(data.stok) : Number(current.stok);
  const label =
    data.label !== undefined
      ? (data.label ? String(data.label).trim() : null)
      : current.label;
  const gambar =
    data.gambar !== undefined
      ? (data.gambar ? String(data.gambar).trim() : '')
      : current.gambar;

  await db.query(
    `UPDATE produk
     SET kategori_id = ?, nama = ?, harga = ?, ukuran = ?, stok = ?, label = ?, gambar = ?
     WHERE id = ?`,
    [kategoriId, nama, harga, ukuran, stok, label, gambar, Number(id)]
  );

  return getById(id);
}

// Hapus produk berdasarkan id. Return false kalau tidak ketemu
async function remove(id) {
  const [result] = await db.query('DELETE FROM produk WHERE id = ?', [
    Number(id),
  ]);
  return result.affectedRows > 0;
}

module.exports = { getAll, getById, getKategori, create, update, remove };
