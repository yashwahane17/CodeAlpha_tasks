# 🌐 Nexus — Mini Social Media Platform

A full-stack social media app built with **Express.js** + **SQLite** (backend) and **HTML/CSS/JS** (frontend).

## ✅ Features Implemented

| Feature | Status |
|---|---|
| User registration & login (JWT auth) | ✅ |
| User profiles (name, bio, avatar) | ✅ |
| Create & delete posts | ✅ |
| Like / unlike posts | ✅ |
| Comments on posts | ✅ |
| Follow / unfollow users | ✅ |
| Feed (posts from followed users) | ✅ |
| Explore page (discover all posts) | ✅ |
| Search users | ✅ |
| Followers / following list | ✅ |
| Responsive design (mobile + desktop) | ✅ |
| Pagination (load more) | ✅ |

## 🗄️ Database Tables

- `users` — id, username, email, password (hashed), full_name, bio, avatar
- `posts` — id, user_id, content, image_url, created_at
- `comments` — id, post_id, user_id, content, created_at
- `likes` — id, post_id, user_id (unique pair)
- `follows` — id, follower_id, following_id (unique pair)

## 🚀 Quick Start

### 1. Install dependencies
```bash
cd backend
npm install
```

### 2. Start the server
```bash
npm start
```
> Server runs on **http://localhost:3000**  
> The backend also serves the frontend automatically.

### 3. Open in browser
Navigate to **http://localhost:3000**

That's it! No database setup needed — SQLite creates `social_media.db` automatically.

---

## 📁 Project Structure

```
social-media-app/
├── backend/
│   ├── server.js           # Express server entry point
│   ├── db.js               # SQLite database setup
│   ├── package.json
│   ├── middleware/
│   │   └── auth.js         # JWT authentication middleware
│   └── routes/
│       ├── auth.js         # POST /api/auth/register, /login
│       ├── users.js        # GET/PUT /api/users/*
│       ├── posts.js        # CRUD /api/posts/*
│       └── comments.js     # CRUD /api/comments/*
└── frontend/
    ├── index.html          # Single-page app
    ├── css/
    │   └── styles.css      # All styles
    └── js/
        ├── api.js          # API service layer
        ├── utils.js        # Helper functions
        └── app.js          # Main app logic
```

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |

### Posts
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/posts/feed` | Get feed (paginated) |
| GET | `/api/posts/explore` | Get all posts |
| GET | `/api/posts/user/:userId` | Posts by user |
| POST | `/api/posts` | Create post |
| DELETE | `/api/posts/:id` | Delete post |
| POST | `/api/posts/:id/like` | Toggle like |

### Comments
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/comments/:postId` | Get comments |
| POST | `/api/comments/:postId` | Add comment |
| DELETE | `/api/comments/:id` | Delete comment |

### Users
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users/search?q=` | Search users |
| GET | `/api/users/:username` | Get profile |
| PUT | `/api/users/me/profile` | Update profile |
| POST | `/api/users/:id/follow` | Toggle follow |
| GET | `/api/users/:id/followers` | Get followers |
| GET | `/api/users/:id/following` | Get following |

## 🔐 Authentication

All API routes (except `/api/auth/*`) require a JWT token in the header:
```
Authorization: Bearer <your_token>
```

The frontend handles this automatically via `localStorage`.

## 🛠️ Environment Variables (Optional)

Create a `.env` file in `/backend`:
```env
PORT=3000
JWT_SECRET=your_super_secret_key_here
```

## 🔄 Switch to Django Backend

If you prefer Django, the same SQLite schema and API contract can be implemented with Django REST Framework. The frontend JS only changes the `API_BASE` URL in `js/api.js`.
