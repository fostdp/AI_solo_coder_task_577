import { Router, Request, Response } from 'express';
import prisma from '../config/prisma';
import { authenticateToken } from '../middleware/auth';
import { CreateBookRequest } from '../../shared/types';

const router = Router();

// 获取图书列表（公开）
router.get('/', async (req: Request, res: Response) => {
  try {
    const { category, search, status = 'available' } = req.query;
    
    const where: any = {};
    
    if (status) {
      where.status = status;
    }
    
    if (category) {
      where.category = category;
    }
    
    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: 'insensitive' } },
        { author: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const books = await prisma.book.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: books });
  } catch (error) {
    console.error('获取图书列表错误:', error);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 获取我的图书
router.get('/my', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;

    const books = await prisma.book.findMany({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: books });
  } catch (error) {
    console.error('获取我的图书错误:', error);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 获取图书详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const book = await prisma.book.findUnique({
      where: { id: parseInt(id) },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true,
          },
        },
      },
    });

    if (!book) {
      return res.status(404).json({ success: false, error: '图书不存在' });
    }

    res.json({ success: true, data: book });
  } catch (error) {
    console.error('获取图书详情错误:', error);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 发布图书
router.post('/', authenticateToken, async (req: Request<unknown, unknown, CreateBookRequest>, res: Response) => {
  try {
    const { title, author, isbn, cover, description, category } = req.body;
    const userId = req.user!.id;

    if (!title || !author) {
      return res.status(400).json({ success: false, error: '书名和作者为必填项' });
    }

    const book = await prisma.book.create({
      data: {
        title,
        author,
        isbn: isbn || undefined,
        cover: cover || undefined,
        description: description || undefined,
        category: category || undefined,
        userId,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true,
          },
        },
      },
    });

    res.status(201).json({ success: true, data: book });
  } catch (error) {
    console.error('发布图书错误:', error);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 更新图书
router.put('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, author, isbn, cover, description, category, status } = req.body;
    const userId = req.user!.id;

    // 检查图书是否存在且属于当前用户
    const existingBook = await prisma.book.findFirst({
      where: {
        id: parseInt(id),
        userId,
      },
    });

    if (!existingBook) {
      return res.status(404).json({ success: false, error: '图书不存在或无权限修改' });
    }

    const updatedBook = await prisma.book.update({
      where: { id: parseInt(id) },
      data: {
        title: title || undefined,
        author: author || undefined,
        isbn: isbn || undefined,
        cover: cover || undefined,
        description: description || undefined,
        category: category || undefined,
        status: status || undefined,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true,
          },
        },
      },
    });

    res.json({ success: true, data: updatedBook });
  } catch (error) {
    console.error('更新图书错误:', error);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 删除图书
router.delete('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    // 检查图书是否存在且属于当前用户
    const existingBook = await prisma.book.findFirst({
      where: {
        id: parseInt(id),
        userId,
      },
    });

    if (!existingBook) {
      return res.status(404).json({ success: false, error: '图书不存在或无权限删除' });
    }

    await prisma.book.delete({
      where: { id: parseInt(id) },
    });

    res.json({ success: true, message: '图书删除成功' });
  } catch (error) {
    console.error('删除图书错误:', error);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

export default router;
