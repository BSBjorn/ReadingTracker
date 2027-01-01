-- Legacy single-user database upgrade
-- Idempotent: no-op on a fresh DB (no books table) and on an already-migrated DB.
-- Order: users -> books.user_id -> reading_sessions create/columns -> date backfill -> drop legacy columns.

-- 1. users table (only when a legacy books table exists; fresh DBs are left to 001_init)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'books'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'users'
    ) THEN
        CREATE TABLE users (
            id SERIAL PRIMARY KEY,
            email VARCHAR(255) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT NOW()
        );
        RAISE NOTICE 'Created users table for legacy upgrade';
    END IF;
END $$;

-- 2. books.user_id: add nullable, backfill, set NOT NULL, add FK
DO $$
DECLARE
    owner_id INTEGER;
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'books'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'books' AND column_name = 'user_id'
    ) THEN
        ALTER TABLE books ADD COLUMN user_id INTEGER;

        IF EXISTS (SELECT 1 FROM books WHERE user_id IS NULL) THEN
            SELECT MIN(id) INTO owner_id FROM users;
            IF owner_id IS NULL THEN
                INSERT INTO users (email, password_hash)
                VALUES ('legacy-owner@example.invalid', '!')
                RETURNING id INTO owner_id;
                RAISE NOTICE 'No users found; created legacy owner %', owner_id;
            END IF;
            UPDATE books SET user_id = owner_id WHERE user_id IS NULL;
            RAISE NOTICE 'Assigned all legacy books to user %', owner_id;
        END IF;

        ALTER TABLE books ALTER COLUMN user_id SET NOT NULL;

        IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints
            WHERE table_schema = 'public' AND table_name = 'books'
              AND constraint_type = 'FOREIGN KEY'
              AND constraint_name = 'books_user_id_fkey'
        ) THEN
            ALTER TABLE books
                ADD CONSTRAINT books_user_id_fkey
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
        END IF;

        CREATE INDEX IF NOT EXISTS idx_books_user_id ON books(user_id);
        RAISE NOTICE 'Added books.user_id for legacy upgrade';
    END IF;
END $$;

-- 3. reading_sessions: create if missing, add user_id / current_page if missing
DO $$
DECLARE
    owner_id INTEGER;
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'books'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'reading_sessions'
    ) THEN
        CREATE TABLE reading_sessions (
            id SERIAL PRIMARY KEY,
            book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            start_date DATE,
            finish_date DATE,
            status VARCHAR(20) DEFAULT 'reading',
            current_page INTEGER,
            created_at TIMESTAMP DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_reading_sessions_book_id ON reading_sessions(book_id);
        CREATE INDEX IF NOT EXISTS idx_reading_sessions_status ON reading_sessions(status);
        CREATE INDEX IF NOT EXISTS idx_reading_sessions_user_id ON reading_sessions(user_id);
        CREATE INDEX IF NOT EXISTS idx_reading_sessions_current_page ON reading_sessions(current_page);
        CREATE UNIQUE INDEX IF NOT EXISTS uq_book_active_session
            ON reading_sessions(book_id) WHERE status = 'reading';
        RAISE NOTICE 'Created reading_sessions table for legacy upgrade';
    END IF;

    -- user_id column (legacy reading_sessions had no user_id)
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'reading_sessions'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'reading_sessions' AND column_name = 'user_id'
    ) THEN
        ALTER TABLE reading_sessions ADD COLUMN user_id INTEGER;

        IF EXISTS (SELECT 1 FROM reading_sessions WHERE user_id IS NULL) THEN
            SELECT MIN(id) INTO owner_id FROM users;
            IF owner_id IS NULL THEN
                INSERT INTO users (email, password_hash)
                VALUES ('legacy-owner@example.invalid', '!')
                RETURNING id INTO owner_id;
            END IF;
            UPDATE reading_sessions rs
            SET user_id = COALESCE(b.user_id, owner_id)
            FROM books b
            WHERE rs.book_id = b.id AND rs.user_id IS NULL;
            UPDATE reading_sessions SET user_id = owner_id WHERE user_id IS NULL;
            RAISE NOTICE 'Backfilled reading_sessions.user_id (owner fallback %)', owner_id;
        END IF;

        ALTER TABLE reading_sessions ALTER COLUMN user_id SET NOT NULL;

        IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints
            WHERE table_schema = 'public' AND table_name = 'reading_sessions'
              AND constraint_type = 'FOREIGN KEY'
              AND constraint_name = 'reading_sessions_user_id_fkey'
        ) THEN
            ALTER TABLE reading_sessions
                ADD CONSTRAINT reading_sessions_user_id_fkey
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
        END IF;

        CREATE INDEX IF NOT EXISTS idx_reading_sessions_user_id ON reading_sessions(user_id);
        RAISE NOTICE 'Added reading_sessions.user_id for legacy upgrade';
    END IF;

    -- current_page column
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'reading_sessions'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'reading_sessions' AND column_name = 'current_page'
    ) THEN
        ALTER TABLE reading_sessions ADD COLUMN current_page INTEGER;
        CREATE INDEX IF NOT EXISTS idx_reading_sessions_current_page ON reading_sessions(current_page);
        RAISE NOTICE 'Added reading_sessions.current_page for legacy upgrade';
    END IF;
END $$;

-- 4. Backfill sessions from legacy books.start_date / books.end_date, then drop the columns
DO $$
DECLARE
    has_start BOOLEAN;
    has_end BOOLEAN;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'books'
    ) THEN
        RETURN;
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'books' AND column_name = 'start_date'
    ) INTO has_start;
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'books' AND column_name = 'end_date'
    ) INTO has_end;

    IF has_start OR has_end THEN
        INSERT INTO reading_sessions (book_id, user_id, start_date, finish_date, status)
        SELECT b.id,
               b.user_id,
               b.start_date,
               b.end_date,
               CASE WHEN b.end_date IS NOT NULL THEN 'finished' ELSE 'reading' END
        FROM books b
        WHERE (b.start_date IS NOT NULL OR b.end_date IS NOT NULL)
          AND NOT EXISTS (SELECT 1 FROM reading_sessions rs WHERE rs.book_id = b.id)
          AND NOT (b.end_date IS NULL
                   AND EXISTS (SELECT 1 FROM reading_sessions rs
                               WHERE rs.book_id = b.id AND rs.status = 'reading'));

        DROP INDEX IF EXISTS idx_books_start_date;
        DROP INDEX IF EXISTS idx_books_end_date;
    END IF;

    IF has_start THEN
        ALTER TABLE books DROP COLUMN start_date;
        RAISE NOTICE 'Dropped legacy books.start_date';
    END IF;
    IF has_end THEN
        ALTER TABLE books DROP COLUMN end_date;
        RAISE NOTICE 'Dropped legacy books.end_date';
    END IF;
END $$;
