# 本地开发指南

## 📋 目录

- [环境要求](#环境要求)
- [快速开始](#快速开始)
- [Docker 开发](#docker-开发)
- [手动安装](#手动安装)
- [数据库配置](#数据库配置)
- [API 文档](#api-文档)
- [常用命令](#常用命令)
- [项目结构](#项目结构)

---

## 环境要求

确保你的开发环境满足以下要求：

- **Node.js**: >= 20.0.0
- **npm**: >= 9.0.0
- **PostgreSQL**: >= 14.0 (或使用 Docker)
- **Docker**: >= 20.10 (推荐)
- **Docker Compose**: >= 2.0 (推荐)

---

## 快速开始

### 使用 Docker (推荐 ⭐)

使用 Docker 可以一键启动完整的开发环境，包括 PostgreSQL、PgAdmin、API 服务和前端应用。

```bash
# 1. 克隆项目后进入目录
cd book-club

# 2. 复制环境变量配置
cp .env.example .env

# 3. 启动所有服务
npm run docker:up

# 4. 查看日志
npm run docker:logs
```

等待所有服务启动后，访问以下地址：

| 服务 | 地址 | 说明 |
|------|------|------|
| 前端应用 | http://localhost:5173 | React + Vite |
| API 服务 | http://localhost:3001 | Express + Prisma |
| API 文档 | http://localhost:3001/api/docs | Swagger UI |
| 数据库 | localhost:5432 | PostgreSQL |
| PgAdmin | http://localhost:5050 | 数据库管理工具 |

#### PgAdmin 登录信息

- **邮箱**: `admin@bookclub.com`
- **密码**: `admin123`

连接数据库时，使用以下配置：
- **主机**: `postgres` (在 Docker 网络内) 或 `localhost` (宿主机)
- **端口**: `5432`
- **数据库**: `bookclub`
- **用户名**: `bookclub`
- **密码**: `bookclub123`

---

## 手动安装

如果你不想使用 Docker，可以手动配置开发环境。

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env` 并修改配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
# 数据库连接
DATABASE_URL="postgresql://username:password@localhost:5432/bookclub?schema=public"

# JWT 密钥
JWT_SECRET="your-super-secret-jwt-key"

# 服务端口
PORT=3001

# 前端 API 地址
VITE_API_URL=http://localhost:3001
```

### 3. 配置数据库

确保 PostgreSQL 正在运行，然后创建数据库：

```sql
CREATE DATABASE bookclub;
```

### 4. 运行数据库迁移

```bash
# 生成 Prisma Client
npm run prisma:generate

# 运行迁移
npm run prisma:migrate
```

### 5. 启动开发服务器

```bash
# 同时启动前后端
npm run dev

# 或分别启动
npm run dev:api   # 启动 API 服务 (端口 3001)
npm run dev:web   # 启动前端服务 (端口 5173)
```

---

## 数据库配置

### Prisma 常用命令

```bash
# 生成 Prisma Client
npm run prisma:generate

# 创建并运行新迁移
npm run prisma:migrate

# 部署迁移到生产环境
npm run prisma:deploy

# 打开 Prisma Studio (可视化数据库管理)
npm run prisma:studio
```

### 数据模型

项目包含以下核心数据模型：

- **User**: 用户信息
- **Book**: 图书信息
- **Exchange**: 交换请求

详细的数据模型定义在 `prisma/schema.prisma` 文件中。

---

## API 文档

项目使用 Swagger UI 提供交互式 API 文档。

### 访问文档

启动服务后访问：`http://localhost:3001/api/docs`

### 文档特点

- 完整的 API 端点列表
- 请求/响应示例
- 认证说明
- 可直接在浏览器中测试 API

### 认证方式

大部分 API 需要 JWT 认证：

1. 使用 `/api/auth/login` 或 `/api/auth/register` 获取 token
2. 在 Swagger UI 中点击 "Authorize" 按钮
3. 输入 `Bearer <your-token>`

---

## 常用命令

### 开发

```bash
npm run dev           # 启动完整开发环境
npm run dev:api       # 仅启动 API 服务
npm run dev:web       # 仅启动前端服务
```

### Docker

```bash
npm run docker:up     # 启动所有容器
npm run docker:down   # 停止并删除容器
npm run docker:logs   # 查看容器日志
```

### 数据库

```bash
npm run prisma:generate  # 生成 Prisma Client
npm run prisma:migrate   # 运行迁移
npm run prisma:deploy    # 部署迁移
npm run prisma:studio    # 打开数据库管理界面
```

### 构建

```bash
npm run build:api     # 构建 API 服务
npm run build:web     # 构建前端应用
```

### 代码检查

```bash
npm run lint          # ESLint 代码检查
npm run check         # TypeScript 类型检查
```

### 测试

```bash
npm test              # 运行所有测试
```

---

## 项目结构

```
book-club/
├── api/                          # 后端 API
│   ├── config/                  # 配置文件
│   │   ├── prisma.ts           # Prisma 配置
│   │   └── swagger.ts          # Swagger 配置
│   ├── docs/                   # API 文档
│   │   └── openapi.yaml        # OpenAPI 3.0 规范
│   ├── middleware/             # 中间件
│   │   └── auth.ts             # 认证中间件
│   ├── routes/                 # API 路由
│   │   ├── auth.ts             # 认证路由
│   │   ├── books.ts            # 图书路由
│   │   ├── exchanges.ts        # 交换请求路由
│   │   └── users.ts            # 用户路由
│   ├── app.ts                  # Express 应用配置
│   └── index.ts                # 服务入口
│
├── prisma/                       # 数据库配置
│   └── schema.prisma           # 数据模型定义
│
├── src/                          # 前端应用
│   ├── components/             # React 组件
│   ├── hooks/                  # 自定义 Hooks
│   │   └── useApi.ts           # React Query API Hooks
│   ├── pages/                  # 页面组件
│   ├── store/                  # 状态管理
│   │   └── authStore.ts        # Zustand 认证状态
│   ├── App.tsx                 # 应用入口组件
│   └── main.tsx                # React 渲染入口
│
├── shared/                       # 共享类型
│   └── types.ts                # TypeScript 类型定义
│
├── .github/                      # GitHub 配置
│   └── workflows/
│       └── ci.yml              # CI/CD 工作流
│
├── docker-compose.yml            # Docker Compose 配置
├── Dockerfile.api                # API 服务 Docker 镜像
├── Dockerfile.web                # 前端应用 Docker 镜像
├── .env.example                  # 环境变量示例
├── package.json                  # 项目依赖
└── DEVELOPMENT.md               # 本文档
```

---

## CI/CD

项目配置了 GitHub Actions 自动进行：

1. **类型检查**: TypeScript 编译检查
2. **代码检查**: ESLint 代码质量检查
3. **测试**: 自动运行测试套件
4. **构建**: 验证项目可以正常构建

触发条件：
- 推送到 `main` 或 `develop` 分支
- 提交 Pull Request

---

## 开发规范

### Git 提交规范

建议使用以下提交格式：

```
<type>(<scope>): <subject>

示例：
feat(auth): 添加 JWT 认证功能
fix(exchange): 修复交换请求权限验证
docs(api): 更新 API 文档
```

类型说明：
- `feat`: 新功能
- `fix`: 修复 Bug
- `docs`: 文档更新
- `style`: 代码格式
- `refactor`: 重构
- `test`: 测试相关
- `chore`: 构建/工具相关

### 代码规范

项目使用 ESLint 和 Prettier 保证代码质量：

- 提交代码前请运行 `npm run lint`
- 确保 TypeScript 类型检查通过 `npm run check`
- 遵循现有代码风格和架构模式

---

## 故障排除

### Docker 服务无法启动

1. 检查端口是否被占用：
   ```bash
   # 检查端口 3001, 5173, 5432, 5050
   lsof -i :3001
   ```

2. 清理 Docker 缓存：
   ```bash
   docker system prune -a
   ```

### 数据库连接失败

1. 确认 PostgreSQL 正在运行
2. 检查 `.env` 中的 `DATABASE_URL` 配置
3. 确认数据库已创建

### Prisma 迁移失败

```bash
# 重置数据库 (⚠️ 会删除所有数据)
npx prisma migrate reset

# 重新生成 Prisma Client
npx prisma generate
```

---

## 获取帮助

如果遇到问题：

1. 查看本文档的故障排除部分
2. 检查 GitHub Issues 中是否有类似问题
3. 创建新的 Issue 并提供详细的错误信息

---

**祝您开发愉快！ 🎉**
