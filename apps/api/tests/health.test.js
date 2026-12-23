import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('PantryPilot API', () => {
  it('returns a healthy service response', async () => {
    const response = await request(createApp()).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ success: true, status: 'healthy', service: 'PantryPilot API' });
  });
  it('rejects an unauthenticated protected endpoint', async () => {
    const response = await request(createApp()).get('/api/v1/users/me');
    expect(response.status).toBe(401);
  });
  it('returns a 404 for unknown routes', async () => {
    const response = await request(createApp()).get('/api/v1/unknown');
    expect(response.status).toBe(404);
  });
});
