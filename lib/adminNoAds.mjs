export const ADMIN_NOADS_KEY = 'nard-admin-noads';
export const ADMIN_NOADS_DURATION_MS = 60 * 60 * 1000;

export function getAdminNoAdsExpiry(value, now = Date.now()) {
  if (value === null || value === undefined) return null;

  const expiresAt = Number(value);
  return Number.isSafeInteger(expiresAt) && expiresAt > now ? expiresAt : null;
}
