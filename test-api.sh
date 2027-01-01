#!/usr/bin/env bash
# Authenticated API smoke test for the Reading Tracker backend.
# Requires: curl, jq. Usage: API_URL=http://localhost:3000/api ./test-api.sh
set -euo pipefail

API_URL="${API_URL:-http://localhost:3000/api}"

PASS=0
FAIL=0

pass() {
  PASS=$((PASS + 1))
  echo "✅ $1"
}

fail() {
  FAIL=$((FAIL + 1))
  echo "❌ $1"
  exit 1
}

# http METHOD URL [DATA] [TOKEN] -> sets STATUS and BODY
http() {
  local method="$1" url="$2" data="${3:-}" token="${4:-}"
  local args=(-s -o /tmp/smoke-body.$$ -w '%{http_code}' -X "$method")
  if [ -n "$data" ]; then
    args+=(-H 'Content-Type: application/json' -d "$data")
  fi
  if [ -n "$token" ]; then
    args+=(-H "Authorization: Bearer $token")
  fi
  STATUS=$(curl "${args[@]}" "$url")
  BODY=$(cat /tmp/smoke-body.$$)
  rm -f /tmp/smoke-body.$$
}

expect_status() {
  local expected="$1" label="$2"
  if [ "$STATUS" = "$expected" ]; then
    pass "$label (HTTP $STATUS)"
  else
    fail "$label — expected HTTP $expected, got $STATUS: $BODY"
  fi
}

# --- Health ---
http GET "$API_URL/health"
expect_status 200 "Health check"

# --- Register two random users ---
EMAIL_A="user-$RANDOM-$$@example.com"
EMAIL_B="user-$((RANDOM + 1))-$RANDOM@example.com"
PASSWORD="password123"

http POST "$API_URL/auth/register" "{\"email\":\"$EMAIL_A\",\"password\":\"$PASSWORD\"}"
expect_status 201 "Register user A ($EMAIL_A)"
TOKEN_A=$(echo "$BODY" | jq -r '.token')
[ -n "$TOKEN_A" ] && [ "$TOKEN_A" != "null" ] || fail "No token returned for user A"

http POST "$API_URL/auth/register" "{\"email\":\"$EMAIL_B\",\"password\":\"$PASSWORD\"}"
expect_status 201 "Register user B ($EMAIL_B)"
TOKEN_B=$(echo "$BODY" | jq -r '.token')
[ -n "$TOKEN_B" ] && [ "$TOKEN_B" != "null" ] || fail "No token returned for user B"

# --- Login user A ---
http POST "$API_URL/auth/login" "{\"email\":\"$EMAIL_A\",\"password\":\"$PASSWORD\"}"
expect_status 200 "Login user A"
LOGIN_TOKEN=$(echo "$BODY" | jq -r '.token')
[ -n "$LOGIN_TOKEN" ] && [ "$LOGIN_TOKEN" != "null" ] || fail "No token returned on login"

# --- Login with padded/upper-cased email is normalized (200) ---
http POST "$API_URL/auth/login" "{\"email\":\"  ${EMAIL_A^^}  \",\"password\":\"$PASSWORD\"}"
expect_status 200 "Login user A with padded upper-cased email"

# --- Unauthenticated GET /books is 401 ---
http GET "$API_URL/books"
expect_status 401 "Unauthenticated GET /books rejected"

# --- User A creates a book (300 pages) ---
http POST "$API_URL/books" '{"title":"Smoke Test Book","author":"Test Author","pages":300,"genres":["Fiction"]}' "$TOKEN_A"
expect_status 201 "User A creates book"
BOOK_ID=$(echo "$BODY" | jq -r '.id')
[ -n "$BOOK_ID" ] && [ "$BOOK_ID" != "null" ] || fail "No book id returned"

# --- POST /sessions starts a session (201) ---
http POST "$API_URL/sessions" "{\"book_id\":$BOOK_ID}" "$TOKEN_A"
expect_status 201 "Start reading session"
SESSION_ID=$(echo "$BODY" | jq -r '.id')
[ -n "$SESSION_ID" ] && [ "$SESSION_ID" != "null" ] || fail "No session id returned"

# --- Second start is 409 ---
http POST "$API_URL/sessions" "{\"book_id\":$BOOK_ID}" "$TOKEN_A"
expect_status 409 "Second active session rejected"

# --- PATCH /sessions/:id/progress current_page 120 OK ---
http PATCH "$API_URL/sessions/$SESSION_ID/progress" '{"current_page":120}' "$TOKEN_A"
expect_status 200 "Update progress to page 120"

# --- 400 for 301 (exceeds 300-page book) ---
http PATCH "$API_URL/sessions/$SESSION_ID/progress" '{"current_page":301}' "$TOKEN_A"
expect_status 400 "Progress beyond page count rejected"

# --- PUT /sessions/:id status finished sets finish_date ---
http PUT "$API_URL/sessions/$SESSION_ID" '{"status":"finished"}' "$TOKEN_A"
expect_status 200 "Finish session"
FINISH_DATE=$(echo "$BODY" | jq -r '.finish_date')
[ -n "$FINISH_DATE" ] && [ "$FINISH_DATE" != "null" ] || fail "finish_date not set on finished session"

# --- Finished session's current_page equals book pages (300) ---
FINISH_PAGE=$(echo "$BODY" | jq -r '.current_page')
[ "$FINISH_PAGE" = "300" ] || fail "Expected current_page 300 on finished session, got $FINISH_PAGE"
pass "Finished session current_page = 300"

# --- Start a re-read session (201) and GET /books/:id shows 2 sessions ---
http POST "$API_URL/sessions" "{\"book_id\":$BOOK_ID}" "$TOKEN_A"
expect_status 201 "Start re-read session"

http GET "$API_URL/books/$BOOK_ID" "" "$TOKEN_A"
expect_status 200 "Get book with sessions"
SESSION_COUNT=$(echo "$BODY" | jq -r '.sessions | length')
[ "$SESSION_COUNT" = "2" ] || fail "Expected 2 sessions on book, got $SESSION_COUNT"
pass "Book shows 2 sessions"

# --- GET /stats/dashboard: pagesRead 300, currentlyReading 1 ---
http GET "$API_URL/stats/dashboard" "" "$TOKEN_A"
expect_status 200 "Dashboard stats"
PAGES_READ=$(echo "$BODY" | jq -r '.pagesRead')
CURRENTLY_READING=$(echo "$BODY" | jq -r '.currentlyReading')
[ "$PAGES_READ" = "300" ] || fail "Expected pagesRead 300, got $PAGES_READ"
pass "Dashboard pagesRead = 300"
[ "$CURRENTLY_READING" = "1" ] || fail "Expected currentlyReading 1, got $CURRENTLY_READING"
pass "Dashboard currentlyReading = 1"

# --- User B cannot see user A's book (404) and has an empty library ---
http GET "$API_URL/books/$BOOK_ID" "" "$TOKEN_B"
expect_status 404 "User B cannot read user A's book"

http GET "$API_URL/books" "" "$TOKEN_B"
expect_status 200 "User B lists books"
B_BOOK_COUNT=$(echo "$BODY" | jq -r 'length')
[ "$B_BOOK_COUNT" = "0" ] || fail "Expected 0 books for user B, got $B_BOOK_COUNT"
pass "User B library is empty"

echo ""
echo "🎉 All $PASS checks passed."
