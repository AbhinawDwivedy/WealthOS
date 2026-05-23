const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// Routes
app.use("/api", require("./routes/dashboard"));
app.use("/api", require("./routes/portfolio"));
app.use("/api", require("./routes/transactions"));
app.use("/api", require("./routes/alerts"));
app.use("/api", require("./routes/stocks"));
app.use("/api/auth", require("./routes/auth"));

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "WealthOS API", timestamp: new Date() });
});

// Error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err);
  res.status(500).json({ error: err.message || "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`🚀 WealthOS API running on http://localhost:${PORT}`);
});
