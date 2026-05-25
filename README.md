# 📚 书籍交换俱乐部

一个专注于闲置图书流通的平台，用户可以注册账号、发布闲置书籍、浏览他人图书、发起交换请求，实现图书资源的高效共享。

## ✨ 功能特性

### 🔐 用户认证
- 用户注册与登录
- JWT 令牌认证
- 个人资料编辑（地址、电话）

### 📖 图书管理
- 发布闲置图书（书名、作者、ISBN、封面、描述、分类）
- 浏览所有可交换图书
- 按分类筛选和关键词搜索
- 查看图书详情

### 🔄 交换功能
- 向他人发起图书交换请求
- 接收并处理交换请求（接受/拒绝）
- 交换请求接受后自动显示双方邮寄地址
- 图书状态自动更新（可交换 → 交换中 → 已交换）

## 🛠 技术栈

### 前端
- **React 18** - 前端框架
- **TypeScript** - 类型安全
- **Vite** - 构建工具
- **Tailwind CSS** - 样式框架
- **Zustand** - 状态管理
- **React Router** - 路由管理
- **Lucide React** - 图标库

### 后端
- **Node.js + Express** - 后端框架
- **TypeScript** - 类型安全
- **PostgreSQL** - 关系型数据库
- **JWT** - 身份认证
- **bcryptjs** - 密码加密

## 📦 项目结构

```
book-exchange-club/
├── api/                          # 后端代码
│   ├── config/                   # 配置文件
│   │   └── database.ts          # 数据库连接配置
│   ├── middleware/               # 中间件
│   │   └── auth.ts              # JWT 认证中间件
│   ├── routes/                   # API 路由
│   │   ├── auth.ts              # 认证路由（注册、登录）
│   │   ├── books.ts             # 图书管理路由
│   │   ├── users.ts             # 用户信息路由
│   │   └── exchanges.ts         # 交换请求路由
│   ├── app.ts                    # Express 应用配置
│   └── index.ts                  # 服务器入口
├── src/                          # 前端代码
│   ├── components/               # 通用组件
│   │   ├── Navbar.tsx           # 导航栏
│   │   └── BookCard.tsx         # 图书卡片
│   ├── pages/                    # 页面组件
│   │   ├── Home.tsx             # 首页（图书列表）
│   │   ├── Login.tsx            # 登录页
│   │   ├── Register.tsx         # 注册页
│   │   ├── PublishBook.tsx      # 发布图书页
│   │   ├── BookDetail.tsx       # 图书详情页
│   │   └── Profile.tsx          # 个人中心
│   ├── store/                    # 状态管理
│   │   └── authStore.ts         # 认证状态
│   ├── App.tsx                   # 应用入口
│   └── main.tsx                  # 渲染入口
├── shared/                       # 共享类型定义
│   └── types.ts                  # 类型定义
├── .env                           # 环境变量
└── package.json                   # 项目依赖
```

## 🚀 快速开始

### 前置要求
- Node.js >= 18
- PostgreSQL 数据库

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env` 文件并配置数据库连接信息：

```env
NODE_ENV=development
PORT=3001
VITE_API_URL=http://localhost:3001

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=book_exchange
DB_USER=postgres
DB_PASSWORD=postgres

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
```

### 3. 创建数据库表

在 PostgreSQL 中创建数据库并执行 `api/migrations/init.sql` 中的 SQL 语句：

```sql
CREATE DATABASE book_exchange;
```

然后执行初始化脚本创建表结构。

### 4. 启动开发服务器

```bash
# 同时启动前端和后端
npm run dev

# 或者分别启动
npm run client:dev  # 前端 (http://localhost:5173)
npm run server:dev  # 后端 (http://localhost:3001)
```

## 📡 API 接口

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/me` - 获取当前用户信息

### 图书接口
- `GET /api/books` - 获取图书列表（支持搜索、分类筛选）
- `GET /api/books/:id` - 获取图书详情
- `GET /api/books/my` - 获取我的图书
- `POST /api/books` - 发布图书
- `PUT /api/books/:id` - 更新图书
- `DELETE /api/books/:id` - 删除图书

### 交换请求接口
- `GET /api/exchanges` - 获取我的交换请求
- `POST /api/exchanges` - 发起交换请求
- `PUT /api/exchanges/:id/accept` - 接受交换请求
- `PUT /api/exchanges/:id/reject` - 拒绝交换请求

### 用户接口
- `PUT /api/users/profile` - 更新用户资料

## 🎨 设计特色

- **温暖的配色** - 以琥珀色为主色调，营造书香氛围
- **卡片式布局** - 清晰的信息层级
- **流畅的动画** - 悬停效果、过渡动画
- **响应式设计** - 完美适配桌面和移动设备
- **直观的交互** - 清晰的状态指示和操作反馈

## 📝 开发说明

### 图书状态
- `available` - 可交换（绿色）
- `exchanging` - 交换中（黄色）
- `exchanged` - 已交换（灰色）

### 交换请求状态
- `pending` - 待处理（黄色）
- `accepted` - 已接受（绿色）
- `rejected` - 已拒绝（红色）

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License
