// Model: operasi pesanan ke MySQL. Stok dicek dan dikurangi dalam satu transaksi
const { Pesanan, Produk, sequelize } = require('./db_model');
const AppError = require('../utils/appError');

function buatError(statusCode, message) {
  return new AppError(statusCode, message);
}

function buatKode(id) {
  return `SPT-${String(id).padStart(4, '0')}`;
}

function formatRow(row, sisaStok) {
  return {
    id: row.id,
    kode: row.kode,
    namaPembeli: row.nama_pembeli,
    produk: row.nama_produk,
    ukuran: row.ukuran,
    jumlah: row.jumlah,
    hargaSatuan: Number(row.harga_satuan),
    total: Number(row.total),
    status: row.status,
    createdAt: row.createdAt,
    ...(sisaStok !== undefined ? { sisaStok } : {}),
  };
}

// Buat pesanan. Baris produk dikunci agar dua pesanan bersamaan tidak membuat stok minus
async function create({ userId, namaPembeli, produkId, ukuran, jumlah }) {
  return sequelize.transaction(async (transaction) => {
    const produk = await Produk.findByPk(produkId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!produk) throw buatError(404, 'Produk tidak ditemukan');

    const ukuranTersedia = String(produk.ukuran).split(',').map(Number);
    if (!ukuranTersedia.includes(ukuran)) {
      throw buatError(400, `Ukuran ${ukuran} tidak tersedia untuk produk ini`);
    }

    const stok = Number(produk.stok);
    if (stok < jumlah) {
      throw buatError(409, stok === 0 ? 'Stok produk habis' : `Stok tidak cukup. Sisa stok: ${stok}`);
    }

    await produk.decrement('stok', { by: jumlah, transaction });

    const hargaSatuan = Number(produk.harga);
    const row = await Pesanan.create(
      {
        user_id: userId,
        nama_pembeli: namaPembeli,
        produk_id: produk.id,
        nama_produk: produk.nama,
        ukuran,
        jumlah,
        harga_satuan: hargaSatuan,
        total: hargaSatuan * jumlah,
      },
      { transaction }
    );
    await row.update({ kode: buatKode(row.id) }, { transaction });

    return formatRow(row, stok - jumlah);
  });
}

// Ambil pesanan terbaru (dipakai command /pesanan di Telegram)
async function getTerbaru(limit = 5) {
  const rows = await Pesanan.findAll({ order: [['id', 'DESC']], limit });
  return rows.map((row) => formatRow(row));
}

module.exports = { create, getTerbaru };