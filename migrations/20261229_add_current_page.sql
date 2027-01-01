-- Add current_page column to reading_sessions for granular progress tracking
-- Migration: G3 - Enhanced Progress Tracking

ALTER TABLE reading_sessions
ADD COLUMN IF NOT EXISTS current_page INTEGER;

-- Index for progress queries
CREATE INDEX IF NOT EXISTS idx_reading_sessions_current_page ON reading_sessions(current_page);