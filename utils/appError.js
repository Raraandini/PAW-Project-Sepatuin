// Error aplikasi dengan status HTTP dan pesan yang aman ditampilkan ke pengguna
class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
