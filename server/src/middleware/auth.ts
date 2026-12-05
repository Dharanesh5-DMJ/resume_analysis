import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export interface AuthRequest extends Request {
  userId?: string;
  csrfToken?: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    const err: any = new Error('Server authentication configuration is missing.');
    err.status = 500;
    console.error('JWT_SECRET environment variable is not configured.');
    throw err;
  }
  return secret;
}

export function issueCsrfToken(res: Response): string {
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie('resumeiq_csrf', token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000
  });
  return token;
}

export function issueCookie(res: Response, userId: string): string {
  const token = jwt.sign(
    { sub: userId },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' } as jwt.SignOptions
  );

  res.cookie('resumeiq_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000
  });

  return issueCsrfToken(res);
}

export function clearCookies(res: Response) {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie('resumeiq_token', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/'
  });
  res.clearCookie('resumeiq_csrf', {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/'
  });
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.resumeiq_token;
  if (!token) {
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }

  let secret: string;
  try {
    secret = getJwtSecret();
  } catch (err) {
    return next(err);
  }

  try {
    const payload = jwt.verify(token, secret) as { sub: string };
    req.userId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
}

/**
 * Validates CSRF token on state-mutating requests (POST, PUT, DELETE, PATCH).
 * Compares the request header 'X-CSRF-Token' with the 'resumeiq_csrf' cookie.
 */
export function requireCsrf(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return next();
  }

  const cookieToken = req.cookies?.resumeiq_csrf;
  const headerToken = req.headers['x-csrf-token'] as string | undefined;

  // If cookie exists, header must match
  if (!cookieToken || !headerToken) {
    return res.status(403).json({
      error: 'CSRF token missing. Please refresh the page.'
    });
  }

  if (cookieToken !== headerToken) {
    return res.status(403).json({
      error: 'Invalid CSRF token.'
    });
  }

  next();
}
