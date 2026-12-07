import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ADMIN_NOADS_DURATION_MS,
  getAdminNoAdsExpiry,
} from '../lib/adminNoAds.mjs';

test('admin ad suppression expires exactly one hour after activation', () => {
  const activatedAt = 1_000_000;
  const expiresAt = activatedAt + ADMIN_NOADS_DURATION_MS;

  assert.equal(ADMIN_NOADS_DURATION_MS, 60 * 60 * 1000);
  assert.equal(getAdminNoAdsExpiry(String(expiresAt), activatedAt), expiresAt);
  assert.equal(getAdminNoAdsExpiry(String(expiresAt), expiresAt), null);
});

test('expired, malformed, and legacy permanent flags are inactive', () => {
  assert.equal(getAdminNoAdsExpiry('999', 1_000), null);
  assert.equal(getAdminNoAdsExpiry('true', 1_000), null);
  assert.equal(getAdminNoAdsExpiry('not-a-timestamp', 1_000), null);
  assert.equal(getAdminNoAdsExpiry(null, 1_000), null);
});
