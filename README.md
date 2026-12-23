# PantryPilot

**Plan Better. Waste Less. Cook Smarter.**

PantryPilot is a MERN kitchen-management platform for digital pantry tracking, expiry monitoring, recipe matching, weekly meal planning, shopping lists, expense tracking, food-waste logs, household collaboration, and kitchen analytics.

## Repository

- GitHub: https://github.com/Rsynaptech/PANTRYPILOT

## Deployment status

**BLOCKED:** Public hosting requires MongoDB Atlas and Render/Vercel account credentials. No deployment URL is fabricated. Local setup is ready below, and deployment instructions are in [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md).

## Core features

- Authentication and protected role-based APIs
- Household workspaces and hashed, expiring invitations
- Pantry CRUD, consumption, restocking, and inventory transaction records
- Recorded-date expiry classification
- 50 seeded recipe records and 80-catalog target
- Explainable ingredient matching
- Weekly meal plans and shopping-list generation
- Grocery purchase and waste tracking
- Recharts-powered analytics
- Platform administration and contact messages

## Technology

React, Vite, React Router, TanStack Query, Zustand-ready state, Axios, Recharts, Lucide; Node.js, Express, Mongoose, JWT, bcrypt, Zod, Helmet, CORS; MongoDB; Vitest and Supertest.

## Local setup

Prerequisites: Node.js 20+, npm 10+, and MongoDB.

```powershell
npm install
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env
npm run seed
npm run dev
```

Frontend: `http://localhost:5173`  
API health: `http://localhost:5000/api/v1/health`

Set `MONGODB_URI`, `JWT_SECRET`, and `CORS_ORIGIN` in `apps/api/.env`. Set `VITE_API_URL` in `apps/web/.env`.

## Commands

- `npm run dev` - run frontend and API
- `npm run build` - production build
- `npm test` - API tests
- `npm run seed` - seed demonstration data

## Content and image attribution

Demo seed identities are fictional. Recipe records are concise demonstration content. Landing and seed photography is loaded from Unsplash URLs; the original images remain the property of their respective photographers and Unsplash creators.

## Security

Never commit `.env` files or credentials. JWT secrets, database URLs, and administrator credentials must be environment variables. Production seeding is blocked unless explicitly enabled.
