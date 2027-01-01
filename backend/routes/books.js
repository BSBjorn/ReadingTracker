const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const bookApiService = require('../services/bookApiService');
const { authenticate } = require('../middleware/auth');

// All book routes require authentication
router.use(authenticate);

// GET /api/books - Get all books for the current user
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*,
              (SELECT COUNT(*) FROM reading_sessions rs WHERE rs.book_id = b.id) AS session_count,
              (SELECT rs.status FROM reading_sessions rs WHERE rs.book_id = b.id AND rs.status = 'reading' LIMIT 1) AS active_status
       FROM books b
       WHERE b.user_id = $1
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching books:', error);
    res.status(500).json({ error: 'Failed to fetch books' });
  }
});

// GET /api/books/search - Search books from Google Books API
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim() === '') {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const maxResults = parseInt(req.query.maxResults) || 10;
    const books = await bookApiService.searchBooks(q, maxResults);

    res.json({
      query: q,
      results: books.length,
      books: books,
    });
  } catch (error) {
    console.error('Error searching books:', error);
    res.status(500).json({ error: 'Failed to search books' });
  }
});

// GET /api/books/isbn/:isbn - Get book by ISBN from Google Books API
router.get('/isbn/:isbn', async (req, res) => {
  try {
    const { isbn } = req.params;
    const book = await bookApiService.getBookByISBN(isbn);

    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json(book);
  } catch (error) {
    console.error('Error fetching book by ISBN:', error);
    res.status(500).json({ error: 'Failed to fetch book' });
  }
});

// GET /api/books/:id - Get single book by ID (with sessions)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM books WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const sessions = await pool.query(
      `SELECT * FROM reading_sessions
       WHERE book_id = $1 AND user_id = $2
       ORDER BY start_date DESC NULLS LAST, created_at DESC`,
      [id, req.user.id]
    );

    res.json({ ...result.rows[0], sessions: sessions.rows });
  } catch (error) {
    console.error('Error fetching book:', error);
    res.status(500).json({ error: 'Failed to fetch book' });
  }
});

// POST /api/books - Add new book
router.post('/', async (req, res) => {
  try {
    const { title, author, pages, genres, isbn, cover_url, source } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({ error: 'Title is required' });
    }

    const result = await pool.query(
      `INSERT INTO books (user_id, title, author, pages, genres, isbn, cover_url, source)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [req.user.id, title, author, pages, genres || [], isbn, cover_url, source || 'manual']
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating book:', error);
    res.status(500).json({ error: 'Failed to create book' });
  }
});

// PUT /api/books/:id - Update book
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, author, pages, genres, isbn, cover_url } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({ error: 'Title is required' });
    }

    const result = await pool.query(
      `UPDATE books
       SET title = $1, author = $2, pages = $3, genres = $4, isbn = $5, cover_url = $6
       WHERE id = $7 AND user_id = $8
       RETURNING *`,
      [title, author, pages, genres || [], isbn, cover_url, id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating book:', error);
    res.status(500).json({ error: 'Failed to update book' });
  }
});

// DELETE /api/books/:id - Delete book
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM books WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json({ message: 'Book deleted successfully', book: result.rows[0] });
  } catch (error) {
    console.error('Error deleting book:', error);
    res.status(500).json({ error: 'Failed to delete book' });
  }
});

module.exports = router;