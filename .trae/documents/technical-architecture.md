# 书籍交换俱乐部 - 技术架构文档

## 1. 架构设计

```mermaid
flowchart TB
    subgraph "前端层"
        A["React + Vite"] --> B["组件层"]
        B --> B1["页面组件"]
        B --> B2["通用组件"]
        A --> C["状态管理 (Zustand)"]
        A --> D["路由 (React Router)"]
    end
    
    subgraph "后端层"
        E["Express.js"] --> F["中间件层"]
        F --> F1["认证中间件"]
        F --> F2["错误处理"]
        E --> G["控制器层"]
        G --> G1["用户控制器"]
        G --> G2["图书控制器"]
        G --> G3["交换控制器"]
        E --> H["服务层"]
        H --> H1["用户服务"]
        H --> H2["图书服务"]
        H --> H3["交换服务"]
    end
    
    subgraph "数据层"
        I["PostgreSQL"] --> J["数据表"]
        J --> J1["用户表"]
        J --> J2["图书表"]
        J --> J3["交换请求表"]
    end
    
    A <-->|HTTP API| E
    H <-->|SQL| I
```

## 2. 技术描述

- **前端**：React@18 + TypeScript + Vite + Tailwind CSS@3 + Zustand + React Router DOM
- **后端**：Express@4 + TypeScript + bcryptjs (密码加密) + jsonwebtoken (JWT认证)
- **数据库**：PostgreSQL + pg (Node.js PostgreSQL客户端)
- **初始化工具**：vite-init
- **包管理器**：npm

## 3. 路由定义

### 前端路由
| 路由 | 页面 | 说明 |
|-------|---------|------|
| / | 首页 | 图书列表展示 |
| /login | 登录页 | 用户登录 |
| /register | 注册页 | 用户注册 |
| /book/:id | 图书详情页 | 查看图书详情，发起交换 |
| /publish | 发布图书页 | 发布新图书 |
| /profile | 个人中心 | 管理我的图书和交换请求 |

### 后端 API 路由
| 方法 | 路由 | 说明 | 认证 |
|------|-------|------|------|
| POST | /api/auth/register | 用户注册 | 否 |
| POST | /api/auth/login | 用户登录 | 否 |
| GET | /api/auth/me | 获取当前用户信息 | 是 |
| PUT | /api/users/profile | 更新用户信息 | 是 |
| GET | /api/books | 获取图书列表 | 否 |
| GET | /api/books/:id | 获取图书详情 | 否 |
| POST | /api/books | 发布图书 | 是 |
| PUT | /api/books/:id | 更新图书信息 | 是 |
| DELETE | /api/books/:id | 删除图书 | 是 |
| GET | /api/books/my | 获取我的图书 | 是 |
| POST | /api/exchanges | 发起交换请求 | 是 |
| GET | /api/exchanges | 获取我的交换请求 | 是 |
| PUT | /api/exchanges/:id/accept | 接受交换请求 | 是 |
| PUT | /api/exchanges/:id/reject | 拒绝交换请求 | 是 |

## 4. API 类型定义

```typescript
// 用户相关
interface User {
  id: number;
  username: string;
  email: string;
  avatar?: string;
  address?: string;
  phone?: string;
  createdAt: string;
}

interface LoginRequest {
  email: string;
  password: string;
}

interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

interface AuthResponse {
  token: string;
  user: User;
}

// 图书相关
type BookStatus = 'available' | 'exchanging' | 'exchanged';

interface Book {
  id: number;
  title: string;
  author: string;
  isbn?: string;
  cover?: string;
  description?: string;
  category?: string;
  status: BookStatus;
  userId: number;
  user: User;
  createdAt: string;
}

interface CreateBookRequest {
  title: string;
  author: string;
  isbn?: string;
  cover?: string;
  description?: string;
  category?: string;
}

// 交换请求相关
type ExchangeStatus = 'pending' | 'accepted' | 'rejected';

interface Exchange {
  id: number;
  requesterId: number;
  requesterBookId: number;
  responderId: number;
  responderBookId: number;
  status: ExchangeStatus;
  requesterAddress?: string;
  responderAddress?: string;
  requester: User;
  responder: User;
  requesterBook: Book;
  responderBook: Book;
  createdAt: string;
}

interface CreateExchangeRequest {
  requesterBookId: number;
  responderBookId: number;
}
```

## 5. 服务器架构图

```mermaid
flowchart LR
    A["客户端请求"] --> B["Express 服务器"]
    B --> C["路由层"]
    C --> D["中间件"]
    D --> D1["JWT 认证"]
    D --> D2["请求验证"]
    D --> E["控制器层"]
    E --> F["服务层"]
    F --> G["数据访问层"]
    G --> H["PostgreSQL 数据库"]
```

## 6. 数据模型

### 6.1 ER 图

```mermaid
erDiagram
    USER {
        int id PK
        string username
        string email
        string password_hash
        string avatar
        string address
        string phone
        datetime created_at
    }
    
    BOOK {
        int id PK
        string title
        string author
        string isbn
        string cover
        text description
        string category
        string status
        int user_id FK
        datetime created_at
    }
    
    EXCHANGE {
        int id PK
        int requester_id FK
        int requester_book_id FK
        int responder_id FK
        int responder_book_id FK
        string status
        text requester_address
        text responder_address
        datetime created_at
    }
    
    USER ||--o{ BOOK : "发布"
    USER ||--o{ EXCHANGE : "发起"
    USER ||--o{ EXCHANGE : "接收"
    BOOK ||--o{ EXCHANGE : "被请求"
    BOOK ||--o{ EXCHANGE : "用于交换"
```

### 6.2 DDL 语句

```sql
-- 用户表
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  avatar VARCHAR(255),
  address TEXT,
  phone VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 图书表
CREATE TABLE books (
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
);

-- 交换请求表
CREATE TABLE exchanges (
  id SERIAL PRIMARY KEY,
  requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requester_book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  responder_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  responder_book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  requester_address TEXT,
  responder_address TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX idx_books_status ON books(status);
CREATE INDEX idx_books_user_id ON books(user_id);
CREATE INDEX idx_exchanges_requester_id ON exchanges(requester_id);
CREATE INDEX idx_exchanges_responder_id ON exchanges(responder_id);
CREATE INDEX idx_exchanges_status ON exchanges(status);
```
