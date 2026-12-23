# Deployment Guide

## Render API
Create a Render Web Service from this repository and set root directory `apps/api`. Use `npm install` as build command and `npm start` as start command. Configure `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`, and `NODE_ENV`.

## Vercel web app
Import this repository into Vercel. Set `VITE_API_URL` to the public Render API base URL ending in `/api/v1`.

## MongoDB Atlas
Create a database user and network allowlist, then configure the Atlas connection string as `MONGODB_URI`. Use separate development and production databases.

## Verification
Check `/api/v1/health`, register a test account, create a household, and add one pantry item. Confirm persistence after refresh.
