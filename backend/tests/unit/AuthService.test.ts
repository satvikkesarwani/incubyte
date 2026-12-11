import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictError, UnauthorizedError } from '../../src/errors/AppError';
import { CreateUserInput, IUserRepository } from '../../src/repositories/interfaces/IUserRepository';
import { AuthService } from '../../src/services/AuthService';
import { User } from '../../src/types/models';

function createMockUserRepo(): IUserRepository {
  const users: User[] = [];
  let nextId = 1;

  return {
    create: vi.fn((input: CreateUserInput): User => {
      const user: User = {
        id: nextId++,
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role ?? 'user',
        createdAt: new Date().toISOString(),
      };
      users.push(user);
      return user;
    }),
    findByEmail: vi.fn((email: string): User | null => {
      return users.find((u) => u.email === email) ?? null;
    }),
    findById: vi.fn((id: number): User | null => {
      return users.find((u) => u.id === id) ?? null;
    }),
  };
}

describe('AuthService', () => {
  let userRepo: IUserRepository;
  let authService: AuthService;

  beforeEach(() => {
    userRepo = createMockUserRepo();
    authService = new AuthService(userRepo);
  });

  it('registers a new user with hashed password and returns a JWT token', async () => {
    const result = await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(result.token).toBeTruthy();
    expect(result.user).toEqual({
      id: 1,
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user',
    });
    expect(userRepo.create).toHaveBeenCalledTimes(1);
    const savedInput = vi.mocked(userRepo.create).mock.calls[0][0];
    expect(savedInput.passwordHash).not.toBe('Password123!');
  });

  it('rejects duplicate email registration with ConflictError', async () => {
    await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    await expect(
      authService.register({
        name: 'Alice 2',
        email: 'alice@example.com',
        password: 'OtherPassword!',
      }),
    ).rejects.toThrow(ConflictError);
  });

  it('logs in an existing user with valid credentials and returns a JWT', async () => {
    await authService.register({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Secret123!',
    });

    const result = await authService.login({
      email: 'bob@example.com',
      password: 'Secret123!',
    });

    expect(result.token).toBeTruthy();
    expect(result.user.email).toBe('bob@example.com');
    expect(result.user.role).toBe('user');
  });

  it('rejects login with invalid password or unknown email', async () => {
    await authService.register({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Secret123!',
    });

    await expect(
      authService.login({ email: 'bob@example.com', password: 'wrong' }),
    ).rejects.toThrow(UnauthorizedError);

    await expect(
      authService.login({ email: 'unknown@example.com', password: 'Secret123!' }),
    ).rejects.toThrow(UnauthorizedError);
  });

  it('rejects registration with blank name or short password', async () => {
    await expect(
      authService.register({ name: '   ', email: 'a@example.com', password: 'Password123!' }),
    ).rejects.toThrow();

    await expect(
      authService.register({ name: 'Alice', email: 'a@example.com', password: '123' }),
    ).rejects.toThrow();
  });
});
