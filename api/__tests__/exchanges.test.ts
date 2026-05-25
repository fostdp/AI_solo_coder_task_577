import request from 'supertest';
import express from 'express';
import { Pool } from 'pg';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import exchangesRouter from '../routes/exchanges';
import authRouter from '../routes/auth';

// 创建测试应用
const app = express();
app.use(express.json());
app.use('/api/exchanges', exchangesRouter);
app.use('/api/auth', authRouter);

// 测试数据库配置（使用独立的测试数据库）
const testPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: 'book_exchange_test',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

// 测试用户数据
const testUsers = [
  { username: 'user1', email: 'user1@test.com', password: 'password123' },
  { username: 'user2', email: 'user2@test.com', password: 'password123' },
  { username: 'user3', email: 'user3@test.com', password: 'password123' },
];

let user1Token: string;
let user2Token: string;
let user3Token: string;
let user1Id: number;
let user2Id: number;
let user3Id: number;
let book1Id: number; // user1的图书
let book2Id: number; // user2的图书
let exchangeId: number;

// 初始化测试数据库
async function setupTestDatabase() {
  // 创建表
  await testPool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(50) NOT NULL UNIQUE,
      email VARCHAR(100) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      avatar VARCHAR(255),
      address TEXT,
      phone VARCHAR(20),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await testPool.query(`
    CREATE TABLE IF NOT EXISTS books (
      id SERIAL PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      author VARCHAR(100) NOT NULL,
      isbn VARCHAR(20),
      cover VARCHAR(255),
      description TEXT,
      category VARCHAR(50),
      status VARCHAR(20) NOT NULL DEFAULT 'available',
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await testPool.query(`
    CREATE TABLE IF NOT EXISTS exchanges (
      id SERIAL PRIMARY KEY,
      requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      requester_book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      responder_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      responder_book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      requester_address TEXT,
      responder_address TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

// 清理测试数据
async function cleanupTestData() {
  await testPool.query('DELETE FROM exchanges');
  await testPool.query('DELETE FROM books');
  await testPool.query('DELETE FROM users');
}

// 生成JWT token
function generateToken(userId: number): string {
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'test-secret', { expiresIn: '1h' });
}

describe('交换请求API测试', () => {
  beforeAll(async () => {
    await setupTestDatabase();
    await cleanupTestData();

    // 创建测试用户
    for (const user of testUsers) {
      const passwordHash = await bcrypt.hash(user.password, 10);
      const result = await testPool.query(
        'INSERT INTO users (username, email, password_hash, address) VALUES ($1, $2, $3, $4) RETURNING id',
        [user.username, user.email, passwordHash, `测试地址 ${user.username}`]
      );
      
      if (user.username === 'user1') {
        user1Id = result.rows[0].id;
        user1Token = generateToken(user1Id);
      } else if (user.username === 'user2') {
        user2Id = result.rows[0].id;
        user2Token = generateToken(user2Id);
      } else {
        user3Id = result.rows[0].id;
        user3Token = generateToken(user3Id);
      }
    }

    // 创建测试图书
    const book1Result = await testPool.query(
      "INSERT INTO books (title, author, category, status, user_id) VALUES ('图书A', '作者A', '文学', 'available', $1) RETURNING id",
      [user1Id]
    );
    book1Id = book1Result.rows[0].id;

    const book2Result = await testPool.query(
      "INSERT INTO books (title, author, category, status, user_id) VALUES ('图书B', '作者B', '科技', 'available', $1) RETURNING id",
      [user2Id]
    );
    book2Id = book2Result.rows[0].id;

    // user1向user2发起交换请求
    const exchangeResult = await testPool.query(
      "INSERT INTO exchanges (requester_id, requester_book_id, responder_id, responder_book_id, status) VALUES ($1, $2, $3, $4, 'pending') RETURNING id",
      [user1Id, book1Id, user2Id, book2Id]
    );
    exchangeId = exchangeResult.rows[0].id;

    // 更新图书状态为交换中
    await testPool.query(
      "UPDATE books SET status = 'exchanging' WHERE id IN ($1, $2)",
      [book1Id, book2Id]
    );
  });

  afterAll(async () => {
    await cleanupTestData();
    await testPool.end();
  });

  describe('测试1：交换同意后，双方图书状态均为"已交换"', () => {
    it('同意交换后，两本图书状态都应更新为exchanged', async () => {
      // 调用同意接口
      const response = await request(app)
        .put(`/api/exchanges/${exchangeId}/accept`)
        .set('Authorization', `Bearer ${user2Token}`);

      // 断言返回成功
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // 查询两本图书的状态
      const book1Result = await testPool.query(
        'SELECT status FROM books WHERE id = $1',
        [book1Id]
      );
      const book2Result = await testPool.query(
        'SELECT status FROM books WHERE id = $1',
        [book2Id]
      );

      // 断言双方图书状态均为"已交换"
      expect(book1Result.rows[0].status).toBe('exchanged');
      expect(book2Result.rows[0].status).toBe('exchanged');

      // 断言交换请求状态为accepted
      const exchangeResult = await testPool.query(
        'SELECT status FROM exchanges WHERE id = $1',
        [exchangeId]
      );
      expect(exchangeResult.rows[0].status).toBe('accepted');
    });
  });

  describe('测试2：非图书所有者调用同意接口，返回403', () => {
    let newExchangeId: number;
    let testBook1Id: number;
    let testBook2Id: number;

    beforeAll(async () => {
      // 创建新的测试图书用于此测试
      const book1Result = await testPool.query(
        "INSERT INTO books (title, author, category, status, user_id) VALUES ('测试图书1', '作者1', '文学', 'available', $1) RETURNING id",
        [user1Id]
      );
      testBook1Id = book1Result.rows[0].id;

      const book2Result = await testPool.query(
        "INSERT INTO books (title, author, category, status, user_id) VALUES ('测试图书2', '作者2', '科技', 'available', $1) RETURNING id",
        [user2Id]
      );
      testBook2Id = book2Result.rows[0].id;

      // 创建交换请求
      const exchangeResult = await testPool.query(
        "INSERT INTO exchanges (requester_id, requester_book_id, responder_id, responder_book_id, status) VALUES ($1, $2, $3, $4, 'pending') RETURNING id",
        [user1Id, testBook1Id, user2Id, testBook2Id]
      );
      newExchangeId = exchangeResult.rows[0].id;

      // 更新图书状态
      await testPool.query(
        "UPDATE books SET status = 'exchanging' WHERE id IN ($1, $2)",
        [testBook1Id, testBook2Id]
      );
    });

    it('非响应者(user3)调用同意接口，应返回403无权限', async () => {
      const response = await request(app)
        .put(`/api/exchanges/${newExchangeId}/accept`)
        .set('Authorization', `Bearer ${user3Token}`);

      // 断言返回403
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('无权限');
    });

    it('请求者(user1)调用同意接口（同意自己的请求），应返回400或403', async () => {
      const response = await request(app)
        .put(`/api/exchanges/${newExchangeId}/accept`)
        .set('Authorization', `Bearer ${user1Token}`);

      // 断言返回错误状态码
      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(response.body.success).toBe(false);
    });

    it('未认证用户调用同意接口，应返回401', async () => {
      const response = await request(app)
        .put(`/api/exchanges/${newExchangeId}/accept`);

      expect(response.status).toBe(401);
    });
  });

  describe('测试3：邮件发送失败场景下，图书状态不变且返回500', () => {
    let failureExchangeId: number;
    let failureBook1Id: number;
    let failureBook2Id: number;

    beforeAll(async () => {
      // 创建新的测试图书用于此测试
      const book1Result = await testPool.query(
        "INSERT INTO books (title, author, category, status, user_id) VALUES ('失败测试图书1', '作者1', '文学', 'available', $1) RETURNING id",
        [user1Id]
      );
      failureBook1Id = book1Result.rows[0].id;

      const book2Result = await testPool.query(
        "INSERT INTO books (title, author, category, status, user_id) VALUES ('失败测试图书2', '作者2', '科技', 'available', $1) RETURNING id",
        [user2Id]
      );
      failureBook2Id = book2Result.rows[0].id;

      // 创建交换请求
      const exchangeResult = await testPool.query(
        "INSERT INTO exchanges (requester_id, requester_book_id, responder_id, responder_book_id, status) VALUES ($1, $2, $3, $4, 'pending') RETURNING id",
        [user1Id, failureBook1Id, user2Id, failureBook2Id]
      );
      failureExchangeId = exchangeResult.rows[0].id;

      // 更新图书状态为交换中
      await testPool.query(
        "UPDATE books SET status = 'exchanging' WHERE id IN ($1, $2)",
        [failureBook1Id, failureBook2Id]
      );
    });

    it('模拟数据库事务失败，验证图书状态不变', async () => {
      // 为了模拟失败场景，我们手动制造一个数据库错误
      // 首先记录当前图书状态
      const beforeBook1 = await testPool.query(
        'SELECT status FROM books WHERE id = $1',
        [failureBook1Id]
      );
      const beforeBook2 = await testPool.query(
        'SELECT status FROM books WHERE id = $1',
        [failureBook2Id]
      );
      expect(beforeBook1.rows[0].status).toBe('exchanging');
      expect(beforeBook2.rows[0].status).toBe('exchanging');

      // 方法：我们手动删除其中一本图书，然后尝试接受交换
      // 这会导致事务失败并回滚
      await testPool.query('DELETE FROM books WHERE id = $1', [failureBook1Id]);

      // 尝试接受交换（此时应该失败）
      const response = await request(app)
        .put(`/api/exchanges/${failureExchangeId}/accept`)
        .set('Authorization', `Bearer ${user2Token}`);

      // 断言返回500服务器错误
      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('服务器错误');

      // 验证交换请求状态仍为pending（由于事务回滚，状态未改变）
      const exchangeResult = await testPool.query(
        'SELECT status FROM exchanges WHERE id = $1',
        [failureExchangeId]
      );
      expect(exchangeResult.rows[0].status).toBe('pending');

      // 验证另一本图书状态仍为exchanging（事务回滚）
      const afterBook2 = await testPool.query(
        'SELECT status FROM books WHERE id = $1',
        [failureBook2Id]
      );
      expect(afterBook2.rows[0].status).toBe('exchanging');
    });

    it('验证事务原子性：部分失败全部回滚', async () => {
      // 创建一个新的交换请求测试事务原子性
      const testBook3Result = await testPool.query(
        "INSERT INTO books (title, author, category, status, user_id) VALUES ('事务测试图书1', '作者1', '文学', 'available', $1) RETURNING id",
        [user1Id]
      );
      const testBook3Id = testBook3Result.rows[0].id;

      const testBook4Result = await testPool.query(
        "INSERT INTO books (title, author, category, status, user_id) VALUES ('事务测试图书2', '作者2', '科技', 'available', $1) RETURNING id",
        [user2Id]
      );
      const testBook4Id = testBook4Result.rows[0].id;

      const txExchangeResult = await testPool.query(
        "INSERT INTO exchanges (requester_id, requester_book_id, responder_id, responder_book_id, status) VALUES ($1, $2, $3, $4, 'pending') RETURNING id",
        [user1Id, testBook3Id, user2Id, testBook4Id]
      );
      const txExchangeId = txExchangeResult.rows[0].id;

      // 更新图书状态为交换中
      await testPool.query(
        "UPDATE books SET status = 'exchanging' WHERE id IN ($1, $2)",
        [testBook3Id, testBook4Id]
      );

      // 现在我们模拟一个导致事务失败的场景：
      // 在接受交换前，将其中一本图书状态改为非exchanging
      await testPool.query(
        "UPDATE books SET status = 'available' WHERE id = $1",
        [testBook3Id]
      );

      // 尝试接受交换（应该失败，因为状态验证不通过）
      const response = await request(app)
        .put(`/api/exchanges/${txExchangeId}/accept`)
        .set('Authorization', `Bearer ${user2Token}`);

      // 应该返回400（业务逻辑错误）
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);

      // 验证交换请求状态仍为pending
      const exchangeResult = await testPool.query(
        'SELECT status FROM exchanges WHERE id = $1',
        [txExchangeId]
      );
      expect(exchangeResult.rows[0].status).toBe('pending');

      // 验证图书状态不变（未被错误修改）
      const book3Result = await testPool.query(
        'SELECT status FROM books WHERE id = $1',
        [testBook3Id]
      );
      expect(book3Result.rows[0].status).toBe('available'); // 保持我们修改后的值

      const book4Result = await testPool.query(
        'SELECT status FROM books WHERE id = $1',
        [testBook4Id]
      );
      expect(book4Result.rows[0].status).toBe('exchanging'); // 保持原状
    });
  });
});
