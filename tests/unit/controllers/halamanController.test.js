// tests/unit/controllers/halamanController.test.js
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';
import { sampleProducts } from '../../fixtures/products';

const require = createRequire(import.meta.url);
const halamanController = require('../../../controllers/halamanController');
const Produk = require('../../../models/produkModel');
const formatRupiah = require('../../../utils/formatRupiah');

describe('Unit Test: halamanController', () => {
  it('beranda merender view homepage dengan daftar produk dan formatRupiah', async () => {
    vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);
    const res = { render: vi.fn() };
    const next = vi.fn();

    await halamanController.beranda({}, res, next);

    expect(Produk.getAll).toHaveBeenCalledTimes(1);
    expect(res.render).toHaveBeenCalledWith('homepage', {
      title: 'Sepatuin - Toko Sepatu dengan AI Chatbot',
      produk: sampleProducts,
      formatRupiah,
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('beranda meneruskan error ke next jika Produk.getAll gagal', async () => {
    const dbErr = new Error('Koneksi gagal');
    vi.spyOn(Produk, 'getAll').mockRejectedValue(dbErr);
    const res = { render: vi.fn() };
    const next = vi.fn();

    await halamanController.beranda({}, res, next);

    expect(res.render).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith(dbErr);
  });

  it('infoJurnal merender view info-jurnal dengan daftar anggota', () => {
    const res = { render: vi.fn() };

    halamanController.infoJurnal({}, res);

    expect(res.render).toHaveBeenCalledWith(
      'info-jurnal',
      expect.objectContaining({
        title: 'Info Jurnal - Sepatuin',
        anggota: expect.arrayContaining([
          expect.objectContaining({ nama: expect.any(String), nim: expect.any(String) }),
        ]),
      })
    );
  });
});
