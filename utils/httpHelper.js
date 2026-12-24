// Helper response HTTP yang dipakai bersama oleh controller

// Ubah id dari URL (string) jadi angka. Return null kalau bukan angka
function parseId(raw) {
  const id = parseInt(raw, 10);
  return Number.isNaN(id) ? null : id;
}

// Kirim response error JSON dengan format seragam { status, message }
function sendError(res, statusCode, message) {
  return res.status(statusCode).json({ status: 'error', message });
}

// Log error tak terduga ke server lalu kirim response 500
function handleError(res, err, message = 'Server error') {
  console.error(err);
  return res.status(500).json({ status: 'error', message });
}

module.exports = { parseId, sendError, handleError };
