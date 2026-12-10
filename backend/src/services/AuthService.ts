import { IUserRepository } from '../repositories/interfaces/IUserRepository';
import { UserRole } from '../types/models';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: UserRole;
  };
}

/**
 * Handles user registration, login, password hashing, and JWT generation.
 */
export class AuthService {
  constructor(private readonly userRepository: IUserRepository) {}

  async register(_input: RegisterInput): Promise<AuthResult> {
    throw new Error('Not implemented');
  }

  async login(_input: LoginInput): Promise<AuthResult> {
    throw new Error('Not implemented');
  }
}
