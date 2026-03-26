# Bloom — Simple E-Commerce Website

A full-stack e-commerce website with working backend and frontend.

## Features
- User Registration & Login (JWT auth)
- Product browsing with categories, search, sort, pagination
- Shopping cart (add, update, remove)
- Order placement & order history
- SQLite database (no external DB setup needed!)
- Light, modern UI design

## Quick Start

### 1. Install dependencies
```bash
cd backend
npm install
```

### 2. Start the server
```bash
npm start
```

### 3. Open in browser
```
http://localhost:4000
```

That's it! The frontend is served automatically by the backend.

## Demo Accounts
| Email | Password | Role |
|---|---|---|
| admin@shop.com | password123 | Admin |
| john@example.com | password123 | Customer |

## API Endpoints

### Auth
- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Get current user (auth required)

### Products
- `GET /api/products` — List products (supports ?category, ?search, ?sort, ?page, ?limit)
- `GET /api/products/:id` — Get single product

### Categories
- `GET /api/categories` — List all categories

### Cart (auth required)
- `GET /api/cart` — Get cart items
- `POST /api/cart` — Add to cart `{ product_id, quantity }`
- `PUT /api/cart/:id` — Update quantity `{ quantity }`
- `DELETE /api/cart/:id` — Remove item

### Orders (auth required)
- `POST /api/orders` — Place order `{ shipping_address }`
- `GET /api/orders` — Get order history

### Health
- `GET /api/health` — Check if API is running

## Tech Stack
- **Backend**: Node.js, Express
- **Database**: SQLite (via better-sqlite3) — no setup required
- **Auth**: JWT (jsonwebtoken + bcryptjs)
- **Frontend**: Vanilla HTML/CSS/JS (single file, no build step)
