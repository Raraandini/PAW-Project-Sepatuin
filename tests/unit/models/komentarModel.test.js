// tests/unit/models/komentarModel.test.js
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const dbModel = require('../../../models/db_model');
const komentarModel = require('../../../models/komentarModel');

describe('Unit Test: komentarModel', () => {
  it('produkAda mengembalikan true jika produk ditemukan dan false jika tidak', async () => {
    vi.spyOn(dbModel.Produk, 'findByPk')
      .mockResolvedValueOnce({ id: 1 })
      .mockResolvedValueOnce(null);

    expect(await komentarModel.produkAda('1')).toBe(true);
    expect(await komentarModel.produkAda('999')).toBe(false);
  });

  it('getByProduk memformat daftar komentar berurutan dari terbaru', async () => {
    vi.spyOn(dbModel.Komentar, 'findAll').mockResolvedValue([
      {
        id: 2,
        produk_id: 1,
        nama: 'Budi',
        rating: 5,
        isi: 'Mantap',
        createdAt: '2026-12-01T10:00:00.000Z',
      },
    ]);

    const result = await komentarModel.getByProduk('1');

    expect(dbModel.Komentar.findAll).toHaveBeenCalledWith({
      where: { produk_id: 1 },
      order: [['id', 'DESC']],
    });
    expect(result).toEqual([
      {
        id: 2,
        produk_id: 1,
        user_id: null,
        nama: 'Budi',
        rating: 5,
        isi: 'Mantap',
        createdAt: '2026-12-01T10:00:00.000Z',
      },
    ]);
  });

  it('create memakai nama Anonim dan rating default 5 jika kosong', async () => {
    const createSpy = vi.spyOn(dbModel.Komentar, 'create').mockResolvedValue({
      id: 3,
      produk_id: 1,
      nama: 'Anonim',
      rating: 5,
      isi: 'Bagus banget',
      createdAt: '2026-12-01T11:00:00.000Z',
    });

    const result = await komentarModel.create('1', {
      nama: '   ',
      isi: '  Bagus banget  ',
      rating: undefined,
    });

    expect(createSpy).toHaveBeenCalledWith({
      produk_id: 1,
      user_id: null,
      nama: 'Anonim',
      rating: 5,
      isi: 'Bagus banget',
    });
    expect(result.nama).toBe('Anonim');
  });

  it('create memotong nama maksimal 50 karakter', async () => {
    const longName = 'A'.repeat(70);
    const createSpy = vi.spyOn(dbModel.Komentar, 'create').mockResolvedValue({
      id: 4,
      produk_id: 1,
      nama: 'A'.repeat(50),
      rating: 4,
      isi: 'Oke',
      createdAt: '2026-12-01T11:00:00.000Z',
    });

    await komentarModel.create(1, { nama: longName, isi: 'Oke', rating: '4' });

    expect(createSpy).toHaveBeenCalledWith({
      produk_id: 1,
      user_id: null,
      nama: 'A'.repeat(50),
      rating: 4,
      isi: 'Oke',
    });
  });

  it('remove mengembalikan true jika komentar terhapus dan false jika tidak ditemukan', async () => {
    vi.spyOn(dbModel.Komentar, 'destroy').mockResolvedValueOnce(1).mockResolvedValueOnce(0);

    expect(await komentarModel.remove(3)).toBe(true);
    expect(await komentarModel.remove(999)).toBe(false);
  });
});
