import { User, UserRole } from '../../types/models';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
}

export interface IUserRepository {
  create(input: CreateUserInput): User;
  findByEmail(email: string): User | null;
  findById(id: number): User | null;
}
