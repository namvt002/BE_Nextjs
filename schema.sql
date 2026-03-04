-- Tạo database (nếu cần, có thể chạy ngoài psql)
-- CREATE DATABASE simple_shop_db;

-- Chọn database
-- \c simple_shop_db;

-- Xóa bảng nếu tồn tại (để reset nhanh khi dev)
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS users;

-- Enum cho role user
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('admin', 'user');
    END IF;
END$$;

-- Enum cho status order
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
        CREATE TYPE order_status AS ENUM ('pending', 'completed', 'cancelled');
    END IF;
END$$;

-- Bảng users
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'user',
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Bảng products
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    stock INT NOT NULL CHECK (stock >= 0),
    image_url TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Bảng orders
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    total_price NUMERIC(12, 2) NOT NULL CHECK (total_price >= 0),
    status order_status NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES products(id),
    quantity INT NOT NULL CHECK (quantity > 0),
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0)
);

-- Seed data mẫu cho dev

-- Users (password ở đây là chuỗi giả, khi login thật nên tạo user qua API để có bcrypt hash đúng)
INSERT INTO users (name, email, password, role)
VALUES
  ('Admin User', 'admin@example.com', 'hashed_password_admin', 'admin'),
  ('Normal User', 'user@example.com', 'hashed_password_user', 'user');

-- Products
INSERT INTO products (name, description, price, stock, image_url)
VALUES
  ('iPhone 15 Pro', 'Flagship smartphone from Apple', 1200.00, 10, 'https://example.com/images/iphone15pro.jpg'),
  ('Samsung Galaxy S24', 'High-end Android smartphone', 1100.00, 15, 'https://example.com/images/galaxys24.jpg'),
  ('MacBook Air M3', 'Lightweight laptop with Apple Silicon', 1500.00, 5, 'https://example.com/images/macbookairm3.jpg'),
  ('Dell XPS 13', 'Premium Windows ultrabook', 1400.00, 7, 'https://example.com/images/dellxps13.jpg');

-- Orders (giả sử:
--   admin user: id = 1
--   normal user: id = 2
--   products: id = 1..4 theo đúng thứ tự insert ở trên)
INSERT INTO orders (user_id, total_price, status)
VALUES
  (2, 2300.00, 'completed'),
  (2, 1200.00, 'pending');

-- Order items
-- Order 1: 1 x iPhone 15 Pro, 1 x Samsung Galaxy S24
-- Order 2: 1 x MacBook Air M3
INSERT INTO order_items (order_id, product_id, quantity, price)
VALUES
  (1, 1, 1, 1200.00),
  (1, 2, 1, 1100.00),
  (2, 3, 1, 1200.00);
