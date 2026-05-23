-- ============================================================
-- WealthOS — Scheduled Events
-- Background database jobs for automation (replaces cron jobs)
-- Note: Requires `SET GLOBAL event_scheduler = ON;` in MySQL
-- ============================================================

USE wealthos;

-- Enable the event scheduler if not already enabled
SET GLOBAL event_scheduler = ON;

-- ────────────────────────────────────────────────────────────
-- EVENT: process_price_alerts
-- Runs every 1 minute. Checks if any pending alerts have been
-- hit by the current stock price, and marks them as triggered.
-- ────────────────────────────────────────────────────────────
DROP EVENT IF EXISTS process_price_alerts;

DELIMITER //

CREATE EVENT process_price_alerts
ON SCHEDULE EVERY 1 MINUTE
DO
BEGIN
    -- Update "ABOVE" condition alerts
    UPDATE ALERTS a
    JOIN STOCK_MASTER s ON a.stock_id = s.stock_id
    SET a.is_triggered = TRUE, 
        a.triggered_at = CURRENT_TIMESTAMP
    WHERE a.is_triggered = FALSE
      AND a.condition_type = 'ABOVE'
      AND s.current_price >= a.target_price;

    -- Update "BELOW" condition alerts
    UPDATE ALERTS a
    JOIN STOCK_MASTER s ON a.stock_id = s.stock_id
    SET a.is_triggered = TRUE, 
        a.triggered_at = CURRENT_TIMESTAMP
    WHERE a.is_triggered = FALSE
      AND a.condition_type = 'BELOW'
      AND s.current_price <= a.target_price;
      
    -- Note: In a real-world enterprise app, we could also insert a notification 
    -- record here for the Node.js backend to push via WebSockets.
END //

DELIMITER ;

-- ────────────────────────────────────────────────────────────
-- EVENT: archive_old_audit_logs
-- Runs monthly. Moves audit logs older than 1 year to a 
-- hypothetical archive table (or deletes them to save space).
-- ────────────────────────────────────────────────────────────
DROP EVENT IF EXISTS archive_old_audit_logs;

CREATE EVENT archive_old_audit_logs
ON SCHEDULE EVERY 1 MONTH
STARTS CURRENT_TIMESTAMP
DO
BEGIN
    -- Delete audit logs older than 1 year to keep the active table lean
    DELETE FROM AUDIT_LOG 
    WHERE changed_at < DATE_SUB(NOW(), INTERVAL 1 YEAR);
END;
