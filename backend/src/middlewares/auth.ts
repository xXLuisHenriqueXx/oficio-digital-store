import type { UserRole } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { verifyAccessToken } from '../utils/auth';

function parseAuthorizationHeader(req: Request): { present: boolean; token: string | null } {
  const header = req.header('authorization');
  if (!header) {
    return { present: false, token: null };
  }

  const [scheme, token] = header.trim().split(/\s+/);
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) {
    return { present: true, token: null };
  }

  return { present: true, token };
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const { present, token } = parseAuthorizationHeader(req);

  if (!present) {
    next();
    return;
  }

  if (!token) {
    next(new AppError('Token de autenticação inválido ou expirado.', 401, 'UNAUTHORIZED'));
    return;
  }

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(new AppError('Token de autenticação inválido ou expirado.', 401, 'UNAUTHORIZED'));
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const { present, token } = parseAuthorizationHeader(req);

  if (!present || !token) {
    next(new AppError('Autenticação obrigatória.', 401, 'UNAUTHORIZED'));
    return;
  }

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(new AppError('Token de autenticação inválido ou expirado.', 401, 'UNAUTHORIZED'));
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Autenticação obrigatória.', 401, 'UNAUTHORIZED'));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new AppError('Acesso negado para este perfil.', 403, 'FORBIDDEN'));
      return;
    }

    next();
  };
}
