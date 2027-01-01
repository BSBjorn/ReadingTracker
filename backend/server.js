const express = require("express");
const cors = require("cors");
const { pool } = require("./config/database");
const { runMigrations } = require("./utils/migrate");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
const corsOrigins = (process.env.CORS_ORIGIN || "*")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
app.use(cors({ origin: corsOrigins.length === 1 ? corsOrigins[0] : corsOrigins }));
app.use(express.json());

// Test route
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Database test route
app.get("/api/db-health", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({ status: "ok", db_time: result.rows[0].now });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
});

// Import routes
const authRoutes = require("./routes/auth");
const booksRoutes = require("./routes/books");
const sessionsRoutes = require("./routes/sessions");
const statsRoutes = require("./routes/stats");

// Use routes
app.use("/api/auth", authRoutes);
app.use("/api/books", booksRoutes);
app.use("/api/sessions", sessionsRoutes);
app.use("/api/stats", statsRoutes);

// Run migrations before starting server
runMigrations()
  .then(() => {
    console.log("✅ Database ready");
    // Start server
    app.listen(port, () => {
      console.log(`🚀 Server running on port ${port}`);
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
    });
  })
  .catch((err) => {
    console.error("❌ Failed to initialize database:", err.message);
    process.exit(1);
  });
