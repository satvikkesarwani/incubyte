import Database from 'better-sqlite3';
import { User, UserRole } from '../types/models';
import { CreateUserInput, IUserRepository } from './interfaces/IUserRepository';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

function mapRowToUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}

/**
 * SQLite implementation of IUserRepository.
 */
export class UserRepository implements IUserRepository {
  constructor(private readonly db: Database.Database) {}

  create(input: CreateUserInput): User {
    const role: UserRole = input.role ?? 'user';
    const stmt = this.db.prepare(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, ?, ?)`,
    );
    const result = stmt.run(input.name, input.email, input.passwordHash, role);
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created user');
    }
    return created;
  }

  findByEmail(email: string): User | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as UserRow | undefined;
    return row ? mapRowToUser(row) : null;
  }

  findById(id: number): User | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;
    return row ? mapRowToUser(row) : null;
  }
}
