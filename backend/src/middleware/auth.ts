import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../lib/jwt';
import prisma from '../lib/prisma';

export interface AuthRequest extends Request {
  user?: {
    sub: string;
    accountType: 'ADMIN' | 'MENTOR' | 'GROUP';
    iat: number;
    exp: number;
  };
}

/**
 * Middleware that verifies the JWT access token from the Authorization header.
 * Attaches decoded payload to req.user.
 */
export async function authenticate(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, error: 'Authentication required' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = verifyAccessToken(token);
    req.user = payload;

    const allowedWithoutPasswordCheck = [
      '/api/auth/change-password',
      '/api/auth/logout',
      '/api/auth/me',
    ];
    const isAllowedRoute = allowedWithoutPasswordCheck.includes(req.originalUrl);

    if (!isAllowedRoute) {
      let mustChange = false;
      if (payload.accountType === 'MENTOR') {
        const mentor = await prisma.mentor.findUnique({
          where: { id: payload.sub },
          select: { mustChangePassword: true }
        });
        mustChange = mentor?.mustChangePassword || false;
      } else if (payload.accountType === 'GROUP') {
        const group = await prisma.group.findUnique({
          where: { id: payload.sub },
          select: { mustChangePassword: true }
        });
        mustChange = group?.mustChangePassword || false;
      }

      if (mustChange) {
        res.status(403).json({ success: false, error: 'Password change required' });
        return;
      }
    }

    next();
  } catch {
    res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
}

/**
 * Middleware factory that checks if the authenticated user has one of the allowed account types.
 */
export function authorize(...allowedTypes: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    if (!allowedTypes.includes(req.user.accountType)) {
      res.status(403).json({ success: false, error: 'Insufficient permissions' });
      return;
    }

    next();
  };
}
