const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticate } = require('../middleware/auth');

// All session routes require authentication
router.use(authenticate);

/**
 * Verify a book belongs to the current user.
 * @returns {Promise<Object|null>} the book row or null
 */
async function getOwnedBook(bookId, userId) {
  const result = await pool.query(
    'SELECT * FROM books WHERE id = $1 AND user_id = $2',
    [bookId, userId]
  );
  return result.rows[0] || null;
}

// GET /api/sessions - Get all reading sessions for the current user
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT rs.*, b.title AS book_title, b.author AS book_author, b.pages AS book_pages, b.cover_url AS book_cover_url
       FROM reading_sessions rs
       JOIN books b ON b.id = rs.book_id
       WHERE rs.user_id = $1
       ORDER BY rs.start_date DESC NULLS LAST, rs.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});

// GET /api/sessions/book/:bookId - Get all sessions for a specific book
router.get('/book/:bookId', async (req, res) => {
  try {
    const book = await getOwnedBook(req.params.bookId, req.user.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const result = await pool.query(
      `SELECT * FROM reading_sessions
       WHERE book_id = $1 AND user_id = $2
       ORDER BY start_date DESC NULLS LAST, created_at DESC`,
      [req.params.bookId, req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching book sessions:', error);
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});

// POST /api/sessions - Start a new reading session for a book
router.post('/', async (req, res) => {
  try {
    const { book_id, start_date } = req.body;

    if (!book_id) {
      return res.status(400).json({ error: 'book_id is required' });
    }

    const book = await getOwnedBook(book_id, req.user.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    // Only one active session per book
    const active = await pool.query(
      "SELECT id FROM reading_sessions WHERE book_id = $1 AND user_id = $2 AND status = 'reading'",
      [book_id, req.user.id]
    );
    if (active.rows.length > 0) {
      return res.status(409).json({ error: 'This book already has an active reading session' });
    }

    const result = await pool.query(
      `INSERT INTO reading_sessions (book_id, user_id, start_date, status)
       VALUES ($1, $2, $3, 'reading')
       RETURNING *`,
      [book_id, req.user.id, start_date || new Date().toISOString().split('T')[0]]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'This book already has an active reading session' });
    }
    console.error('Error creating session:', error);
    res.status(500).json({ error: 'Failed to create session' });
  }
});

// PUT /api/sessions/:id - Update a session (dates, status, current_page)
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { start_date, finish_date, status, current_page } = req.body;

    const existing = await pool.query(
      'SELECT * FROM reading_sessions WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const session = existing.rows[0];

    // Validate status transitions
    const validStatuses = ['reading', 'finished', 'abandoned'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    // Prevent two active sessions on the same book
    if (status === 'reading' && session.status !== 'reading') {
      const active = await pool.query(
        "SELECT id FROM reading_sessions WHERE book_id = $1 AND user_id = $2 AND status = 'reading' AND id != $3",
        [session.book_id, req.user.id, id]
      );
      if (active.rows.length > 0) {
        return res.status(409).json({ error: 'This book already has an active reading session' });
      }
    }

    // Validate current_page against book pages
    if (current_page !== undefined && current_page !== null) {
      const book = await getOwnedBook(session.book_id, req.user.id);
      if (book && book.pages && current_page > book.pages) {
        return res.status(400).json({ error: `current_page cannot exceed the book's page count (${book.pages})` });
      }
      if (current_page < 0) {
        return res.status(400).json({ error: 'current_page cannot be negative' });
      }
    }

    // Auto-set finish_date when marking as finished
    let finalFinishDate = finish_date !== undefined ? finish_date : session.finish_date;
    if (status === 'finished' && !finalFinishDate) {
      finalFinishDate = new Date().toISOString().split('T')[0];
    }

    // Finishing a book means reaching its end: when transitioning into
    // 'finished', set current_page to the book's page count if known,
    // overriding any lower value sent.
    let finalCurrentPage = current_page !== undefined ? current_page : session.current_page;
    if (status === 'finished' && session.status !== 'finished') {
      const book = await getOwnedBook(session.book_id, req.user.id);
      if (book && book.pages) {
        finalCurrentPage = book.pages;
      }
    }

    const result = await pool.query(
      `UPDATE reading_sessions
       SET start_date = $1, finish_date = $2, status = $3, current_page = $4
       WHERE id = $5 AND user_id = $6
       RETURNING *`,
      [
        start_date !== undefined ? start_date : session.start_date,
        finalFinishDate,
        status || session.status,
        finalCurrentPage,
        id,
        req.user.id,
      ]
    );

    res.json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'This book already has an active reading session' });
    }
    console.error('Error updating session:', error);
    res.status(500).json({ error: 'Failed to update session' });
  }
});

// PATCH /api/sessions/:id/progress - Update reading progress (current_page)
router.patch('/:id/progress', async (req, res) => {
  try {
    const { id } = req.params;
    const { current_page } = req.body;

    if (current_page === undefined || current_page === null) {
      return res.status(400).json({ error: 'current_page is required' });
    }

    const existing = await pool.query(
      'SELECT * FROM reading_sessions WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const session = existing.rows[0];
    if (session.status !== 'reading') {
      return res.status(400).json({ error: 'Cannot update progress on a non-active session' });
    }

    const book = await getOwnedBook(session.book_id, req.user.id);
    if (book && book.pages && current_page > book.pages) {
      return res.status(400).json({ error: `current_page cannot exceed the book's page count (${book.pages})` });
    }
    if (current_page < 0) {
      return res.status(400).json({ error: 'current_page cannot be negative' });
    }

    const result = await pool.query(
      'UPDATE reading_sessions SET current_page = $1 WHERE id = $2 AND user_id = $3 RETURNING *',
      [current_page, id, req.user.id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating progress:', error);
    res.status(500).json({ error: 'Failed to update progress' });
  }
});

// DELETE /api/sessions/:id - Delete a session
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM reading_sessions WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json({ message: 'Session deleted successfully', session: result.rows[0] });
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({ error: 'Failed to delete session' });
  }
});

module.exports = router;