import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { createDatabase } from '../../src/config/database';
import type Database from 'better-sqlite3';
import type { Express } from 'express';

describe('Events API Integration', () => {
  let tmpDir: string;
  let db: Database.Database;
  let app: Express;
  let adminToken: string;
  let userToken: string;

  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'booking-events-test-'));
    db = createDatabase(path.join(tmpDir, 'test.sqlite'));
    app = createApp(db);

    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'Password123!',
      role: 'admin',
    });
    adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'Password123!',
      role: 'user',
    });
    userToken = userRes.body.token;
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('enforces admin-only access on POST, PUT, DELETE /api/events and POST /add-seats', async () => {
    const createDenied = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventCode: 'EVT-100',
        name: 'Concert',
        venue: 'Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 100,
      });
    expect(createDenied.status).toBe(403);

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-100',
        name: 'Concert',
        venue: 'Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 100,
      });
    expect(created.status).toBe(201);
    const eventId = created.body.id;

    const updateDenied = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked' });
    expect(updateDenied.status).toBe(403);

    const seatsDenied = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 10 });
    expect(seatsDenied.status).toBe(403);

    const deleteDenied = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(deleteDenied.status).toBe(403);
  });

  it('rejects duplicate event codes on create and update with 409', async () => {
    const e1 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UNIQ-1',
        name: 'Event One',
        venue: 'Hall A',
        category: 'conference',
        dateTime: futureDate,
        ticketPrice: 100,
        seatsAvailable: 50,
      });
    expect(e1.status).toBe(201);

    const dupCreate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UNIQ-1',
        name: 'Event Duplicate',
        venue: 'Hall B',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 80,
        seatsAvailable: 40,
      });
    expect(dupCreate.status).toBe(409);

    const e2 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UNIQ-2',
        name: 'Event Two',
        venue: 'Hall B',
        category: 'sports',
        dateTime: futureDate,
        ticketPrice: 60,
        seatsAvailable: 80,
      });

    const dupUpdate = await request(app)
      .put(`/api/events/${e2.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'UNIQ-1' });
    expect(dupUpdate.status).toBe(409);
  });

  it('lists upcoming events and searches by name, venue, category, date range, and price range', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-1',
        name: 'Past Gala',
        venue: 'Old Theater',
        category: 'theatre',
        dateTime: pastDate,
        ticketPrice: 25,
        seatsAvailable: 20,
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'FUT-1',
        name: 'Symphony Night',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 150,
        seatsAvailable: 80,
      });

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].eventCode).toBe('FUT-1');

    const searchRes = await request(app)
      .get('/api/events/search')
      .query({ name: 'Symphony', category: 'concert', minPrice: 100, maxPrice: 200 })
      .set('Authorization', `Bearer ${userToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body).toHaveLength(1);
    expect(searchRes.body[0].eventCode).toBe('FUT-1');
  });

  it('updates, adds seats, and deletes an event as admin', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-MOD',
        name: 'Initial Name',
        venue: 'Initial Venue',
        category: 'sports',
        dateTime: futureDate,
        ticketPrice: 40,
        seatsAvailable: 10,
      });
    const id = created.body.id;

    const updated = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Name', ticketPrice: 55 });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe('Updated Name');
    expect(updated.body.ticketPrice).toBe(55);

    const addedSeats = await request(app)
      .post(`/api/events/${id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(addedSeats.status).toBe(200);
    expect(addedSeats.body.seatsAvailable).toBe(60);

    const deleted = await request(app)
      .delete(`/api/events/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(200);

    const listAfterDelete = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listAfterDelete.body).toHaveLength(0);
  });

  it('rejects invalid search price params and invalid event IDs with 400', async () => {
    const badPrice = await request(app)
      .get('/api/events/search')
      .query({ minPrice: 'not-a-number' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(badPrice.status).toBe(400);

    const badId = await request(app)
      .put('/api/events/abc')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'X' });
    expect(badId.status).toBe(400);

    const missingEvent = await request(app)
      .delete('/api/events/9999')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(missingEvent.status).toBe(404);
  });

  it('searches by venue and date range', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SRCH-1',
        name: 'Jazz Evening',
        venue: 'Blue Note Club',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 60,
        seatsAvailable: 30,
      });

    const byVenue = await request(app)
      .get('/api/events/search')
      .query({
        venue: 'Blue Note',
        startDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        endDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byVenue.status).toBe(200);
    expect(byVenue.body).toHaveLength(1);
    expect(byVenue.body[0].eventCode).toBe('SRCH-1');
  });

  it('GET /api/events/:id returns a single event or 404 when missing', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SINGLE-1',
        name: 'Single Event',
        venue: 'Hall',
        category: 'theatre',
        dateTime: futureDate,
        ticketPrice: 45,
        seatsAvailable: 20,
      });

    const found = await request(app)
      .get(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(found.status).toBe(200);
    expect(found.body.eventCode).toBe('SINGLE-1');

    const missing = await request(app)
      .get('/api/events/9999')
      .set('Authorization', `Bearer ${userToken}`);
    expect(missing.status).toBe(404);
  });

  it('rejects invalid create, update, add-seats payloads and maxPrice filter with 400', async () => {
    const badCreate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: '' });
    expect(badCreate.status).toBe(400);

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'VAL-1',
        name: 'Valid Event',
        venue: 'Hall',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 40,
        seatsAvailable: 10,
      });

    const badUpdate = await request(app)
      .put(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: -10 });
    expect(badUpdate.status).toBe(400);

    const badSeats = await request(app)
      .post(`/api/events/${created.body.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: -5 });
    expect(badSeats.status).toBe(400);

    const badMaxPrice = await request(app)
      .get('/api/events/search')
      .query({ maxPrice: 'invalid' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(badMaxPrice.status).toBe(400);

    const badGetId = await request(app)
      .get('/api/events/not-an-id')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badGetId.status).toBe(400);
  });
});
