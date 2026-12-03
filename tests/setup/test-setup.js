// tests/setup/test-setup.js
import { vi, beforeEach } from 'vitest';

beforeEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
