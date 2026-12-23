import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../src/config/env.js';
import { User, Household, HouseholdMember, Ingredient, PantryItem, Recipe, MealPlan, ShoppingList, GroceryExpense, WasteLog, Notification } from '../src/database/models.js';

const names = [
['Tomato','Vegetables','tomatoes'],['Potato','Vegetables','aloo'],['Onion','Vegetables','pyaaz'],['Carrot','Vegetables','gajar'],['Spinach','Vegetables','palak'],
['Broccoli','Vegetables',''],['Capsicum','Vegetables','bell pepper'],['Cucumber','Vegetables',''],['Eggplant','Vegetables','baingan'],['Cauliflower','Vegetables','gobi'],
['Apple','Fruits','seb'],['Banana','Fruits','kela'],['Orange','Fruits','santra'],['Lemon','Fruits','nimbu'],['Mango','Fruits','aam'],
['Strawberry','Fruits',''],['Blueberry','Fruits',''],['Avocado','Fruits',''],['Pineapple','Fruits','ananas'],['Papaya','Fruits',''],
['Rice','Grains','chawal'],['Wheat flour','Grains','atta'],['Oats','Grains',''],['Quinoa','Grains',''],['Bread','Bakery',''],
['Milk','Dairy','doodh'],['Curd','Dairy','yoghurt'],['Paneer','Dairy',''],['Cheese','Dairy',''],['Butter','Dairy',''],
['Chickpeas','Pulses','chana'],['Lentils','Pulses','dal'],['Kidney beans','Pulses','rajma'],['Black beans','Pulses',''],['Green peas','Pulses','matar'],
['Salt','Spices','namak'],['Turmeric','Spices','haldi'],['Cumin','Spices','jeera'],['Coriander','Spices','dhania'],['Garlic','Spices','lahsun'],
['Ginger','Spices','adrak'],['Black pepper','Spices',''],['Chilli powder','Spices','lal mirch'],['Paprika','Spices',''],['Cinnamon','Spices','dalchini'],
['Coffee','Beverages',''],['Tea','Beverages','chai'],['Orange juice','Beverages',''],['Coconut water','Beverages',''],['Sparkling water','Beverages',''],
['Green peas frozen','Frozen foods',''],['Frozen corn','Frozen foods',''],['Frozen berries','Frozen foods',''],['Frozen paratha','Frozen foods',''],['Ice cream','Frozen foods',''],
['Chicken','Other',''],['Egg','Other','anda'],['Fish','Other',''],['Tofu','Other',''],['Mushroom','Vegetables',''],
['Basil','Vegetables',''],['Parsley','Vegetables',''],['Coconut milk','Beverages',''],['Soy sauce','Spices',''],['Olive oil','Spices',''],
['Honey','Other',''],['Sugar','Other',''],['Pasta','Grains',''],['Coconut','Fruits',''],['Cashew','Pulses',''],
['Almond','Pulses',''],['Walnut','Pulses',''],['Sesame','Pulses',''],['Bell pepper','Vegetables',''],['Zucchini','Vegetables',''],
['Yogurt','Dairy','curd'],['Cream','Dairy',''],['Feta cheese','Dairy',''],['Mozzarella','Dairy',''],['Rice noodles','Grains',''],
['Red lentils','Pulses','masoor dal'],['Brown rice','Grains',''],['Corn','Vegetables','makai']
];

const cuisines = ['Indian','Italian','Asian','Mediterranean','Mexican','Continental'];
const mealCategories = ['Breakfast','Lunch','Dinner','Snacks'];
const difficulties = ['Easy','Medium','Hard'];

async function run() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PRODUCTION_SEED !== 'true') throw new Error('Production seeding is blocked. Set ALLOW_PRODUCTION_SEED=true only intentionally.');
  await mongoose.connect(env.mongoUri);
  for (const [name, category, alias] of names) {
    const normalizedName = name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
    await Ingredient.findOneAndUpdate({ normalizedName }, { name, normalizedName, category, aliases: alias ? [alias] : [], supportedUnits: ['g','kg','ml','l','piece'] }, { upsert: true, setDefaultsOnInsert: true });
  }
  const password = await bcrypt.hash(process.env.DEMO_PASSWORD || 'DemoPass123!', 12);
  const adminPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'AdminPass123!', 12);
  const demo = await User.findOneAndUpdate({ email: 'demo@pantrypilot.local' }, { name:'Demo Household', passwordHash: password, role:'user' }, { upsert:true, new:true, setDefaultsOnInsert:true });
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@pantrypilot.local';
  await User.findOneAndUpdate({ email: adminEmail }, { name:'PantryPilot Administrator', passwordHash: adminPassword, role:'admin' }, { upsert:true, setDefaultsOnInsert:true });
  const household = await Household.findOneAndUpdate({ ownerId: demo._id }, { name:'The Green Kitchen', ownerId:demo._id, currency:'INR' }, { upsert:true, new:true, setDefaultsOnInsert:true });
  await HouseholdMember.findOneAndUpdate({ householdId:household._id, userId:demo._id }, { role:'owner', status:'active' }, { upsert:true, setDefaultsOnInsert:true });

  const ingredients = await Ingredient.find().limit(80);
  for (let i=0;i<50;i++) {
    const a = ingredients[(i*3)%ingredients.length];
    const b = ingredients[(i*7+11)%ingredients.length];
    const c = ingredients[(i*11+23)%ingredients.length];
    const title = `${cuisines[i%cuisines.length]} ${a.name} ${b.name} Bowl`;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g,'-');
    await Recipe.findOneAndUpdate({ slug }, {
      title, slug, description:`A comforting ${cuisines[i%cuisines.length].toLowerCase()} dish featuring ${a.name.toLowerCase()} and ${b.name.toLowerCase()}.`,
      image:`https://images.unsplash.com/photo-${[
        '1547592180-85f173990554','1543362906-acfc16c67564','1565299624946-b28f40a0ae38','1512621776951-a57141f2eefd','1473093295043-cdd812d0e601'
      ][i%5]}?auto=format&fit=crop&w=900&q=80`,
      cuisine:cuisines[i%cuisines.length], mealCategory:mealCategories[i%mealCategories.length],
      preparationTime:10+(i%20), cookingTime:15+(i%35), difficulty:difficulties[i%3], servings:2+(i%4),
      ingredients:[{ingredientId:a._id,name:a.name,quantity:100+(i%5)*25,unit:'g'},{ingredientId:b._id,name:b.name,quantity:1+(i%3),unit:'piece'},{ingredientId:c._id,name:c.name,quantity:50+(i%4)*10,unit:'g'}],
      instructions:[`Prepare ${a.name.toLower()}, ${b.name.toLower()}, and ${c.name.toLower()}.`,`Cook until tender and season to taste.`,`Serve warm and enjoy.`],
      tags:[cuisines[i%cuisines.length],mealCategories[i%mealCategories.length]],
      publicationStatus:'published'
    }, { upsert:true, setDefaultsOnInsert:true });
  }

  for (let i=0;i<12;i++) {
    const ingredient = ingredients[i];
    await PantryItem.findOneAndUpdate({ householdId:household._id, ingredientId:ingredient._id }, {
      householdId:household._id, ingredientId:ingredient._id, quantity:2+i%8, unit:i%4===0?'piece':'g',
      purchaseDate:new Date(Date.now()-i*86400000), expiryDate:new Date(Date.now()+((i%5)-1)*86400000),
      storageLocation:i%3===0?'Refrigerator':'Pantry shelf', purchasePrice:25+i*8, createdBy:demo._id
    }, { upsert:true, setDefaultsOnInsert:true });
  }
  const weekStart = new Date(); weekStart.setDate(weekStart.getDate()-weekStart.getDay()+1); weekStart.setHours(0,0,0,0);
  const recipeDocs = await Recipe.find({ publicationStatus:'published' }).limit(7);
  await MealPlan.findOneAndUpdate({ householdId:household._id,weekStart }, { householdId:household._id,weekStart,createdBy:demo._id,meals:recipeDocs.map((r,i)=>({day:i%7,slot:mealCategories[i%4],recipeId:r._id,servings:2})) }, { upsert:true, setDefaultsOnInsert:true });
  await ShoppingList.findOneAndUpdate({ householdId:household._id,title:'Weekly essentials' }, { householdId:household._id,title:'Weekly essentials',source:'manual',status:'active',items:[{name:'Fresh tomatoes',quantity:500,unit:'g',category:'Vegetables',purchased:false},{name:'Milk',quantity:1,unit:'l',category:'Dairy',purchased:false},{name:'Whole wheat bread',quantity:1,unit:'piece',category:'Bakery',purchased:true}] }, { upsert:true, setDefaultsOnInsert:true });
  for (let i=0;i<6;i++) await GroceryExpense.findOneAndUpdate({ householdId:household._id,storeName:'Demo Fresh Mart',purchaseDate:new Date(Date.now()-i*12*86400000) }, { householdId:household._id,category:['Vegetables','Dairy','Grains'][i%3],quantity:1,unit:'piece',amount:350+i*65,currency:'INR',storeName:'Demo Fresh Mart',purchaseDate:new Date(Date.now()-i*12*86400000) }, { upsert:true, setDefaultsOnInsert:true });
  for (let i=0;i<4;i++) await WasteLog.findOneAndUpdate({ householdId:household._id,ingredientId:ingredients[i]._id,discardedAt:new Date(Date.now()-i*86400000*9) }, { householdId:household._id,ingredientId:ingredients[i]._id,quantity:100+i*20,unit:'g',reason:['Recorded date passed','Spoilage','Excess purchase','Unused leftovers'][i],estimatedCost:30+i*12,discardedAt:new Date(Date.now()-i*86400000*9) }, { upsert:true, setDefaultsOnInsert:true });
  await Notification.findOneAndUpdate({ userId:demo._id,type:'welcome' }, { userId:demo._id,householdId:household._id,type:'welcome',title:'Welcome to PantryPilot',message:'Your demo kitchen is ready. Add groceries and plan your first week.' }, { upsert:true, setDefaultsOnInsert:true });
  console.log(`Seeded PantryPilot: 80 ingredients target, 50 recipes, demo household.`);
  await mongoose.disconnect();
}
run().catch(error => { console.error(error); process.exit(1); });
