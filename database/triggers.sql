-- ============================================================
-- WealthOS — Triggers
-- Auto-update mechanisms for data consistency
-- ============================================================

USE wealthos;

DELIMITER //

-- ────────────────────────────────────────────────────────────
-- TRIGGER: Update STOCK_MASTER current_price when new
-- price history is inserted
-- ────────────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_price_history_update //

CREATE TRIGGER trg_price_history_update
AFTER INSERT ON PRICE_HISTORY
FOR EACH ROW
BEGIN
    UPDATE STOCK_MASTER
    SET current_price = NEW.close_price
    WHERE stock_id = NEW.stock_id;
END //

-- ────────────────────────────────────────────────────────────
-- TRIGGER: Check and mark alerts as triggered when stock
-- price changes
-- ────────────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_check_alerts_on_price //

CREATE TRIGGER trg_check_alerts_on_price
AFTER UPDATE ON STOCK_MASTER
FOR EACH ROW
BEGIN
    -- Trigger ABOVE alerts
    UPDATE ALERTS
    SET is_triggered = TRUE,
        triggered_at = CURRENT_TIMESTAMP
    WHERE stock_id = NEW.stock_id
      AND condition_type = 'ABOVE'
      AND target_price <= NEW.current_price
      AND is_triggered = FALSE;

    -- Trigger BELOW alerts
    UPDATE ALERTS
    SET is_triggered = TRUE,
        triggered_at = CURRENT_TIMESTAMP
    WHERE stock_id = NEW.stock_id
      AND condition_type = 'BELOW'
      AND target_price >= NEW.current_price
      AND is_triggered = FALSE;
END //

-- ────────────────────────────────────────────────────────────
-- TRIGGER: Log account balance changes into AUDIT_LOG
-- ────────────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_account_balance_log //

CREATE TRIGGER trg_account_balance_log
AFTER UPDATE ON ACCOUNTS
FOR EACH ROW
BEGIN
    IF OLD.balance <> NEW.balance THEN
        INSERT INTO AUDIT_LOG (table_name, operation, record_id, old_values, new_values)
        VALUES (
            'ACCOUNTS', 
            'UPDATE', 
            NEW.account_id, 
            JSON_OBJECT('balance', OLD.balance), 
            JSON_OBJECT('balance', NEW.balance)
        );
    END IF;
END //

-- ────────────────────────────────────────────────────────────
-- TRIGGER: Prevent negative account balances
-- ────────────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_prevent_negative_balance //

CREATE TRIGGER trg_prevent_negative_balance
BEFORE UPDATE ON ACCOUNTS
FOR EACH ROW
BEGIN
    IF NEW.balance < 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Account balance cannot fall below zero';
    END IF;
END //

DELIMITER ;
