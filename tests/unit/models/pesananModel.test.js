// tests/unit/models/pesananModel.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const dbModel = require('../../../models/db_model');
const Pesanan = require('../../../models/pesananModel');

const input = { userId: 3, namaPembeli: 'Budi', produkId: 1, ukuran: 42, jumlah: 2 };

function siapkanProduk(data) {
  const produk = { id: 1, nama: 'Urban Runner X1', harga: '550000.00', ukuran: '39,40,41,42,43', stok: 12, ...data };
  produk.decrement = vi.fn().mockResolvedValue();
  vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue(produk);
  return produk;
}

describe('Unit Test: pesananModel', () => {
  beforeEach(() => {
    vi.spyOn(dbModel.sequelize, 'transaction').mockImplementation((fn) => fn({ LOCK: { UPDATE: 'UPDATE' } }));
  });

  it('mengurangi stok dan menyimpan pesanan dengan kode', async () => {
    const produk = siapkanProduk();
    const row = { id: 7, kode: null, createdAt: new Date() };
    row.update = vi.fn(async (data) => Object.assign(row, data));
    vi.spyOn(dbModel.Pesanan, 'create').mockImplementation(async (data) => Object.assign(row, data));

    const hasil = await Pesanan.create(input);

    expect(dbModel.Produk.findByPk).toHaveBeenCalledWith(1, expect.objectContaining({ lock: 'UPDATE' }));
    expect(produk.decrement).toHaveBeenCalledWith('stok', expect.objectContaining({ by: 2 }));
    expect(hasil).toMatchObject({
      kode: 'SPT-0007', namaPembeli: 'Budi', produk: 'Urban Runner X1',
      ukuran: 42, jumlah: 2, hargaSatuan: 550000, total: 1100000, sisaStok: 10,
    });
  });

  it.each([
    [null, 404, 'Produk tidak ditemukan'],
    [{ ukuran: '38,39' }, 400, 'Ukuran 42 tidak tersedia'],
    [{ stok: 1 }, 409, 'Stok tidak cukup. Sisa stok: 1'],
    [{ stok: 0 }, 409, 'Stok produk habis'],
  ])('menolak pesanan jika data produk %j', async (data, statusCode, pesan) => {
    if (data === null) vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue(null);
    else siapkanProduk(data);
    vi.spyOn(dbModel.Pesanan, 'create');

    await expect(Pesanan.create(input)).rejects.toMatchObject({ statusCode, message: expect.stringContaining(pesan) });
    expect(dbModel.Pesanan.create).not.toHaveBeenCalled();
  });

  it('getTerbaru mengambil pesanan terbaru lebih dulu', async () => {
    vi.spyOn(dbModel.Pesanan, 'findAll').mockResolvedValue([
      { id: 2, kode: 'SPT-0002', nama_pembeli: 'Sari', nama_produk: 'Starter Run Lite', ukuran: 40, jumlah: 1, harga_satuan: '380000.00', total: '380000.00', status: 'Dibuat' },
    ]);

    const hasil = await Pesanan.getTerbaru(5);

    expect(dbModel.Pesanan.findAll).toHaveBeenCalledWith({ order: [['id', 'DESC']], limit: 5 });
    expect(hasil[0]).toMatchObject({ kode: 'SPT-0002', total: 380000 });
    expect(hasil[0]).not.toHaveProperty('sisaStok');
  });
});