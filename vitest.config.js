const { defineConfig } = require('vitest/config');

module.exports = defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup/test-setup.js'],
    include: ['tests/**/*.test.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: [
        'app.js',
        'controllers/**/*.js',
        'middlewares/**/*.js',
        'models/komentarModel.js',
        'models/produkModel.js',
        'routes/**/*.js',
        'services/**/*.js',
        'utils/**/*.js',
      ],
      exclude: ['node_modules/**', 'tests/**'],
    },
  },
});
