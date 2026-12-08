// Controller: alur request produk -> ambil/ubah data di Model (MySQL) -> kirim response JSON
const Produk = require('../models/produkModel');

function handleError(res, err) {
  console.error(err);
  res.status(500).json({ status: 'error', message: 'Server error' });
}

// Ubah id dari URL (string) jadi angka. Return null kalau bukan angka
function parseId(raw) {
  const id = parseInt(raw, 10);
  return Number.isNaN(id) ? null : id;
}

async function fetchProdukByQuery(req) {
  const keyword = typeof req.query?.q === 'string' ? req.query.q.trim() : '';
  return keyword ? Produk.search(keyword) : Produk.getAll();
}

// GET /api/produk (mendukung query ?q=kata_kunci untuk pencarian)
exports.getAllProduk = async (req, res) => {
  try {
    const items = await fetchProdukByQuery(req);
    res.json(items);
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/produk/search?q=kata_kunci
exports.searchProduk = async (req, res) => {
  try {
    const items = await fetchProdukByQuery(req);
    res.json(items);
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/produk/:id
exports.getProdukById = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ status: 'error', message: 'ID harus berupa angka' });
    }

    const item = await Produk.getById(id);
    if (!item) {
      return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
    }
    res.json(item);
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/produk
exports.createProduk = async (req, res) => {
  try {
    const { nama, kategori, harga } = req.body;
    if (!nama || !kategori || harga === undefined) {
      return res.status(400).json({ status: 'error', message: 'nama, kategori, dan harga wajib diisi' });
    }

    const item = await Produk.create(req.body);
    res.status(201).json({ status: 'ok', message: 'Berhasil dibuat', data: item });
  } catch (err) {
    handleError(res, err);
  }
};

// PUT /api/produk/:id
exports.updateProduk = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ status: 'error', message: 'ID harus berupa angka' });
    }

    const item = await Produk.update(id, req.body);
    if (!item) {
      return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
    }
    res.json({ status: 'ok', message: 'Berhasil diupdate', data: item });
  } catch (err) {
    handleError(res, err);
  }
};

// DELETE /api/produk/:id
exports.deleteProduk = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ status: 'error', message: 'ID harus berupa angka' });
    }

    const ok = await Produk.remove(id);
    if (!ok) {
      return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
    }
    res.json({ status: 'ok', message: 'Berhasil dihapus' });
  } catch (err) {
    handleError(res, err);
  }
};
