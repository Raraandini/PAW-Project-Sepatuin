const { sequelize } = require('./models/db_model');

async function addRatingColumn() {
  try {
    await sequelize.query('ALTER TABLE komentar ADD COLUMN rating INT DEFAULT 5;');
    console.log('Kolom rating berhasil ditambahkan ke tabel komentar.');
  } catch (err) {
    if (err.name === 'SequelizeDatabaseError' && err.parent.code === 'ER_DUP_FIELDNAME') {
      console.log('Kolom rating sudah ada, tidak perlu ditambahkan.');
    } else {
      console.error('Gagal menambahkan kolom:', err.message);
    }
  } finally {
    process.exit();
  }
}

addRatingColumn();
