// Memuat variabel dari file .env di root proyek cukup sekali di sini.
// Semua modul config me-require file ini agar tidak ada pemanggilan dotenv berulang.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
