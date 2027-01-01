# 📚 Reading Tracker

A full-stack web application for tracking your personal reading journey. Search books via Google Books API, manage your library, track reading dates, and visualize your reading statistics.

## ✨ Features

- 🔍 **Smart Book Search** - Search Google Books API by title, author, or ISBN
- 📖 **ISBN Detection** - Automatically recognizes ISBN-10 and ISBN-13 formats
- 📚 **Library Management** - Add, edit, and delete books from your collection
- 📅 **Reading Dates** - Track when you started and finished each book
- 🏷️ **Genre Tagging** - Organize books with multiple genre tags
- 📊 **Dashboard Statistics** - View reading stats (books read, pages, top genres)
- 📈 **Monthly Charts** - Visualize pages read per month with interactive charts
- 🎨 **Modern UI** - Clean, responsive design with Tailwind CSS v4
- 🇳🇴 **Norwegian Date Format** - Dates displayed as dd.mm.yyyy

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Podman or Docker
- PostgreSQL (via container)

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd ReadingTracker

# Start PostgreSQL database
./db.sh start

# Install backend dependencies
cd backend
npm install
cp .env.example .env

# Install frontend dependencies
cd ../frontend
npm install
cp .env.example .env
```

### Running the Application

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
# Runs on http://localhost:3000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
# Runs on http://localhost:5173
```

**Access:** Open http://localhost:5173 in your browser

## 🛠️ Technology Stack

### Backend
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** PostgreSQL 16
- **API Integration:** Google Books API
- **Container:** Podman/Docker

### Frontend
- **Framework:** Vue 3 (Composition API with `<script setup>`)
- **Build Tool:** Vite
- **Styling:** Tailwind CSS v4
- **Routing:** Vue Router
- **State Management:** Pinia
- **Charts:** Chart.js + vue-chartjs
- **HTTP Client:** Axios

## 📁 Project Structure

```
ReadingTracker/
├── backend/                    # Express.js API server
│   ├── config/                # Database configuration
│   ├── routes/                # API endpoints
│   │   ├── books.js          # Book CRUD + Google Books search
│   │   └── stats.js          # Statistics endpoints
│   ├── services/              # Business logic
│   │   └── bookApiService.js # Google Books integration
│   ├── server.js              # Entry point
│   └── .env                   # Environment configuration
│
├── frontend/                   # Vue 3 SPA
│   ├── src/
│   │   ├── assets/           # Styles (Tailwind CSS)
│   │   ├── components/       # Vue components
│   │   │   └── MonthlyPagesChart.vue
│   │   ├── router/           # Vue Router config
│   │   ├── services/         # API client
│   │   ├── utils/            # Utilities (ISBN detection)
│   │   └── views/            # Page components
│   │       ├── Dashboard.vue      # Stats & charts
│   │       ├── BooksView.vue      # Library view
│   │       └── AddBookView.vue    # Add/edit books
│   └── .env                   # Environment configuration
│
├── migrations/                 # Database migrations
├── docker-compose.yml          # PostgreSQL container setup
├── init-db.sql                # Database schema
├── db.sh                      # Database helper script
└── README.md                  # This file
```
## 📊 Database - Two Isolated Environments

The app uses PostgreSQL with **two completely separate environments** that can run simultaneously:

### 🔧 Local Development (Recommended for Coding)

Uses `./db.sh` for database only, run backend/frontend with `npm run dev`:

**What runs:**
- Container: `reading-tracker-db-dev` on port **5432**
- Backend: `npm run dev` on port **3000**  
- Frontend: `npm run dev` on port **5173**

**Commands:**
```bash
./db.sh start      # Start development database
./db.sh stop       # Stop database
./db.sh status     # Check status (shows both environments!)
./db.sh psql       # Open PostgreSQL shell
./db.sh logs       # View logs
./db.sh backup     # Create backup
./db.sh reset      # Reset database
```

**Benefits:** ✅ Hot-reload ✅ Fast iteration ✅ Direct debugging

### 🐳 Docker Compose (Production-like Testing)

Uses `podman-compose` to run all services in containers:

**What runs:**
- Container: `reading-tracker-db` on port **5433**
- Backend: Container on port **3001**
- Frontend: Container on port **8080**

**Commands:**
```bash
podman-compose up -d      # Start all services
podman-compose down       # Stop all services
podman-compose logs -f    # View logs
podman-compose ps         # Check status
```

**Benefits:** ✅ Production-like ✅ Tests Docker builds ✅ Tests nginx config

### ✨ Run Both Simultaneously!

Different ports and container names mean **no conflicts**:

```bash
# Terminal 1-3: Local dev
./db.sh start
cd backend && npm run dev    # Port 3000
cd frontend && npm run dev   # Port 5173

# Terminal 4: Also start Docker
podman-compose up -d         # Ports 5433, 3001, 8080

# Access both:
# Local: http://localhost:5173
# Docker: http://localhost:8080
```

**See [DEVELOPMENT.md](DEVELOPMENT.md) for detailed guide.**

**Books Table:**
- Core fields: id, title, author, pages, genres (array), isbn
- Metadata: cover_url, source, created_at
- Reading history lives in `reading_sessions` (book_id, user_id, start_date, finish_date, status, current_page) — one book can have multiple sessions (re-reads)

## 🔌 API Endpoints

All `/api/books/*`, `/api/sessions/*` and `/api/stats/*` endpoints require a JWT: send `Authorization: Bearer <token>`.

### Auth
- `POST /api/auth/register` - Create account `{ email, password }` → `{ token, user }`
- `POST /api/auth/login` - Log in `{ email, password }` → `{ token, user }`
- `GET /api/auth/me` - Current user (requires auth)

### Books
- `GET /api/books` - Get all books for the current user
- `GET /api/books/:id` - Get single book (includes `sessions` array)
- `GET /api/books/search?q=query` - Search Google Books
- `GET /api/books/isbn/:isbn` - Search by ISBN
- `POST /api/books` - Create book
- `PUT /api/books/:id` - Update book
- `DELETE /api/books/:id` - Delete book

### Reading Sessions
- `GET /api/sessions` - All sessions for the current user
- `GET /api/sessions/book/:bookId` - Sessions for one book
- `POST /api/sessions` - Start a session `{ book_id, start_date? }` (409 if the book already has an active session)
- `PUT /api/sessions/:id` - Update `{ start_date, finish_date, status, current_page }`
- `PATCH /api/sessions/:id/progress` - Update progress `{ current_page }`
- `DELETE /api/sessions/:id` - Delete a session

### Statistics
- `GET /api/stats/dashboard` - Dashboard overview (total books, currently reading, pages read, etc.)
- `GET /api/stats/monthly` - Monthly reading data for last 12 months
- `GET /api/stats/genres` - Genre breakdown

## ⚙️ Configuration

### Backend Environment Variables (`.env`)
```env
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=reading_tracker
DB_USER=reading_user
DB_PASSWORD=reading_pass
CORS_ORIGIN=http://localhost:5173
GOOGLE_BOOKS_API_KEY=          # Optional
JWT_SECRET=                    # Required in production; generate with: openssl rand -hex 32
```

In production (`NODE_ENV=production`) the backend refuses to start unless `JWT_SECRET` is set to a real value (the development fallback and placeholder are rejected).

### Frontend Environment Variables (`.env`)
```env
VITE_API_URL=http://localhost:3000/api
```

## 🎨 Key Features Explained

### Smart Book Search
- Type any search query (title, author, ISBN)
- Automatically detects ISBN-10 and ISBN-13 formats
- Displays results in a visual grid with cover images
- Click any book to auto-fill the add form

### Reading Date Tracking
- Optional start and end date fields
- Track books you're currently reading (start date only)
- Track finished books (both dates)
- Calculate reading statistics based on dates

### Dashboard Statistics
- **Total Books** - Your entire library count
- **Currently Reading** - Books with start date but no end date
- **Finished This Month** - Books completed in current month
- **Pages Read** - Total pages from all finished books
- **Average Reading Time** - Average days to complete a book
- **Top Genres** - Your most-read genres

### Monthly Progress Chart
- Interactive bar chart showing pages read per month
- Last 12 months of data
- Hover for exact counts
- Responsive and mobile-friendly

## 🚢 Deployment

This monorepo is optimized for deployment with Coolify or any container platform.

### Docker Compose
The included `docker-compose.yml` sets up PostgreSQL. Extend it for backend/frontend services.

### Coolify Deployment
1. Connect this repository to Coolify
2. **Backend Service:**
   - Build directory: `/backend`
   - Port: 3000
   - Set environment variables via Coolify UI
3. **Frontend Service:**
   - Build directory: `/frontend`
   - Build command: `npm install && npm run build`
   - Serve from `dist/` directory

## 🧪 Testing

### API Testing
```bash
# Test backend health
curl http://localhost:3000/api/health
curl http://localhost:3000/api/db-health

# Test book search
curl "http://localhost:3000/api/books/search?q=tolkien"

# Run included test script
./test-api.sh
```

### Manual Testing
1. Start backend and frontend
2. Navigate to http://localhost:5173
3. Add books via search or manual entry
4. Set reading dates
5. View statistics on dashboard
6. Check monthly chart

## 📚 Documentation

- **Database Setup:** See `DATABASE_SETUP.md`
- **Environment Config:** See `ENVIRONMENT_CONFIG.md`
- **Getting Started:** See `GETTING_STARTED.md`
- **Original Documentation:** See `docs/` directory

## 🔧 Development

### Port Reference

| Service | Local Development | Docker Compose |
|---------|------------------|----------------|
| Database | 5432 (`reading-tracker-db-dev`) | 5433 (`reading-tracker-db`) |
| Backend | 3000 (npm) | 3001 (container) |
| Frontend | 5173 (npm) | 8080 (container) |

**Both environments can run simultaneously!**

### Common Commands

**Development Mode (db.sh + npm):**
```bash
# Terminal 1: Database
./db.sh start

# Terminal 2: Backend
cd backend
npm run dev

# Terminal 3: Frontend
cd frontend
npm run dev

# Database management
./db.sh status
./db.sh psql
./db.sh logs
```

**Docker Mode (podman-compose):**
```bash
# Start all services
podman-compose up -d

# View logs
podman-compose logs -f

# Stop all services
podman-compose down

# Rebuild and restart
podman-compose up --build -d
```

## 🐛 Troubleshooting

### Database Connection Error
```bash
# Check if database is running
./db.sh status

# Start if needed
./db.sh start
```

### CORS Error in Browser
```bash
# Check backend CORS setting matches frontend port
grep CORS_ORIGIN backend/.env
# Should be: CORS_ORIGIN=http://localhost:5173

# Restart backend after changes
```

### Port Already in Use
```bash
# Find what's using the port
sudo lsof -i :5173  # or :3000

# Kill process or use different port
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🙏 Acknowledgments

- Google Books API for book data
- Vue.js team for excellent framework
- Tailwind CSS for utility-first styling
- Chart.js for beautiful visualizations

---

**Happy Reading! 📚✨**

For detailed setup instructions and feature documentation, see the additional `.md` files in the project root.