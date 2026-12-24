// Controller: request produk -> panggil Model (MySQL) -> kirim response JSON
const Produk = require('../models/produkModel');
const { validasiProdukBaru } = require('../services/produkService');
const AppError = require('../utils/appError');
const { parseId, sendError, handleError } = require('../utils/httpHelper');

async function fetchProdukByQuery(req) {
  const keyword = typeof req.query?.q === 'string' ? req.query.q.trim() : '';
  return keyword ? Produk.search(keyword) : Produk.getAll();
}

// GET /api/produk (mendukung query ?q=kata_kunci untuk pencarian)
exports.getAllProduk = async (req, res) => {
  try {
    res.json(await fetchProdukByQuery(req));
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/produk/search?q=kata_kunci
exports.searchProduk = async (req, res) => {
  try {
    res.json(await fetchProdukByQuery(req));
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/produk/:id
exports.getProdukById = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return sendError(res, 400, 'ID harus berupa angka');
    }

    const item = await Produk.getById(id);
    if (!item) {
      return sendError(res, 404, 'Produk tidak ditemukan');
    }
    res.json(item);
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/produk
exports.createProduk = async (req, res) => {
  try {
    validasiProdukBaru(req.body);
    const item = await Produk.create(req.body);
    res.status(201).json({ status: 'ok', message: 'Berhasil dibuat', data: item });
  } catch (err) {
    if (err instanceof AppError) return sendError(res, err.statusCode, err.message);
    handleError(res, err);
  }
};

// PUT /api/produk/:id
exports.updateProduk = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return sendError(res, 400, 'ID harus berupa angka');
    }

    const item = await Produk.update(id, req.body);
    if (!item) {
      return sendError(res, 404, 'Produk tidak ditemukan');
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
      return sendError(res, 400, 'ID harus berupa angka');
    }

    const ok = await Produk.remove(id);
    if (!ok) {
      return sendError(res, 404, 'Produk tidak ditemukan');
    }
    res.json({ status: 'ok', message: 'Berhasil dihapus' });
  } catch (err) {
    handleError(res, err);
  }
};
