import { Router, Request, Response } from 'express';
import prisma from '../config/prisma';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// 更新用户信息
router.put('/profile', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { avatar, address, phone } = req.body;
    const userId = req.user!.id;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        avatar: avatar || undefined,
        address: address || undefined,
        phone: phone || undefined,
      },
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
        address: true,
        phone: true,
        createdAt: true,
      },
    });

    res.json({ success: true, data: updatedUser });
  } catch (error) {
    console.error('更新用户信息错误:', error);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

export default router;
