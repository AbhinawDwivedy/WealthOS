-- WealthOS — Indexes
USE wealthos;

CREATE INDEX idx_transaction_account ON TRANSACTION_LOG(account_id);
CREATE INDEX idx_transaction_type_date ON TRANSACTION_LOG(txn_type, created_at);
CREATE INDEX idx_holdings_stock ON HOLDINGS(stock_id);
CREATE INDEX idx_buy_orders_fifo ON BUY_ORDERS(account_id, stock_id, created_at);
CREATE INDEX idx_buy_orders_remaining ON BUY_ORDERS(remaining_qty);
CREATE INDEX idx_price_history_stock_date ON PRICE_HISTORY(stock_id, recorded_at);
CREATE INDEX idx_alerts_account ON ALERTS(account_id);
CREATE INDEX idx_alerts_stock ON ALERTS(stock_id, is_triggered);
