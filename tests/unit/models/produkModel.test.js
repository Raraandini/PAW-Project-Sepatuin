// tests/unit/models/produkModel.test.js
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const dbModel = require('../../../models/db_model');
const produkModel = require('../../../models/produkModel');

describe('Unit Test: produkModel', () => {
  it('getAll memformat hasil Sequelize termasuk konversi ukuran dan tipe angka', async () => {
    vi.spyOn(dbModel.Produk, 'findAll').mockResolvedValue([
      {
        id: 1,
        nama: 'Urban Runner X1',
        Kategori: { namaKategori: 'Lari' },
        harga: '550000.00',
        ukuran: '39, 40, 41, invalid',
        stok: '12',
        label: 'Terlaris',
        gambar: '',
      },
      {
        id: 2,
        nama: 'Produk Tanpa Kategori',
        Kategori: null,
        harga: '300000.00',
        ukuran: '40',
        stok: '5',
        label: null,
        gambar: '',
      },
    ]);

    const result = await produkModel.getAll();

    expect(result).toEqual([
      {
        id: 1,
        nama: 'Urban Runner X1',
        kategori: 'Lari',
        harga: 550000,
        ukuran: [39, 40, 41],
        stok: 12,
        label: 'Terlaris',
        gambar: '',
      },
      {
        id: 2,
        nama: 'Produk Tanpa Kategori',
        kategori: null,
        harga: 300000,
        ukuran: [40],
        stok: 5,
        label: null,
        gambar: '',
      },
    ]);
  });

  it('getById mengembalikan null jika produk tidak ditemukan', async () => {
    vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue(null);

    const result = await produkModel.getById('999');

    expect(dbModel.Produk.findByPk).toHaveBeenCalledWith(999, expect.any(Object));
    expect(result).toBeNull();
  });

  it('getKategori mengembalikan daftar nama kategori', async () => {
    vi.spyOn(dbModel.Kategori, 'findAll').mockResolvedValue([
      { namaKategori: 'Lari' },
      { namaKategori: 'Kasual' },
    ]);

    const result = await produkModel.getKategori();

    expect(result).toEqual(['Lari', 'Kasual']);
  });

  it('create memakai kategori yang sudah ada dan menserialisasi array ukuran', async () => {
    vi.spyOn(dbModel.Kategori, 'findOne').mockResolvedValue({ id: 2 });
    const createSpy = vi.spyOn(dbModel.Produk, 'create').mockResolvedValue({ id: 10 });
    vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue({
      id: 10,
      nama: 'Speed Pro',
      Kategori: { namaKategori: 'Kasual' },
      harga: '650000.00',
      ukuran: '40,41,42',
      stok: 10,
      label: 'Baru',
      gambar: 'img.jpg',
    });

    const result = await produkModel.create({
      nama: 'Speed Pro',
      kategori: 'Kasual',
      harga: 650000,
      ukuran: [40, 41, 42],
      stok: 10,
      label: '  Baru ',
      gambar: ' img.jpg ',
    });

    expect(createSpy).toHaveBeenCalledWith({
      kategori_id: 2,
      nama: 'Speed Pro',
      harga: 650000,
      ukuran: '40,41,42',
      stok: 10,
      label: 'Baru',
      gambar: 'img.jpg',
    });
    expect(result.id).toBe(10);
    expect(result.ukuran).toEqual([40, 41, 42]);
  });

  it('create membuat kategori baru jika kategori belum ada di database', async () => {
    vi.spyOn(dbModel.Kategori, 'findOne').mockResolvedValue(null);
    const katCreateSpy = vi.spyOn(dbModel.Kategori, 'create').mockResolvedValue({ id: 5 });
    vi.spyOn(dbModel.Produk, 'create').mockResolvedValue({ id: 11 });
    vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue({
      id: 11,
      nama: 'Trail X',
      Kategori: { namaKategori: 'Outdoor' },
      harga: '700000.00',
      ukuran: '',
      stok: 5,
      label: null,
      gambar: '',
    });

    const result = await produkModel.create({
      nama: 'Trail X',
      kategori: ' Outdoor ',
      harga: 700000,
      ukuran: null,
      stok: 5,
    });

    expect(katCreateSpy).toHaveBeenCalledWith({ namaKategori: 'Outdoor' });
    expect(result.kategori).toBe('Outdoor');
    expect(result.ukuran).toEqual([]);
  });

  it('create menggunakan kategori_id fallback jika nama kategori tidak diberikan', async () => {
    const createSpy = vi.spyOn(dbModel.Produk, 'create').mockResolvedValue({ id: 12 });
    vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue({
      id: 12,
      nama: 'Fallback Shoe',
      Kategori: { namaKategori: 'Lari' },
      harga: '400000.00',
      ukuran: '41,42',
      stok: 3,
      label: null,
      gambar: '',
    });

    await produkModel.create({
      nama: 'Fallback Shoe',
      kategori_id: 1,
      harga: 400000,
      ukuran: '41,42',
      stok: 3,
    });

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({ kategori_id: 1, ukuran: '41,42' })
    );
  });

  it('update mengembalikan null jika ID tidak ditemukan', async () => {
    vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue(null);

    const result = await produkModel.update(999, { nama: 'Baru' });

    expect(result).toBeNull();
  });

  it('update memperbarui field yang dikirim dan mempertahankan field lainnya', async () => {
    const updateMock = vi.fn().mockResolvedValue(true);
    const currentRow = {
      id: 1,
      kategori_id: 1,
      nama: 'Urban Runner X1',
      harga: '550000.00',
      ukuran: '39,40',
      stok: 12,
      label: 'Terlaris',
      gambar: '',
      update: updateMock,
    };

    const findByPkSpy = vi
      .spyOn(dbModel.Produk, 'findByPk')
      .mockResolvedValueOnce(currentRow)
      .mockResolvedValueOnce({
        ...currentRow,
        harga: '600000.00',
        Kategori: { namaKategori: 'Lari' },
      });

    const result = await produkModel.update(1, { harga: 600000 });

    expect(findByPkSpy).toHaveBeenCalledTimes(2);
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        kategori_id: 1,
        nama: 'Urban Runner X1',
        harga: 600000,
        ukuran: '39,40',
      })
    );
    expect(result.harga).toBe(600000);
  });

  it('update memperbarui semua field termasuk kategori, ukuran, stok, label, dan gambar', async () => {
    const updateMock = vi.fn().mockResolvedValue(true);
    const currentRow = {
      id: 1,
      kategori_id: 1,
      nama: 'Urban Runner X1',
      harga: '550000.00',
      ukuran: '39,40',
      stok: 12,
      label: 'Terlaris',
      gambar: 'lama.jpg',
      update: updateMock,
    };

    vi.spyOn(dbModel.Kategori, 'findOne').mockResolvedValue({ id: 2 });
    vi.spyOn(dbModel.Produk, 'findByPk')
      .mockResolvedValueOnce(currentRow)
      .mockResolvedValueOnce({
        ...currentRow,
        kategori_id: 2,
        nama: 'Urban Runner V2',
        ukuran: '41,42',
        stok: 20,
        label: null,
        gambar: '',
        Kategori: { namaKategori: 'Kasual' },
      });

    const result = await produkModel.update(1, {
      kategori: 'Kasual',
      nama: 'Urban Runner V2',
      ukuran: [41, 42],
      stok: 20,
      label: '',
      gambar: '',
    });

    expect(updateMock).toHaveBeenCalledWith({
      kategori_id: 2,
      nama: 'Urban Runner V2',
      harga: 550000,
      ukuran: '41,42',
      stok: 20,
      label: null,
      gambar: '',
    });
    expect(result.kategori).toBe('Kasual');
  });

  it('remove mengembalikan true jika terhapus dan false jika tidak ada', async () => {
    vi.spyOn(dbModel.Produk, 'destroy').mockResolvedValueOnce(1).mockResolvedValueOnce(0);

    expect(await produkModel.remove(1)).toBe(true);
    expect(await produkModel.remove(999)).toBe(false);
  });
});
