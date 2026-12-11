import fs from 'fs';
import os from 'os';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { createDatabase, initializeSchema } from '../../src/config/database';
import { AppError, BadRequestError, ForbiddenError, UnauthorizedError } from '../../src/errors/AppError';
import { adminMiddleware } from '../../src/middlewares/adminMiddleware';
import { authMiddleware } from '../../src/middlewares/authMiddleware';
import { errorMiddleware } from '../../src/middlewares/errorMiddleware';
import { EventRepository } from '../../src/repositories/EventRepository';
import { parseIdParam } from '../../src/utils/parseId';

function mockRes(): Response {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  return res as unknown as Response;
}

describe('Middlewares, Database & Utils', () => {
  it('authMiddleware rejects missing, non-Bearer, and empty Bearer headers', () => {
    const next1 = vi.fn();
    authMiddleware({ headers: {} } as Request, mockRes(), next1 as NextFunction);
    expect(next1.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);

    const next2 = vi.fn();
    authMiddleware({ headers: { authorization: 'Basic abc' } } as Request, mockRes(), next2 as NextFunction);
    expect(next2.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);

    const next3 = vi.fn();
    authMiddleware({ headers: { authorization: 'Bearer   ' } } as Request, mockRes(), next3 as NextFunction);
    expect(next3.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
  });

  it('adminMiddleware rejects missing req.user and non-admin role', () => {
    const next1 = vi.fn();
    adminMiddleware({} as Request, mockRes(), next1 as NextFunction);
    expect(next1.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);

    const next2 = vi.fn();
    adminMiddleware(
      { user: { userId: 1, email: 'a@b.com', role: 'user' } } as Request,
      mockRes(),
      next2 as NextFunction,
    );
    expect(next2.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);

    const next3 = vi.fn();
    adminMiddleware(
      { user: { userId: 1, email: 'a@b.com', role: 'admin' } } as Request,
      mockRes(),
      next3 as NextFunction,
    );
    expect(next3).toHaveBeenCalledWith();
  });

  it('errorMiddleware formats AppError and generic Error responses', () => {
    const res1 = mockRes();
    errorMiddleware(new AppError('Custom bad request', 422), {} as Request, res1, vi.fn());
    expect(res1.status).toHaveBeenCalledWith(422);
    expect(res1.json).toHaveBeenCalledWith({ error: 'Custom bad request' });

    const res2 = mockRes();
    errorMiddleware(new Error(''), {} as Request, res2, vi.fn());
    expect(res2.status).toHaveBeenCalledWith(500);
    expect(res2.json).toHaveBeenCalledWith({ error: 'Internal server error' });
  });

  it('parseIdParam handles strings, arrays, and invalid inputs', () => {
    expect(parseIdParam('42', 'event')).toBe(42);
    expect(parseIdParam(['7', '8'], 'event')).toBe(7);
    expect(() => parseIdParam('0', 'event')).toThrow(BadRequestError);
    expect(() => parseIdParam('abc', 'booking')).toThrow(BadRequestError);
    expect(() => parseIdParam(undefined, 'event')).toThrow(BadRequestError);
  });

  it('createDatabase creates nested directories and EventRepository handles edge updates', () => {
    const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'db-nested-'));
    const nestedPath = path.join(tmpBase, 'nested', 'dir', 'test.sqlite');
    const db = createDatabase(nestedPath);
    initializeSchema(db);

    const repo = new EventRepository(db);
    const ev = repo.create({
      eventCode: 'DB-1',
      name: 'DB Event',
      venue: 'Hall',
      category: 'concert',
      dateTime: new Date(Date.now() + 86400000).toISOString(),
      ticketPrice: 50,
      seatsAvailable: 5,
    });

    // Empty update returns existing event unchanged
    expect(repo.update(ev.id, {})?.id).toBe(ev.id);
    // Update missing event returns null
    expect(repo.update(9999, { name: 'Missing' })).toBeNull();
    // Adjust seats below 0 returns null
    expect(repo.adjustSeats(ev.id, -10)).toBeNull();

    db.close();
    fs.rmSync(tmpBase, { recursive: true, force: true });
  });
});
