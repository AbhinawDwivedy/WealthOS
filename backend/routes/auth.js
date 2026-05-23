const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");

// Replace with a secure secret in production
const JWT_SECRET = process.env.JWT_SECRET || "wealthos-super-secret-key-2026";

// POST /api/auth/register - Register a new user
router.post("/register", async (req, res) => {
  try {
    const { full_name, email, password, phone } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({ error: "Full name, email, and password are required" });
    }

    // Check if user exists
    const [existing] = await db.query("SELECT * FROM USERS WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "Email already registered" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    // Start transaction for creating user and default account
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // Insert User
      const [userResult] = await connection.query(
        "INSERT INTO USERS (full_name, email, password_hash, phone) VALUES (?, ?, ?, ?)",
        [full_name, email, password_hash, phone || null]
      );
      
      const userId = userResult.insertId;

      // Create a default trading account for the user with $100,000 demo money
      const [accountResult] = await connection.query(
        "INSERT INTO ACCOUNTS (user_id, account_type, balance, currency) VALUES (?, 'TRADING', 100000.00, 'USD')",
        [userId]
      );

      const accountId = accountResult.insertId;

      await connection.commit();

      // Create JWT payload
      const payload = {
        user_id: userId,
        email,
        account_id: accountId
      };

      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "1d" });

      res.status(201).json({
        success: true,
        token,
        user: { id: userId, full_name, email, account_id: accountId }
      });
    } catch (dbErr) {
      await connection.rollback();
      throw dbErr;
    } finally {
      connection.release();
    }
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ error: "Registration failed. Please try again." });
  }
});

// POST /api/auth/login - Login user
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    // Check user
    const [users] = await db.query("SELECT * FROM USERS WHERE email = ?", [email]);
    if (users.length === 0) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    const user = users[0];

    // Validate password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    // Get default account
    const [accounts] = await db.query("SELECT account_id FROM ACCOUNTS WHERE user_id = ? LIMIT 1", [user.user_id]);
    const accountId = accounts.length > 0 ? accounts[0].account_id : null;

    // Create JWT
    const payload = {
      user_id: user.user_id,
      email: user.email,
      account_id: accountId
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "1d" });

    res.json({
      success: true,
      token,
      user: { id: user.user_id, full_name: user.full_name, email: user.email, account_id: accountId }
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed. Please try again." });
  }
});

// GET /api/auth/me - Get current user profile
router.get("/me", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided, authorization denied" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const [users] = await db.query("SELECT user_id, full_name, email, phone FROM USERS WHERE user_id = ?", [decoded.user_id]);
    
    if (users.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ success: true, user: { ...users[0], account_id: decoded.account_id } });
  } catch (err) {
    res.status(401).json({ error: "Token is not valid" });
  }
});

module.exports = router;
