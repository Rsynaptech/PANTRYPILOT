export function normalizeAlias(value = '') {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');
}

export function normalizeUnit(value = '') {
  const aliases = {
    gram: 'g', grams: 'g', kilogram: 'kg', kilograms: 'kg',
    milliliter: 'ml', milliliters: 'ml', liter: 'l', liters: 'l',
    pieces: 'piece', units: 'piece'
  };
  const normalized = value.toLowerCase().trim();
  return aliases[normalized] || normalized;
}

export function matchRecipe(recipe, pantry = []) {
  let availableCount = 0;
  const availableIngredients = [];
  const missingIngredients = [];
  const insufficientIngredients = [];

  for (const required of recipe.ingredients || []) {
    const name = normalizeAlias(required.name);
    const candidates = pantry.filter(item =>
      item.ingredientId && (
        normalizeAlias(item.ingredientId.normalizedName) === name ||
        (item.ingredientId.aliases || []).some(alias => normalizeAlias(alias) === name)
      )
    );
    if (!candidates.length) {
      missingIngredients.push(required.name);
      continue;
    }
    const candidate = candidates.find(item => normalizeUnit(item.unit) === normalizeUnit(required.unit));
    if (!candidate) {
      missingIngredients.push(required.name);
    } else if (candidate.quantity >= required.quantity) {
      availableCount++;
      availableIngredients.push(required.name);
    } else {
      insufficientIngredients.push({
        name: required.name,
        available: candidate.quantity,
        required: required.quantity,
        unit: normalizeUnit(required.unit)
      });
    }
  }

  const requirements = recipe.ingredients?.length || 0;
  return {
    matchPercentage: requirements ? Math.round((availableCount / requirements) * 100) : 0,
    availableIngredients,
    missingIngredients,
    insufficientIngredients
  };
}
