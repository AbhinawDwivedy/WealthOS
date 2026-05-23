const router = require("express").Router();
const db = require("../db");

// GET /api/stocks — All available stocks
router.get("/stocks", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM STOCK_MASTER ORDER BY ticker"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/stocks/:id/history — Price history for a stock
router.get("/stocks/:id/history", async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const [rows] = await db.query(
      `SELECT * FROM PRICE_HISTORY
       WHERE stock_id = ?
       ORDER BY recorded_at DESC
       LIMIT ?`, [req.params.id, days]
    );
    res.json(rows.reverse());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/top-stocks — From view
router.get("/top-stocks", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM top_stocks LIMIT 10");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
