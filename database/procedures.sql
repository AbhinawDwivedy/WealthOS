-- ============================================================
-- WealthOS — Stored Procedures
-- buy_stock() and sell_stock_fifo() with full FIFO logic
-- ============================================================

USE wealthos;

DELIMITER //

-- ────────────────────────────────────────────────────────────
-- PROCEDURE: buy_stock
-- Executes a stock purchase: creates buy order, updates
-- holdings, logs transaction, deducts account balance.
-- ────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS buy_stock //

CREATE PROCEDURE buy_stock(
    IN p_account_id INT,
    IN p_stock_id   INT,
    IN p_quantity    INT,
    IN p_price       DECIMAL(12,2)
)
BEGIN
    DECLARE v_total       DECIMAL(15,2);
    DECLARE v_balance     DECIMAL(15,2);
    DECLARE v_current_qty INT DEFAULT 0;
    DECLARE v_current_avg DECIMAL(12,2) DEFAULT 0.00;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SET v_total = p_quantity * p_price;

    -- Check account balance (WITH ROW-LEVEL PESSIMISTIC LOCKING)
    -- This prevents race conditions where two rapid requests could double-spend
    SELECT balance INTO v_balance
    FROM ACCOUNTS WHERE account_id = p_account_id FOR UPDATE;

    IF v_balance IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Account not found';
    END IF;

    IF v_balance < v_total THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Insufficient balance';
    END IF;

    -- Deduct balance
    UPDATE ACCOUNTS
    SET balance = balance - v_total
    WHERE account_id = p_account_id;

    -- Insert buy order
    INSERT INTO BUY_ORDERS (account_id, stock_id, quantity, remaining_qty, price_per_unit, total_amount)
    VALUES (p_account_id, p_stock_id, p_quantity, p_quantity, p_price, v_total);

    -- Update or insert holdings
    SELECT quantity, avg_price INTO v_current_qty, v_current_avg
    FROM HOLDINGS
    WHERE account_id = p_account_id AND stock_id = p_stock_id;

    IF v_current_qty IS NULL OR v_current_qty = 0 THEN
        INSERT INTO HOLDINGS (account_id, stock_id, quantity, avg_price, net_gain)
        VALUES (p_account_id, p_stock_id, p_quantity, p_price, 0.00)
        ON DUPLICATE KEY UPDATE
            quantity  = p_quantity,
            avg_price = p_price,
            net_gain  = 0.00;
    ELSE
        UPDATE HOLDINGS
        SET quantity  = v_current_qty + p_quantity,
            avg_price = ((v_current_avg * v_current_qty) + (p_price * p_quantity)) / (v_current_qty + p_quantity)
        WHERE account_id = p_account_id AND stock_id = p_stock_id;
    END IF;

    -- Log transaction
    INSERT INTO TRANSACTION_LOG (account_id, stock_id, txn_type, quantity, price, total_amount, description)
    VALUES (p_account_id, p_stock_id, 'BUY', p_quantity, p_price, v_total,
            CONCAT('Bought ', p_quantity, ' shares at $', p_price));

    COMMIT;

    -- Return success
    SELECT 'BUY_SUCCESS' AS status, v_total AS total_cost;
END //


-- ────────────────────────────────────────────────────────────
-- PROCEDURE: sell_stock_fifo
-- Sells stock using FIFO (First-In, First-Out) logic.
-- Iterates buy orders from oldest to newest, deducting
-- quantities and calculating realized gains.
-- ────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sell_stock_fifo //

CREATE PROCEDURE sell_stock_fifo(
    IN p_account_id INT,
    IN p_stock_id   INT,
    IN p_quantity    INT,
    IN p_price       DECIMAL(12,2)
)
BEGIN
    DECLARE v_remaining      INT DEFAULT p_quantity;
    DECLARE v_batch_id       INT;
    DECLARE v_batch_qty      INT;
    DECLARE v_batch_price    DECIMAL(12,2);
    DECLARE v_total_proceeds DECIMAL(15,2) DEFAULT 0.00;
    DECLARE v_total_cost     DECIMAL(15,2) DEFAULT 0.00;
    DECLARE v_realized_gain  DECIMAL(12,2) DEFAULT 0.00;
    DECLARE v_deduct         INT;
    DECLARE v_available      INT DEFAULT 0;
    DECLARE done             INT DEFAULT FALSE;

    -- Cursor: get buy orders in FIFO order (oldest first)
    DECLARE fifo_cursor CURSOR FOR
        SELECT buy_order_id, remaining_qty, price_per_unit
        FROM BUY_ORDERS
        WHERE account_id = p_account_id
          AND stock_id   = p_stock_id
          AND remaining_qty > 0
        ORDER BY created_at ASC;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    -- 1. Check total available quantity and Lock Holdings (ROW-LEVEL LOCKING)
    -- This ensures no other parallel transaction can sell the same stock simultaneously
    SELECT COALESCE(SUM(remaining_qty), 0) INTO v_available
    FROM BUY_ORDERS
    WHERE account_id = p_account_id
      AND stock_id   = p_stock_id
      AND remaining_qty > 0 FOR UPDATE;

    IF v_available < p_quantity THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Insufficient stock quantity to sell';
    END IF;

    -- 2. Process FIFO sell
    OPEN fifo_cursor;

    fifo_loop: LOOP
        FETCH fifo_cursor INTO v_batch_id, v_batch_qty, v_batch_price;

        IF done OR v_remaining <= 0 THEN
            LEAVE fifo_loop;
        END IF;

        IF v_batch_qty >= v_remaining THEN
            SET v_deduct = v_remaining;
        ELSE
            SET v_deduct = v_batch_qty;
        END IF;

        -- Update buy order remaining quantity
        UPDATE BUY_ORDERS
        SET remaining_qty = remaining_qty - v_deduct
        WHERE buy_order_id = v_batch_id;

        -- Accumulate cost basis and proceeds
        SET v_total_cost     = v_total_cost + (v_deduct * v_batch_price);
        SET v_total_proceeds = v_total_proceeds + (v_deduct * p_price);
        SET v_remaining      = v_remaining - v_deduct;

    END LOOP;

    CLOSE fifo_cursor;

    -- 3. Calculate realized gain
    SET v_realized_gain = v_total_proceeds - v_total_cost;

    -- 4. Insert sell order
    INSERT INTO SELL_ORDERS (account_id, stock_id, quantity, price_per_unit, total_amount, realized_gain)
    VALUES (p_account_id, p_stock_id, p_quantity, p_price, v_total_proceeds, v_realized_gain);

    -- 5. Update holdings
    UPDATE HOLDINGS
    SET quantity = quantity - p_quantity,
        net_gain = net_gain + v_realized_gain
    WHERE account_id = p_account_id AND stock_id = p_stock_id;

    -- Remove holding row if quantity hits zero
    DELETE FROM HOLDINGS
    WHERE account_id = p_account_id
      AND stock_id   = p_stock_id
      AND quantity    <= 0;

    -- 6. Credit account balance
    UPDATE ACCOUNTS
    SET balance = balance + v_total_proceeds
    WHERE account_id = p_account_id;

    -- 7. Log transaction
    INSERT INTO TRANSACTION_LOG (account_id, stock_id, txn_type, quantity, price, total_amount, description)
    VALUES (p_account_id, p_stock_id, 'SELL', p_quantity, p_price, v_total_proceeds,
            CONCAT('Sold ', p_quantity, ' shares at $', p_price, ' | Gain: $', v_realized_gain));

    COMMIT;

    -- Return results
    SELECT 'SELL_SUCCESS' AS status,
           v_total_proceeds AS total_proceeds,
           v_total_cost     AS cost_basis,
           v_realized_gain  AS realized_gain;
END //

-- ────────────────────────────────────────────────────────────
-- PROCEDURE: transfer_funds
-- Transfers funds between two accounts using transactions
-- ────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS transfer_funds //

CREATE PROCEDURE transfer_funds(
    IN p_from_account INT,
    IN p_to_account INT,
    IN p_amount DECIMAL(15,2)
)
BEGIN
    DECLARE v_from_balance DECIMAL(15,2);
    
    -- Start transaction explicitly
    START TRANSACTION;
    
    -- Check balance with FOR UPDATE lock to prevent race conditions
    SELECT balance INTO v_from_balance
    FROM ACCOUNTS WHERE account_id = p_from_account FOR UPDATE;
    
    IF v_from_balance < p_amount THEN
        ROLLBACK;
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient funds for transfer';
    END IF;
    
    -- Lock target account
    SELECT balance FROM ACCOUNTS WHERE account_id = p_to_account FOR UPDATE;
    
    -- Execute transfer
    UPDATE ACCOUNTS SET balance = balance - p_amount WHERE account_id = p_from_account;
    UPDATE ACCOUNTS SET balance = balance + p_amount WHERE account_id = p_to_account;
    
    -- Log transactions
    INSERT INTO TRANSACTION_LOG (account_id, txn_type, total_amount, description)
    VALUES (p_from_account, 'WITHDRAWAL', p_amount, CONCAT('Transfer to account ', p_to_account));
    
    INSERT INTO TRANSACTION_LOG (account_id, txn_type, total_amount, description)
    VALUES (p_to_account, 'DEPOSIT', p_amount, CONCAT('Transfer from account ', p_from_account));
    
    COMMIT;
    
    SELECT 'TRANSFER_SUCCESS' AS status, p_amount AS transferred_amount;
END //

-- ────────────────────────────────────────────────────────────
-- PROCEDURE: deposit_funds
-- ────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS deposit_funds //

CREATE PROCEDURE deposit_funds(
    IN p_account_id INT,
    IN p_amount DECIMAL(15,2)
)
BEGIN
    UPDATE ACCOUNTS SET balance = balance + p_amount WHERE account_id = p_account_id;
    
    INSERT INTO TRANSACTION_LOG (account_id, txn_type, total_amount, description)
    VALUES (p_account_id, 'DEPOSIT', p_amount, 'Direct deposit');
    
    SELECT 'DEPOSIT_SUCCESS' AS status, p_amount AS amount_deposited;
END //

DELIMITER ;
