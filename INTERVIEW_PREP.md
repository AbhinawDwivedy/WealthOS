# 🏆 Oracle Interview Cheat Sheet: WealthOS Project

This is your ultimate quick-reference guide before your interview. If the interviewer asks about your projects, steer the conversation toward **WealthOS**.

## 🎯 The 30-Second Elevator Pitch
> *"I built WealthOS, a full-stack financial portfolio management engine. While the React frontend and Node.js backend are modern and clean, the real star is the database architecture. I didn't rely on ORMs. I designed a 14-table relational schema and pushed the heavy lifting to the database layer. I wrote stored procedures with cursors to handle complex FIFO stock-selling logic, implemented strict ACID transactions with row-level locking to prevent race conditions, and used partitioning for scalability. It taught me how to treat the database as a robust logic engine, not just a storage bucket."*

---

## 🔑 Buzzwords to use (and how to back them up)

If they ask about **Concurrency / Race Conditions**:
*   **Say:** *"I used Pessimistic Row-Level Locking."*
*   **Proof in code:** In `procedures.sql`, `buy_stock` uses `SELECT balance ... FOR UPDATE`. This locks the specific user's row in the `ACCOUNTS` table until the transaction commits, preventing double-spending.

If they ask about **Data Integrity / ACID Properties**:
*   **Say:** *"I enforced Atomicity using Database Transactions and Exception Handlers."*
*   **Proof in code:** Inside `buy_stock` and `sell_stock_fifo`, everything is wrapped in `START TRANSACTION;` and `COMMIT;`. If any step fails, a `DECLARE EXIT HANDLER FOR SQLEXCEPTION` catches the error and issues a `ROLLBACK`.

If they ask about **Complex Logic / PL/SQL equivalent**:
*   **Say:** *"I used Database Cursors for FIFO Tax-Lot Accounting."*
*   **Proof in code:** In `sell_stock_fifo`, when a user sells 10 shares, a `CURSOR` iterates over historic `BUY_ORDERS` (ordered by oldest first) to precisely deduct shares and calculate the exact Realized Gain of that specific lot.

If they ask about **Scalability / Big Data**:
*   **Say:** *"I utilized Table Partitioning."*
*   **Proof in code:** In `schema.sql`, `TRANSACTION_LOG` and `PRICE_HISTORY` are configured with `PARTITION BY RANGE (YEAR)`. This allows the DB optimizer to prune partitions and drastically speed up queries for recent data.

If they ask about **Automation / Background Jobs**:
*   **Say:** *"I utilized Database Scheduled Events."*
*   **Proof in code:** Instead of a Node.js cron job, `events.sql` has `process_price_alerts` which runs every 1 minute natively inside the database engine to check stock prices against user alerts.

If they ask about **Analytics / Reporting**:
*   **Say:** *"I separated OLTP from OLAP using Database Views."*
*   **Proof in code:** `views.sql` contains `vw_account_net_worth` which dynamically joins Accounts, Holdings, Mutual Funds, and Bonds to provide a single, real-time aggregate net worth metric.

If they ask about **Security**:
*   **Say:** *"I prevented SQL Injection via Parameterized Queries and secured APIs with JWTs."*
*   **Proof in code:** The backend uses `db.query('...', [params])` and `jsonwebtoken` for stateless authentication.

---

## 🧠 "Why did you..." Questions

**Q: Why didn't you just use Prisma or an ORM like Sequelize?**
> *"ORMs are great for basic CRUD apps, but they often generate highly inefficient SQL for complex queries. Since this is a financial app requiring precise math and locking (like FIFO calculations and FOR UPDATE locks), I needed absolute control over the execution plan. Writing raw SQL procedures was the only way to guarantee performance and data integrity."*

**Q: Why put the FIFO logic in the Database instead of Node.js?**
> *"Node.js is single-threaded and great at high-speed I/O, but it's not designed for heavy, synchronous dataset calculations. By using Database Stored Procedures, I eliminated the network overhead of sending thousands of rows to the Node server, doing the math, and sending updates back. The data never leaves the database engine."*

**Q: Why use DECIMAL instead of FLOAT for the prices?**
> *"Float types use approximate binary floating-point representation, which can cause rounding errors (e.g., 0.1 + 0.2 = 0.30000000000000004). In a financial system, money must be exact, so I strictly used `DECIMAL(15,2)`."*

Good luck! You are bringing an Enterprise-grade architecture to an intern interview. You will do great.
