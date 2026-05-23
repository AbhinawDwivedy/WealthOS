# ⚙️ Backend Architecture & API Reference

This document outlines the architecture, security, and integration logic of the WealthOS Node.js/Express backend.

## 🛠️ 1. Tech Stack
*   **Runtime:** Node.js
*   **Framework:** Express.js (REST API design)
*   **Database Driver:** `mysql2` (Specifically utilizing connection pools and Promises for async/await support).
*   **Security & Auth:** `bcryptjs` (Password hashing) and `jsonwebtoken` (Stateless auth).
*   **Middleware:** `cors` (Cross-Origin Resource Sharing) and `morgan` (HTTP request logging).

## 🏗️ 2. Architecture & File Structure

The backend follows a modular, route-based architecture to separate concerns:
*   **`server.js`**: The main entry point. Initializes Express, applies global middleware, mounts the route modules, and handles global 500 errors.
*   **`db.js`**: The database configuration file. It creates a `mysql.createPool` rather than a single connection. This ensures the backend can handle thousands of concurrent API requests by borrowing and returning connections to the pool.
*   **`routes/`**: Directory containing isolated API logic.
    *   `auth.js`: Handles `/register` and `/login`. Uses `bcrypt` to salt/hash passwords. Provisions a default "$100,000 Trading Account" automatically upon signup.
    *   `transactions.js`: The most critical route. Handles `/buy` and `/sell`. Instead of doing complex math in Node.js, these endpoints simply execute `CALL buy_stock(?, ?, ?, ?)`—offloading the heavy lifting to the database stored procedures.

## 🔒 3. Security Measures
1.  **SQL Injection Prevention:** Every single database query uses parameterized inputs (e.g., `db.query("SELECT * FROM USERS WHERE email = ?", [email])`). This completely neutralizes SQL injection attacks.
2.  **Stateless JWT Authentication:** We do not use session cookies. The server issues a cryptographically signed JWT. This makes the API scalable, as any backend server can verify the token without needing to look up session state in a database.
3.  **Password Hashing:** Passwords are never stored in plaintext. We use `bcrypt.genSalt(10)` to append a random salt before hashing, preventing Rainbow Table attacks.

## 🚦 4. Error Handling Strategy
*   **Database Layer Errors:** If a stored procedure fails (e.g., Insufficient Balance), the MySQL engine throws a `SIGNAL SQLSTATE '45000'`.
*   **Backend Catch:** The Express route catches this in the `try/catch` block.
*   **Client Response:** The backend safely forwards `res.status(400).json({ error: err.message })` to the frontend, preventing the Node.js server from crashing while giving the user clear feedback.

## 📈 5. Interview Talking Points (Backend)
*   **Connection Pooling:** *"I didn't just open a single MySQL connection. I used connection pooling. If 50 users try to buy stock at once, the pool distributes the load, preventing the database connection from becoming a bottleneck."*
*   **Separation of Concerns:** *"I intentionally kept the Node.js backend thin. Node is single-threaded and great at I/O, but bad at heavy math. I offloaded the complex FIFO stock calculations to the Database Stored Procedures, using Node purely as a high-speed traffic router."*
