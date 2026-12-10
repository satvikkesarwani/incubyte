import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { createDatabase } from '../../src/config/database';
import type Database from 'better-sqlite3';
import type { Express } from 'express';

describe('Auth API Integration', () => {
  let tmpDir: string;
  let db: Database.Database;
  let app: Express;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'booking-auth-test-'));
    db = createDatabase(path.join(tmpDir, 'test.sqlite'));
    app = createApp(db);
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('POST /api/auth/register creates a user and returns token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({
      name: 'Jane Doe',
      email: 'jane@example.com',
      role: 'user',
    });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('POST /api/auth/register rejects duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Jane Duplicate',
      email: 'jane@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toBeTruthy();
  });

  it('POST /api/auth/login authenticates valid user and rejects invalid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
    });

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'jane@example.com',
      password: 'Password123!',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toBeTruthy();

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'jane@example.com',
      password: 'WrongPassword',
    });
    expect(badRes.status).toBe(401);
  });

  it('rejects unauthenticated requests to protected routes with 401', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/events')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badTokenRes.status).toBe(401);
  });

  it('rejects malformed registration and login payloads with 400', async () => {
    const badReg = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123',
    });
    expect(badReg.status).toBe(400);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'not-an-email',
      password: '',
    });
    expect(badLogin.status).toBe(400);
  });
});
