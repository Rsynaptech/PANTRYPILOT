# API Documentation

All endpoints use `/api/v1`. Protected endpoints require `Authorization: Bearer <jwt>`.

Responses use JSON in the form `{ "success": true, "data": ... }` or `{ "success": false, "message": ... }`.

Major endpoint groups:
- Auth: register, login, logout, me
- Households: list, create, members, invitations
- Pantry: CRUD, consume, restock, expiry
- Recipes: discovery, details, submission, favourites, matching
- Plans and shopping: weekly plans, generated shopping lists, purchase completion
- Expenses and waste: CRUD
- Analytics: overview, expense, waste, inventory
- Admin: users, recipes, ingredients, statistics
