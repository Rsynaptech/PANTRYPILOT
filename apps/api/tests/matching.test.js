import { describe, it, expect } from 'vitest';
import { matchRecipe, normalizeUnit } from '../src/services/matching.js';

describe('ingredient matching', () => {
  it('reports missing and insufficient ingredients transparently', () => {
    const recipe = { ingredients: [{ name:'Tomato', quantity:200, unit:'g' }, { name:'Milk', quantity:1, unit:'l' }] };
    const pantry = [{ ingredientId:{ normalizedName:'tomato', aliases:[] }, quantity:100, unit:'grams' }];
    const result = matchRecipe(recipe, pantry);
    expect(result.matchPercentage).toBe(0);
    expect(result.insufficientIngredients[0].name).toBe('Tomato');
    expect(result.missingIngredients).toContain('Milk');
  });
  it('normalizes common unit aliases', () => {
    expect(normalizeUnit('GRAMS')).toBe('g');
    expect(normalizeUnit('Liters')).toBe('l');
  });
});
