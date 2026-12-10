import Database from 'better-sqlite3';
import { User } from '../types/models';
import { CreateUserInput, IUserRepository } from './interfaces/IUserRepository';

/**
 * SQLite implementation of IUserRepository.
 */
export class UserRepository implements IUserRepository {
  constructor(private readonly db: Database.Database) {}

  create(_input: CreateUserInput): User {
    throw new Error('Not implemented');
  }

  findByEmail(_email: string): User | null {
    throw new Error('Not implemented');
  }

  findById(_id: number): User | null {
    throw new Error('Not implemented');
  }
}
