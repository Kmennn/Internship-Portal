import { Router, Response } from 'express';
import rateLimit from 'express-rate-limit';
import prisma from '../../lib/prisma';
import { comparePassword, hashPassword } from '../../lib/password';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../../lib/jwt';
import { createAuditLog } from '../../lib/audit';
import { authenticate, AuthRequest } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { loginSchema, changePasswordSchema, forgotPasswordSchema, resetPasswordSchema } from './schemas';
import { v4 as uuid } from 'uuid';
import { config } from '../../config';

const router = Router();

// Rate limit: 5 login attempts per 15 minutes per IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { success: false, error: 'Too many login attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * POST /api/auth/login
 * Single login endpoint — detects admin, mentor, or group account type.
 */
router.post('/login', validateBody(loginSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { identifier, password } = req.body;
    const ip = req.ip || req.socket.remoteAddress || null;
    const userAgent = req.headers['user-agent'] || null;

    // 1. Check admin by email
    const admin = await prisma.admin.findUnique({ where: { email: identifier } });
    if (admin) {
      const valid = await comparePassword(password, admin.passwordHash);
      if (!valid) {
        res.status(401).json({ success: false, error: 'Invalid credentials' });
        return;
      }

      const accessToken = generateAccessToken({ sub: admin.id, accountType: 'ADMIN' });
      const refreshToken = generateRefreshToken({ sub: admin.id, accountType: 'ADMIN' });

      // Update last login
      await prisma.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });

      // Create session
      await prisma.session.create({
        data: { accountType: 'ADMIN', accountId: admin.id, ip, userAgent },
      });

      await createAuditLog({
        actorType: 'ADMIN', actorId: admin.id, action: 'LOGIN',
        entityType: 'ADMIN', entityId: admin.id, ip: ip || undefined, userAgent: userAgent || undefined,
        metadata: { name: admin.name }
      });

      // Set refresh token as httpOnly cookie
      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: !config.isDev,
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        path: '/api/auth',
      });

      res.json({
        success: true,
        data: {
          accessToken,
          accountType: 'ADMIN',
          mustChangePassword: false,
          user: { id: admin.id, name: admin.name, email: admin.email },
        },
      });
      return;
    }

    // 2. Check mentor by email
    const mentor = await prisma.mentor.findUnique({ where: { email: identifier } });
    if (mentor) {
      if (mentor.status === 'DISABLED') {
        res.status(403).json({ success: false, error: 'Account is disabled. Contact admin.' });
        return;
      }

      const valid = await comparePassword(password, mentor.passwordHash);
      if (!valid) {
        res.status(401).json({ success: false, error: 'Invalid credentials' });
        return;
      }

      const accessToken = generateAccessToken({ sub: mentor.id, accountType: 'MENTOR' });
      const refreshToken = generateRefreshToken({ sub: mentor.id, accountType: 'MENTOR' });

      await prisma.mentor.update({ where: { id: mentor.id }, data: { lastLoginAt: new Date() } });

      await prisma.session.create({
        data: { accountType: 'MENTOR', accountId: mentor.id, ip, userAgent },
      });

      await createAuditLog({
        actorType: 'MENTOR', actorId: mentor.id, action: 'LOGIN',
        entityType: 'MENTOR', entityId: mentor.id, ip: ip || undefined, userAgent: userAgent || undefined,
        metadata: { name: mentor.name }
      });

      res.cookie('refreshToken', refreshToken, {
        httpOnly: true, secure: !config.isDev, sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, path: '/api/auth',
      });

      res.json({
        success: true,
        data: {
          accessToken,
          accountType: 'MENTOR',
          mustChangePassword: mentor.mustChangePassword,
          user: { id: mentor.id, name: mentor.name, email: mentor.email },
        },
      });
      return;
    }

    // 3. Check group by username
    const group = await prisma.group.findUnique({
      where: { username: identifier },
      include: { batch: { select: { id: true, name: true } } },
    });
    if (group) {
      if (group.status === 'DISABLED') {
        res.status(403).json({ success: false, error: 'Group account is disabled. Contact admin.' });
        return;
      }

      const valid = await comparePassword(password, group.passwordHash);
      if (!valid) {
        res.status(401).json({ success: false, error: 'Invalid credentials' });
        return;
      }

      const accessToken = generateAccessToken({ sub: group.id, accountType: 'GROUP' });
      const refreshToken = generateRefreshToken({ sub: group.id, accountType: 'GROUP' });

      await prisma.group.update({ where: { id: group.id }, data: { lastLoginAt: new Date() } });

      await prisma.session.create({
        data: { accountType: 'GROUP', accountId: group.id, ip, userAgent },
      });

      await createAuditLog({
        actorType: 'GROUP', actorId: group.id, action: 'LOGIN',
        entityType: 'GROUP', entityId: group.id, ip: ip || undefined, userAgent: userAgent || undefined,
        metadata: { name: group.projectTitle }
      });

      res.cookie('refreshToken', refreshToken, {
        httpOnly: true, secure: !config.isDev, sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, path: '/api/auth',
      });

      res.json({
        success: true,
        data: {
          accessToken,
          accountType: 'GROUP',
          mustChangePassword: group.mustChangePassword,
          user: { id: group.id, name: group.groupCode, username: group.username },
        },
      });
      return;
    }

    // No account found
    res.status(401).json({ success: false, error: 'Invalid credentials' });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, error: 'Login failed' });
  }
});

/**
 * POST /api/auth/refresh
 * Refresh access token using the httpOnly refresh cookie.
 */
router.post('/refresh', async (req: AuthRequest, res: Response) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      res.status(401).json({ success: false, error: 'No refresh token' });
      return;
    }

    const payload = verifyRefreshToken(token);
    const accessToken = generateAccessToken({ sub: payload.sub, accountType: payload.accountType });

    // Update session last active
    await prisma.session.updateMany({
      where: { accountType: payload.accountType, accountId: payload.sub },
      data: { lastActiveAt: new Date() },
    });

    res.json({ success: true, data: { accessToken } });
  } catch {
    res.status(401).json({ success: false, error: 'Invalid refresh token' });
  }
});

/**
 * POST /api/auth/logout
 * Clears the refresh token cookie.
 */
router.post('/logout', authenticate, async (req: AuthRequest, res: Response) => {
  res.clearCookie('refreshToken', { path: '/api/auth' });

  if (req.user) {
    await createAuditLog({
      actorType: req.user.accountType, actorId: req.user.sub, action: 'LOGOUT',
      entityType: req.user.accountType, entityId: req.user.sub,
    });
  }

  res.json({ success: true, message: 'Logged out' });
});

/**
 * POST /api/auth/change-password
 * Change password for the authenticated user.
 */
router.post('/change-password', authenticate, validateBody(changePasswordSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const { sub, accountType } = req.user!;

    let passwordHash: string | null = null;

    if (accountType === 'ADMIN') {
      const admin = await prisma.admin.findUnique({ where: { id: sub } });
      if (!admin || !(await comparePassword(currentPassword, admin.passwordHash))) {
        res.status(400).json({ success: false, error: 'Current password is incorrect' });
        return;
      }
      passwordHash = await hashPassword(newPassword);
      await prisma.admin.update({ where: { id: sub }, data: { passwordHash } });
    } else if (accountType === 'MENTOR') {
      const mentor = await prisma.mentor.findUnique({ where: { id: sub } });
      if (!mentor || !(await comparePassword(currentPassword, mentor.passwordHash))) {
        res.status(400).json({ success: false, error: 'Current password is incorrect' });
        return;
      }
      passwordHash = await hashPassword(newPassword);
      await prisma.mentor.update({
        where: { id: sub },
        data: { passwordHash, mustChangePassword: false },
      });
    } else if (accountType === 'GROUP') {
      const group = await prisma.group.findUnique({ where: { id: sub } });
      if (!group || !(await comparePassword(currentPassword, group.passwordHash))) {
        res.status(400).json({ success: false, error: 'Current password is incorrect' });
        return;
      }
      passwordHash = await hashPassword(newPassword);
      await prisma.group.update({
        where: { id: sub },
        data: { passwordHash, mustChangePassword: false },
      });
    }

    await createAuditLog({
      actorType: accountType, actorId: sub, action: 'PASSWORD_CHANGED',
      entityType: accountType, entityId: sub,
      ip: req.ip || undefined, userAgent: req.headers['user-agent'] || undefined,
    });

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ success: false, error: 'Failed to change password' });
  }
});

/**
 * POST /api/auth/forgot-password
 * Sends a password reset link via email.
 */
router.post('/forgot-password', validateBody(forgotPasswordSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { email } = req.body;

    // Check mentor
    const mentor = await prisma.mentor.findUnique({ where: { email } });
    if (mentor) {
      const token = uuid();
      await prisma.passwordResetToken.create({
        data: {
          accountType: 'MENTOR',
          accountId: mentor.id,
          token,
          expiresAt: new Date(Date.now() + config.passwordReset.expiresIn),
        },
      });
      // TODO: Send email with reset link
    }

    // Check group member emails
    const members = await prisma.groupMember.findMany({
      where: { email },
      include: { group: true },
    });

    for (const member of members) {
      const token = uuid();
      await prisma.passwordResetToken.create({
        data: {
          accountType: 'GROUP',
          accountId: member.groupId,
          token,
          expiresAt: new Date(Date.now() + config.passwordReset.expiresIn),
        },
      });
      // TODO: Send email with reset link
    }

    // Always return success to prevent email enumeration
    res.json({ success: true, message: 'If an account exists with that email, a reset link has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ success: false, error: 'Failed to process request' });
  }
});

/**
 * POST /api/auth/reset-password
 * Resets password using a valid reset token.
 */
router.post('/reset-password', validateBody(resetPasswordSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { token, newPassword } = req.body;

    const resetToken = await prisma.passwordResetToken.findUnique({ where: { token } });

    if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
      res.status(400).json({ success: false, error: 'Invalid or expired reset token' });
      return;
    }

    const passwordHash = await hashPassword(newPassword);

    if (resetToken.accountType === 'MENTOR') {
      await prisma.mentor.update({
        where: { id: resetToken.accountId },
        data: { passwordHash, mustChangePassword: false },
      });
    } else if (resetToken.accountType === 'GROUP') {
      await prisma.group.update({
        where: { id: resetToken.accountId },
        data: { passwordHash, mustChangePassword: false },
      });
    }

    // Mark token as used
    await prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    });

    await createAuditLog({
      actorType: resetToken.accountType,
      actorId: resetToken.accountId,
      action: 'PASSWORD_RESET',
      entityType: resetToken.accountType,
      entityId: resetToken.accountId,
    });

    res.json({ success: true, message: 'Password has been reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, error: 'Failed to reset password' });
  }
});

/**
 * POST /api/auth/change-password
 * Allows authenticated users to change their password.
 */
router.post('/change-password', authenticate, validateBody(changePasswordSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { sub, accountType } = req.user!;
    const { currentPassword, newPassword } = req.body;

    let existingHash: string | null = null;

    if (accountType === 'ADMIN') {
      const admin = await prisma.admin.findUnique({ where: { id: sub }, select: { passwordHash: true } });
      existingHash = admin?.passwordHash || null;
    } else if (accountType === 'MENTOR') {
      const mentor = await prisma.mentor.findUnique({ where: { id: sub }, select: { passwordHash: true } });
      existingHash = mentor?.passwordHash || null;
    } else if (accountType === 'GROUP') {
      const group = await prisma.group.findUnique({ where: { id: sub }, select: { passwordHash: true } });
      existingHash = group?.passwordHash || null;
    }

    if (!existingHash) {
      res.status(404).json({ success: false, error: 'Account not found' });
      return;
    }

    const isValid = await comparePassword(currentPassword, existingHash);
    if (!isValid) {
      res.status(400).json({ success: false, error: 'Current password is incorrect' });
      return;
    }

    const newHash = await hashPassword(newPassword);

    if (accountType === 'ADMIN') {
      await prisma.admin.update({ where: { id: sub }, data: { passwordHash: newHash } });
    } else if (accountType === 'MENTOR') {
      await prisma.mentor.update({ where: { id: sub }, data: { passwordHash: newHash, mustChangePassword: false } });
    } else if (accountType === 'GROUP') {
      await prisma.group.update({ where: { id: sub }, data: { passwordHash: newHash, mustChangePassword: false } });
    }

    await createAuditLog({
      actorType: accountType,
      actorId: sub,
      action: 'PASSWORD_CHANGED',
      entityType: accountType,
      entityId: sub,
    });

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ success: false, error: 'Failed to change password' });
  }
});

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile info.
 */
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { sub, accountType } = req.user!;

    if (accountType === 'ADMIN') {
      const admin = await prisma.admin.findUnique({
        where: { id: sub },
        select: { id: true, name: true, email: true, createdAt: true, lastLoginAt: true },
      });
      res.json({ success: true, data: { ...admin, accountType: 'ADMIN' } });
    } else if (accountType === 'MENTOR') {
      const mentor = await prisma.mentor.findUnique({
        where: { id: sub },
        select: {
          id: true, name: true, email: true, phone: true, domain: true, mentorCode: true, expertiseTags: true,
          maxGroups: true, status: true, mustChangePassword: true, createdAt: true, lastLoginAt: true,
          _count: { select: { groups: true, reviews: true } },
        },
      });
      res.json({ success: true, data: { ...mentor, accountType: 'MENTOR' } });
    } else if (accountType === 'GROUP') {
      const group = await prisma.group.findUnique({
        where: { id: sub },
        select: {
          id: true, groupCode: true, username: true, projectTitle: true, projectDescription: true,
          domain: true, problemStatement: true,
          status: true, mustChangePassword: true, createdAt: true, lastLoginAt: true,
          batch: { select: { id: true, name: true, startDate: true, endDate: true, totalWeeks: true } },
          mentor: { select: { id: true, name: true, email: true } },
          members: { orderBy: { orderIndex: 'asc' } },
        },
      });
      res.json({ success: true, data: { ...group, accountType: 'GROUP' } });
    }
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ success: false, error: 'Failed to get profile' });
  }
});

export default router;
