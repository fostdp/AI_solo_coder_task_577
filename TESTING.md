# 测试说明文档

## 📋 测试用例概述

本文档描述了交换请求API的三个关键测试用例，用于验证之前修复的两个重要Bug。

## 🧪 测试用例详解

### 测试1：交换同意后，双方图书状态均为"已交换"

**测试文件**: [exchanges.test.ts](file:///c:/Users/l/Desktop/AI_solo_coder/AI_solo_coder_task_577/api/__tests__/exchanges.test.ts#L156-L188)

**测试目的**: 验证同意交换请求后，系统正确更新两本图书的状态。

**测试步骤**:
1. 创建两个测试用户（user1, user2）和两本图书
2. user1向user2发起交换请求，图书状态更新为"exchanging"
3. user2调用同意交换接口
4. 断言接口返回200成功
5. 查询两本图书的状态，验证均为"exchanged"
6. 验证交换请求状态为"accepted"

**关键断言**:
```typescript
expect(response.status).toBe(200);
expect(book1Result.rows[0].status).toBe('exchanged');
expect(book2Result.rows[0].status).toBe('exchanged');
expect(exchangeResult.rows[0].status).toBe('accepted');
```

---

### 测试2：非图书所有者调用同意接口，返回403

**测试文件**: [exchanges.test.ts](file:///c:/Users/l/Desktop/AI_solo_coder/AI_solo_coder_task_577/api/__tests__/exchanges.test.ts#L190-L250)

**测试目的**: 验证权限控制，防止未授权用户操作他人的交换请求。

**子测试用例**:

#### 2.1 非响应者(user3)调用同意接口
**测试步骤**:
1. user1向user2发起交换请求
2. 使用user3的token调用同意接口
3. 断言返回403无权限

**关键断言**:
```typescript
expect(response.status).toBe(403);
expect(response.body.success).toBe(false);
expect(response.body.error).toContain('无权限');
```

#### 2.2 请求者(user1)调用同意接口（同意自己的请求）
**测试步骤**:
1. user1向user2发起交换请求
2. 使用user1的token调用同意接口（自己同意自己的请求）
3. 断言返回400或403错误

**关键断言**:
```typescript
expect(response.status).toBeGreaterThanOrEqual(400);
expect(response.body.success).toBe(false);
```

#### 2.3 未认证用户调用同意接口
**测试步骤**:
1. 不携带token调用同意接口
2. 断言返回401未认证

**关键断言**:
```typescript
expect(response.status).toBe(401);
```

---

### 测试3：邮件发送失败场景下，图书状态不变且返回500

**测试文件**: [exchanges.test.ts](file:///c:/Users/l/Desktop/AI_solo_coder/AI_solo_coder_task_577/api/__tests__/exchanges.test.ts#L252-L390)

**测试目的**: 验证数据库事务原子性，确保任何失败都会导致完整回滚。

**说明**: 由于本项目目前没有实际的邮件发送功能，我们通过模拟数据库失败场景来验证事务回滚机制。

#### 3.1 模拟数据库事务失败
**测试步骤**:
1. 创建交换请求，图书状态为"exchanging"
2. 手动删除其中一本图书（制造数据库错误）
3. 调用同意交换接口
4. 断言返回500服务器错误
5. 验证交换请求状态仍为"pending"（事务回滚）
6. 验证另一本图书状态保持"exchanging"不变

**关键断言**:
```typescript
expect(response.status).toBe(500);
expect(exchangeResult.rows[0].status).toBe('pending');
expect(afterBook2.rows[0].status).toBe('exchanging');
```

#### 3.2 验证事务原子性：部分失败全部回滚
**测试步骤**:
1. 创建新的交换请求
2. 在接受交换前，手动将其中一本图书状态改为"available"
3. 调用同意交换接口（状态验证失败）
4. 断言返回400业务逻辑错误
5. 验证交换请求状态仍为"pending"
6. 验证图书状态未被错误修改

**关键断言**:
```typescript
expect(response.status).toBe(400);
expect(exchangeResult.rows[0].status).toBe('pending');
expect(book3Result.rows[0].status).toBe('available'); // 保持修改后的值
expect(book4Result.rows[0].status).toBe('exchanging'); // 保持原状
```

---

## 🛠️ 测试环境配置

### 前置条件
1. PostgreSQL数据库
2. 创建测试数据库：`book_exchange_test`

### 安装依赖
```bash
npm install --save-dev jest ts-jest @types/jest supertest @types/supertest
```

### 运行测试

#### Windows PowerShell:
```powershell
$env:NODE_OPTIONS="--experimental-vm-modules"
npm run test:api
```

#### Linux/Mac:
```bash
npm run test:api
```

## 🔍 修复验证要点

### Bug1修复验证（权限控制）
- ✅ 只有响应者可以接受/拒绝交换请求
- ✅ 请求者不能同意自己发起的请求
- ✅ 第三方用户无权操作
- ✅ 未认证用户被拒绝访问

### Bug2修复验证（事务原子性）
- ✅ 所有数据库操作被事务包裹
- ✅ 任何步骤失败触发完整回滚
- ✅ 图书状态不会被部分更新
- ✅ 返回500错误提示服务器异常

## 📊 测试覆盖率目标

| 测试项 | 覆盖内容 |
|--------|----------|
| 权限验证 | 用户身份验证、图书所有权验证 |
| 状态流转 | available → exchanging → exchanged |
| 事务回滚 | 异常场景下的数据一致性 |
| 错误处理 | 400/401/403/500等状态码 |

## 💡 扩展测试建议

1. **并发测试**: 同时多个用户操作同一交换请求
2. **边界测试**: 重复接受/拒绝同一请求
3. **集成测试**: 完整的交换流程端到端测试
4. **邮件服务集成**: 添加真实邮件服务后，增加邮件发送失败的模拟测试
