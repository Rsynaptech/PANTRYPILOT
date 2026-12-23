import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { env } from './config/env.js';
import { requireAuth, requireAdmin, requireHousehold, signToken } from './middleware/auth.js';
import {
  User, Household, HouseholdMember, Invitation, Ingredient, PantryItem, Recipe,
  RecipeFavourite, MealPlan, ShoppingList, GroceryExpense, WasteLog,
  InventoryTransaction, Notification, ContactMessage
} from './database/models.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin === '*' ? '*' : env.corsOrigin.split(',').map(v => v.trim()), credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));

  app.get('/api/v1/health', (_req, res) => res.json({ success: true, status: 'healthy', service: 'PantryPilot API' }));
  app.post('/api/v1/auth/register', async (req, res, next) => {
    try {
      const body = z.object({ name: z.string().min(2).max(80), email: z.string().email(), password: z.string().min(8).max(72) }).parse(req.body);
      if (await User.findOne({ email: body.email.toLowerCase() })) return res.status(409).json({ success: false, message: 'Email already registered' });
      const user = await User.create({ name: body.name, email: body.email.toLowerCase(), passwordHash: await bcrypt.hash(body.password, 12) });
      res.status(201).json({ success: true, data: { token: signToken(user), user: await User.findById(user._id).select('-passwordHash') } });
    } catch (error) { next(error); }
  });
  app.post('/api/v1/auth/login', async (req, res, next) => {
    try {
      const body = z.object({ email: z.string().email(), password: z.string() }).parse(req.body);
      const user = await User.findOne({ email: body.email.toLowerCase() });
      if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) return res.status(401).json({ success: false, message: 'Invalid email or password' });
      res.json({ success: true, data: { token: signToken(user), user: await User.findById(user._id).select('-passwordHash') } });
    } catch (error) { next(error); }
  });
  app.post('/api/v1/auth/logout', requireAuth, (_req, res) => res.json({ success: true, message: 'Logged out' }));
  app.get('/api/v1/auth/me', requireAuth, (req, res) => res.json({ success: true, data: req.user }));
  app.get('/api/v1/users/me', requireAuth, (req, res) => res.json({ success: true, data: req.user }));
  app.patch('/api/v1/users/me', requireAuth, async (req, res, next) => {
    try {
      const body = z.object({ name: z.string().min(2).max(80).optional(), preferences: z.any().optional(), avatar: z.string().optional() }).parse(req.body);
      Object.assign(req.user, body);
      await req.user.save();
      res.json({ success: true, data: req.user });
    } catch (error) { next(error); }
  });

  app.get('/api/v1/households', requireAuth, async (req, res) => {
    const memberships = await HouseholdMember.find({ userId: req.user._id, status: 'active' }).populate('householdId');
    res.json({ success: true, data: memberships.map(m => m.householdId).filter(Boolean) });
  });
  app.post('/api/v1/households', requireAuth, async (req, res, next) => {
    try {
      const body = z.object({ name: z.string().min(2).max(80), currency: z.enum(['INR','USD','EUR','GBP']).default('INR') }).parse(req.body);
      const household = await Household.create({ ...body, ownerId: req.user._id });
      await HouseholdMember.create({ householdId: household._id, userId: req.user._id, role: 'owner' });
      res.status(201).json({ success: true, data: household });
    } catch (error) { next(error); }
  });
  app.get('/api/v1/households/:id', requireAuth, requireHousehold, async (req, res) => {
    res.json({ success: true, data: await Household.findById(req.householdId) });
  });
  app.patch('/api/v1/households/:id', requireAuth, requireHousehold, async (req, res, next) => {
    try {
      if (req.membership.role !== 'owner') return res.status(403).json({ success: false, message: 'Owner access required' });
      const body = z.object({ name: z.string().min(2).max(80).optional(), currency: z.enum(['INR','USD','EUR','GBP']).optional() }).parse(req.body);
      const household = await Household.findByIdAndUpdate(req.householdId, body, { new: true, runValidators: true });
      res.json({ success: true, data: household });
    } catch (error) { next(error); }
  });
  app.get('/api/v1/households/:id/members', requireAuth, requireHousehold, async (req, res) => {
    const members = await HouseholdMember.find({ householdId: req.householdId }).populate('userId', 'name email avatar');
    res.json({ success: true, data: members });
  });
  app.post('/api/v1/households/:id/invitations', requireAuth, requireHousehold, async (req, res, next) => {
    try {
      if (req.membership.role !== 'owner') return res.status(403).json({ success: false, message: 'Owner access required' });
      const { email } = z.object({ email: z.string().email() }).parse(req.body);
      const rawToken = crypto.randomBytes(32).toString('hex');
      const invitation = await Invitation.create({ householdId: req.householdId, invitedEmail: email.toLowerCase(), tokenHash: crypto.createHash('sha256').update(rawToken).digest('hex'), expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000) });
      res.status(201).json({ success: true, data: { invitationId: invitation._id, token: rawToken } });
    } catch (error) { next(error); }
  });
  app.post('/api/v1/invitations/accept', requireAuth, async (req, res, next) => {
    try {
      const { token } = z.object({ token: z.string().min(20) }).parse(req.body);
      const hash = crypto.createHash('sha256').update(token).digest('hex');
      const invitation = await Invitation.findOne({ tokenHash: hash, status: 'pending', expiresAt: { $gt: new Date() } });
      if (!invitation) return res.status(404).json({ success: false, message: 'Invitation is invalid or expired' });
      if (invitation.invitedEmail !== req.user.email) return res.status(403).json({ success: false, message: 'Invitation belongs to another email' });
      await HouseholdMember.findOneAndUpdate({ householdId: invitation.householdId, userId: req.user._id }, { status: 'active', role: 'member' }, { upsert: true, setDefaultsOnInsert: true });
      invitation.status = 'accepted'; await invitation.save();
      res.json({ success: true, data: { householdId: invitation.householdId } });
    } catch (error) { next(error); }
  });
  app.delete('/api/v1/households/:id/members/:userId', requireAuth, requireHousehold, async (req, res) => {
    if (req.membership.role !== 'owner') return res.status(403).json({ success: false, message: 'Owner access required' });
    if (req.params.userId === req.user._id.toString()) return res.status(400).json({ success: false, message: 'Owner cannot remove themselves' });
    await HouseholdMember.findOneAndDelete({ householdId: req.householdId, userId: req.params.userId });
    res.json({ success: true, message: 'Member removed' });
  });

  app.get('/api/v1/ingredients', async (req, res) => {
    const query = req.query.search ? { $or: [{ name: new RegExp(String(req.query.search), 'i') }, { aliases: new RegExp(String(req.query.search), 'i') }] } : {};
    res.json({ success: true, data: await Ingredient.find(query).sort({ name: 1 }).limit(200) });
  });
  app.get('/api/v1/ingredients/:id', async (req, res) => res.json({ success: true, data: await Ingredient.findById(req.params.id) }));

  app.get('/api/v1/households/:id/pantry', requireAuth, requireHousehold, async (req, res) => {
    const { category, location, search } = req.query;
    const items = await PantryItem.find({ householdId: req.householdId }).populate('ingredientId');
    const filtered = items.filter(item => {
      const ingredient = item.ingredientId;
      return (!category || ingredient?.category === category) && (!location || item.storageLocation === location) &&
        (!search || ingredient?.name.toLowerCase().includes(String(search).toLowerCase()));
    }).sort((a,b) => (a.expiryDate || Infinity) - (b.expiryDate || Infinity));
    res.json({ success: true, data: filtered });
  });
  app.post('/api/v1/households/:id/pantry', requireAuth, requireHousehold, async (req, res, next) => {
    try {
      const body = z.object({ ingredientId: z.string(), quantity: z.number().nonnegative(), unit: z.string(), purchaseDate: z.coerce.date().optional(), expiryDate: z.coerce.date().optional(), storageLocation: z.string().optional(), purchasePrice: z.number().nonnegative().optional(), notes: z.string().optional() }).parse(req.body);
      const item = await PantryItem.create({ ...body, householdId: req.householdId, createdBy: req.user._id });
      res.status(201).json({ success: true, data: await item.populate('ingredientId') });
    } catch (error) { next(error); }
  });
  app.get('/api/v1/pantry/:itemId', requireAuth, async (req, res) => res.json({ success: true, data: await PantryItem.findById(req.params.itemId).populate('ingredientId') }));
  app.patch('/api/v1/pantry/:itemId', requireAuth, async (req, res, next) => {
    try {
      const item = await PantryItem.findById(req.params.itemId);
      if (!item) return res.status(404).json({ success: false, message: 'Pantry item not found' });
      const member = await HouseholdMember.findOne({ householdId: item.householdId, userId: req.user._id, status: 'active' });
      if (!member) return res.status(403).json({ success: false, message: 'Household access denied' });
      const body = z.object({ quantity: z.number().nonnegative().optional(), unit: z.string().optional(), expiryDate: z.coerce.date().optional(), storageLocation: z.string().optional(), purchasePrice: z.number().nonnegative().optional(), notes: z.string().optional() }).parse(req.body);
      Object.assign(item, body); await item.save();
      res.json({ success: true, data: await item.populate('ingredientId') });
    } catch (error) { next(error); }
  });
  app.delete('/api/v1/pantry/:itemId', requireAuth, async (req, res) => {
    const item = await PantryItem.findById(req.params.itemId);
    if (!item) return res.status(404).json({ success: false, message: 'Pantry item not found' });
    const member = await HouseholdMember.findOne({ householdId: item.householdId, userId: req.user._id, status: 'active' });
    if (!member) return res.status(403).json({ success: false, message: 'Household access denied' });
    await item.deleteOne(); res.json({ success: true, message: 'Pantry item removed' });
  });
  app.post('/api/v1/pantry/:itemId/consume', requireAuth, async (req, res, next) => {
    try {
      const { quantity, idempotencyKey } = z.object({ quantity: z.number().positive(), idempotencyKey: z.string().optional() }).parse(req.body);
      if (idempotencyKey && await InventoryTransaction.findOne({ idempotencyKey })) return res.status(200).json({ success: true, data: await PantryItem.findById(req.params.itemId).populate('ingredientId') });
      const item = await PantryItem.findById(req.params.itemId);
      if (!item) return res.status(404).json({ success: false, message: 'Pantry item not found' });
      const member = await HouseholdMember.findOne({ householdId: item.householdId, userId: req.user._id });
      if (!member) return res.status(403).json({ success: false, message: 'Household access denied' });
      if (quantity > item.quantity) return res.status(409).json({ success: false, message: 'Consumption exceeds available quantity' });
      item.quantity -= quantity; await item.save();
      await InventoryTransaction.create({ householdId: item.householdId, pantryItemId: item._id, transactionType: 'consume', quantity, unit: item.unit, performedBy: req.user._id, idempotencyKey });
      res.json({ success: true, data: await item.populate('ingredientId') });
    } catch (error) { next(error); }
  });
  app.post('/api/v1/pantry/:itemId/restock', requireAuth, async (req, res, next) => {
    try {
      const { quantity, idempotencyKey } = z.object({ quantity: z.number().positive(), idempotencyKey: z.string().optional() }).parse(req.body);
      if (idempotencyKey && await InventoryTransaction.findOne({ idempotencyKey })) return res.json({ success: true, data: await PantryItem.findById(req.params.itemId).populate('ingredientId') });
      const item = await PantryItem.findById(req.params.itemId);
      if (!item) return res.status(404).json({ success: false, message: 'Pantry item not found' });
      const member = await HouseholdMember.findOne({ householdId: item.householdId, userId: req.user._id });
      if (!member) return res.status(403).json({ success: false, message: 'Household access denied' });
      item.quantity += quantity; await item.save();
      await InventoryTransaction.create({ householdId: item.householdId, pantryItemId: item._id, transactionType: 'restock', quantity, unit: item.unit, performedBy: req.user._id, idempotencyKey });
      res.json({ success: true, data: await item.populate('ingredientId') });
    } catch (error) { next(error); }
  });
  app.get('/api/v1/households/:id/pantry/expiry', requireAuth, requireHousehold, async (req, res) => {
    const threshold = req.user.preferences?.expiryThreshold || 3;
    const items = await PantryItem.find({ householdId: req.householdId }).populate('ingredientId');
    const now = new Date(); const end = new Date(now.getTime() + threshold * 86400000);
    const classified = items.map(item => {
      let status = 'Date unavailable';
      if (item.expiryDate) {
        if (item.expiryDate < now) status = 'Recorded date passed';
        else if (item.expiryDate <= end) status = 'Date approaching';
        else status = 'Date not approaching';
      }
      return { item, status };
    }).sort((a,b) => (a.item.expiryDate || Infinity) - (b.item.expiryDate || Infinity));
    res.json({ success: true, data: classified });
  });

  app.get('/api/v1/recipes', async (req, res) => {
    const { cuisine, mealCategory, difficulty, search, maxTime } = req.query;
    const filter = { publicationStatus: 'published' };
    if (cuisine) filter.cuisine = cuisine;
    if (mealCategory) filter.mealCategory = mealCategory;
    if (difficulty) filter.difficulty = difficulty;
    if (search) filter.title = new RegExp(String(search), 'i');
    if (maxTime) filter.$expr = { $lte: [{ $add: ['$preparationTime','$cookingTime'] }, Number(maxTime)] };
    res.json({ success: true, data: await Recipe.find(filter).populate('ingredients.ingredientId').sort({ createdAt: -1 }).limit(100) });
  });
  app.get('/api/v1/recipes/:id', async (req, res) => res.json({ success: true, data: await Recipe.findById(req.params.id).populate('ingredients.ingredientId') }));
  app.post('/api/v1/recipes', requireAuth, async (req, res, next) => {
    try {
      const body = z.object({
        title: z.string().min(3), description: z.string().optional(), image: z.string().optional(),
        cuisine: z.string(), mealCategory: z.enum(['Breakfast','Lunch','Dinner','Snacks']), preparationTime: z.number().positive(),
        cookingTime: z.number().nonnegative(), difficulty: z.enum(['Easy','Medium','Hard']), servings: z.number().positive(),
        ingredients: z.array(z.object({ ingredientId: z.string().optional(), name: z.string(), quantity: z.number().positive(), unit: z.string() })),
        instructions: z.array(z.string()), tags: z.array(z.string()).optional()
      }).parse(req.body);
      const slug = body.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') + '-' + Date.now().toString(36);
      const recipe = await Recipe.create({ ...body, slug, authorId: req.user._id, publicationStatus: 'pending' });
      res.status(201).json({ success: true, data: recipe });
    } catch (error) { next(error); }
  });
  app.patch('/api/v1/recipes/:id', requireAuth, async (req, res, next) => {
    try {
      const recipe = await Recipe.findById(req.params.id);
      if (!recipe) return res.status(404).json({ success: false, message: 'Recipe not found' });
      if (req.user.role !== 'admin' && recipe.authorId?.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: 'Recipe access denied' });
      Object.assign(recipe, req.body); await recipe.save();
      res.json({ success: true, data: recipe });
    } catch (error) { next(error); }
  });
  app.delete('/api/v1/recipes/:id', requireAuth, async (req, res) => {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ success: false, message: 'Recipe not found' });
    if (req.user.role !== 'admin' && recipe.authorId?.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: 'Recipe access denied' });
    await recipe.deleteOne(); res.json({ success: true, message: 'Recipe removed' });
  });
  app.post('/api/v1/recipes/match', requireAuth, async (req, res, next) => {
    try {
      const { householdId } = z.object({ householdId: z.string() }).parse(req.body);
      const member = await HouseholdMember.findOne({ householdId, userId: req.user._id, status: 'active' });
      if (!member) return res.status(403).json({ success: false, message: 'Household access denied' });
      const pantry = await PantryItem.find({ householdId, expiryDate: { $ne: null, $gt: new Date() } }).populate('ingredientId');
      const unexpired = await PantryItem.find({ householdId, $or: [{ expiryDate: null }, { expiryDate: { $gt: new Date() } }] }).populate('ingredientId');
      const available = unexpired;
      const recipes = await Recipe.find({ publicationStatus: 'published' }).populate('ingredients.ingredientId');
      const normalizedUnit = u => String(u).toLowerCase() === 'kilograms' ? 'kg' : String(u).toLowerCase() === 'grams' ? 'g' : String(u).toLowerCase();
      const compatible = (a,b) => normalizedUnit(a) === normalizedUnit(b);
      const matches = recipes.map(recipe => {
        let availableCount = 0, missing = [], insufficient = [], availableNames = [];
        for (const required of recipe.ingredients) {
          const name = (required.name || required.ingredientId?.name || '').toLower();
          const candidates = available.filter(p => p.ingredientId && (p.ingredientId.normalizedName === name || p.ingredientId.aliases?.some(a => String(a).toLower() === name)));
          if (!candidates.length) missing.push(required.name);
          else {
            const candidate = candidates.find(p => compatible(p.unit, required.unit));
            if (!candidate) missing.push(required.name);
            else if (candidate.quantity >= required.quantity) { availableCount++; availableNames.push(required.name); }
            else insufficient.push({ name: required.name, available: candidate.quantity, required: required.quantity, unit: required.unit });
          }
        }
        const matchPercentage = recipe.ingredients.length ? Math.round((availableCount / recipe.ingredients.length) * 100) : 0;
        return { recipe, matchPercentage, availableIngredients: availableNames, missingIngredients: missing, insufficientIngredients: insufficient,
          reasons: [`${availableCount} of ${recipe.ingredients.length} required ingredients are available in sufficient quantity`] };
      }).sort((a,b) => b.matchPercentage - a.matchPercentage);
      res.json({ success: true, data: matches });
    } catch (error) { next(error); }
  });
  app.post('/api/v1/recipes/:id/favourite', requireAuth, async (req, res, next) => {
    try { await RecipeFavourite.findOneAndUpdate({ userId: req.user._id, recipeId: req.params.id }, {}, { upsert: true, setDefaultsOnInsert: true }); res.status(201).json({ success: true }); }
    catch (error) { next(error); }
  });
  app.delete('/api/v1/recipes/:id/favourite', requireAuth, async (req, res) => {
    await RecipeFavourite.findOneAndDelete({ userId: req.user._id, recipeId: req.params.id }); res.json({ success: true });
  });
  app.get('/api/v1/users/me/favourites', requireAuth, async (req, res) => {
    const favourites = await RecipeFavourite.find({ userId: req.user._id }).populate('recipeId');
    res.json({ success: true, data: favourites.map(f => f.recipeId).filter(Boolean) });
  });

  app.get('/api/v1/households/:id/meal-plans', requireAuth, requireHousehold, async (req, res) => res.json({ success: true, data: await MealPlan.find({ householdId: req.householdId }).populate('meals.recipeId').sort({ weekStart: -1 }) }));
  app.post('/api/v1/households/:id/meal-plans', requireAuth, requireHousehold, async (req, res, next) => {
    try {
      const body = z.object({ weekStart: z.coerce.date(), meals: z.array(z.object({ day: z.number().min(0).max(6), slot: z.enum(['Breakfast','Lunch','Dinner','Snacks']), recipeId: z.string(), servings: z.number().positive().default(1) })) }).parse(req.body);
      const plan = await MealPlan.findOneAndUpdate({ householdId: req.householdId, weekStart: body.weekStart }, { ...body, createdBy: req.user._id }, { upsert: true, new: true, setDefaultsOnInsert: true });
      res.status(201).json({ success: true, data: plan });
    } catch (error) { next(error); }
  });
  app.patch('/api/v1/meal-plans/:id', requireAuth, async (req, res, next) => {
    try {
      const plan = await MealPlan.findById(req.params.id);
      if (!plan) return res.status(404).json({ success: false, message: 'Meal plan not found' });
      const member = await HouseholdMember.findOne({ householdId: plan.householdId, userId: req.user._id });
      if (!member) return res.status(403).json({ success: false, message: 'Household access denied' });
      Object.assign(plan, req.body); await plan.save(); res.json({ success: true, data: plan });
    } catch (error) { next(error); }
  });
  app.delete('/api/v1/meal-plans/:id', requireAuth, async (req, res) => {
    const plan = await MealPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ success: false, message: 'Meal plan not found' });
    const member = await HouseholdMember.findOne({ householdId: plan.householdId, userId: req.user._id });
    if (!member) return res.status(403).json({ success: false, message: 'Household access denied' });
    await plan.deleteOne(); res.json({ success: true, message: 'Meal plan removed' });
  });

  app.get('/api/v1/households/:id/shopping-lists', requireAuth, requireHousehold, async (req, res) => res.json({ success: true, data: await ShoppingList.find({ householdId: req.householdId }).sort({ createdAt: -1 }) }));
  app.post('/api/v1/households/:id/shopping-lists', requireAuth, requireHousehold, async (req, res, next) => {
    try {
      const body = z.object({ title: z.string().min(1).default('Grocery List'), items: z.array(z.object({ ingredientId: z.string().optional(), name: z.string(), quantity: z.number().positive(), unit: z.string(), category: z.string().optional(), purchased: z.boolean().optional() })).default([]), source: z.enum(['manual','recipe','meal-plan']).default('manual') }).parse(req.body);
      const list = await ShoppingList.create({ ...body, householdId: req.householdId });
      res.status(201).json({ success: true, data: list });
    } catch (error) { next(error); }
  });
  app.post('/api/v1/households/:id/shopping-lists/generate', requireAuth, requireHousehold, async (req, res, next) => {
    try {
      const { mealPlanId, recipeId } = z.object({ mealPlanId: z.string().optional(), recipeId: z.string().optional() }).parse(req.body);
      let requirements = [];
      if (mealPlanId) {
        const plan = await MealPlan.findById(mealPlanId).populate('meals.recipeId');
        if (!plan) return res.status(404).json({ success: false, message: 'Meal plan not found' });
        for (const meal of plan.meals) for (const ing of meal.recipeId?.ingredients || []) requirements.push({ ingredientId: ing.ingredientId, name: ing.name, quantity: ing.quantity * (meal.servings / (meal.recipeId.servings || 1)), unit: ing.unit });
      } else if (recipeId) {
        const recipe = await Recipe.findById(recipeId);
        if (!recipe) return res.status(404).json({ success: false, message: 'Recipe not found' });
        requirements = recipe.ingredients.map(i => ({ ingredientId: i.ingredientId, name: i.name, quantity: i.quantity, unit: i.unit }));
      }
      const combined = new Map();
      for (const reqItem of requirements) {
        const key = `${String(reqItem.ingredientId || reqItem.name).toLowerCase()}|${reqItem.unit}`;
        combined.set(key, { ...reqItem, quantity: (combined.get(key)?.quantity || 0) + reqItem.quantity });
      }
      const pantry = await PantryItem.find({ householdId: req.householdId }).populate('ingredientId');
      const items = [...combined.values()].map(item => {
        const available = pantry.find(p => p.ingredientId && p.ingredientId._id.toString() === String(item.ingredientId) && p.unit === item.unit);
        return { ...item, quantity: Math.max(0, item.quantity - (available?.quantity || 0)), purchased: false };
      }).filter(item => item.quantity > 0);
      const list = await ShoppingList.create({ householdId: req.householdId, title: 'Generated Grocery List', items, source: mealPlanId ? 'meal-plan' : 'recipe' });
      res.status(201).json({ success: true, data: list });
    } catch (error) { next(error); }
  });
  app.patch('/api/v1/shopping-lists/:id', requireAuth, async (req, res, next) => {
    try {
      const list = await ShoppingList.findById(req.params.id);
      if (!list) return res.status(404).json({ success: false, message: 'Shopping list not found' });
      const member = await HouseholdMember.findOne({ householdId: list.householdId, userId: req.user._id });
      if (!member) return res.status(403).json({ success: false, message: 'Household access denied' });
      Object.assign(list, req.body); await list.save(); res.json({ success: true, data: list });
    } catch (error) { next(error); }
  });
  app.delete('/api/v1/shopping-lists/:id', requireAuth, async (req, res) => {
    const list = await ShoppingList.findById(req.params.id);
    if (!list) return res.status(404).json({ success: false, message: 'Shopping list not found' });
    const member = await HouseholdMember.findOne({ householdId: list.householdId, userId: req.user._id });
    if (!member) return res.status(403).json({ success: false, message: 'Household access denied' });
    await list.deleteOne(); res.json({ success: true, message: 'Shopping list removed' });
  });
  app.post('/api/v1/shopping-lists/:id/complete-purchase', requireAuth, async (req, res, next) => {
    try {
      const list = await ShoppingList.findById(req.params.id);
      if (!list) return res.status(404).json({ success: false, message: 'Shopping list not found' });
      const member = await HouseholdMember.findOne({ householdId: list.householdId, userId: req.user._id });
      if (!member) return res.status(403).json({ success: false, message: 'Household access denied' });
      const key = z.object({ idempotencyKey: z.string().optional() }).parse(req.body).idempotencyKey;
      if (key && await InventoryTransaction.findOne({ idempotencyKey: key })) return res.json({ success: true, data: list });
      for (const item of list.items) {
        if (!item.purchased || item.processed) continue;
        let pantry;
        if (item.ingredientId) pantry = await PantryItem.findOne({ householdId: list.householdId, ingredientId: item.ingredientId, unit: item.unit });
        if (!pantry) pantry = await PantryItem.findOne({ householdId: list.householdId, 'notes': item.name });
        if (pantry) { pantry.quantity += item.quantity; await pantry.save(); }
        else if (item.ingredientId) {
          pantry = await PantryItem.create({ householdId: list.householdId, ingredientId: item.ingredientId, quantity: item.quantity, unit: item.unit, purchaseDate: new Date(), createdBy: req.user._id, storageLocation: 'Pantry shelf' });
        }
        item.processed = true;
        await InventoryTransaction.create({ householdId: list.householdId, pantryItemId: pantry?._id, transactionType: 'purchase', quantity: item.quantity, unit: item.unit, performedBy: req.user._id, idempotencyKey: key ? `${key}:${String(item.ingredientId || item.name)}` : undefined });
      }
      list.status = 'completed'; await list.save();
      res.json({ success: true, data: list });
    } catch (error) { next(error); }
  });

  app.get('/api/v1/households/:id/expenses', requireAuth, requireHousehold, async (req, res) => res.json({ success: true, data: await GroceryExpense.find({ householdId: req.householdId }).populate('ingredientId').sort({ purchaseDate: -1 }) }));
  app.post('/api/v1/households/:id/expenses', requireAuth, requireHousehold, async (req, res, next) => {
    try {
      const body = z.object({ ingredientId: z.string().optional(), category: z.string().optional(), quantity: z.number().positive().optional(), unit: z.string().optional(), amount: z.number().nonnegative(), currency: z.enum(['INR','USD','EUR','GBP']).default('INR'), storeName: z.string().optional(), purchaseDate: z.coerce.date() }).parse(req.body);
      const expense = await GroceryExpense.create({ ...body, householdId: req.householdId });
      res.status(201).json({ success: true, data: expense });
    } catch (error) { next(error); }
  });
  app.patch('/api/v1/expenses/:id', requireAuth, async (req, res) => {
    const expense = await GroceryExpense.findById(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    if (!(await HouseholdMember.findOne({ householdId: expense.householdId, userId: req.user._id }))) return res.status(403).json({ success: false, message: 'Household access denied' });
    Object.assign(expense, req.body); await expense.save(); res.json({ success: true, data: expense });
  });
  app.delete('/api/v1/expenses/:id', requireAuth, async (req, res) => {
    const expense = await GroceryExpense.findById(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    if (!(await HouseholdMember.findOne({ householdId: expense.householdId, userId: req.user._id }))) return res.status(403).json({ success: false, message: 'Household access denied' });
    await expense.deleteOne(); res.json({ success: true, message: 'Expense removed' });
  });

  app.get('/api/v1/households/:id/waste', requireAuth, requireHousehold, async (req, res) => res.json({ success: true, data: await WasteLog.find({ householdId: req.householdId }).populate('ingredientId').sort({ discardedAt: -1 }) }));
  app.post('/api/v1/households/:id/waste', requireAuth, requireHousehold, async (req, res, next) => {
    try {
      const body = z.object({ ingredientId: z.string().optional(), quantity: z.number().positive(), unit: z.string(), reason: z.enum(['Recorded date passed','Spoilage','Excess purchase','Unused leftovers','Other']), estimatedCost: z.number().nonnegative().optional(), discardedAt: z.coerce.date() }).parse(req.body);
      const log = await WasteLog.create({ ...body, householdId: req.householdId });
      res.status(201).json({ success: true, data: log });
    } catch (error) { next(error); }
  });
  app.patch('/api/v1/waste/:id', requireAuth, async (req, res) => {
    const log = await WasteLog.findById(req.params.id);
    if (!log) return res.status(404).json({ success: false, message: 'Waste log not found' });
    if (!(await HouseholdMember.findOne({ householdId: log.householdId, userId: req.user._id }))) return res.status(403).json({ success: false, message: 'Household access denied' });
    Object.assign(log, req.body); await log.save(); res.json({ success: true, data: log });
  });
  app.delete('/api/v1/waste/:id', requireAuth, async (req, res) => {
    const log = await WasteLog.findById(req.params.id);
    if (!log) return res.status(404).json({ success: false, message: 'Waste log not found' });
    if (!(await HouseholdMember.findOne({ householdId: log.householdId, userId: req.user._id }))) return res.status(403).json({ success: false, message: 'Household access denied' });
    await log.deleteOne(); res.json({ success: true, message: 'Waste log removed' });
  });

  app.get('/api/v1/households/:id/analytics/overview', requireAuth, requireHousehold, async (req, res) => {
    const [pantry, expenses, waste, plans, lists] = await Promise.all([
      PantryItem.find({ householdId: req.householdId }).populate('ingredientId'),
      GroceryExpense.find({ householdId: req.householdId }),
      WasteLog.find({ householdId: req.householdId }).populate('ingredientId'),
      MealPlan.find({ householdId: req.householdId }),
      ShoppingList.find({ householdId: req.householdId })
    ]);
    const spending = expenses.reduce((sum, e) => sum + e.amount, 0);
    const estimatedWasteCost = waste.reduce((sum, w) => sum + (w.estimatedCost || 0), 0);
    res.json({ success: true, data: { pantryItems: pantry.length, pantryQuantity: pantry.reduce((s,p) => s + p.quantity, 0), spending, estimatedWasteCost, mealSlots: plans.reduce((s,p) => s + p.meals.length, 0), shoppingCompleted: lists.filter(l => l.status === 'completed').length } });
  });
  app.get('/api/v1/households/:id/analytics/expenses', requireAuth, requireHousehold, async (req, res) => {
    const expenses = await GroceryExpense.find({ householdId: req.householdId }).sort({ purchaseDate: 1 });
    const monthly = {};
    expenses.forEach(e => { const key = e.purchaseDate.toISOString().slice(0,7); monthly[key] = (monthly[key] || 0) + e.amount; });
    res.json({ success: true, data: { monthly: Object.entries(monthly).map(([month,amount]) => ({ month, amount })) } });
  });
  app.get('/api/v1/households/:id/analytics/waste', requireAuth, requireHousehold, async (req, res) => {
    const waste = await WasteLog.find({ householdId: req.householdId }).populate('ingredientId');
    res.json({ success: true, data: { records: waste.length, estimatedCost: waste.reduce((s,w) => s + (w.estimatedCost || 0), 0), byReason: [...new Set(waste.map(w => w.reason))].map(reason => ({ reason, count: waste.filter(w => w.reason === reason).length })) } });
  });
  app.get('/api/v1/households/:id/analytics/inventory', requireAuth, requireHousehold, async (req, res) => {
    const pantry = await PantryItem.find({ householdId: req.householdId }).populate('ingredientId');
    const categories = {};
    pantry.forEach(p => { const category = p.ingredientId?.category || 'Other'; categories[category] = (categories[category] || 0) + p.quantity; });
    res.json({ success: true, data: { categories: Object.entries(categories).map(([category,quantity]) => ({ category, quantity })) } });
  });

  app.get('/api/v1/notifications', requireAuth, async (req, res) => {
    res.json({ success: true, data: await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(100) });
  });
  app.patch('/api/v1/notifications/:id/read', requireAuth, async (req, res) => {
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { isRead: true }, { new: true });
    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found' });
    res.json({ success: true, data: notification });
  });
  app.patch('/api/v1/notifications/read-all', requireAuth, async (req, res) => {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
    res.json({ success: true, message: 'All notifications marked read' });
  });
  app.delete('/api/v1/notifications/:id', requireAuth, async (req, res) => {
    await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ success: true, message: 'Notification deleted' });
  });

  app.get('/api/v1/admin/stats', requireAuth, requireAdmin, async (req, res) => res.json({ success: true, data: {
    users: await User.countDocuments(), households: await Household.countDocuments(),
    publishedRecipes: await Recipe.countDocuments({ publicationStatus: 'published' }),
    pendingRecipes: await Recipe.countDocuments({ publicationStatus: 'pending' }),
    ingredients: await Ingredient.countDocuments(), contacts: await ContactMessage.countDocuments({ status: 'new' })
  } }));
  app.get('/api/v1/admin/users', requireAuth, requireAdmin, async (req, res) => res.json({ success: true, data: await User.find().select('-passwordHash').sort({ createdAt: -1 }).limit(200) }));
  app.patch('/api/v1/admin/users/:id', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const body = z.object({ role: z.enum(['user','admin']).optional(), name: z.string().min(2).optional() }).parse(req.body);
      const user = await User.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true }).select('-passwordHash');
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });
      res.json({ success: true, data: user });
    } catch (error) { next(error); }
  });
  app.get('/api/v1/admin/recipes', requireAuth, requireAdmin, async (req, res) => res.json({ success: true, data: await Recipe.find().sort({ createdAt: -1 }).limit(200) }));
  app.patch('/api/v1/admin/recipes/:id/moderation', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const { publicationStatus } = z.object({ publicationStatus: z.enum(['draft','pending','published','rejected']) }).parse(req.body);
      const recipe = await Recipe.findByIdAndUpdate(req.params.id, { publicationStatus }, { new: true });
      if (!recipe) return res.status(404).json({ success: false, message: 'Recipe not found' });
      res.json({ success: true, data: recipe });
    } catch (error) { next(error); }
  });
  app.post('/api/v1/admin/ingredients', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const body = z.object({ name: z.string().min(1), normalizedName: z.string().min(1), aliases: z.array(z.string()).default([]), category: z.string(), supportedUnits: z.array(z.string()).default(['g','kg','ml','l','piece']) }).parse(req.body);
      const ingredient = await Ingredient.create(body);
      res.status(201).json({ success: true, data: ingredient });
    } catch (error) { next(error); }
  });
  app.patch('/api/v1/admin/ingredients/:id', requireAuth, requireAdmin, async (req, res) => res.json({ success: true, data: await Ingredient.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }) }));
  app.delete('/api/v1/admin/ingredients/:id', requireAuth, requireAdmin, async (req, res) => {
    await Ingredient.findByIdAndDelete(req.params.id); res.json({ success: true, message: 'Ingredient removed' });
  });
  app.post('/api/v1/contact', async (req, res, next) => {
    try {
      const body = z.object({ name: z.string().min(2), email: z.string().email(), subject: z.string().min(2), message: z.string().min(10) }).parse(req.body);
      await ContactMessage.create(body); res.status(201).json({ success: true, message: 'Message received' });
    } catch (error) { next(error); }
  });

  app.use((req, res) => res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` }));
  app.use((error, _req, res, _next) => {
    if (error?.name === 'ZodError') return res.status(400).json({ success: false, message: 'Validation failed', errors: error.issues });
    if (error?.code === 11000) return res.status(409).json({ success: false, message: 'A duplicate record already exists' });
    console.error(error);
    res.status(error?.status || 500).json({ success: false, message: error?.message || 'Internal server error' });
  });
  return app;
}
