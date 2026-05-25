import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/prisma';
import { authenticateToken } from '../middleware/auth';
import { RegisterRequest, LoginRequest, AuthResponse, User } from '../../shared/types';

const router = Router();

// 注册
router.post('/register', async (req: Request<unknown, unknown, RegisterRequest>, res: Response) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ success: false, error: '请填写所有必填字段' });
    }

    // 检查用户是否已存在
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (existingUser) {
      return res.status(400).json({ success: false, error: '用户名或邮箱已存在' });
    }

    // 加密密码
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 创建用户
    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
      },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
      },
    });

    // 生成 JWT
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '7d' }
    );

    const response: AuthResponse = { token, user: user as unknown as User };
    res.json({ success: true, data: response });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 登录
router.post('/login', async (req: Request<unknown, unknown, LoginRequest>, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: '请填写邮箱和密码' });
    }

    // 查找用户
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({ success: false, error: '邮箱或密码错误' });
    }

    // 验证密码
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ success: false, error: '邮箱或密码错误' });
    }

    // 生成 JWT
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '7d' }
    );

    const { passwordHash, ...userWithoutPassword } = user;
    const response: AuthResponse = { token, user: userWithoutPassword as unknown as User };
    res.json({ success: true, data: response });
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 获取当前用户信息
router.get('/me', authenticateToken, (req: Request, res: Response) => {
  res.json({ success: true, data: req.user });
});

export default router;
