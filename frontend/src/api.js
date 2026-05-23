const API_BASE = "http://localhost:5000/api";

async function request(url, options = {}) {
  try {
    const token = localStorage.getItem("wealthos_token");
    const headers = { "Content-Type": "application/json" };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${url}`, {
      headers,
      ...options,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  } catch (err) {
    console.error(`API Error [${url}]:`, err);
    throw err;
  }
}

// Auth
export const loginUser = (email, password) =>
  request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const registerUser = (full_name, email, password) =>
  request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ full_name, email, password }),
  });

export const getUser = () => request("/auth/me");

// Dashboard
export const getDashboard = () => request("/dashboard");

// Portfolio
export const getPortfolio = () => request("/portfolio");
export const getHoldings = () => request("/holdings");

// Transactions
export const buyStock = (stock_id, quantity, price) =>
  request("/buy", {
    method: "POST",
    body: JSON.stringify({ stock_id, quantity, price }),
  });

export const sellStock = (stock_id, quantity, price) =>
  request("/sell", {
    method: "POST",
    body: JSON.stringify({ stock_id, quantity, price }),
  });

export const getTransactions = (limit = 50) =>
  request(`/transactions?limit=${limit}`);

// Stocks
export const getStocks = () => request("/stocks");
export const getStockHistory = (id, days = 30) =>
  request(`/stocks/${id}/history?days=${days}`);
export const getTopStocks = () => request("/top-stocks");

// Alerts
export const getAlerts = () => request("/alerts");
export const createAlert = (stock_id, target_price, condition_type) =>
  request("/alert", {
    method: "POST",
    body: JSON.stringify({ stock_id, target_price, condition_type }),
  });
export const deleteAlert = (id) =>
  request(`/alert/${id}`, { method: "DELETE" });
