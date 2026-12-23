import { describe, it, expect } from 'vitest';
import { normalizeName, normalizeUnit } from './index.js';

describe('shared utilities', () => {
  it('normalizes ingredient names and whitespace', () => {
    expect(normalizeName('  Red   Tomatoes  ')).toBe('red-tomatoes');
  });
  it('normalizes common unit aliases', () => {
    expect(normalizeUnit('grams')).toBe('g');
    expect(normalizeUnit('Liters')).toBe('l');
  });
});
