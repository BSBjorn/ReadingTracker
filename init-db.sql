-- Reading Tracker Database Schema
-- This script initializes the database with required tables and indexes

-- Users Table (multi-tenancy)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Books Table (user-scoped)
CREATE TABLE IF NOT EXISTS books (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(255),
    pages INTEGER,
    genres TEXT[],
    isbn VARCHAR(20),
    cover_url VARCHAR(500),
    source VARCHAR(20), -- 'manual', 'google_books', or 'open_library'
    created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_books_title ON books(title);
CREATE INDEX IF NOT EXISTS idx_books_author ON books(author);
CREATE INDEX IF NOT EXISTS idx_books_user_id ON books(user_id);

-- Reading Sessions Table (tracks reading activity, supports re-reads)
CREATE TABLE IF NOT EXISTS reading_sessions (
    id SERIAL PRIMARY KEY,
    book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    start_date DATE,
    finish_date DATE,
    status VARCHAR(20) DEFAULT 'reading', -- 'reading', 'finished', 'abandoned'
    current_page INTEGER, -- granular progress tracking (G3)
    created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for reading sessions
CREATE INDEX IF NOT EXISTS idx_reading_sessions_book_id ON reading_sessions(book_id);
CREATE INDEX IF NOT EXISTS idx_reading_sessions_status ON reading_sessions(status);
CREATE INDEX IF NOT EXISTS idx_reading_sessions_user_id ON reading_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_reading_sessions_current_page ON reading_sessions(current_page);

-- Only one active 'reading' session per book
CREATE UNIQUE INDEX IF NOT EXISTS uq_book_active_session
    ON reading_sessions(book_id) WHERE status = 'reading';