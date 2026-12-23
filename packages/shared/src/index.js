export const CATEGORIES = ['Fruits','Vegetables','Grains','Dairy','Pulses','Spices','Beverages','Frozen foods','Bakery','Other'];
export const STORAGE_LOCATIONS = ['Refrigerator','Freezer','Kitchen cabinet','Pantry shelf','Other'];
export const NORMALIZED_UNITS = {
  g: 'g', gram: 'g', grams: 'g',
  kg: 'kg', kilogram: 'kg', kilograms: 'kg',
  ml: 'ml', milliliter: 'ml', milliliters: 'ml',
  l: 'l', liter: 'l', liters: 'l',
  piece: 'piece', pieces: 'piece', unit: 'piece'
};
export function normalizeName(value='') {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
export function normalizeUnit(value='') {
  return NORMALIZED_UNITS[value.toLower?value.toLowerCase(): ''] || value.toLowerCase();
}
