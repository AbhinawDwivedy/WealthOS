-- ============================================================
-- WealthOS — Database Schema
-- Full relational schema for financial portfolio management
-- ============================================================

CREATE DATABASE IF NOT EXISTS wealthos;
USE wealthos;

-- ────────────────────────────────────────────────────────────
-- 1. USERS — Application users
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS USERS (
    user_id       INT AUTO_INCREMENT PRIMARY KEY,
    full_name     VARCHAR(100)  NOT NULL,
    email         VARCHAR(150)  NOT NULL UNIQUE,
    password_hash VARCHAR(255)  NOT NULL,
    phone         VARCHAR(20),
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- 2. ACCOUNTS — Financial accounts per user
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ACCOUNTS (
    account_id   INT AUTO_INCREMENT PRIMARY KEY,
    user_id      INT            NOT NULL,
    account_type ENUM('DEMAT','SAVINGS','TRADING') DEFAULT 'TRADING',
    balance      DECIMAL(15,2)  NOT NULL DEFAULT 100000.00,
    currency     VARCHAR(10)    DEFAULT 'USD',
    created_at   TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES USERS(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- 3. STOCK_MASTER — Catalog of all available stocks
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS STOCK_MASTER (
    stock_id      INT AUTO_INCREMENT PRIMARY KEY,
    ticker        VARCHAR(10)   NOT NULL UNIQUE,
    company_name  VARCHAR(150)  NOT NULL,
    sector        VARCHAR(80),
    current_price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    market_cap    DECIMAL(18,2),
    updated_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- 4. HOLDINGS — Current stock positions per account
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS HOLDINGS (
    holding_id   INT AUTO_INCREMENT PRIMARY KEY,
    account_id   INT           NOT NULL,
    stock_id     INT           NOT NULL,
    quantity     INT           NOT NULL DEFAULT 0,
    avg_price    DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    net_gain     DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    updated_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_account_stock (account_id, stock_id),
    FOREIGN KEY (account_id) REFERENCES ACCOUNTS(account_id) ON DELETE CASCADE,
    FOREIGN KEY (stock_id)   REFERENCES STOCK_MASTER(stock_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- 5. BUY_ORDERS — Individual buy records (needed for FIFO)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS BUY_ORDERS (
    buy_order_id    INT AUTO_INCREMENT PRIMARY KEY,
    account_id      INT           NOT NULL,
    stock_id        INT           NOT NULL,
    quantity        INT           NOT NULL,
    remaining_qty   INT           NOT NULL,
    price_per_unit  DECIMAL(12,2) NOT NULL,
    total_amount    DECIMAL(15,2) NOT NULL,
    created_at      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES ACCOUNTS(account_id) ON DELETE CASCADE,
    FOREIGN KEY (stock_id)   REFERENCES STOCK_MASTER(stock_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- 6. SELL_ORDERS — Sell records
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS SELL_ORDERS (
    sell_order_id   INT AUTO_INCREMENT PRIMARY KEY,
    account_id      INT           NOT NULL,
    stock_id        INT           NOT NULL,
    quantity        INT           NOT NULL,
    price_per_unit  DECIMAL(12,2) NOT NULL,
    total_amount    DECIMAL(15,2) NOT NULL,
    realized_gain   DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    created_at      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES ACCOUNTS(account_id) ON DELETE CASCADE,
    FOREIGN KEY (stock_id)   REFERENCES STOCK_MASTER(stock_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- 7. TRANSACTION_LOG — All financial transactions
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS TRANSACTION_LOG (
    txn_id       INT AUTO_INCREMENT,
    account_id   INT           NOT NULL,
    stock_id     INT,
    txn_type     ENUM('BUY','SELL','DEPOSIT','WITHDRAWAL','DIVIDEND') NOT NULL,
    quantity     INT           DEFAULT 0,
    price        DECIMAL(12,2) DEFAULT 0.00,
    total_amount DECIMAL(15,2) NOT NULL,
    description  VARCHAR(255),
    created_at   DATETIME      DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (txn_id, created_at)
    -- Foreign keys removed as MySQL does not support FKs on partitioned tables
) ENGINE=InnoDB
PARTITION BY RANGE (YEAR(created_at)) (
    PARTITION p2024 VALUES LESS THAN (2025),
    PARTITION p2025 VALUES LESS THAN (2026),
    PARTITION p2026 VALUES LESS THAN (2027),
    PARTITION p_future VALUES LESS THAN MAXVALUE
);

-- ────────────────────────────────────────────────────────────
-- 8. FIXED_DEPOSITS
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS FIXED_DEPOSITS (
    fd_id         INT AUTO_INCREMENT PRIMARY KEY,
    account_id    INT           NOT NULL,
    principal     DECIMAL(15,2) NOT NULL,
    interest_rate DECIMAL(5,2)  NOT NULL,
    tenure_months INT           NOT NULL,
    maturity_date DATE          NOT NULL,
    status        ENUM('ACTIVE','MATURED','BROKEN') DEFAULT 'ACTIVE',
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES ACCOUNTS(account_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- 9. GOVT_BONDS
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS GOVT_BONDS (
    bond_id       INT AUTO_INCREMENT PRIMARY KEY,
    account_id    INT           NOT NULL,
    bond_name     VARCHAR(100)  NOT NULL,
    face_value    DECIMAL(15,2) NOT NULL,
    coupon_rate   DECIMAL(5,2)  NOT NULL,
    maturity_date DATE          NOT NULL,
    quantity      INT           NOT NULL DEFAULT 1,
    status        ENUM('ACTIVE','MATURED','SOLD') DEFAULT 'ACTIVE',
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES ACCOUNTS(account_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- 10. MUTUAL_FUNDS
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS MUTUAL_FUNDS (
    mf_id         INT AUTO_INCREMENT PRIMARY KEY,
    account_id    INT           NOT NULL,
    fund_name     VARCHAR(150)  NOT NULL,
    fund_type     ENUM('EQUITY','DEBT','HYBRID','INDEX') DEFAULT 'EQUITY',
    nav           DECIMAL(12,4) NOT NULL,
    units         DECIMAL(12,4) NOT NULL,
    invested_amt  DECIMAL(15,2) NOT NULL,
    current_value DECIMAL(15,2) NOT NULL,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES ACCOUNTS(account_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- 11. PRICE_HISTORY — Historical stock prices
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS PRICE_HISTORY (
    price_id    INT AUTO_INCREMENT,
    stock_id    INT           NOT NULL,
    open_price  DECIMAL(12,2),
    close_price DECIMAL(12,2) NOT NULL,
    high_price  DECIMAL(12,2),
    low_price   DECIMAL(12,2),
    volume      BIGINT,
    recorded_at DATE          NOT NULL,
    PRIMARY KEY (price_id, recorded_at),
    UNIQUE KEY uq_stock_date (stock_id, recorded_at)
    -- Foreign keys removed as MySQL does not support FKs on partitioned tables
) ENGINE=InnoDB
PARTITION BY RANGE (YEAR(recorded_at)) (
    PARTITION p2024 VALUES LESS THAN (2025),
    PARTITION p2025 VALUES LESS THAN (2026),
    PARTITION p2026 VALUES LESS THAN (2027),
    PARTITION p_future VALUES LESS THAN MAXVALUE
);

-- ────────────────────────────────────────────────────────────
-- 12. ALERTS — User price alerts
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ALERTS (
    alert_id    INT AUTO_INCREMENT PRIMARY KEY,
    account_id  INT           NOT NULL,
    stock_id    INT           NOT NULL,
    target_price DECIMAL(12,2) NOT NULL,
    condition_type ENUM('ABOVE','BELOW') NOT NULL,
    is_triggered BOOLEAN       DEFAULT FALSE,
    created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    triggered_at TIMESTAMP     NULL,
    FOREIGN KEY (account_id) REFERENCES ACCOUNTS(account_id) ON DELETE CASCADE,
    FOREIGN KEY (stock_id)   REFERENCES STOCK_MASTER(stock_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- 13. AUDIT_LOG — Tracks all data changes (trigger-powered)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS AUDIT_LOG (
    audit_id     INT AUTO_INCREMENT PRIMARY KEY,
    table_name   VARCHAR(50)   NOT NULL,
    operation    ENUM('INSERT','UPDATE','DELETE') NOT NULL,
    record_id    INT           NOT NULL,
    old_values   JSON,
    new_values   JSON,
    changed_by   VARCHAR(100)  DEFAULT 'SYSTEM',
    changed_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- 14. DIVIDEND_HISTORY — Dividend payouts per stock
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS DIVIDEND_HISTORY (
    dividend_id   INT AUTO_INCREMENT PRIMARY KEY,
    stock_id      INT           NOT NULL,
    dividend_amt  DECIMAL(10,4) NOT NULL,
    ex_date       DATE          NOT NULL,
    pay_date      DATE          NOT NULL,
    FOREIGN KEY (stock_id) REFERENCES STOCK_MASTER(stock_id) ON DELETE CASCADE
) ENGINE=InnoDB;
