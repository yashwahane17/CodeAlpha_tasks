// routes/users.js - User profiles, follow/unfollow, search
const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// GET /api/users/search?q=query
router.get('/search', authenticateToken, (req, res) => {
  try {
    const query = `%${req.query.q || ''}%`;
    const users = db.prepare(`
      SELECT u.id, u.username, u.full_name, u.bio, u.avatar,
        (SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
        (SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count,
        CASE WHEN EXISTS (SELECT 1 FROM follows WHERE follower_id = ? AND following_id = u.id) THEN 1 ELSE 0 END as is_following
      FROM users u
      WHERE u.username LIKE ? OR u.full_name LIKE ?
      AND u.id != ?
      LIMIT 20
    `).all(req.user.id, query, query, req.user.id);
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/users/:username - Get user profile
router.get('/:username', authenticateToken, (req, res) => {
  try {
    const user = db.prepare(`
      SELECT u.id, u.username, u.full_name, u.bio, u.avatar, u.created_at,
        (SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
        (SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count,
        (SELECT COUNT(*) FROM posts WHERE user_id = u.id) as posts_count,
        CASE WHEN EXISTS (SELECT 1 FROM follows WHERE follower_id = ? AND following_id = u.id) THEN 1 ELSE 0 END as is_following
      FROM users u
      WHERE u.username = ?
    `).get(req.user.id, req.params.username);

    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/users/me/profile - Update profile
router.put('/me/profile', authenticateToken, (req, res) => {
  try {
    const { full_name, bio } = req.body;
    db.prepare('UPDATE users SET full_name = ?, bio = ? WHERE id = ?')
      .run(full_name || '', bio || '', req.user.id);
    const updated = db.prepare('SELECT id, username, email, full_name, bio, avatar, created_at FROM users WHERE id = ?').get(req.user.id);
    res.json({ message: 'Profile updated', user: updated });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/users/:id/follow - Follow a user
router.post('/:id/follow', authenticateToken, (req, res) => {
  try {
    const targetId = parseInt(req.params.id);
    if (targetId === req.user.id) {
      return res.status(400).json({ error: 'You cannot follow yourself' });
    }

    const target = db.prepare('SELECT id FROM users WHERE id = ?').get(targetId);
    if (!target) return res.status(404).json({ error: 'User not found' });

    const existing = db.prepare('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?')
      .get(req.user.id, targetId);

    if (existing) {
      // Unfollow
      db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?')
        .run(req.user.id, targetId);
      res.json({ followed: false, message: 'Unfollowed successfully' });
    } else {
      // Follow
      db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)')
        .run(req.user.id, targetId);
      res.json({ followed: true, message: 'Followed successfully' });
    }
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/users/:id/followers
router.get('/:id/followers', authenticateToken, (req, res) => {
  try {
    const followers = db.prepare(`
      SELECT u.id, u.username, u.full_name, u.bio, u.avatar,
        CASE WHEN EXISTS (SELECT 1 FROM follows WHERE follower_id = ? AND following_id = u.id) THEN 1 ELSE 0 END as is_following
      FROM follows f
      JOIN users u ON u.id = f.follower_id
      WHERE f.following_id = ?
    `).all(req.user.id, req.params.id);
    res.json(followers);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/users/:id/following
router.get('/:id/following', authenticateToken, (req, res) => {
  try {
    const following = db.prepare(`
      SELECT u.id, u.username, u.full_name, u.bio, u.avatar,
        CASE WHEN EXISTS (SELECT 1 FROM follows WHERE follower_id = ? AND following_id = u.id) THEN 1 ELSE 0 END as is_following
      FROM follows f
      JOIN users u ON u.id = f.following_id
      WHERE f.follower_id = ?
    `).all(req.user.id, req.params.id);
    res.json(following);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
