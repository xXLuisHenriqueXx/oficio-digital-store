import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../../src/errors/AppError';
import { optionalAuth, requireAuth, requireRole } from '../../src/middlewares/auth';
import {
  comparePassword,
  hashPassword,
  signAccessToken,
  verifyAccessToken,
} from '../../src/utils/auth';

function createMockReq(authHeader?: string): Request {
  return {
    header: (name: string) =>
      name.toLowerCase() === 'authorization' ? authHeader : undefined,
  } as unknown as Request;
}

describe('auth utilities', () => {
  it('hashes and verifies passwords with bcrypt', async () => {
    const hash = await hashPassword('SenhaForte@123');
    const secondHash = await hashPassword('SenhaForte@123');

    expect(hash).not.toBe('SenhaForte@123');
    expect(hash).not.toBe(secondHash);
    expect(await comparePassword('SenhaForte@123', hash)).toBe(true);
    expect(await comparePassword('SenhaErrada@123', hash)).toBe(false);
  });

  it('signs and verifies access JWTs and rejects tampered tokens', () => {
    const token = signAccessToken({
      sub: 'user-123',
      email: 'cliente@exemplo.com',
      role: 'CUSTOMER',
    });

    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('user-123');
    expect(decoded.email).toBe('cliente@exemplo.com');
    expect(decoded.role).toBe('CUSTOMER');

    const parts = token.split('.');
    const tampered = `${parts[0]}.${parts[1]}.invalidsignature`;
    expect(() => verifyAccessToken(tampered)).toThrow();
    expect(() => verifyAccessToken('not-a-jwt')).toThrow();
  });
});

describe('auth and RBAC middlewares', () => {
  const res = {} as Response;

  it('optionalAuth allows missing header, attaches valid user, and rejects invalid token with 401', () => {
    const nextNoHeader = vi.fn<NextFunction>();
    const reqNoHeader = createMockReq();
    optionalAuth(reqNoHeader, res, nextNoHeader);
    expect(nextNoHeader).toHaveBeenCalledWith();
    expect(reqNoHeader.user).toBeUndefined();

    const token = signAccessToken({
      sub: 'u-1',
      email: 'a@b.com',
      role: 'CUSTOMER',
    });
    const nextValid = vi.fn<NextFunction>();
    const reqValid = createMockReq(`Bearer ${token}`);
    optionalAuth(reqValid, res, nextValid);
    expect(nextValid).toHaveBeenCalledWith();
    expect(reqValid.user).toEqual({ sub: 'u-1', email: 'a@b.com', role: 'CUSTOMER' });

    const nextInvalid = vi.fn<NextFunction>();
    optionalAuth(createMockReq('Bearer invalid.token.here'), res, nextInvalid);
    const err = nextInvalid.mock.calls[0]?.[0];
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).statusCode).toBe(401);
  });

  it('requireAuth rejects missing token with 401 and accepts valid Bearer token', () => {
    const nextMissing = vi.fn<NextFunction>();
    requireAuth(createMockReq(), res, nextMissing);
    expect((nextMissing.mock.calls[0]?.[0] as AppError).statusCode).toBe(401);

    const token = signAccessToken({
      sub: 'u-2',
      email: 'admin@b.com',
      role: 'ADMIN',
    });
    const nextValid = vi.fn<NextFunction>();
    const reqValid = createMockReq(`Bearer ${token}`);
    requireAuth(reqValid, res, nextValid);
    expect(nextValid).toHaveBeenCalledWith();
    expect(reqValid.user?.role).toBe('ADMIN');
  });

  it('requireRole enforces allowed roles with 403 FORBIDDEN', () => {
    const adminOnly = requireRole('ADMIN');

    const reqCustomer = createMockReq();
    reqCustomer.user = { sub: 'u-1', email: 'c@b.com', role: 'CUSTOMER' };
    const nextForbidden = vi.fn<NextFunction>();
    adminOnly(reqCustomer, res, nextForbidden);
    const err = nextForbidden.mock.calls[0]?.[0] as AppError;
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('FORBIDDEN');

    const reqAdmin = createMockReq();
    reqAdmin.user = { sub: 'u-2', email: 'a@b.com', role: 'ADMIN' };
    const nextAllowed = vi.fn<NextFunction>();
    adminOnly(reqAdmin, res, nextAllowed);
    expect(nextAllowed).toHaveBeenCalledWith();
  });
});
