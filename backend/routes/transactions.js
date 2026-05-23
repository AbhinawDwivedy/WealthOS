const router = require("express").Router();
const db = require("../db");

// POST /api/buy — Execute buy via stored procedure
router.post("/buy", async (req, res) => {
  try {
    const { account_id = 1, stock_id, quantity, price } = req.body;
    if (!stock_id || !quantity || !price) {
      return res.status(400).json({ error: "stock_id, quantity, and price are required" });
    }
    const [result] = await db.query(
      "CALL buy_stock(?, ?, ?, ?)", [account_id, stock_id, quantity, price]
    );
    res.json({ success: true, data: result[0][0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/sell — Execute sell via FIFO stored procedure
router.post("/sell", async (req, res) => {
  try {
    const { account_id = 1, stock_id, quantity, price } = req.body;
    if (!stock_id || !quantity || !price) {
      return res.status(400).json({ error: "stock_id, quantity, and price are required" });
    }
    const [result] = await db.query(
      "CALL sell_stock_fifo(?, ?, ?, ?)", [account_id, stock_id, quantity, price]
    );
    res.json({ success: true, data: result[0][0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/transactions — Transaction history
router.get("/transactions", async (req, res) => {
  try {
    const accountId = req.query.account_id || 1;
    const limit = parseInt(req.query.limit) || 50;
    const [rows] = await db.query(
      `SELECT t.*, s.ticker, s.company_name
       FROM TRANSACTION_LOG t
       LEFT JOIN STOCK_MASTER s ON t.stock_id = s.stock_id
       WHERE t.account_id = ?
       ORDER BY t.created_at DESC
       LIMIT ?`, [accountId, limit]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
