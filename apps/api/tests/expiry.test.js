import { describe, it, expect } from 'vitest';
import { classifyExpiry } from '../src/services/expiry.js';

describe('expiry classification', () => {
  const now = new Date('2026-01-10T00:00:00Z');
  it('classifies passed dates', () => expect(classifyExpiry('2026-01-09',3,now)).toBe('Recorded date passed'));
  it('classifies approaching dates', () => expect(classifyExpiry('2026-01-12',3,now)).toBe('Date approaching'));
  it('handles unavailable dates', () => expect(classifyExpiry(null,3,now)).toBe('Date unavailable'));
});
