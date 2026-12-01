// tests/unit/controllers/produkController.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import produkController from '../../../controllers/produkController';
import Produk from '../../../models/produkModel';
import { sampleProducts, newProductPayload } from '../../fixtures/products';

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit Test: produkController', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('getAllProduk mengembalikan daftar produk', async () => {
    vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);
    const req = {};
    const res = createMockRes();

    await produkController.getAllProduk(req, res);

    expect(Produk.getAll).toHaveBeenCalledTimes(1);
    expect(res.json).toHaveBeenCalledWith(sampleProducts);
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

  it('createProduk mengembalikan 400 jika field wajib kosong', async () => {
    const req = { body: { nama: 'Sepatu Tanpa Harga' } };
    const res = createMockRes();

    await produkController.createProduk(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('createProduk mengembalikan 201 jika berhasil', async () => {
    const created = { id: 3, ...newProductPayload };
    vi.spyOn(Produk, 'create').mockResolvedValue(created);
    const req = { body: newProductPayload };
    const res = createMockRes();

    await produkController.createProduk(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      status: 'ok',
      message: 'Berhasil dibuat',
      data: created,
    });
  });
});
