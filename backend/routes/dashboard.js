const router = require("express").Router();
const db = require("../db");

// GET /api/dashboard — Aggregated dashboard stats
router.get("/dashboard", async (req, res) => {
  try {
    const accountId = req.query.account_id || 1;

    // Account balance
    const [accounts] = await db.query(
      "SELECT balance FROM ACCOUNTS WHERE account_id = ?", [accountId]
    );

    // Portfolio summary
    const [holdings] = await db.query(
      "SELECT * FROM portfolio_summary WHERE account_id = ?", [accountId]
    );

    // Recent transactions
    const [transactions] = await db.query(
      `SELECT t.*, s.ticker, s.company_name 
       FROM TRANSACTION_LOG t 
       LEFT JOIN STOCK_MASTER s ON t.stock_id = s.stock_id 
       WHERE t.account_id = ? 
       ORDER BY t.created_at DESC LIMIT 10`, [accountId]
    );

    const totalValue = holdings.reduce((sum, h) => sum + Number(h.current_value), 0);
    const totalInvested = holdings.reduce((sum, h) => sum + Number(h.invested_value), 0);
    const totalGain = totalValue - totalInvested;
    const totalRealizedGain = holdings.reduce((sum, h) => sum + Number(h.realized_gain), 0);

    res.json({
      balance: accounts[0]?.balance || 0,
      totalValue,
      totalInvested,
      totalGain,
      totalRealizedGain,
      gainPct: totalInvested > 0 ? ((totalGain / totalInvested) * 100).toFixed(2) : 0,
      holdingsCount: holdings.length,
      holdings,
      recentTransactions: transactions,
    });
  } catch (err) {
    console.error("Dashboard error:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
