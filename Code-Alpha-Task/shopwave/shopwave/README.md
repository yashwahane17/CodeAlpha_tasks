# ShopWave — Full Stack E-commerce

## Project Structure
```
shopwave/
├── backend/
│   ├── models/
│   │   ├── User.js        ← User schema (hashed password)
│   │   ├── Product.js     ← Product schema
│   │   ├── Cart.js        ← Cart schema (per user)
│   │   └── Order.js       ← Order schema
│   ├── routes/
│   │   ├── auth.js        ← POST /register, POST /login, GET /me
│   │   ├── products.js    ← GET/POST/PUT/DELETE /products
│   │   ├── cart.js        ← GET/POST/PUT/DELETE /cart
│   │   └── orders.js      ← GET/POST /orders
│   ├── middleware/
│   │   └── auth.js        ← JWT protect + adminOnly
│   ├── server.js          ← Express entry point
│   ├── seed.js            ← Populates DB with sample products
│   ├── package.json
│   └── .env.example       ← Copy to .env and fill values
│
└── frontend/
    └── index.html         ← Complete frontend (talks to backend API)
```

---

## Setup & Run

### Step 1 — Install MongoDB
- Download from https://www.mongodb.com/try/download/community
- Or use MongoDB Atlas (free cloud): https://www.mongodb.com/cloud/atlas
- If using Atlas, your MONGO_URI looks like:
  `mongodb+srv://username:password@cluster.mongodb.net/shopwave`

### Step 2 — Setup Backend
```bash
cd backend
npm install
cp .env.example .env       # then open .env and set MONGO_URI + JWT_SECRET
node seed.js               # populate DB with 12 sample products
npm run dev                # starts server at http://localhost:5000
```

### Step 3 — Open Frontend
Just open `frontend/index.html` in your browser.
The frontend calls `http://localhost:5000/api` by default.

---

## API Reference

### Auth
| Method | Endpoint           | Body                        | Auth |
|--------|--------------------|-----------------------------|------|
| POST   | /api/auth/register | { name, email, password }   | No   |
| POST   | /api/auth/login    | { email, password }         | No   |
| GET    | /api/auth/me       | —                           | Yes  |

### Products
| Method | Endpoint              | Notes              | Auth  |
|--------|-----------------------|--------------------|-------|
| GET    | /api/products         | ?category= ?search=| No    |
| GET    | /api/products/:id     | —                  | No    |
| POST   | /api/products         | Create product     | Admin |
| PUT    | /api/products/:id     | Update product     | Admin |
| DELETE | /api/products/:id     | Delete product     | Admin |

### Cart
| Method | Endpoint              | Body                  | Auth |
|--------|-----------------------|-----------------------|------|
| GET    | /api/cart             | —                     | Yes  |
| POST   | /api/cart             | { productId, qty }    | Yes  |
| PUT    | /api/cart/:productId  | { qty }               | Yes  |
| DELETE | /api/cart/:productId  | —                     | Yes  |
| DELETE | /api/cart             | Clear entire cart     | Yes  |

### Orders
| Method | Endpoint                  | Notes             | Auth  |
|--------|---------------------------|-------------------|-------|
| POST   | /api/orders               | Place new order   | Yes   |
| GET    | /api/orders               | My orders         | Yes   |
| GET    | /api/orders/:id           | Single order      | Yes   |
| PUT    | /api/orders/:id/status    | Update status     | Admin |
| GET    | /api/orders/admin/all     | All orders        | Admin |
