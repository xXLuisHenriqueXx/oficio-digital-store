import type { UserRole } from '@prisma/client';

export interface AuthUser {
  sub: string;
  email: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      rawBody?: Buffer;
      requestId?: string;
      user?: AuthUser;
    }
  }
}

export {};
