// routes/comments.js - Comments on posts
const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// GET /api/comments/:postId - Get comments for a post
router.get('/:postId', authenticateToken, (req, res) => {
  try {
    const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const comments = db.prepare(`
      SELECT c.id, c.content, c.created_at, c.user_id, c.post_id,
        u.username, u.full_name, u.avatar
      FROM comments c
      JOIN users u ON u.id = c.user_id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC
    `).all(req.params.postId);

    res.json(comments);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/comments/:postId - Add a comment
router.post('/:postId', authenticateToken, (req, res) => {
  try {
    const { content } = req.body;
    if (!content || content.trim() === '') {
      return res.status(400).json({ error: 'Comment cannot be empty' });
    }
    if (content.length > 300) {
      return res.status(400).json({ error: 'Comment cannot exceed 300 characters' });
    }

    const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const result = db.prepare('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)')
      .run(req.params.postId, req.user.id, content.trim());

    const comment = db.prepare(`
      SELECT c.id, c.content, c.created_at, c.user_id, c.post_id,
        u.username, u.full_name, u.avatar
      FROM comments c
      JOIN users u ON u.id = c.user_id
      WHERE c.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ message: 'Comment added', comment });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/comments/:id - Delete a comment
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const comment = db.prepare('SELECT id, user_id FROM comments WHERE id = ?').get(req.params.id);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });
    if (comment.user_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });

    db.prepare('DELETE FROM comments WHERE id = ?').run(req.params.id);
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
