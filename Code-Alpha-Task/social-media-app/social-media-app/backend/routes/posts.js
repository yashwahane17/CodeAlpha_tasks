// routes/posts.js - Posts CRUD, likes, feed
const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// Helper to format post with user info
const getPostById = (postId, currentUserId) => {
  return db.prepare(`
    SELECT p.id, p.content, p.image_url, p.created_at, p.user_id,
      u.username, u.full_name, u.avatar,
      (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes_count,
      (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
      CASE WHEN EXISTS (SELECT 1 FROM likes WHERE post_id = p.id AND user_id = ?) THEN 1 ELSE 0 END as is_liked
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.id = ?
  `).get(currentUserId, postId);
};

// GET /api/posts/feed - Get posts from followed users + own posts
router.get('/feed', authenticateToken, (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const posts = db.prepare(`
      SELECT p.id, p.content, p.image_url, p.created_at, p.user_id,
        u.username, u.full_name, u.avatar,
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
        CASE WHEN EXISTS (SELECT 1 FROM likes WHERE post_id = p.id AND user_id = ?) THEN 1 ELSE 0 END as is_liked
      FROM posts p
      JOIN users u ON u.id = p.user_id
      WHERE p.user_id = ? OR p.user_id IN (
        SELECT following_id FROM follows WHERE follower_id = ?
      )
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(req.user.id, req.user.id, req.user.id, limit, offset);

    res.json({ posts, page, limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/posts/explore - All posts for discovery
router.get('/explore', authenticateToken, (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const posts = db.prepare(`
      SELECT p.id, p.content, p.image_url, p.created_at, p.user_id,
        u.username, u.full_name, u.avatar,
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
        CASE WHEN EXISTS (SELECT 1 FROM likes WHERE post_id = p.id AND user_id = ?) THEN 1 ELSE 0 END as is_liked
      FROM posts p
      JOIN users u ON u.id = p.user_id
      ORDER BY likes_count DESC, p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(req.user.id, limit, offset);

    res.json({ posts, page, limit });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/posts/user/:userId - Posts by specific user
router.get('/user/:userId', authenticateToken, (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const posts = db.prepare(`
      SELECT p.id, p.content, p.image_url, p.created_at, p.user_id,
        u.username, u.full_name, u.avatar,
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
        CASE WHEN EXISTS (SELECT 1 FROM likes WHERE post_id = p.id AND user_id = ?) THEN 1 ELSE 0 END as is_liked
      FROM posts p
      JOIN users u ON u.id = p.user_id
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(req.user.id, req.params.userId, limit, offset);

    res.json({ posts, page, limit });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/posts - Create a new post
router.post('/', authenticateToken, (req, res) => {
  try {
    const { content, image_url } = req.body;
    if (!content || content.trim() === '') {
      return res.status(400).json({ error: 'Post content cannot be empty' });
    }
    if (content.length > 500) {
      return res.status(400).json({ error: 'Post content cannot exceed 500 characters' });
    }

    const result = db.prepare('INSERT INTO posts (user_id, content, image_url) VALUES (?, ?, ?)')
      .run(req.user.id, content.trim(), image_url || null);

    const post = getPostById(result.lastInsertRowid, req.user.id);
    res.status(201).json({ message: 'Post created', post });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/posts/:id - Get a single post
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const post = getPostById(req.params.id, req.user.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/posts/:id - Delete a post
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const post = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.user_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });

    db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/posts/:id/like - Toggle like on post
router.post('/:id/like', authenticateToken, (req, res) => {
  try {
    const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const existing = db.prepare('SELECT id FROM likes WHERE post_id = ? AND user_id = ?')
      .get(req.params.id, req.user.id);

    if (existing) {
      db.prepare('DELETE FROM likes WHERE post_id = ? AND user_id = ?').run(req.params.id, req.user.id);
      const count = db.prepare('SELECT COUNT(*) as c FROM likes WHERE post_id = ?').get(req.params.id).c;
      res.json({ liked: false, likes_count: count });
    } else {
      db.prepare('INSERT INTO likes (post_id, user_id) VALUES (?, ?)').run(req.params.id, req.user.id);
      const count = db.prepare('SELECT COUNT(*) as c FROM likes WHERE post_id = ?').get(req.params.id).c;
      res.json({ liked: true, likes_count: count });
    }
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
