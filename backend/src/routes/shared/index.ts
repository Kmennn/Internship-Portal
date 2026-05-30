import { Router, Response } from 'express';
import prisma from '../../lib/prisma';
import { authenticate, AuthRequest } from '../../middleware/auth';

const router = Router();
router.use(authenticate);

// Notifications for mentors
router.get('/notifications', async (req: AuthRequest, res: Response) => {
  try {
    const { sub, accountType } = req.user!;
    const recipientType = accountType === 'MENTOR' ? 'MENTOR' : 'GROUP';
    const notifications = await prisma.notification.findMany({
      where: { recipientType, recipientId: sub },
      orderBy: { createdAt: 'desc' }, take: 50,
    });
    const unreadCount = await prisma.notification.count({ where: { recipientType, recipientId: sub, read: false } });
    res.json({ success: true, data: { notifications, unreadCount } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get notifications' });
  }
});

router.post('/notifications/:id/read', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.notification.update({ where: { id: req.params.id }, data: { read: true } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to mark as read' });
  }
});

// Announcements visible to the user
router.get('/announcements', async (req: AuthRequest, res: Response) => {
  try {
    const { accountType } = req.user!;
    const where: Record<string, unknown> = {};
    if (accountType === 'MENTOR') {
      where.audience = { in: ['ALL', 'MENTORS'] };
    } else if (accountType === 'GROUP') {
      where.audience = { in: ['ALL', 'GROUPS'] };
    }
    const announcements = await prisma.announcement.findMany({ where, orderBy: { createdAt: 'desc' }, take: 20 });
    res.json({ success: true, data: announcements });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get announcements' });
  }
});

export default router;
