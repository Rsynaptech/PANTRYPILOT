# Database Schema

Primary collections: Users, Households, HouseholdMembers, Invitations, Ingredients, PantryItems, Recipes, RecipeFavourites, MealPlans, ShoppingLists, GroceryExpenses, WasteLogs, InventoryTransactions, Notifications, and ContactMessages.

Households own private operational records. Pantries, expenses, waste, plans, and lists reference household IDs. Membership and owner roles gate access. Invitation records store SHA-256 token hashes and expiry timestamps.
