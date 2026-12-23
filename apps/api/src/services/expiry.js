export function classifyExpiry(expiryDate, thresholdDays = 3, now = new Date()) {
  if (!expiryDate) return 'Date unavailable';
  const expiry = new Date(expiryDate);
  if (Number.isNaN(expiry.getTime())) return 'Date unavailable';
  if (expiry < now) return 'Recorded date passed';
  if (expiry <= new Date(now.getTime() + thresholdDays * 86400000)) return 'Date approaching';
  return 'Date not approaching';
}
