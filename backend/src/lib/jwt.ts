import jwt from 'jsonwebtoken';
import { config } from '../config';

interface TokenPayload {
  sub: string;
  accountType: 'ADMIN' | 'MENTOR' | 'GROUP';
}

export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiresIn,
  } as jwt.SignOptions);
}

export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
  } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): TokenPayload & { iat: number; exp: number } {
  return jwt.verify(token, config.jwt.accessSecret) as TokenPayload & {
    iat: number;
    exp: number;
  };
}

export function verifyRefreshToken(token: string): TokenPayload & { iat: number; exp: number } {
  return jwt.verify(token, config.jwt.refreshSecret) as TokenPayload & {
    iat: number;
    exp: number;
  };
}
