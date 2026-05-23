const router = require("express").Router();
const db = require("../db");

// GET /api/portfolio — Full portfolio from view
router.get("/portfolio", async (req, res) => {
  try {
    const accountId = req.query.account_id || 1;
    const [rows] = await db.query(
      "SELECT * FROM portfolio_summary WHERE account_id = ?", [accountId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/holdings — Current holdings
router.get("/holdings", async (req, res) => {
  try {
    const accountId = req.query.account_id || 1;
    const [rows] = await db.query(
      `SELECT h.*, s.ticker, s.company_name, s.current_price, s.sector
       FROM HOLDINGS h
       JOIN STOCK_MASTER s ON h.stock_id = s.stock_id
       WHERE h.account_id = ? AND h.quantity > 0`, [accountId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
