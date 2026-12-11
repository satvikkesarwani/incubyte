import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { createDatabase } from '../../src/config/database';
import type Database from 'better-sqlite3';
import type { Express } from 'express';

describe('Bookings API Integration', () => {
  let tmpDir: string;
  let db: Database.Database;
  let app: Express;
  let adminToken: string;
  let user1Token: string;
  let user2Token: string;

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'booking-bookings-test-'));
    db = createDatabase(path.join(tmpDir, 'test.sqlite'));
    app = createApp(db);

    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Admin',
      email: 'admin@example.com',
      password: 'Password123!',
      role: 'admin',
    });
    adminToken = adminRes.body.token;

    const u1Res = await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'u1@example.com',
      password: 'Password123!',
    });
    user1Token = u1Res.body.token;

    const u2Res = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'u2@example.com',
      password: 'Password123!',
    });
    user2Token = u2Res.body.token;
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('books tickets, persists booking record, decreases seats, and handles cancellation', async () => {
    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-1',
        name: 'Tech Summit',
        venue: 'Expo Hall',
        category: 'conference',
        dateTime: futureDate,
        ticketPrice: 120,
        seatsAvailable: 10,
      });
    const eventId = eventRes.body.id;

    // Book 2 tickets
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.tickets).toBe(2);
    expect(bookRes.body.totalPrice).toBe(240);
    expect(bookRes.body.status).toBe('confirmed');

    // Verify seats decreased to 8
    const eventsAfterBook = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(eventsAfterBook.body[0].seatsAvailable).toBe(8);

    // User 1 sees their booking; User 2 sees none
    const myBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body).toHaveLength(1);
    expect(myBookings.body[0].event).toMatchObject({
      eventCode: 'BOOK-1',
      name: 'Tech Summit',
      venue: 'Expo Hall',
      category: 'conference',
    });

    const u2Bookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${user2Token}`);
    expect(u2Bookings.body).toHaveLength(0);

    // User 2 cannot cancel User 1's booking
    const forbiddenCancel = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(forbiddenCancel.status).toBe(403);

    // User 1 cancels booking -> seats return to 10
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('cancelled');

    const eventsAfterCancel = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(eventsAfterCancel.body[0].seatsAvailable).toBe(10);

    // Cannot cancel twice
    const secondCancel = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(secondCancel.status).toBe(400);
  });

  it('rejects invalid ticket counts and past events without changing seatsAvailable', async () => {
    const futureEvent = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-2',
        name: 'Concert',
        venue: 'Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 3,
      });

    const pastEvent = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-PAST',
        name: 'Old Concert',
        venue: 'Arena',
        category: 'concert',
        dateTime: pastDate,
        ticketPrice: 50,
        seatsAvailable: 10,
      });

    const overBook = await request(app)
      .post(`/api/events/${futureEvent.body.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 5 });
    expect(overBook.status).toBe(400);

    const zeroBook = await request(app)
      .post(`/api/events/${futureEvent.body.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 0 });
    expect(zeroBook.status).toBe(400);

    const pastBook = await request(app)
      .post(`/api/events/${pastEvent.body.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 1 });
    expect(pastBook.status).toBe(400);

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(listRes.body[0].seatsAvailable).toBe(3);

    const badIdBook = await request(app)
      .post('/api/events/abc/book')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 1 });
    expect(badIdBook.status).toBe(400);

    const badTypeBook = await request(app)
      .post(`/api/events/${futureEvent.body.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 'two' });
    expect(badTypeBook.status).toBe(400);

    const badCancelId = await request(app)
      .post('/api/bookings/xyz/cancel')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(badCancelId.status).toBe(400);
  });
});
