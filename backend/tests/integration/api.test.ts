import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { createDatabase } from '../../src/config/database';
import type Database from 'better-sqlite3';
import type { Express } from 'express';

describe('API Health & End-to-End Smoke Test', () => {
  let tmpDir: string;
  let db: Database.Database;
  let app: Express;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'booking-e2e-test-'));
    db = createDatabase(path.join(tmpDir, 'test.sqlite'));
    app = createApp(db);
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('GET /api/health returns 200 ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
