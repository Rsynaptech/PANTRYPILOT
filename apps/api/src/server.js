import mongoose from 'mongoose';
import { env } from './config/env.js';
import { createApp } from './app.js';

async function start() {
  await mongoose.connect(env.mongoUri);
  const app = createApp();
  app.listen(env.port, () => console.log(`PantryPilot API listening on port ${env.port}`));
}
start().catch(error => { console.error('Failed to start API', error); process.exit(1); });
