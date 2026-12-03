// tests/fixtures/comments.js
module.exports = {
  sampleComments: [
    {
      id: 10,
      produk_id: 1,
      nama: 'Budi',
      rating: 5,
      isi: 'Sepatunya nyaman dipakai lari pagi.',
      createdAt: '2026-12-01T08:00:00.000Z',
    },
    {
      id: 9,
      produk_id: 1,
      nama: 'Anonim',
      rating: 4,
      isi: 'Ukuran pas dan pengiriman cepat.',
      createdAt: '2026-12-01T07:30:00.000Z',
    },
  ],
  newCommentPayload: {
    nama: 'Sari',
    rating: 5,
    isi: 'Kualitas bahan bagus, sesuai deskripsi!',
  },
};
