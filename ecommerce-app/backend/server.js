const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");

const app = express();
const PORT = 4000;
const JWT_SECRET = "ecommerce_secret_key_change_in_production";

// ─── Middleware ───
app.use(cors({ origin: "*" }));
app.use(express.json());

// ─── Database Setup (SQLite - no external DB needed) ───
const db = new Database(path.join(__dirname, "ecommerce.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ─── Create Tables ───
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'customer',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    image TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    price REAL NOT NULL,
    image TEXT DEFAULT '',
    category_id INTEGER,
    stock INTEGER DEFAULT 0,
    rating REAL DEFAULT 0,
    reviews_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS cart (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (product_id) REFERENCES products(id),
    UNIQUE(user_id, product_id)
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    total REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    shipping_address TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );
`);

// ─── Seed Data ───
const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get().count;
if (userCount === 0) {
  const hashedPassword = bcrypt.hashSync("password123", 10);
  db.prepare("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)").run("Admin User", "admin@shop.com", hashedPassword, "admin");
  db.prepare("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)").run("John Doe", "john@example.com", hashedPassword, "customer");

  // Categories
  const cats = [
    ["Electronics", "electronics", "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400"],
    ["Clothing", "clothing", "https://images.unsplash.com/photo-1445205170230-053b83016050?w=400"],
    ["Home & Living", "home-living", "https://images.unsplash.com/photo-1484101403633-562f891dc89a?w=400"],
    ["Books", "books", "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=400"],
    ["Sports", "sports", "https://images.unsplash.com/photo-1461896836934-bd45ba8fcf9b?w=400"],
    ["Beauty", "beauty", "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400"]
  ];
  const insertCat = db.prepare("INSERT INTO categories (name, slug, image) VALUES (?, ?, ?)");
  cats.forEach(c => insertCat.run(...c));

  // Products
  const products = [
    ["Wireless Headphones", "Premium noise-cancelling wireless headphones with 30-hour battery life", 79.99, "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400", 1, 45, 4.5, 128],
    ["Smart Watch", "Fitness tracker with heart rate monitor and GPS", 199.99, "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400", 1, 30, 4.7, 89],
    ["Laptop Stand", "Ergonomic aluminum laptop stand for better posture", 49.99, "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400", 1, 60, 4.3, 56],
    ["Cotton T-Shirt", "Soft organic cotton t-shirt in multiple colors", 24.99, "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400", 2, 200, 4.4, 203],
    ["Denim Jacket", "Classic vintage wash denim jacket", 89.99, "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400", 2, 35, 4.6, 67],
    ["Running Shoes", "Lightweight breathable running shoes", 129.99, "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400", 2, 50, 4.8, 312],
    ["Scented Candle Set", "Hand-poured soy wax candles, set of 3", 34.99, "https://images.unsplash.com/photo-1602607362041-eb15944e307c?w=400", 3, 80, 4.2, 91],
    ["Throw Pillow", "Minimalist linen throw pillow cover", 19.99, "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=400", 3, 120, 4.1, 44],
    ["Plant Pot", "Handcrafted ceramic plant pot, modern design", 29.99, "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=400", 3, 70, 4.5, 78],
    ["JavaScript Guide", "The definitive guide to modern JavaScript", 39.99, "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400", 4, 150, 4.6, 234],
    ["Design Thinking", "Creative problem solving for everyone", 29.99, "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400", 4, 90, 4.3, 156],
    ["Yoga Mat", "Non-slip eco-friendly yoga mat, 6mm thick", 44.99, "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400", 5, 65, 4.7, 189],
    ["Water Bottle", "Insulated stainless steel water bottle, 750ml", 27.99, "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400", 5, 100, 4.4, 267],
    ["Face Serum", "Vitamin C brightening face serum, 30ml", 42.99, "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=400", 6, 55, 4.8, 198],
    ["Lip Balm Set", "Organic lip balm collection, pack of 4", 14.99, "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=400", 6, 180, 4.2, 143]
  ];
  const insertProd = db.prepare("INSERT INTO products (name, description, price, image, category_id, stock, rating, reviews_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  products.forEach(p => insertProd.run(...p));

  console.log("Database seeded with sample data!");
}

// ─── Auth Middleware ───
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, error: "No token provided" });
  }
  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: "Invalid token" });
  }
}

// ─── AUTH ROUTES ───
app.post("/api/auth/register", (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ success: false, error: "All fields are required" });

    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) return res.status(400).json({ success: false, error: "Email already exists" });

    const hashed = bcrypt.hashSync(password, 10);
    const result = db.prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)").run(name, email, hashed);
    const token = jwt.sign({ id: result.lastInsertRowid, email, role: "customer" }, JWT_SECRET, { expiresIn: "7d" });

    res.status(201).json({ success: true, token, user: { id: result.lastInsertRowid, name, email, role: "customer" } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/auth/login", (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, error: "Email and password are required" });

    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ success: false, error: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ success: true, token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get("/api/auth/me", authenticate, (req, res) => {
  const user = db.prepare("SELECT id, name, email, role, created_at FROM users WHERE id = ?").get(req.user.id);
  if (!user) return res.status(404).json({ success: false, error: "User not found" });
  res.json({ success: true, user });
});

// ─── CATEGORY ROUTES ───
app.get("/api/categories", (req, res) => {
  const categories = db.prepare("SELECT * FROM categories").all();
  res.json({ success: true, categories });
});

// ─── PRODUCT ROUTES ───
app.get("/api/products", (req, res) => {
  const { category, search, sort, page = 1, limit = 12 } = req.query;
  let query = "SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id";
  const conditions = [];
  const params = [];

  if (category) { conditions.push("c.slug = ?"); params.push(category); }
  if (search) { conditions.push("(p.name LIKE ? OR p.description LIKE ?)"); params.push(`%${search}%`, `%${search}%`); }
  if (conditions.length) query += " WHERE " + conditions.join(" AND ");

  if (sort === "price_asc") query += " ORDER BY p.price ASC";
  else if (sort === "price_desc") query += " ORDER BY p.price DESC";
  else if (sort === "rating") query += " ORDER BY p.rating DESC";
  else if (sort === "newest") query += " ORDER BY p.created_at DESC";
  else query += " ORDER BY p.id ASC";

  const offset = (parseInt(page) - 1) * parseInt(limit);
  const countQuery = query.replace("SELECT p.*, c.name as category_name", "SELECT COUNT(*) as total");
  const total = db.prepare(countQuery).get(...params).total;

  query += " LIMIT ? OFFSET ?";
  params.push(parseInt(limit), offset);
  const products = db.prepare(query).all(...params);

  res.json({ success: true, products, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
});

app.get("/api/products/:id", (req, res) => {
  const product = db.prepare("SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?").get(req.params.id);
  if (!product) return res.status(404).json({ success: false, error: "Product not found" });
  res.json({ success: true, product });
});

// ─── CART ROUTES ───
app.get("/api/cart", authenticate, (req, res) => {
  const items = db.prepare(`
    SELECT c.id, c.quantity, p.id as product_id, p.name, p.price, p.image, p.stock
    FROM cart c JOIN products p ON c.product_id = p.id WHERE c.user_id = ?
  `).all(req.user.id);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  res.json({ success: true, items, total: Math.round(total * 100) / 100 });
});

app.post("/api/cart", authenticate, (req, res) => {
  try {
    const { product_id, quantity = 1 } = req.body;
    if (!product_id) return res.status(400).json({ success: false, error: "Product ID is required" });

    const product = db.prepare("SELECT * FROM products WHERE id = ?").get(product_id);
    if (!product) return res.status(404).json({ success: false, error: "Product not found" });
    if (product.stock < quantity) return res.status(400).json({ success: false, error: "Not enough stock" });

    const existing = db.prepare("SELECT * FROM cart WHERE user_id = ? AND product_id = ?").get(req.user.id, product_id);
    if (existing) {
      db.prepare("UPDATE cart SET quantity = quantity + ? WHERE user_id = ? AND product_id = ?").run(quantity, req.user.id, product_id);
    } else {
      db.prepare("INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)").run(req.user.id, product_id, quantity);
    }

    res.json({ success: true, message: "Added to cart" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.put("/api/cart/:id", authenticate, (req, res) => {
  const { quantity } = req.body;
  if (quantity <= 0) {
    db.prepare("DELETE FROM cart WHERE id = ? AND user_id = ?").run(req.params.id, req.user.id);
  } else {
    db.prepare("UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?").run(quantity, req.params.id, req.user.id);
  }
  res.json({ success: true, message: "Cart updated" });
});

app.delete("/api/cart/:id", authenticate, (req, res) => {
  db.prepare("DELETE FROM cart WHERE id = ? AND user_id = ?").run(req.params.id, req.user.id);
  res.json({ success: true, message: "Removed from cart" });
});

// ─── ORDER ROUTES ───
app.post("/api/orders", authenticate, (req, res) => {
  try {
    const { shipping_address } = req.body;
    const items = db.prepare(`
      SELECT c.quantity, p.id as product_id, p.price, p.stock
      FROM cart c JOIN products p ON c.product_id = p.id WHERE c.user_id = ?
    `).all(req.user.id);

    if (items.length === 0) return res.status(400).json({ success: false, error: "Cart is empty" });

    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const orderResult = db.prepare("INSERT INTO orders (user_id, total, shipping_address) VALUES (?, ?, ?)").run(req.user.id, Math.round(total * 100) / 100, shipping_address || "");

    const insertItem = db.prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)");
    const updateStock = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ?");

    items.forEach(item => {
      insertItem.run(orderResult.lastInsertRowid, item.product_id, item.quantity, item.price);
      updateStock.run(item.quantity, item.product_id);
    });

    db.prepare("DELETE FROM cart WHERE user_id = ?").run(req.user.id);

    res.status(201).json({ success: true, order: { id: orderResult.lastInsertRowid, total: Math.round(total * 100) / 100, status: "pending" } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get("/api/orders", authenticate, (req, res) => {
  const orders = db.prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC").all(req.user.id);
  const ordersWithItems = orders.map(order => {
    const items = db.prepare(`
      SELECT oi.*, p.name, p.image FROM order_items oi
      JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?
    `).all(order.id);
    return { ...order, items };
  });
  res.json({ success: true, orders: ordersWithItems });
});

// ─── Health Check ───
app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "E-Commerce API is running!", timestamp: new Date().toISOString() });
});

// ─── Serve Frontend (production) ───
app.use(express.static(path.join(__dirname, "../frontend")));
app.get("*", (req, res) => {
  if (!req.path.startsWith("/api")) {
    res.sendFile(path.join(__dirname, "../frontend/index.html"));
  }
});

app.listen(PORT, () => {
  console.log(`\n  E-Commerce API running on http://localhost:${PORT}`);
  console.log(`  Frontend: http://localhost:${PORT}`);
  console.log(`  API Health: http://localhost:${PORT}/api/health\n`);
  console.log(`  Demo Login: admin@shop.com / password123\n`);
});
