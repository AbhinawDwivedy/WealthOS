-- ============================================================
-- WealthOS — Custom SQL Functions
-- Reusable functions for portfolio calculations
-- ============================================================

USE wealthos;

DELIMITER //

-- ────────────────────────────────────────────────────────────
-- FUNCTION: calculate_portfolio_value
-- Returns total current market value for an account
-- ────────────────────────────────────────────────────────────
DROP FUNCTION IF EXISTS calculate_portfolio_value //

CREATE FUNCTION calculate_portfolio_value(p_account_id INT)
RETURNS DECIMAL(15,2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_total DECIMAL(15,2) DEFAULT 0.00;

    SELECT COALESCE(SUM(h.quantity * s.current_price), 0.00)
    INTO v_total
    FROM HOLDINGS h
    JOIN STOCK_MASTER s ON h.stock_id = s.stock_id
    WHERE h.account_id = p_account_id AND h.quantity > 0;

    RETURN v_total;
END //

-- ────────────────────────────────────────────────────────────
-- FUNCTION: get_fifo_cost_basis
-- Returns the FIFO cost basis for a stock in an account
-- (weighted average of remaining buy orders, oldest first)
-- ────────────────────────────────────────────────────────────
DROP FUNCTION IF EXISTS get_fifo_cost_basis //

CREATE FUNCTION get_fifo_cost_basis(p_account_id INT, p_stock_id INT)
RETURNS DECIMAL(15,2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_cost DECIMAL(15,2) DEFAULT 0.00;

    SELECT COALESCE(SUM(remaining_qty * price_per_unit), 0.00)
    INTO v_cost
    FROM BUY_ORDERS
    WHERE account_id = p_account_id
      AND stock_id = p_stock_id
      AND remaining_qty > 0;

    RETURN v_cost;
END //

-- ────────────────────────────────────────────────────────────
-- FUNCTION: calculate_unrealized_pnl
-- Returns unrealized profit/loss for an account
-- ────────────────────────────────────────────────────────────
DROP FUNCTION IF EXISTS calculate_unrealized_pnl //

CREATE FUNCTION calculate_unrealized_pnl(p_account_id INT)
RETURNS DECIMAL(15,2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_pnl DECIMAL(15,2) DEFAULT 0.00;

    SELECT COALESCE(SUM((s.current_price - h.avg_price) * h.quantity), 0.00)
    INTO v_pnl
    FROM HOLDINGS h
    JOIN STOCK_MASTER s ON h.stock_id = s.stock_id
    WHERE h.account_id = p_account_id AND h.quantity > 0;

    RETURN v_pnl;
END //

-- ────────────────────────────────────────────────────────────
-- FUNCTION: get_total_realized_gains
-- Returns total realized gains from all sell orders
-- ────────────────────────────────────────────────────────────
DROP FUNCTION IF EXISTS get_total_realized_gains //

CREATE FUNCTION get_total_realized_gains(p_account_id INT)
RETURNS DECIMAL(15,2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_gains DECIMAL(15,2) DEFAULT 0.00;

    SELECT COALESCE(SUM(realized_gain), 0.00)
    INTO v_gains
    FROM SELL_ORDERS
    WHERE account_id = p_account_id;

    RETURN v_gains;
END //

-- ────────────────────────────────────────────────────────────
-- FUNCTION: get_stock_volatility
-- Calculates price volatility (std deviation) from history
-- ────────────────────────────────────────────────────────────
DROP FUNCTION IF EXISTS get_stock_volatility //

CREATE FUNCTION get_stock_volatility(p_stock_id INT, p_days INT)
RETURNS DECIMAL(10,4)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_volatility DECIMAL(10,4) DEFAULT 0.0000;

    SELECT COALESCE(STDDEV(close_price), 0.0000)
    INTO v_volatility
    FROM PRICE_HISTORY
    WHERE stock_id = p_stock_id
      AND recorded_at >= DATE_SUB(CURDATE(), INTERVAL p_days DAY);

    RETURN v_volatility;
END //

-- ────────────────────────────────────────────────────────────
-- FUNCTION: calculate_net_worth
-- Returns total net worth = cash balance + portfolio value
-- ────────────────────────────────────────────────────────────
DROP FUNCTION IF EXISTS calculate_net_worth //

CREATE FUNCTION calculate_net_worth(p_account_id INT)
RETURNS DECIMAL(15,2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_balance     DECIMAL(15,2) DEFAULT 0.00;
    DECLARE v_portfolio   DECIMAL(15,2) DEFAULT 0.00;

    SELECT COALESCE(balance, 0) INTO v_balance
    FROM ACCOUNTS WHERE account_id = p_account_id;

    SET v_portfolio = calculate_portfolio_value(p_account_id);

    RETURN v_balance + v_portfolio;
END //

DELIMITER ;
