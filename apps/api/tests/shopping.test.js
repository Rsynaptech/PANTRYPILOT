import { describe, it, expect } from 'vitest';
import { combineRequirements } from '../src/services/shopping.js';

describe('shopping requirements', () => {
  it('combines duplicate compatible units', () => {
    const result = combineRequirements([
      { ingredientId:'1', name:'Tomato', quantity:100, unit:'grams' },
      { ingredientId:'1', name:'Tomato', quantity:150, unit:'gram' }
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(250);
  });
});
