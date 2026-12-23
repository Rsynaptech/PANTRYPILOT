export function normalizeShoppingUnit(unit = '') {
  const value = unit.toLowerCase().trim();
  const groups = { gram:'g', grams:'g', kilogram:'kg', kilograms:'kg', milliliter:'ml', milliliters:'ml', liter:'l', liters:'l', pieces:'piece', piece:'piece' };
  return groups[value] || value;
}

export function combineRequirements(requirements = []) {
  const combined = new Map();
  for (const item of requirements) {
    const key = `${item.ingredientId || item.name.toLowerCase()}|${normalizeShoppingUnit(item.unit)}`;
    const existing = combined.get(key);
    if (existing) existing.quantity += item.quantity;
    else combined.set(key, { ...item, unit: normalizeShoppingUnit(item.unit) });
  }
  return [...combined.values()];
}
