const express = require("express");
const router = express.Router();
const { pool } = require("../config/database");
const { authenticate } = require("../middleware/auth");

// All stats routes require authentication
router.use(authenticate);

// GET /api/stats/dashboard - Get dashboard statistics for the current user
router.get("/dashboard", async (req, res) => {
  try {
    const userId = req.user.id;

    // Total books
    const totalBooksResult = await pool.query(
      "SELECT COUNT(*) as count FROM books WHERE user_id = $1",
      [userId],
    );
    const totalBooks = parseInt(totalBooksResult.rows[0].count);

    // Currently reading (active sessions)
    const currentlyReadingResult = await pool.query(
      `SELECT COUNT(*) as count
       FROM reading_sessions
       WHERE user_id = $1 AND status = 'reading'`,
      [userId],
    );
    const currentlyReading = parseInt(currentlyReadingResult.rows[0].count);

    // Finished this month (sessions finished in current month)
    const finishedThisMonthResult = await pool.query(
      `SELECT COUNT(*) as count
       FROM reading_sessions
       WHERE user_id = $1 AND status = 'finished'
       AND DATE_TRUNC('month', finish_date) = DATE_TRUNC('month', CURRENT_DATE)`,
      [userId],
    );
    const finishedThisMonth = parseInt(finishedThisMonthResult.rows[0].count);

    // Total pages read (from finished sessions, using book pages)
    const pagesReadResult = await pool.query(
      `SELECT COALESCE(SUM(b.pages), 0) as total
       FROM reading_sessions rs
       JOIN books b ON b.id = rs.book_id
       WHERE rs.user_id = $1 AND rs.status = 'finished'
       AND b.pages IS NOT NULL`,
      [userId],
    );
    const pagesRead = parseInt(pagesReadResult.rows[0].total);

    // Books finished this year
    const finishedThisYearResult = await pool.query(
      `SELECT COUNT(*) as count
       FROM reading_sessions
       WHERE user_id = $1 AND status = 'finished'
       AND DATE_TRUNC('year', finish_date) = DATE_TRUNC('year', CURRENT_DATE)`,
      [userId],
    );
    const finishedThisYear = parseInt(finishedThisYearResult.rows[0].count);

    // Top genres (from books with finished sessions)
    const topGenresResult = await pool.query(
      `SELECT genre, COUNT(*) as count
       FROM books b
       CROSS JOIN UNNEST(b.genres) as genre
       WHERE b.user_id = $1
       AND EXISTS (
         SELECT 1 FROM reading_sessions rs
         WHERE rs.book_id = b.id AND rs.user_id = $1 AND rs.status = 'finished'
       )
       GROUP BY genre
       ORDER BY count DESC
       LIMIT 5`,
      [userId],
    );
    const topGenres = topGenresResult.rows;

    // Average reading time (days) for finished sessions with both dates
    const avgReadingTimeResult = await pool.query(
      `SELECT AVG(finish_date - start_date) as avg_days
       FROM reading_sessions
       WHERE user_id = $1 AND status = 'finished'
       AND start_date IS NOT NULL
       AND finish_date IS NOT NULL`,
      [userId],
    );
    const avgReadingDays = avgReadingTimeResult.rows[0].avg_days
      ? Math.round(parseFloat(avgReadingTimeResult.rows[0].avg_days))
      : 0;

    // Pages read in progress (from active sessions with current_page)
    const progressResult = await pool.query(
      `SELECT COALESCE(SUM(rs.current_page), 0) as total
       FROM reading_sessions rs
       WHERE rs.user_id = $1 AND rs.status = 'reading'
       AND rs.current_page IS NOT NULL`,
      [userId],
    );
    const pagesInProgress = parseInt(progressResult.rows[0].total);

    res.json({
      totalBooks,
      currentlyReading,
      finishedThisMonth,
      finishedThisYear,
      pagesRead,
      pagesInProgress,
      avgReadingDays,
      topGenres,
    });
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    res
      .status(500)
      .json({ error: "Failed to fetch statistics", details: error.message });
  }
});

// GET /api/stats/monthly - Get monthly reading statistics for the current user
router.get("/monthly", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         TO_CHAR(rs.finish_date, 'YYYY-MM') as month,
         COUNT(*) as books_finished,
         COALESCE(SUM(b.pages), 0) as pages_read
       FROM reading_sessions rs
       JOIN books b ON b.id = rs.book_id
       WHERE rs.user_id = $1
         AND rs.status = 'finished'
         AND rs.finish_date IS NOT NULL
         AND rs.finish_date >= CURRENT_DATE - INTERVAL '12 months'
       GROUP BY TO_CHAR(rs.finish_date, 'YYYY-MM')
       ORDER BY month DESC`,
      [req.user.id],
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Error fetching monthly stats:", error);
    res.status(500).json({
      error: "Failed to fetch monthly statistics",
      details: error.message,
    });
  }
});

// GET /api/stats/genres - Get genre statistics for the current user
router.get("/genres", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         genre,
         COUNT(*) as book_count
       FROM books b
       CROSS JOIN UNNEST(b.genres) as genre
       WHERE b.user_id = $1
       GROUP BY genre
       ORDER BY book_count DESC`,
      [req.user.id],
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Error fetching genre stats:", error);
    res.status(500).json({
      error: "Failed to fetch genre statistics",
      details: error.message,
    });
  }
});

module.exports = router;