# 🗄️ Database Architecture & Engineering Reference

This document serves as the absolute source of truth for the database tier of the **WealthOS** project. It is written to be a complete reference guide for interview preparation, detailing every table, relationship, and advanced SQL feature utilized.

## 📊 1. Schema Design (14 Tables)

The database (`wealthos`) is highly normalized (3NF) to prevent data redundancy and anomaly. 

### Core Entities
*   **`USERS`**: Stores application users. Uses `password_hash` (bcrypt) for security.
*   **`ACCOUNTS`**: Users can have multiple accounts. `balance` is strictly `DECIMAL(15,2)` to prevent floating-point rounding errors. Has `ON DELETE CASCADE` linked to Users.
*   **`STOCK_MASTER`**: The catalog of available stocks. Contains `ticker`, `current_price`, and `market_cap`.

### Financial Tracking
*   **`HOLDINGS`**: The aggregate current positions an account holds. Automatically tracks `quantity`, `avg_price`, and `net_gain`.
*   **`BUY_ORDERS`**: Crucial for FIFO accounting. Tracks individual purchases. The `remaining_qty` drops as users sell off these specific lots.
*   **`SELL_ORDERS`**: Tracks individual sell events and the exact `realized_gain` of that specific sale.
*   **`TRANSACTION_LOG`**: A massive ledger tracking all money movement (`BUY`, `SELL`, `DEPOSIT`, `WITHDRAWAL`). *Note: Partitioned by YEAR.*

### Alternative Assets
*   **`MUTUAL_FUNDS`**, **`FIXED_DEPOSITS`**, **`GOVT_BONDS`**: Extensions of the portfolio proving the schema can handle multi-asset classes. Contains maturity dates, coupon rates, and NAVs.

### System Tables
*   **`PRICE_HISTORY`**: Tracks daily OHLC (Open, High, Low, Close) data. *Partitioned by YEAR.*
*   **`ALERTS`**: User-defined price targets (`ABOVE` / `BELOW`).
*   **`AUDIT_LOG`**: System table that stores `old_values` and `new_values` as JSON strings. Exclusively populated by Database Triggers.
*   **`DIVIDEND_HISTORY`**: Tracks dividend payouts per stock.

---

## 🚀 2. Advanced SQL Concepts Implemented

This project transcends basic CRUD operations. Here are the enterprise-grade features implemented:

### A. Cursors & FIFO Tax-Lot Accounting
*   **Where:** `database/procedures.sql` -> `sell_stock_fifo`
*   **How it works:** When a user sells 10 shares, the procedure opens a **CURSOR** to iterate over `BUY_ORDERS` sorted by `created_at ASC`. It deducts shares from the oldest buy order first, accurately calculating the true Cost Basis and Realized Gain for tax purposes.

### B. Pessimistic Row-Level Locking
*   **Where:** `database/procedures.sql` -> `buy_stock` & `sell_stock_fifo`
*   **How it works:** We use `SELECT ... FOR UPDATE` when checking the account balance and stock holdings. This places an exclusive write-lock on the specific row. If two API requests hit at the exact same millisecond, the database forces one to wait, entirely preventing "double-spend" race conditions.

### C. ACID Transactions & Error Handling
*   **Where:** All Stored Procedures.
*   **How it works:** Wrapped in `START TRANSACTION` and `COMMIT`. We utilize `DECLARE EXIT HANDLER FOR SQLEXCEPTION` combined with `ROLLBACK`. If inserting a `BUY_ORDER` succeeds but updating the `ACCOUNT` balance fails, the entire transaction reverts, ensuring mathematical Atomicity.

### D. Table Partitioning (Big Data Scalability)
*   **Where:** `database/schema.sql` -> `TRANSACTION_LOG` & `PRICE_HISTORY`
*   **How it works:** These tables grow infinitely. They are partitioned using `PARTITION BY RANGE (YEAR(created_at))`. The query optimizer knows to ignore the 2024 partition physically on the disk if a user queries data from 2026. This drastically reduces I/O load.

### E. Database Scheduled Events (Background Jobs)
*   **Where:** `database/events.sql`
*   **How it works:** Instead of relying on a Node.js cron job, we use MySQL `CREATE EVENT`. `process_price_alerts` runs every 1 minute purely inside the database engine. It joins `ALERTS` with `STOCK_MASTER` and updates triggers automatically, reducing backend network traffic.

### F. Analytical Materialized Views (OLAP vs OLTP)
*   **Where:** `database/views.sql`
*   **How it works:** We separated transactional tables (OLTP) from reporting (OLAP). `vw_account_net_worth` is a master view that dynamically aggregates Cash, Stocks, Mutual Funds, and Bonds into a single net worth figure, hiding the complex `COALESCE` and `JOIN` logic from the backend developers.

### G. Database Triggers (Audit & Compliance)
*   **Where:** `database/triggers.sql`
*   **How it works:** Triggers automatically fire `AFTER UPDATE` or `AFTER DELETE` on critical tables. They serialize the row state into JSON and insert it into `AUDIT_LOG`, creating an immutable trail for compliance without requiring any backend API logic.
