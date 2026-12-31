import type { UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

const BCRYPT_ROUNDS = 10;

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export function comparePassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof (decoded as { email?: unknown }).email !== 'string' ||
    ((decoded as { role?: unknown }).role !== 'CUSTOMER' &&
      (decoded as { role?: unknown }).role !== 'ADMIN')
  ) {
    throw new Error('Token inválido.');
  }

  return {
    sub: decoded.sub,
    email: (decoded as { email: string }).email,
    role: (decoded as { role: UserRole }).role,
  };
}
