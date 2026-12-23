import mongoose from 'mongoose';
const { Schema, model, Types } = mongoose;
const timestamps = { timestamps: true };

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['user','admin'], default: 'user' },
  avatar: String,
  preferences: { expiryThreshold: { type: Number, default: 3 }, currency: { type: String, default: 'INR' } }
}, timestamps);

const householdSchema = new Schema({
  name: { type: String, required: true },
  ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  currency: { type: String, default: 'INR' },
  preferences: Schema.Types.Mixed
}, timestamps);

const memberSchema = new Schema({
  householdId: { type: Schema.Types.ObjectId, ref: 'Household', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['owner','member'], default: 'member' },
  status: { type: String, enum: ['active','pending'], default: 'active' }
}, timestamps);
memberSchema.index({ householdId: 1, userId: 1 }, { unique: true });

const invitationSchema = new Schema({
  householdId: { type: Schema.Types.ObjectId, ref: 'Household', required: true },
  invitedEmail: { type: String, required: true, lowercase: true },
  tokenHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  status: { type: String, enum: ['pending','accepted','expired'], default: 'pending' }
}, timestamps);

const ingredientSchema = new Schema({
  name: { type: String, required: true, unique: true },
  normalizedName: { type: String, required: true, unique: true },
  aliases: [String],
  category: { type: String, required: true },
  supportedUnits: [String]
}, timestamps);

const pantrySchema = new Schema({
  householdId: { type: Schema.Types.ObjectId, ref: 'Household', required: true },
  ingredientId: { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  quantity: { type: Number, required: true, min: 0 },
  unit: { type: String, required: true },
  purchaseDate: Date,
  expiryDate: Date,
  storageLocation: { type: String, default: 'Pantry shelf' },
  purchasePrice: { type: Number, min: 0, default: 0 },
  notes: String,
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, timestamps);
pantrySchema.index({ householdId: 1, ingredientId: 1, unit: 1 });

const recipeSchema = new Schema({
  title: { type: String, required: true },
  slug: { type: String, unique: true },
  description: String,
  image: String,
  cuisine: String,
  mealCategory: { type: String, enum: ['Breakfast','Lunch','Dinner','Snacks'], default: 'Dinner' },
  preparationTime: Number,
  cookingTime: Number,
  difficulty: { type: String, enum: ['Easy','Medium','Hard'], default: 'Easy' },
  servings: { type: Number, default: 2 },
  ingredients: [{ ingredientId: { type: Schema.Types.ObjectId, ref: 'Ingredient' }, name: String, quantity: Number, unit: String }],
  instructions: [String],
  tags: [String],
  authorId: { type: Schema.Types.ObjectId, ref: 'User' },
  publicationStatus: { type: String, enum: ['draft','pending','published','rejected'], default: 'published' }
}, timestamps);

const mealSchema = new Schema({
  householdId: { type: Schema.Types.ObjectId, ref: 'Household', required: true },
  weekStart: { type: Date, required: true },
  meals: [{ day: Number, slot: String, recipeId: { type: Schema.Types.ObjectId, ref: 'Recipe' }, servings: Number }],
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, timestamps);
mealSchema.index({ householdId: 1, weekStart: 1 }, { unique: true });

const shoppingSchema = new Schema({
  householdId: { type: Schema.Types.ObjectId, ref: 'Household', required: true },
  title: String,
  items: [{ ingredientId: { type: Schema.Types.ObjectId, ref: 'Ingredient' }, name: String, quantity: Number, unit: String, category: String, purchased: { type: Boolean, default: false }, processed: { type: Boolean, default: false } }],
  source: { type: String, enum: ['manual','recipe','meal-plan'], default: 'manual' },
  status: { type: String, enum: ['active','completed'], default: 'active' }
}, timestamps);

const expenseSchema = new Schema({
  householdId: { type: Schema.Types.ObjectId, ref: 'Household', required: true },
  ingredientId: { type: Schema.Types.ObjectId, ref: 'Ingredient' },
  category: String, quantity: Number, unit: String,
  amount: { type: Number, required: true, min: 0 }, currency: { type: String, default: 'INR' },
  storeName: String, purchaseDate: { type: Date, required: true }
}, timestamps);

const wasteSchema = new Schema({
  householdId: { type: Schema.Types.ObjectId, ref: 'Household', required: true },
  ingredientId: { type: Schema.Types.ObjectId, ref: 'Ingredient' },
  quantity: Number, unit: String,
  reason: { type: String, enum: ['Recorded date passed','Spoilage','Excess purchase','Unused leftovers','Other'], required: true },
  estimatedCost: Number,
  discardedAt: { type: Date, required: true }
}, timestamps);

const transactionSchema = new Schema({
  householdId: Schema.Types.ObjectId, pantryItemId: Schema.Types.ObjectId,
  transactionType: { type: String, enum: ['consume','restock','purchase'] },
  quantity: Number, unit: String, performedBy: Schema.Types.ObjectId, idempotencyKey: String
}, timestamps);
transactionSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

const notificationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  householdId: { type: Schema.Types.ObjectId, ref: 'Household' },
  type: String, title: String, message: String, relatedEntityId: Schema.Types.ObjectId,
  isRead: { type: Boolean, default: false }
}, timestamps);

const favouriteSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  recipeId: { type: Schema.Types.ObjectId, ref: 'Recipe', required: true }
}, timestamps);
favouriteSchema.index({ userId: 1, recipeId: 1 }, { unique: true });

const contactSchema = new Schema({
  name: String, email: String, subject: String, message: String,
  status: { type: String, enum: ['new','read','resolved'], default: 'new' }
}, timestamps);

export const User = model('User', userSchema);
export const Household = model('Household', householdSchema);
export const HouseholdMember = model('HouseholdMember', memberSchema);
export const Invitation = model('Invitation', invitationSchema);
export const Ingredient = model('Ingredient', ingredientSchema);
export const PantryItem = model('PantryItem', pantrySchema);
export const Recipe = model('Recipe', recipeSchema);
export const MealPlan = model('MealPlan', mealSchema);
export const ShoppingList = model('ShoppingList', shoppingSchema);
export const GroceryExpense = model('GroceryExpense', expenseSchema);
export const WasteLog = model('WasteLog', wasteSchema);
export const InventoryTransaction = model('InventoryTransaction', transactionSchema);
export const Notification = model('Notification', notificationSchema);
export const RecipeFavourite = model('RecipeFavourite', favouriteSchema);
export const ContactMessage = model('ContactMessage', contactSchema);
