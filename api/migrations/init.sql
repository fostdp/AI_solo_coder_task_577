-- 用户表
CREATE TABLE IF NOT EXISTS users (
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
);

-- 交换请求表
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
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_books_status ON books(status);
CREATE INDEX IF NOT EXISTS idx_books_user_id ON books(user_id);
CREATE INDEX IF NOT EXISTS idx_exchanges_requester_id ON exchanges(requester_id);
CREATE INDEX IF NOT EXISTS idx_exchanges_responder_id ON exchanges(responder_id);
CREATE INDEX IF NOT EXISTS idx_exchanges_status ON exchanges(status);

-- 插入示例用户 (密码: password123)
INSERT INTO users (username, email, password_hash, address, phone) VALUES
('booklover', 'booklover@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '北京市朝阳区某某街道123号', '13800138000'),
('reader', 'reader@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '上海市浦东新区某某路456号', '13900139000')
ON CONFLICT (email) DO NOTHING;

-- 插入示例图书
INSERT INTO books (title, author, isbn, cover, description, category, status, user_id) VALUES
('百年孤独', '加西亚·马尔克斯', '9787544219403', 'https://picsum.photos/seed/book1/300/400', '《百年孤独》是魔幻现实主义文学的代表作，描写了布恩迪亚家族七代人的传奇故事。', '文学', 'available', 1),
('活着', '余华', '9787506365437', 'https://picsum.photos/seed/book2/300/400', '《活着》讲述了农村人福贵悲惨的人生遭遇。', '文学', 'available', 1),
('三体', '刘慈欣', '9787536692930', 'https://picsum.photos/seed/book3/300/400', '《三体》是刘慈欣创作的系列长篇科幻小说，是中国科幻文学的里程碑之作。', '科幻', 'available', 2),
('小王子', '安托万·德·圣-埃克苏佩里', '9787020042494', 'https://picsum.photos/seed/book4/300/400', '《小王子》是法国作家安托万·德·圣-埃克苏佩里于1942年写成的著名儿童文学短篇小说。', '童话', 'available', 2),
('人类简史', '尤瓦尔·赫拉利', '9787508649931', 'https://picsum.photos/seed/book5/300/400', '《人类简史》从认知革命、农业革命到科学革命，讲述了人类从石器时代至21世纪的演化与发展史。', '历史', 'exchanging', 1)
ON CONFLICT DO NOTHING;
