// tests/unit/controllers/produkController.test.js
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';
import { sampleProducts, newProductPayload } from '../../fixtures/products';

const require = createRequire(import.meta.url);
const produkController = require('../../../controllers/produkController');
const Produk = require('../../../models/produkModel');

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit Test: produkController', () => {
  it('getAllProduk mengembalikan daftar produk', async () => {
    vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);
    const req = {};
    const res = createMockRes();

    await produkController.getAllProduk(req, res);

    expect(Produk.getAll).toHaveBeenCalledTimes(1);
    expect(res.json).toHaveBeenCalledWith(sampleProducts);
  });

  it('getAllProduk mengembalikan 500 jika database gagal', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Produk, 'getAll').mockRejectedValue(new Error('DB down'));
    const res = createMockRes();

    await produkController.getAllProduk({}, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'Server error' });
  });

  it('getAllProduk memanggil Produk.search saat query q diisi', async () => {
    vi.spyOn(Produk, 'search').mockResolvedValue([sampleProducts[0]]);
    const req = { query: { q: 'Urban' } };
    const res = createMockRes();

    await produkController.getAllProduk(req, res);

    expect(Produk.search).toHaveBeenCalledWith('Urban');
    expect(res.json).toHaveBeenCalledWith([sampleProducts[0]]);
  });

  it('getProdukById mengembalikan 200 dan detail produk jika ditemukan', async () => {
    vi.spyOn(Produk, 'getById').mockResolvedValue(sampleProducts[0]);
    const req = { params: { id: '1' } };
    const res = createMockRes();

    await produkController.getProdukById(req, res);

    expect(Produk.getById).toHaveBeenCalledWith(1);
    expect(res.json).toHaveBeenCalledWith(sampleProducts[0]);
  });

  it('getProdukById mengembalikan 400 jika ID bukan angka', async () => {
    const req = { params: { id: 'abc' } };
    const res = createMockRes();

    await produkController.getProdukById(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'ID harus berupa angka',
    });
  });

  it('getProdukById mengembalikan 404 jika produk tidak ditemukan', async () => {
    vi.spyOn(Produk, 'getById').mockResolvedValue(null);
    const req = { params: { id: '999' } };
    const res = createMockRes();

    await produkController.getProdukById(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Produk tidak ditemukan',
    });
  });

  it('getProdukById mengembalikan 500 jika database gagal', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Produk, 'getById').mockRejectedValue(new Error('Query error'));
    const res = createMockRes();

    await produkController.getProdukById({ params: { id: '1' } }, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'Server error' });
  });

  it('createProduk mengembalikan 400 jika field wajib kosong', async () => {
    const req = { body: { nama: 'Sepatu Tanpa Harga' } };
    const res = createMockRes();

    await produkController.createProduk(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'nama, kategori, dan harga wajib diisi',
    });
  });

  it('createProduk mengembalikan 201 jika berhasil (termasuk harga 0)', async () => {
    const payload = { ...newProductPayload, harga: 0 };
    const created = { id: 3, ...payload };
    vi.spyOn(Produk, 'create').mockResolvedValue(created);
    const req = { body: payload };
    const res = createMockRes();

    await produkController.createProduk(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      status: 'ok',
      message: 'Berhasil dibuat',
      data: created,
    });
  });

  it('createProduk mengembalikan 500 jika database gagal', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Produk, 'create').mockRejectedValue(new Error('Insert error'));
    const res = createMockRes();

    await produkController.createProduk({ body: newProductPayload }, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'Server error' });
  });

  it('updateProduk mengembalikan 400 jika ID bukan angka', async () => {
    const res = createMockRes();

    await produkController.updateProduk({ params: { id: 'xyz' }, body: {} }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'ID harus berupa angka',
    });
  });

  it('updateProduk mengembalikan 404 jika produk tidak ditemukan', async () => {
    vi.spyOn(Produk, 'update').mockResolvedValue(null);
    const res = createMockRes();

    await produkController.updateProduk({ params: { id: '99' }, body: { nama: 'Baru' } }, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Produk tidak ditemukan',
    });
  });

  it('updateProduk mengembalikan 200 jika berhasil diperbarui', async () => {
    const updated = { ...sampleProducts[0], harga: 590000 };
    vi.spyOn(Produk, 'update').mockResolvedValue(updated);
    const res = createMockRes();

    await produkController.updateProduk({ params: { id: '1' }, body: { harga: 590000 } }, res);

    expect(Produk.update).toHaveBeenCalledWith(1, { harga: 590000 });
    expect(res.json).toHaveBeenCalledWith({
      status: 'ok',
      message: 'Berhasil diupdate',
      data: updated,
    });
  });

  it('updateProduk mengembalikan 500 jika database gagal', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Produk, 'update').mockRejectedValue(new Error('Update failed'));
    const res = createMockRes();

    await produkController.updateProduk({ params: { id: '1' }, body: { nama: 'Test' } }, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'Server error' });
  });

  it('deleteProduk mengembalikan 400 jika ID bukan angka', async () => {
    const res = createMockRes();

    await produkController.deleteProduk({ params: { id: 'invalid' } }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'ID harus berupa angka',
    });
  });

  it('deleteProduk mengembalikan 404 jika produk tidak ditemukan', async () => {
    vi.spyOn(Produk, 'remove').mockResolvedValue(false);
    const res = createMockRes();

    await produkController.deleteProduk({ params: { id: '999' } }, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Produk tidak ditemukan',
    });
  });

  it('deleteProduk mengembalikan 200 jika berhasil dihapus', async () => {
    vi.spyOn(Produk, 'remove').mockResolvedValue(true);
    const res = createMockRes();

    await produkController.deleteProduk({ params: { id: '1' } }, res);

    expect(Produk.remove).toHaveBeenCalledWith(1);
    expect(res.json).toHaveBeenCalledWith({
      status: 'ok',
      message: 'Berhasil dihapus',
    });
  });

  it('deleteProduk mengembalikan 500 jika database gagal', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Produk, 'remove').mockRejectedValue(new Error('Delete error'));
    const res = createMockRes();

    await produkController.deleteProduk({ params: { id: '1' } }, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'Server error' });
  });
});
