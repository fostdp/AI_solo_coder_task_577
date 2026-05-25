import { Router, Request, Response } from 'express';
import prisma from '../config/prisma';
import { authenticateToken } from '../middleware/auth';
import { CreateExchangeRequest } from '../../shared/types';

const router = Router();

// 获取我的交换请求（包括我发起的和我收到的）
router.get('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const { status } = req.query; // 支持按状态过滤

    const where: any = {
      OR: [{ requesterId: userId }, { responderId: userId }],
    };

    if (status) {
      where.status = status;
    }

    const exchanges = await prisma.exchange.findMany({
      where,
      include: {
        requester: {
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true,
          },
        },
        responder: {
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true,
          },
        },
        requesterBook: true,
        responderBook: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: exchanges });
  } catch (error) {
    console.error('获取交换请求错误:', error);
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 发起交换请求
router.post('/', authenticateToken, async (req: Request<unknown, unknown, CreateExchangeRequest>, res: Response) => {
  try {
    const { requesterBookId, responderBookId } = req.body;
    const requesterId = req.user!.id;

    if (!requesterBookId || !responderBookId) {
      return res.status(400).json({ success: false, error: '请选择要交换的图书' });
    }

    // 不能用自己的图书和自己交换
    if (requesterBookId === responderBookId) {
      return res.status(400).json({ success: false, error: '不能和自己的图书进行交换' });
    }

    // 使用事务确保原子性
    const result = await prisma.$transaction(async (tx) => {
      // 获取请求者图书信息并验证所有权
      const requesterBook = await tx.book.findUnique({
        where: { id: requesterBookId },
      });

      if (!requesterBook) {
        throw new Error('您的图书不存在');
      }

      if (requesterBook.userId !== requesterId) {
        throw new Error('您只能用自己的图书发起交换');
      }

      if (requesterBook.status !== 'available') {
        throw new Error('您的图书当前不可交换');
      }

      // 获取响应者图书信息并验证状态
      const responderBook = await tx.book.findUnique({
        where: { id: responderBookId },
      });

      if (!responderBook) {
        throw new Error('对方图书不存在');
      }

      if (responderBook.status !== 'available') {
        throw new Error('对方图书当前不可交换');
      }

      const responderId = responderBook.userId;

      // 不能向自己发起交换
      if (requesterId === responderId) {
        throw new Error('不能向自己发起交换请求');
      }

      // 检查是否已经有相同的交换请求
      const existingExchange = await tx.exchange.findFirst({
        where: {
          OR: [
            {
              requesterId,
              requesterBookId,
              responderBookId,
              status: 'pending',
            },
            {
              requesterId: responderId,
              requesterBookId: responderBookId,
              responderBookId: requesterBookId,
              status: 'pending',
            },
          ],
        },
      });

      if (existingExchange) {
        throw new Error('已有相同的交换请求正在处理中');
      }

      // 创建交换请求
      const exchange = await tx.exchange.create({
        data: {
          requesterId,
          requesterBookId,
          responderId,
          responderBookId,
        },
        include: {
          requesterBook: true,
          responderBook: true,
        },
      });

      // 更新图书状态为交换中
      await tx.book.update({
        where: { id: requesterBookId },
        data: { status: 'exchanging' },
      });

      await tx.book.update({
        where: { id: responderBookId },
        data: { status: 'exchanging' },
      });

      return exchange;
    });

    res.status(201).json({ success: true, data: result, message: '交换请求已发送' });
  } catch (error: any) {
    console.error('发起交换请求错误:', error);
    if (error.message.includes('不存在') || error.message.includes('只能') || error.message.includes('不可交换')) {
      return res.status(400).json({ success: false, error: error.message });
    }
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 接受交换请求
router.put('/:id/accept', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    // 使用事务确保原子性
    const result = await prisma.$transaction(async (tx) => {
      // 检查交换请求是否存在
      const exchange = await tx.exchange.findUnique({
        where: { id: parseInt(id) },
      });

      if (!exchange) {
        throw new Error('交换请求不存在');
      }

      // 验证当前用户是响应者
      if (exchange.responderId !== userId) {
        throw new Error('无权限操作此交换请求');
      }

      // 不能接受自己发起的请求（双重验证）
      if (exchange.requesterId === userId) {
        throw new Error('不能接受自己发起的交换请求');
      }

      if (exchange.status !== 'pending') {
        throw new Error('该交换请求已被处理');
      }

      // 验证当前用户确实是响应者图书的拥有者
      const responderBook = await tx.book.findUnique({
        where: { id: exchange.responderBookId },
      });

      if (!responderBook || responderBook.userId !== userId) {
        throw new Error('您不是该图书的拥有者');
      }

      // 验证图书仍然是可交换状态
      if (responderBook.status !== 'exchanging') {
        throw new Error('该图书状态已变更，无法完成交换');
      }

      // 验证请求者图书状态
      const requesterBook = await tx.book.findUnique({
        where: { id: exchange.requesterBookId },
      });

      if (!requesterBook || requesterBook.status !== 'exchanging') {
        throw new Error('对方图书状态已变更，无法完成交换');
      }

      // 获取双方地址
      const [requesterUser, responderUser] = await Promise.all([
        tx.user.findUnique({ where: { id: exchange.requesterId }, select: { address: true } }),
        tx.user.findUnique({ where: { id: userId }, select: { address: true } }),
      ]);

      // 更新交换请求状态并保存地址
      const updatedExchange = await tx.exchange.update({
        where: { id: parseInt(id) },
        data: {
          status: 'accepted',
          requesterAddress: requesterUser?.address || null,
          responderAddress: responderUser?.address || null,
        },
        include: {
          requester: true,
          responder: true,
          requesterBook: true,
          responderBook: true,
        },
      });

      // 更新图书状态为已交换
      await tx.book.update({
        where: { id: exchange.requesterBookId },
        data: { status: 'exchanged' },
      });

      await tx.book.update({
        where: { id: exchange.responderBookId },
        data: { status: 'exchanged' },
      });

      return updatedExchange;
    });

    res.json({ success: true, data: result, message: '已接受交换请求，地址信息已交换' });
  } catch (error: any) {
    console.error('接受交换请求错误:', error);
    if (error.message.includes('不存在') || error.message.includes('无权限') || error.message.includes('已被处理')) {
      return res.status(400).json({ success: false, error: error.message });
    }
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

// 拒绝交换请求
router.put('/:id/reject', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    // 使用事务确保原子性
    await prisma.$transaction(async (tx) => {
      // 检查交换请求是否存在
      const exchange = await tx.exchange.findUnique({
        where: { id: parseInt(id) },
      });

      if (!exchange) {
        throw new Error('交换请求不存在');
      }

      // 验证当前用户是响应者
      if (exchange.responderId !== userId) {
        throw new Error('无权限操作此交换请求');
      }

      // 不能拒绝自己发起的请求（双重验证）
      if (exchange.requesterId === userId) {
        throw new Error('不能拒绝自己发起的交换请求');
      }

      if (exchange.status !== 'pending') {
        throw new Error('该交换请求已被处理');
      }

      // 验证当前用户确实是响应者图书的拥有者
      const responderBook = await tx.book.findUnique({
        where: { id: exchange.responderBookId },
      });

      if (!responderBook || responderBook.userId !== userId) {
        throw new Error('您不是该图书的拥有者');
      }

      // 更新交换请求状态
      await tx.exchange.update({
        where: { id: parseInt(id) },
        data: { status: 'rejected' },
      });

      // 恢复图书状态为可交换
      await tx.book.update({
        where: { id: exchange.requesterBookId },
        data: { status: 'available' },
      });

      await tx.book.update({
        where: { id: exchange.responderBookId },
        data: { status: 'available' },
      });
    });

    res.json({ success: true, message: '已拒绝交换请求' });
  } catch (error: any) {
    console.error('拒绝交换请求错误:', error);
    if (error.message.includes('不存在') || error.message.includes('无权限') || error.message.includes('已被处理')) {
      return res.status(400).json({ success: false, error: error.message });
    }
    res.status(500).json({ success: false, error: '服务器错误' });
  }
});

export default router;
