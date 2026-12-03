# Project Goals

Based on an analysis of the current codebase, documentation, and architecture, the following three areas are identified as the most pressing issues or missing features required to make the application "production-ready."

## Goals
- [ ] G1: Architectural Refactoring: Migrate reading activity tracking from the `books` table to the `reading_sessions` table to support multiple sessions (re-reads) per book.
- [ ] G2: Implement JWT-based user authentication and associate all books, sessions, and statistics with specific user IDs for multi-tenancy.
- [ ] G3: Enhance the `reading_sessions` table with a `current_page` field to enable granular progress tracking within a book.

## 1. Architectural Refactoring: Migration to Reading Sessions
**Status:** High Priority (Technical Debt)
**Problem:** Currently, the `books` table contains `start_date` and `end_date` fields, while a separate `reading_sessions` table exists in the schema but is not fully integrated into the application logic. This architecture prevents users from tracking multiple reading sessions (re-reads) for the same book.
**Goal:** Transition all reading activity tracking from the `books` table to the `reading_sessions` table. This will allow for a more robust history of reading, including multiple sessions per book, and resolve the current schema ambiguity.

## 2. Implementation of User Authentication & Multi-tenancy
**Status:** High Priority (Feature Gap)
**Problem:** The application is currently a single-user system. To support real-world usage, users need the ability to create accounts, securely log in, and maintain their own private libraries that can be accessed from multiple devices.
**Goal:** Implement a user authentication system (e.g., JWT-based) and update the database schema and API to associate books, sessions, and statistics with specific user IDs.

## 3. Enhanced Progress Tracking (Granular Reading)
**Status:** Medium Priority (Feature Gap)
**Problem:** The current tracking is binary (either "reading" or "finished"). It lacks the granularity needed to track active progress, such as which page a user is currently on.
**Goal:** Enhance the `reading_sessions` table to include a `current_page` field. This will enable users to log their progress within a book and allow for more advanced statistics (e.g., daily reading pace).

