# Algorithms

## Recipe matching
The service retrieves the active household pantry, removes recorded expired items, normalizes names and compatible units, checks each recipe requirement, identifies missing or insufficient ingredients, and calculates an available-requirement percentage. It also returns reasons and ingredient details.

## Shopping generation
Recipe and meal-plan requirements are scaled to selected servings, combined by ingredient and unit, and subtracted from compatible usable pantry quantities. Missing quantities are grouped into a shopping list.

## Purchase completion
Purchased items are processed once with idempotency keys. Pantry quantities are restocked atomically at the application workflow level and an inventory transaction is retained.
