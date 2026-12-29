// Kumpulan seeder untuk mengisi data awal database
const { insertData } = require('./seedData');
const { ensureAdmin } = require('./seedAdmin');

async function runSeeders() {
  await insertData();
  await ensureAdmin();
}

module.exports = { insertData, ensureAdmin, runSeeders };
