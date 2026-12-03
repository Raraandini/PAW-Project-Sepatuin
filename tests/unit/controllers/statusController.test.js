// tests/unit/controllers/statusController.test.js
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const statusController = require('../../../controllers/statusController');

describe('Unit Test: statusController', () => {
  it('getStatus mengembalikan status server dengan uptime dan timestamp ISO', () => {
    const res = { json: vi.fn() };

    statusController.getStatus({}, res);

    expect(res.json).toHaveBeenCalledTimes(1);
    const payload = res.json.mock.calls[0][0];
    expect(payload.status).toBe('ok');
    expect(payload.message).toBe('Server Sepatuin berjalan');
    expect(typeof payload.uptime).toBe('number');
    expect(payload.uptime).toBeGreaterThanOrEqual(0);
    expect(Date.parse(payload.timestamp)).not.toBeNaN();
  });
});
