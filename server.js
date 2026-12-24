// Entry point server: siapkan database & akun admin, jalankan HTTP server dan bot Telegram
const app = require('./app');
const config = require('./config/config');
const { initDatabase } = require('./models/db_model');
const User = require('./models/userModel');
const { ensureAdmin } = require('./models/seedAdmin');
const { startBot } = require('./bot/bot');

async function startServer() {
  try {
    await initDatabase();
    await User.sync();
    await ensureAdmin();
    app.listen(config.port, () => {
      console.log(`Server berjalan di http://localhost:${config.port}`);
    });
    startBot();
  } catch (err) {
    console.error('Gagal menjalankan server:', err.message);
    process.exit(1);
  }
}

startServer();
