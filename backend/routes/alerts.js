const router = require("express").Router();
const db = require("../db");

// GET /api/alerts
router.get("/alerts", async (req, res) => {
  try {
    const accountId = req.query.account_id || 1;
    const [rows] = await db.query(
      `SELECT a.*, s.ticker, s.company_name, s.current_price
       FROM ALERTS a
       JOIN STOCK_MASTER s ON a.stock_id = s.stock_id
       WHERE a.account_id = ?
       ORDER BY a.created_at DESC`, [accountId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/alert
router.post("/alert", async (req, res) => {
  try {
    const { account_id = 1, stock_id, target_price, condition_type } = req.body;
    if (!stock_id || !target_price || !condition_type) {
      return res.status(400).json({ error: "stock_id, target_price, and condition_type required" });
    }
    const [result] = await db.query(
      `INSERT INTO ALERTS (account_id, stock_id, target_price, condition_type)
       VALUES (?, ?, ?, ?)`, [account_id, stock_id, target_price, condition_type]
    );
    res.json({ success: true, alert_id: result.insertId });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/alert/:id
router.delete("/alert/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM ALERTS WHERE alert_id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
