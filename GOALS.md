# Project Goals

Based on an analysis of the current codebase, documentation, and architecture, the following three areas are identified as the most pressing issues or missing features required to make the application "production-ready."

## Goals
- [x] G1: Architectural Refactoring: Migrate reading activity tracking from the `books` table to the `reading_sessions` table to support multiple sessions (re-reads) per book.
- [x] G2: Implement JWT-based user authentication and associate all books, sessions, and statistics with specific user IDs for multi-tenancy.
- [x] G3: Enhance the `reading_sessions` table with a `current_page` field to enable granular progress tracking within a book.

## 1. Architectural Refactoring: Migration to Reading Sessions
**Status:** ✅ Complete
**Problem:** Currently, the `books` table contains `start_date` and `end_date` fields, while a separate `reading_sessions` table exists in the schema but is not fully integrated into the application logic. This architecture prevents users from tracking multiple reading sessions (re-reads) for the same book.
**Goal:** Transition all reading activity tracking from the `books` table to the `reading_sessions` table. This will allow for a more robust history of reading, including multiple sessions per book, and resolve the current schema ambiguity.

**Implementation:**
- Database: `books.start_date`/`end_date` columns removed (migration `backend/migrations/000_legacy_upgrade.sql`, which also backfills legacy dates into sessions and runs automatically on backend start); `reading_sessions` table now holds all reading activity with `book_id`, `user_id`, `start_date`, `finish_date`, `status`.
- Backend: New `routes/sessions.js` with full CRUD + progress endpoints; `routes/books.js` no longer references date columns; `routes/stats.js` queries `reading_sessions` instead of `books` dates.
- Frontend: New `BookDetailView.vue` with session history, start/resume/finish/abandon actions; `AddBookView.vue` and `BooksView.vue` no longer show/edit book-level dates.
- Constraint: Only one active (`status='reading'`) session per book enforced by unique partial index `uq_book_active_session`.

## 2. Implementation of User Authentication & Multi-tenancy
**Status:** ✅ Complete
**Problem:** The application is currently a single-user system. To support real-world usage, users need the ability to create accounts, securely log in, and maintain their own private libraries that can be accessed from multiple devices.
**Goal:** Implement a user authentication system (e.g., JWT-based) and update the database schema and API to associate books, sessions, and statistics with specific user IDs.

**Implementation:**
- Database: `users` table (id, email, password_hash, created_at); `user_id` FK on `books` and `reading_sessions` with CASCADE delete; indexes on `user_id`.
- Backend: `middleware/auth.js` (JWT verify + generate, 7-day expiry); `routes/auth.js` (register, login, me) with bcrypt password hashing; all book/session/stats routes require `Authorization: Bearer <token>` and filter by `req.user.id`.
- Frontend: `stores/auth.js` (Pinia store with token in localStorage); `LoginView.vue`/`RegisterView.vue`; axios interceptors attach token and redirect to `/login` on 401; router guards (`requiresAuth`/`guestOnly`); logout in nav.
- Verified: users cannot read or modify other users' books/sessions (404 on cross-user access).
- Hardening: backend refuses to start in production without a real `JWT_SECRET`; legacy single-user DBs are upgraded automatically (rows assigned to the lowest-id user, or a placeholder `legacy-owner@example.invalid`); `./test-api.sh` is an authenticated end-to-end smoke test (20 checks).

## 3. Enhanced Progress Tracking (Granular Reading)
**Status:** ✅ Complete
**Problem:** The current tracking is binary (either "reading" or "finished"). It lacks the granularity needed to track active progress, such as which page a user is currently on.
**Goal:** Enhance the `reading_sessions` table to include a `current_page` field. This will enable users to log their progress within a book and allow for more advanced statistics (ee.g., daily reading pace).

**Implementation:**
- Database: `reading_sessions.current_page` INTEGER column (migration `20261229_add_current_page.sql`) + index.
- Backend: `PATCH /api/sessions/:id/progress` endpoint validates page against book's total pages; `PUT /api/sessions/:id` also accepts `current_page`; dashboard stats include `pagesInProgress` (sum of current_page across active sessions).
- Frontend: `BookDetailView.vue` shows a progress bar (current_page / book.pages), page input with save button, and "Mark Finished" action; progress persists per session.