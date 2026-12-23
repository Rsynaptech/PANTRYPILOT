import { useEffect, useState } from 'react';
import { BrowserRouter, NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { Toaster, toast } from 'react-hot-toast';
import {
  BarChart3, Bell, ChefHat, CircleDollarSign, ClipboardList, Home, Leaf,
  LogIn, Menu, Package, Plus, Settings, ShoppingBasket, Trash2, Users, UtensilsCrossed, X
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import './index.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const api = axios.create({ baseURL: API });
api.interceptors.request.use(config => {
  const token = localStorage.getItem('pantrypilot_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
const qc = new QueryClient();

function Brand({ compact=false }) {
  return <div className={`brand ${compact?'compact':''}`}><span className="brand-mark">🥕</span><span><b>Pantry</b>Pilot</span></div>;
}
function useAuth() {
  const [user,setUser] = useState(() => JSON.parse(localStorage.getItem('pantrypilot_user') || 'null'));
  const login = (data) => { localStorage.setItem('pantrypilot_token',data.token); localStorage.setItem('pantrypilot_user',JSON.stringify(data.user)); setUser(data.user); };
  const logout = () => { localStorage.removeItem('pantrypilot_token'); localStorage.removeItem('pantrypilot_user'); setUser(null); };
  return { user, login, logout };
}
function Protected({ user, children }) { return user ? children : <Navigate to="/login" replace />; }

function PublicNav({ user }) {
  const [open,setOpen] = useState(false);
  return <header className="topbar"><Brand/><button className="menu-button" onClick={()=>setOpen(!open)} aria-label="Toggle navigation">{open?<X/>:<Menu/>}</button>
    <nav className={open?'open':''}><NavLink to="/">Home</NavLink><NavLink to="/recipes">Recipes</NavLink><NavLink to="/about">About</NavLink><NavLink to="/contact">Contact</NavLink>
    {user?<NavLink className="nav-cta" to="/app">My Kitchen</NavLink>:<><NavLink to="/login">Log in</NavLink><NavLink className="nav-cta" to="/register">Start cooking</NavLink></>}
    </nav></header>;
}

function Landing() {
  const { data } = useQuery({ queryKey:['landing-recipes'], queryFn:()=>api.get('/recipes').then(r=>r.data.data) });
  return <main>
    <section className="hero">
      <div className="hero-copy"><p className="eyebrow"><span>🍊</span> Plan better · Waste less</p><h1>Make the most of every <em>ingredient.</em></h1><p>Turn what is already in your kitchen into colorful meals, organized plans, and less food waste.</p>
        <div className="hero-actions"><NavLink className="primary" to="/register">🍽 Create your kitchen <span>→</span></NavLink><NavLink className="text-link" to="/recipes">Explore recipes</NavLink></div>
        <div className="hero-points"><span>🥬 Fresh tracking</span><span>🍋 Smart matches</span><span>🛒 Easy shopping</span></div>
      </div>
      <div className="hero-visual">
        <div className="hero-image"><img src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85" alt="Fresh vegetables and prepared dishes"/></div>
        <div className="hero-tile tile-one"><span>🍅</span><b>Tomatoes</b><small>Ready to use</small></div>
        <div className="hero-tile tile-two"><span>🥑</span><b>6 recipes</b><small>Match today</small></div>
        <div className="floating-card"><span className="floating-icon">🧺</span><div><b>Kitchen organized</b><small>Start with your pantry</small></div></div>
      </div>
    </section>
    <section className="feature-strip">
      <article><span className="feature-number">01 🍅</span><h3>Know your pantry</h3><p>See quantities, locations, and recorded expiry dates at a glance.</p></article>
      <article><span className="feature-number">02 🥗</span><h3>Cook with what you have</h3><p>Get transparent recipe matches based on ingredients already in your kitchen.</p></article>
      <article><span className="feature-number">03 🛒</span><h3>Plan with intention</h3><p>Build a weekly menu and generate one practical shopping list.</p></article>
    </section>
    <section className="ingredient-ribbon" aria-label="Popular ingredients">
      <span>🍓</span><span>🥕</span><span>🍋</span><span>🥦</span><span>🍅</span><span>🥑</span><span>🌽</span><span>🍇</span><span>🧀</span>
    </section>
    <section className="section">
      <div className="section-heading"><div><p className="eyebrow">Fresh from the kitchen</p><h2>Recipes for real life</h2></div><NavLink className="text-link" to="/recipes">View all recipes →</NavLink></div>
      <div className="recipe-grid">{(data||[]).slice(0,6).map((r,i)=><article className="recipe-card" key={r._id}><div className="recipe-image"><img src={r.image} alt={r.title}/><span>{['🍲','🥗','🍛','🥘','🍝','🥞'][i%6]} {r.mealCategory}</span></div><div className="recipe-body"><p>{r.cuisine} · {r.difficulty}</p><h3>{r.title}</h3><div><span>⏱ {r.preparationTime+r.cookingTime} min</span><NavLink to={`/recipes/${r._id}`}>View recipe</NavLink></div></div></article>)}</div>
    </section>
    <section className="food-story">
      <div className="food-story-image"><img src="https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1100&q=85" alt="Colorful fresh ingredients on a kitchen table"/></div>
      <div className="food-story-copy"><p className="eyebrow">A calmer kitchen</p><h2>One small plan can make every meal feel easier.</h2><p>Track the ingredients you own, notice what needs attention, and turn tomorrow's groceries into today's thoughtful menu.</p><div className="story-checks"><span>✓ No duplicate pantry entries</span><span>✓ Clear expiry-date indicators</span><span>✓ Shopping lists from real recipes</span></div><NavLink className="primary" to="/register">Start planning <span>→</span></NavLink></div>
    </section>
    <section className="how-section">
      <div className="section-heading"><div><p className="eyebrow">How it works</p><h2>From fridge to table</h2></div></div>
      <div className="how-grid">
        <article><span>🥬</span><b>1. Add groceries</b><p>Build a digital pantry with quantities and dates.</p></article>
        <article><span>🍳</span><b>2. Discover meals</b><p>Find recipes matched to what you have available.</p></article>
        <article><span>📅</span><b>3. Plan the week</b><p>Arrange breakfast, lunch, dinner, and snacks.</p></article>
        <article><span>🧺</span><b>4. Shop smart</b><p>Generate only the ingredients that are missing.</p></article>
      </div>
    </section>
    <section className="faq-section">
      <div><p className="eyebrow">Good to know</p><h2>Kitchen questions,<br/>answered simply.</h2></div>
      <div className="faq-list">
        <details open><summary>Does PantryPilot tell me if food is safe?</summary><p>No. It organizes recorded expiry and best-before dates. Always check food condition before use.</p></details>
        <details><summary>Can I share with my household?</summary><p>Yes. Create a household, invite members, and share authorized kitchen information.</p></details>
        <details><summary>How are recipe matches calculated?</summary><p>Matches compare your available pantry ingredients and quantities with recipe requirements.</p></details>
      </div>
    </section>
  </main>;
}

function AuthPage({ mode, auth }) {
  const navigate=useNavigate(), [loading,setLoading]=useState(false);
  const [form,setForm]=useState({name:'',email:'',password:''});
  const submit=async e=>{e.preventDefault();setLoading(true);try{const url=mode==='login'?'/auth/login':'/auth/register';const {data}=await api.post(url,form);auth.login(data.data);toast.success(mode==='login'?'Welcome back':'Kitchen created');navigate('/app');}catch(err){toast.error(err.response?.data?.message||'Unable to continue');}finally{setLoading(false)}};
  return <main className="auth-page"><div className="auth-card"><Brand/><p className="eyebrow">{mode==='login'?'Welcome back':'Start fresh'}</p><h1>{mode==='login'?'Log in to your kitchen':'Create your kitchen'}</h1>
    <form onSubmit={submit}>{mode==='register'&&<label>Name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>}<label>Email<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Password<input type="password" required minLength={mode==='register'?8:1} value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label><button className="primary full" disabled={loading}>{loading?'Please wait':mode==='login'?'Log in':'Create account'}</button></form>
    <p>{mode==='login'?'New to PantryPilot?':'Already have an account?'} <NavLink to={mode==='login'?'/register':'/login'}>{mode==='login'?'Create account':'Log in'}</NavLink></p></div></main>;
}

function Recipes() {
  const [search,setSearch]=useState('');
  const [cuisine,setCuisine]=useState('');
  const {data=[]}=useQuery({queryKey:['recipes',search,cuisine],queryFn:()=>api.get('/recipes',{params:{search,cuisine}}).then(r=>r.data.data)});
  return <main className="page"><div className="page-heading"><div><p className="eyebrow">Recipe library</p><h1>Cook with confidence</h1></div></div><div className="filters"><input placeholder="Search recipes..." value={search} onChange={e=>setSearch(e.target.value)}/><select value={cuisine} onChange={e=>setCuisine(e.target.value)}><option value="">All cuisines</option>{['Indian','Italian','Asian','Mediterranean','Mexican','Continental'].map(c=><option key={c}>{c}</option>)}</select></div>
    <div className="recipe-grid">{data.map(r=><article className="recipe-card" key={r._id}><div className="recipe-image"><img src={r.image} alt={r.title}/><span>{r.mealCategory}</span></div><div className="recipe-body"><p>{r.cuisine} · {r.difficulty}</p><h3>{r.title}</h3><div><span>{r.preparationTime+r.cookingTime} min</span><NavLink to={`/recipes/${r._id}`}>View recipe</NavLink></div></div></article>)}</div></main>;
}
function RecipeDetail({ user }) {
  const { id }=useParams();
  const {data:r}=useQuery({queryKey:['recipe',id],queryFn:()=>api.get(`/recipes/${id}`).then(x=>x.data.data)});
  if(!r)return null;
  const favourite=async()=>{try{await api.post(`/recipes/${id}/favourite`);toast.success('Saved to favourites')}catch(e){toast.error(e.response?.data?.message||'Log in to save recipes')}};
  return <main className="detail-page"><div className="detail-image"><img src={r.image} alt={r.title}/></div><div className="detail-copy"><p className="eyebrow">{r.cuisine} · {r.mealCategory}</p><h1>{r.title}</h1><p>{r.description}</p><div className="recipe-meta"><span>{r.preparationTime+r.cookingTime} min</span><span>{r.servings} servings</span><span>{r.difficulty}</span></div>{user&&<button className="primary" onClick={favourite}>Save recipe</button>}<h2>Ingredients</h2><ul>{r.ingredients.map((i,n)=><li key={n}>{i.quantity} {i.unit} · {i.name}</li>)}</ul><h2>Method</h2><ol>{r.instructions.map((i,n)=><li key={n}>{i}</li>)}</ol></div></main>;
}

function AppLayout({auth}) {
  const {user,logout}=auth;
  const nav=[['','Overview',Home],['pantry','Pantry',Package],['expiry','Expiry',Bell],['recipes','Recipes',ChefHat],['planner','Meal plan',ClipboardList],['shopping','Shopping',ShoppingBasket],['expenses','Expenses',CircleDollarSign],['waste','Food waste',Trash2],['analytics','Analytics',BarChart3],['household','Household',Users],['admin','Admin',Settings]];
  return <div className="app-shell"><aside><Brand compact/><nav>{nav.map(([p,label,Icon])=><NavLink key={p} to={p?`/app/${p}`:'/app'} end={p===''}><Icon size={18}/><span>{label}</span></NavLink>)}</nav><button className="logout" onClick={()=>{logout();}}>Log out</button></aside><div className="app-main"><header className="app-header"><div><small>My kitchen</small><b>{user?.name}</b></div><button className="avatar" aria-label="Profile">{user?.name?.[0]?.toUpper||'U'}</button></header><Routes>
    <Route index element={<Overview/>}/><Route path="pantry" element={<Pantry/>}/><Route path="expiry" element={<Expiry/>}/><Route path="recipes" element={<RecipeDiscovery/>}/><Route path="recipes/:id" element={<RecipeDetail user={user}/>}/><Route path="planner" element={<Planner/>}/><Route path="shopping" element={<Shopping/>}/><Route path="expenses" element={<Expenses/>}/><Route path="waste" element={<Waste/>}/><Route path="analytics" element={<Analytics/>}/><Route path="household" element={<Household/>}/><Route path="admin" element={<Admin auth={auth}/>}/>
  </Routes></div></div>;
}

function useHousehold() {
  const {data=[]}=useQuery({queryKey:['households'],queryFn:()=>api.get('/households').then(r=>r.data.data)});
  return data[0];
}
function Overview() {
  const household=useHousehold();
  const {data:analytics}=useQuery({queryKey:['overview',household?._id],enabled:!!household,queryFn:()=>api.get(`/households/${household._id}/analytics/overview`).then(r=>r.data.data)});
  const {data:pantry=[]}=useQuery({queryKey:['pantry',household?._id],enabled:!!household,queryFn:()=>api.get(`/households/${household._id}/pantry`).then(r=>r.data.data)});
  const {data:recipes=[]}=useQuery({queryKey:['overview-recipes'],queryFn:()=>api.get('/recipes').then(r=>r.data.data)});
  if(!household)return <main className="dashboard"><Empty title="Create your household" text="Set up a shared kitchen to start tracking groceries." action="Create household" to="/app/household"/></main>;
  return <main className="dashboard"><div className="dashboard-heading"><div><p className="eyebrow">Good to see you</p><h1>Your kitchen today</h1></div><NavLink className="primary small" to="/app/pantry"><Plus size={16}/> Add groceries</NavLink></div>
    <div className="stats-grid"><article><span><Package/></span><div><small>Pantry items</small><b>{analytics?.pantryItems||0}</b></div></article><article><span><CircleDollarSign/></span><div><small>Recorded spending</small><b>INR {analytics?.spending||0}</b></div></article><article><span><ClipboardList/></span><div><small>Planned meals</small><b>{analytics?.mealSlots||0}</b></div></article><article><span><Trash2/></span><div><small>Waste cost estimate</small><b>INR {analytics?.estimatedWasteCost||0}</b></div></article></div>
    <div className="dashboard-columns"><section><div className="card-heading"><h2>In your pantry</h2><NavLink to="/app/pantry">View all</NavLink></div><div className="pantry-preview">{pantry.slice(0,5).map(p=><div key={p._id}><span className="ingredient-dot">{p.ingredientId?.name?.[0]}</span><div><b>{p.ingredientId?.name}</b><small>{p.quantity} {p.unit} · {p.storageLocation}</small></div><span className={p.expiryDate&&new Date(p.expiryDate)<new Date(Date.now()+86400000*3)?'status warning':'status'}>{p.expiryDate?'Expiry tracked':'No expiry date'}</span></div>)}</div></section><section><div className="card-heading"><h2>Recipe ideas</h2><NavLink to="/app/recipes">Discover</NavLink></div><div className="mini-recipes">{recipes.slice(0,3).map(r=><NavLink to={`/app/recipes/${r._id}`} key={r._id}><img src={r.image} alt={r.title}/><div><b>{r.title}</b><small>{r.preparationTime+r.cookingTime} min · {r.cuisine}</small></div></NavLink>)}</div></section></div>
  </main>;
}

function Empty({title,text,action,to}) {return <div className="empty-state"><Leaf/><h2>{title}</h2><p>{text}</p>{to&&<NavLink className="primary" to={to}>{action}</NavLink>}</div>}
function Panel({title,subtitle,children,action}) {return <main className="dashboard"><div className="dashboard-heading"><div><p className="eyebrow">{subtitle}</p><h1>{title}</h1></div>{action}</div>{children}</main>}

function Pantry() {
  const household=useHousehold();
  const [search,setSearch]=useState('');
  const [category,setCategory]=useState('');
  const {data:pantry=[],refetch}=useQuery({queryKey:['pantry',household?._id,search,category],enabled:!!household,queryFn:()=>api.get(`/households/${household._id}/pantry`,{params:{search,category}}).then(r=>r.data.data)});
  const [show,setShow]=useState(false),[ingredients,setIngredients]=useState([]),[form,setForm]=useState({ingredientId:'',quantity:'',unit:'g',storageLocation:'Pantry shelf',expiryDate:''});
  useEffect(()=>{api.get('/ingredients').then(r=>setIngredients(r.data.data)).catch(()=>{})},[]);
  const add=async e=>{e.preventDefault();try{await api.post(`/households/${household._id}/pantry`,{...form,quantity:Number(form.quantity),expiryDate:form.expiryDate||undefined});toast.success('Ingredient added');setShow(false);refetch()}catch(e){toast.error(e.response?.data?.message||'Unable to add')}};
  if(!household)return <Empty title="No household yet" text="Create a household first." action="Set up household" to="/app/household"/>;
  return <Panel title="My pantry" subtitle="Inventory" action={<button className="primary small" onClick={()=>setShow(true)}><Plus size={16}/> Add ingredient</button>}>
    <div className="filters"><input placeholder="Search your pantry..." value={search} onChange={e=>setSearch(e.target.value)}/><select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{['Fruits','Vegetables','Grains','Dairy','Pulses','Spices','Beverages','Frozen foods','Bakery','Other'].map(c=><option key={c}>{c}</option>)}</select></div>
    <div className="table-card"><table><thead><tr><th>Ingredient</th><th>Category</th><th>Quantity</th><th>Expiry</th><th>Location</th><th></th></tr></thead><tbody>{pantry.map(p=><tr key={p._id}><td><b>{p.ingredientId?.name}</b></td><td>{p.ingredientId?.category}</td><td>{p.quantity} {p.unit}</td><td>{p.expiryDate?new Date(p.expiryDate).toLocaleDateString(): 'Not set'}</td><td>{p.storageLocation}</td><td><button className="icon-button" onClick={async()=>{await api.delete(`/pantry/${p._id}`);refetch()}}><Trash2 size={16}/></button></td></tr>)}</tbody></table>{pantry.length===0&&<div className="empty-table">No pantry ingredients match this view.</div>}</div>
    {show&&<div className="modal-backdrop" onMouseDown={()=>setShow(false)}><div className="modal" onMouseDown={e=>e.stopPropagation()}><h2>Add ingredient</h2><form onSubmit={add}><label>Ingredient<select required value={form.ingredientId} onChange={e=>setForm({...form,ingredientId:e.target.value})}><option value="">Select ingredient</option>{ingredients.map(i=><option value={i._id} key={i._id}>{i.name}</option>)}</select></label><label>Quantity<input type="number" min="0" step="0.01" required value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></label><label>Unit<select value={form.unit} onChange={e=>setForm({...form,unit:e.target.value})}><option>g</option><option>kg</option><option>ml</option><option>l</option><option>piece</option></select></label><label>Expiry date<input type="date" value={form.expiryDate} onChange={e=>setForm({...form,expiryDate:e.target.value})}/></label><label>Storage<select value={form.storageLocation} onChange={e=>setForm({...form,storageLocation:e.target.value})}><option>Refrigerator</option><option>Freezer</option><option>Kitchen cabinet</option><option>Pantry shelf</option><option>Other</option></select></label><button className="primary full">Add to pantry</button></form></div></div>}
  </Panel>;
}

function Expiry() {
  const household=useHousehold();
  const {data:classified=[]}=useQuery({queryKey:['expiry',household?._id],enabled:!!household,queryFn:()=>api.get(`/households/${household._id}/pantry/expiry`).then(r=>r.data.data)});
  return <Panel title="Expiry tracker" subtitle="Use by dates are based on recorded information">
    <div className="notice">Expiry tracking is an organization tool, not a guarantee of food safety. Check food condition before use.</div>
    <div className="expiry-grid">{classified.map(({item,status})=><article key={item._id} className={status==='Recorded date passed'?'expired':''}><div><span className="ingredient-dot">{item.ingredientId?.name?.[0]}</span><div><b>{item.ingredientId?.name}</b><small>{item.quantity} {item.unit}</small></div></div><span className="status">{status}</span><small>{item.expiryDate?new Date(item.expiryDate).toLocaleDateString(): 'No date recorded'}</small></article>)}</div>
  </Panel>;
}
function RecipeDiscovery() {return <main className="dashboard"><div className="dashboard-heading"><div><p className="eyebrow">Discover</p><h1>Recipes matched to your kitchen</h1></div></div><Recipes/></main>}

function Planner() {
  const household=useHousehold();
  const {data:plans=[],refetch}=useQuery({queryKey:['plans',household?._id],enabled:!!household,queryFn:()=>api.get(`/households/${household._id}/meal-plans`).then(r=>r.data.data)});
  const {data:recipes=[]}=useQuery({queryKey:['planner-recipes'],queryFn:()=>api.get('/recipes').then(r=>r.data.data)});
  const [selected,setSelected]=useState('');
  const plan=async()=>{if(!selected||!household)return;const week=new Date();week.setDate(week.getDate()-week.getDay()+1);try{await api.post(`/households/${household._id}/meal-plans`,{weekStart:week,meals:[{day:0,slot:'Dinner',recipeId:selected,servings:2}]});toast.success('Meal planned');refetch()}catch(e){toast.error(e.response?.data?.message||'Unable to plan')}};
  return <Panel title="Weekly meal planner" subtitle="Next seven days" action={<div className="inline-action"><select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a recipe</option>{recipes.map(r=><option value={r._id} key={r._id}>{r.title}</option>)}</select><button className="primary small" onClick={plan}><Plus size={16}/> Add meal</button></div>}>
    <div className="week-grid">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day,i)=><article key={day}><h3>{day}</h3>{['Breakfast','Lunch','Dinner','Snacks'].map(slot=>{const meal=plans[0]?.meals.find(m=>m.day===i&&m.slot===slot);return <div className={meal?'meal-slot filled':'meal-slot'} key={slot}><small>{slot}</small>{meal?<b>{meal.recipeId?.title||'Planned meal'}</b>:<span>—</span>}</div>})}</article>)}</div>
  </Panel>;
}
function Shopping() {
  const household=useHousehold();
  const {data:lists=[],refetch}=useQuery({queryKey:['lists',household?._id],enabled:!!household,queryFn:()=>api.get(`/households/${household._id}/shopping-lists`).then(r=>r.data.data)});
  const {data:recipes=[]}=useQuery({queryKey:['shopping-recipes'],queryFn:()=>api.get('/recipes').then(r=>r.data.data)});
  const [recipeId,setRecipeId]=useState('');
  const generate=async()=>{if(!recipeId)return toast.error('Choose a recipe');try{await api.post(`/households/${household._id}/shopping-lists/generate`,{recipeId});toast.success('Shopping list generated');refetch()}catch(e){toast.error(e.response?.data?.message||'Unable to generate')}};
  return <Panel title="Shopping lists" subtitle="Grocery planning" action={<div className="inline-action"><select value={recipeId} onChange={e=>setRecipeId(e.target.value)}><option value="">Generate from recipe</option>{recipes.map(r=><option value={r._id} key={r._id}>{r.title}</option>)}</select><button className="primary small" onClick={generate}>Generate</button></div>}>
    <div className="shopping-grid">{lists.map(list=><article className="shopping-card" key={list._id}><div className="card-heading"><h2>{list.title}</h2><span>{list.items.filter(i=>i.purchased).length}/{list.items.length} done</span></div>{list.items.map((item,i)=><label className="check-row" key={i}><input type="checkbox" checked={item.purchased} onChange={async()=>{const items=list.items.map((x,n)=>n===i?{...x,purchased:!x.purchased}:x);await api.patch(`/shopping-lists/${list._id}`,{items});refetch()}}/><span>{item.name}</span><small>{item.quantity} {item.unit}</small></label>)}</article>)}</div>
  </Panel>;
}
function Expenses() {
  const household=useHousehold();
  const {data:expenses=[],refetch}=useQuery({queryKey:['expenses',household?._id],enabled:!!household,queryFn:()=>api.get(`/households/${household._id}/expenses`).then(r=>r.data.data)});
  const [show,setShow]=useState(false),[form,setForm]=useState({storeName:'',amount:'',category:'Groceries',purchaseDate:new Date().toISOString().slice(0,10)});
  const add=async e=>{e.preventDefault();try{await api.post(`/households/${household._id}/expenses`,{...form,amount:Number(form.amount),purchaseDate:form.purchaseDate});toast.success('Expense recorded');setShow(false);refetch()}catch(e){toast.error('Unable to record expense')}};
  return <Panel title="Grocery expenses" subtitle="Recorded purchases" action={<button className="primary small" onClick={()=>setShow(true)}><Plus size={16}/> Add expense</button>}>
    <div className="table-card"><table><thead><tr><th>Date</th><th>Store</th><th>Category</th><th>Amount</th><th></th></tr></thead><tbody>{expenses.map(e=><tr key={e._id}><td>{new Date(e.purchaseDate).toLocaleDateString()}</td><td>{e.storeName||'—'}</td><td>{e.category||'Other'}</td><td><b>{e.currency||'INR'} {e.amount}</b></td><td><button className="icon-button" onClick={async()=>{await api.delete(`/expenses/${e._id}`);refetch()}}><Trash2 size={16}/></button></td></tr>)}</tbody></table></div>
    {show&&<div className="modal-backdrop" onMouseDown={()=>setShow(false)}><div className="modal" onMouseDown={e=>e.stopPropagation()}><h2>Add grocery expense</h2><form onSubmit={add}><label>Store<input required value={form.storeName} onChange={e=>setForm({...form,storeName:e.target.value})}/></label><label>Amount (INR)<input type="number" min="0" required value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{['Vegetables','Fruits','Grains','Dairy','Pulses','Groceries','Other'].map(c=><option key={c}>{c}</option>)}</select></label><label>Purchase date<input type="date" required value={form.purchaseDate} onChange={e=>setForm({...form,purchaseDate:e.target.value})}/></label><button className="primary full">Save expense</button></form></div></div>}
  </Panel>;
}

function Waste() {
  const household=useHousehold();
  const {data:logs=[],refetch}=useQuery({queryKey:['waste',household?._id],enabled:!!household,queryFn:()=>api.get(`/households/${household._id}/waste`).then(r=>r.data.data)});
  const [show,setShow]=useState(false),[form,setForm]=useState({quantity:'',unit:'g',reason:'Spoilage',discardedAt:new Date().toISOString().slice(0,10)});
  const add=async e=>{e.preventDefault();try{await api.post(`/households/${household._id}/waste`,{...form,quantity:Number(form.quantity)});toast.success('Waste log recorded');setShow(false);refetch()}catch(e){toast.error('Unable to record waste')}};
  return <Panel title="Food waste" subtitle="Waste records" action={<button className="primary small" onClick={()=>setShow(true)}><Plus size={16}/> Log waste</button>}>
    <div className="table-card"><table><thead><tr><th>Date</th><th>Ingredient</th><th>Quantity</th><th>Reason</th><th>Estimated cost</th></tr></thead><tbody>{logs.map(w=><tr key={w._id}><td>{new Date(w.discardedAt).toLocaleDateString()}</td><td>{w.ingredientId?.name||'Not specified'}</td><td>{w.quantity} {w.unit}</td><td>{w.reason}</td><td>{w.estimatedCost!=null?`INR ${w.estimatedCost}`:'Not estimated'}</td></tr>)}</tbody></table></div>
    {show&&<div className="modal-backdrop" onMouseDown={()=>setShow(false)}><div className="modal" onMouseDown={e=>e.stopPropagation()}><h2>Record discarded food</h2><form onSubmit={add}><label>Quantity<input type="number" min="0.01" required value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></label><label>Unit<select value={form.unit} onChange={e=>setForm({...form,unit:e.target.value})}><option>g</option><option>kg</option><option>ml</option><option>l</option><option>piece</option></select></label><label>Reason<select value={form.reason} onChange={e=>setForm({...form,reason:e.target.value})}>{['Recorded date passed','Spoilage','Excess purchase','Unused leftovers','Other'].map(r=><option key={r}>{r}</option>)}</select></label><label>Date<input type="date" value={form.discardedAt} onChange={e=>setForm({...form,discardedAt:e.target.value})}/></label><button className="primary full">Save waste log</button></form></div></div>}
  </Panel>;
}
function Analytics() {
  const household=useHousehold();
  const {data:overview}=useQuery({queryKey:['analytics-overview',household?._id],enabled:!!household,queryFn:()=>api.get(`/households/${household._id}/analytics/overview`).then(r=>r.data.data)});
  const {data:inventory}=useQuery({queryKey:['analytics-inventory',household?._id],enabled:!!household,queryFn:()=>api.get(`/households/${household._id}/analytics/inventory`).then(r=>r.data.data)});
  const {data:expenses}=useQuery({queryKey:['analytics-expenses',household?._id],enabled:!!household,queryFn:()=>api.get(`/households/${household._id}/analytics/expenses`).then(r=>r.data.data)});
  const colors=['#254D32','#A8B89A','#D97757','#E6C36A','#74796F','#C59A82'];
  return <Panel title="Kitchen analytics" subtitle="Based on actual recorded data"><div className="stats-grid"><article><span><Package/></span><div><small>Pantry items</small><b>{overview?.pantryItems||0}</b></div></article><article><span><CircleDollarSign/></span><div><small>Total recorded spending</small><b>INR {overview?.spending||0}</b></div></article><article><span><Trash2/></span><div><small>Waste cost estimate</small><b>INR {overview?.estimatedWasteCost||0}</b></div></article></div><div className="analytics-grid"><section><h2>Pantry by category</h2>{inventory?.categories?.length?<ResponsiveContainer width="100%" height={260}><PieChart><Pie data={inventory.categories} dataKey="quantity" nameKey="category" innerRadius={58} outerRadius={95}>{inventory.categories.map((_,i)=><Cell key={i} fill={colors[i%colors.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer>:<Empty title="No inventory data" text="Add pantry items to see category distribution."/>}</section><section><h2>Monthly spending</h2>{expenses?.monthly?.length?<ResponsiveContainer width="100%" height={260}><AreaChart data={expenses.monthly}><XAxis dataKey="month"/><YAxis/><Tooltip/><Area type="monotone" dataKey="amount" stroke="#254D32" fill="#A8B89A"/></AreaChart></ResponsiveContainer>:<Empty title="No spending data" text="Record grocery purchases to see trends."/>}</section></div></Panel>;
}
function Household() {
  const household=useHousehold();
  const {data:members=[]}=useQuery({queryKey:['members',household?._id],enabled:!!household,queryFn:()=>api.get(`/households/${household._id}/members`).then(r=>r.data.data)});
  const [name,setName]=useState(''),[email,setEmail]=useState('');
  const create=async e=>{e.preventDefault();try{await api.post('/households',{name,currency:'INR'});toast.success('Household created');window.location.reload()}catch(e){toast.error(e.response?.data?.message||'Unable to create')}};
  const invite=async e=>{e.preventDefault();try{await api.post(`/households/${household._id}/invitations`,{email});toast.success('Secure invitation created');setEmail('')}catch(e){toast.error('Unable to create invitation')}};
  if(!household)return <Panel title="Household workspace" subtitle="Your shared kitchen"><form className="simple-form" onSubmit={create}><label>Household name<input required value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. The Green Kitchen"/></label><button className="primary">Create household</button></form></Panel>;
  return <Panel title={household.name} subtitle="Household workspace"><div className="household-grid"><section><h2>Members</h2>{members.map(m=><div className="member-row" key={m._id}><span className="avatar">{m.userId?.name?.[0]||'U'}</span><div><b>{m.userId?.name}</b><small>{m.userId?.email}</small></div><span>{m.role}</span></div>)}</section><section><h2>Invite an authorized member</h2><form className="simple-form" onSubmit={invite}><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><button className="primary">Create invitation</button></form></section></div></Panel>;
}
function Admin({auth}) {
  const {data:stats}=useQuery({queryKey:['admin-stats'],queryFn:()=>api.get('/admin/stats').then(r=>r.data.data)});
  const {data:users=[]}=useQuery({queryKey:['admin-users'],queryFn:()=>api.get('/admin/users').then(r=>r.data.data)});
  if(auth.user?.role!=='admin')return <Panel title="Administrator access" subtitle="Restricted"><Empty title="Access denied" text="This workspace is available only to platform administrators."/></Panel>;
  return <Panel title="Administrator overview" subtitle="Platform management"><div className="stats-grid"><article><div><small>Users</small><b>{stats?.users||0}</b></div></article><article><div><small>Households</small><b>{stats?.households||0}</b></div></article><article><div><small>Published recipes</small><b>{stats?.publishedRecipes||0}</b></div></article><article><div><small>Pending submissions</small><b>{stats?.pendingRecipes||0}</b></div></article></div><div className="table-card"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead><tbody>{users.map(u=><tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td></tr>)}</tbody></table></div></Panel>;
}

function SimplePage({title,children}) {return <main className="static-page"><p className="eyebrow">PantryPilot</p><h1>{title}</h1>{children}</main>}
function About(){return <SimplePage title="About PantryPilot"><p>PantryPilot is a household kitchen planning platform designed to help people use ingredients thoughtfully, plan meals, and track waste.</p></SimplePage>}
function Contact(){const [sent,setSent]=useState(false),[form,setForm]=useState({name:'',email:'',subject:'',message:''});const submit=async e=>{e.preventDefault();try{await api.post('/contact',form);setSent(true)}catch(e){toast.error('Unable to send message')}};return <SimplePage title="Contact">{sent?<p>Thank you. Your message was received.</p>:<form className="simple-form" onSubmit={submit}><label>Name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Email<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Subject<input required value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})}/></label><label>Message<textarea required minLength={10} value={form.message} onChange={e=>setForm({...form,message:e.target.value})}/></label><button className="primary">Send message</button></form>}</SimplePage>}
function Privacy(){return <SimplePage title="Privacy policy"><p>PantryPilot stores account, household, inventory, and usage data only for application functionality and authorized household collaboration. Passwords are hashed and household data is protected by membership checks.</p></SimplePage>}
function NotFound(){return <SimplePage title="404 — Page not found"><NavLink className="primary" to="/">Return home</NavLink></SimplePage>}

function Footer(){return <footer><Brand/><p>Plan better. Waste less. Cook smarter.</p><div><NavLink to="/about">About</NavLink><NavLink to="/privacy">Privacy</NavLink><NavLink to="/contact">Contact</NavLink></div></footer>}

export default function App() {
  const auth=useAuth();
  return <QueryClientProvider client={qc}><BrowserRouter><PublicShell auth={auth}/><Toaster position="top-right"/></BrowserRouter></QueryClientProvider>;
}

function PublicShell({auth}) {
  return <><Routes>
    <Route path="/" element={<><PublicNav user={auth.user}/><Landing/><Footer/></>}/>
    <Route path="/recipes" element={<><PublicNav user={auth.user}/><Recipes/><Footer/></>}/>
    <Route path="/recipes/:id" element={<><PublicNav user={auth.user}/><RecipeDetail user={auth.user}/><Footer/></>}/>
    <Route path="/login" element={<><PublicNav user={auth.user}/><AuthPage mode="login" auth={auth}/></>}/>
    <Route path="/register" element={<><PublicNav user={auth.user}/><AuthPage mode="register" auth={auth}/></>}/>
    <Route path="/about" element={<><PublicNav user={auth.user}/><About/><Footer/></>}/>
    <Route path="/contact" element={<><PublicNav user={auth.user}/><Contact/><Footer/></>}/>
    <Route path="/privacy" element={<><PublicNav user={auth.user}/><Privacy/><Footer/></>}/>
    <Route path="/app/*" element={<Protected user={auth.user}><AppLayout auth={auth}/></Protected>}/>
    <Route path="*" element={<><PublicNav user={auth.user}/><NotFound/><Footer/></>}/>
  </Routes></>;
}
