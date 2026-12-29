// tests/integration/monitoring.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';
import request from 'supertest';

const require = createRequire(import.meta.url);
const fs = require('fs');
const app = require('../../app');
const sequelize = require('../../config/db');
const metricsService = require('../../services/metricsService');

describe('Integration Test: Monitoring (/health, /ready, /api/metrics)', () => {
  beforeEach(() => {
    metricsService.resetMetrics();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((_file, _data, cb) => cb?.(null));
  });

  it('GET /health mengembalikan status 200 ok beserta header X-Request-Id', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toMatch(/^req-[a-f0-9]{8}$/);
    expect(res.body).toMatchObject({
      status: 'ok',
      service: 'Sepatuin',
    });
    expect(typeof res.body.uptime_seconds).toBe('number');
  });

  it('GET /ready mengembalikan 200 jika koneksi database siap', async () => {
    vi.spyOn(sequelize, 'authenticate').mockResolvedValue();

    const res = await request(app).get('/ready');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'ready',
      database: 'connected',
    });
  });

  it('GET /ready mengembalikan 503 jika koneksi database gagal', async () => {
    vi.spyOn(sequelize, 'authenticate').mockRejectedValue(new Error('Connection refused'));

    const res = await request(app).get('/ready');

    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({
      status: 'not_ready',
      database: 'disconnected',
    });
  });

  it('GET /api/metrics mengembalikan total request, error 5xx, persentil latensi, dan memory usage', async () => {
    vi.spyOn(sequelize, 'authenticate').mockRejectedValueOnce(new Error('DB down'));

    await request(app).get('/health');
    await request(app).get('/ready'); // menghasilkan status 503 (5xx)

    const res = await request(app).get('/api/metrics');

    expect(res.status).toBe(200);
    expect(res.body.total_requests).toBeGreaterThanOrEqual(2);
    expect(res.body.error_5xx).toBeGreaterThanOrEqual(1);
    expect(res.body.status_counts['200']).toBeGreaterThanOrEqual(1);
    expect(res.body.status_counts['503']).toBeGreaterThanOrEqual(1);
    expect(res.body.latency_ms).toEqual(
      expect.objectContaining({
        p50: expect.any(Number),
        p95: expect.any(Number),
        p99: expect.any(Number),
      })
    );
    expect(res.body.memory_mb).toEqual(
      expect.objectContaining({
        rss: expect.any(Number),
        heap_used: expect.any(Number),
        heap_total: expect.any(Number),
      })
    );
  });
});
