-- ============================================================
-- WealthOS — Views
-- Analytical views for portfolio and stock insights
-- ============================================================

USE wealthos;

-- ────────────────────────────────────────────────────────────
-- VIEW: portfolio_summary
-- Comprehensive view of each holding with current valuation
-- ────────────────────────────────────────────────────────────
DROP VIEW IF EXISTS portfolio_summary;

CREATE VIEW portfolio_summary AS
SELECT
    h.holding_id,
    h.account_id,
    h.stock_id,
    s.ticker,
    s.company_name,
    s.sector,
    h.quantity,
    h.avg_price,
    s.current_price,
    (h.quantity * h.avg_price)     AS invested_value,
    (h.quantity * s.current_price) AS current_value,
    (h.quantity * s.current_price) - (h.quantity * h.avg_price) AS unrealized_gain,
    CASE
        WHEN h.avg_price > 0 THEN
            ROUND(((s.current_price - h.avg_price) / h.avg_price) * 100, 2)
        ELSE 0
    END AS gain_pct,
    h.net_gain AS realized_gain,
    h.updated_at
FROM HOLDINGS h
JOIN STOCK_MASTER s ON h.stock_id = s.stock_id
WHERE h.quantity > 0;

-- ────────────────────────────────────────────────────────────
-- VIEW: top_stocks
-- Ranks stocks by total investment across all accounts
-- ────────────────────────────────────────────────────────────
DROP VIEW IF EXISTS top_stocks;

CREATE VIEW top_stocks AS
SELECT
    s.stock_id,
    s.ticker,
    s.company_name,
    s.sector,
    s.current_price,
    COALESCE(SUM(h.quantity), 0)                    AS total_shares_held,
    COALESCE(SUM(h.quantity * s.current_price), 0)  AS total_market_value,
    COALESCE(SUM(h.quantity * h.avg_price), 0)      AS total_invested,
    COALESCE(SUM(h.quantity * s.current_price) - SUM(h.quantity * h.avg_price), 0) AS total_gain,
    COUNT(DISTINCT h.account_id) AS holder_count
FROM STOCK_MASTER s
LEFT JOIN HOLDINGS h ON s.stock_id = h.stock_id AND h.quantity > 0
GROUP BY s.stock_id, s.ticker, s.company_name, s.sector, s.current_price
ORDER BY total_market_value DESC;

-- ────────────────────────────────────────────────────────────
-- VIEW: stock_performance_ranking (Window Functions)
-- Uses window functions (RANK) to rank stocks by performance
-- ────────────────────────────────────────────────────────────
DROP VIEW IF EXISTS stock_performance_ranking;

CREATE VIEW stock_performance_ranking AS
SELECT 
    stock_id,
    ticker,
    company_name,
    sector,
    current_price,
    RANK() OVER (PARTITION BY sector ORDER BY current_price DESC) AS sector_price_rank,
    RANK() OVER (ORDER BY market_cap DESC) AS overall_market_cap_rank
FROM STOCK_MASTER;

-- ────────────────────────────────────────────────────────────
-- VIEW: daily_portfolio_growth (CTEs & Window Functions)
-- Analyzes daily transaction growth using CTEs and LAG()
-- ────────────────────────────────────────────────────────────
DROP VIEW IF EXISTS daily_portfolio_growth;

CREATE VIEW daily_portfolio_growth AS
WITH DailyTotals AS (
    SELECT 
        account_id,
        DATE(created_at) AS txn_date,
        SUM(CASE WHEN txn_type = 'DEPOSIT' OR txn_type = 'SELL' THEN total_amount ELSE 0 END) -
        SUM(CASE WHEN txn_type = 'WITHDRAWAL' OR txn_type = 'BUY' THEN total_amount ELSE 0 END) AS net_daily_flow
    FROM TRANSACTION_LOG
    GROUP BY account_id, DATE(created_at)
)
SELECT 
    account_id,
    txn_date,
    net_daily_flow,
    SUM(net_daily_flow) OVER (PARTITION BY account_id ORDER BY txn_date ROWS UNBOUNDED PRECEDING) AS cumulative_flow,
    LAG(net_daily_flow, 1) OVER (PARTITION BY account_id ORDER BY txn_date) AS prev_day_flow
FROM DailyTotals;

-- ────────────────────────────────────────────────────────────
-- VIEW: vw_account_net_worth
-- Master aggregated view of a user's total net worth across all asset classes
-- ────────────────────────────────────────────────────────────
DROP VIEW IF EXISTS vw_account_net_worth;

CREATE VIEW vw_account_net_worth AS
SELECT 
    a.account_id,
    u.full_name,
    a.balance AS cash_balance,
    COALESCE((SELECT SUM(quantity * s.current_price) FROM HOLDINGS h JOIN STOCK_MASTER s ON h.stock_id = s.stock_id WHERE h.account_id = a.account_id), 0) AS stock_value,
    COALESCE((SELECT SUM(current_value) FROM MUTUAL_FUNDS mf WHERE mf.account_id = a.account_id), 0) AS mutual_fund_value,
    COALESCE((SELECT SUM(principal) FROM FIXED_DEPOSITS fd WHERE fd.account_id = a.account_id AND fd.status = 'ACTIVE'), 0) AS fixed_deposit_value,
    COALESCE((SELECT SUM(face_value * quantity) FROM GOVT_BONDS gb WHERE gb.account_id = a.account_id AND gb.status = 'ACTIVE'), 0) AS bond_value,
    (
        a.balance +
        COALESCE((SELECT SUM(quantity * s.current_price) FROM HOLDINGS h JOIN STOCK_MASTER s ON h.stock_id = s.stock_id WHERE h.account_id = a.account_id), 0) +
        COALESCE((SELECT SUM(current_value) FROM MUTUAL_FUNDS mf WHERE mf.account_id = a.account_id), 0) +
        COALESCE((SELECT SUM(principal) FROM FIXED_DEPOSITS fd WHERE fd.account_id = a.account_id AND fd.status = 'ACTIVE'), 0) +
        COALESCE((SELECT SUM(face_value * quantity) FROM GOVT_BONDS gb WHERE gb.account_id = a.account_id AND gb.status = 'ACTIVE'), 0)
    ) AS total_net_worth
FROM ACCOUNTS a
JOIN USERS u ON a.user_id = u.user_id;
