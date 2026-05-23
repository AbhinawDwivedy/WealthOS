# 🖥️ Frontend Architecture & UI/UX Reference

This document outlines the architecture, design philosophy, and component structure of the WealthOS React application.

## 🛠️ 1. Tech Stack
*   **Framework:** React 18 powered by Vite (for instantaneous HMR and optimized building).
*   **Routing:** `react-router-dom` (Client-side SPA routing).
*   **Data Visualization:** `chart.js` & `react-chartjs-2`.
*   **Notifications:** `react-hot-toast` for elegant, non-blocking error/success messages.
*   **Styling:** Pure, vanilla CSS with custom variables (CSS Custom Properties). No Tailwind or Bootstrap, proving fundamental CSS mastery.

## 🎨 2. Design System: Premium Glassmorphism
The visual identity of WealthOS is designed to mimic premium, modern fintech platforms (e.g., Robinhood, Webull, Apple Card UI).

*   **Dark Mode Native:** Uses a deep space palette (`--bg-primary: #06080f`).
*   **Glassmorphism:** Achieved using `background: rgba(15, 23, 42, 0.65)` combined with `backdrop-filter: blur(16px)`. This makes UI cards look like frosted glass hovering over the dynamic, glowing background gradients.
*   **Dynamic Backgrounds:** Uses CSS pseudo-elements (`body::before` and `body::after`) with `radial-gradient` to create ambient, fixed glowing orbs in the background.
*   **Micro-interactions:** Buttons and cards feature `transform: translateY(-2px)` and glowing box-shadows on hover, making the UI feel responsive and "alive."

## 🧩 3. Component Architecture

### Layout & Navigation
*   **`App.jsx`**: The root orchestrator. It checks `localStorage` for `wealthos_token`. If missing, it forcefully routes all paths to the `<Auth />` page. If present, it renders the `<Sidebar />`, `<Navbar />`, and the protected `<Routes>`.
*   **`Sidebar.jsx`**: Persistent left-hand navigation. Uses `useLocation` to determine the active route and applies gradient-borders to the active link.
*   **`Navbar.jsx`**: Top bar. Dynamically reads the current user's name from `localStorage`, extracts their initials for the Avatar, and handles the Logout flow.

### Core Pages
*   **`Auth.jsx`**: A unified Login and Registration page. Conditionally swaps the form fields based on state. 
*   **`Dashboard.jsx`**: The executive summary. Displays aggregate stats and the main portfolio growth chart.
*   **`Portfolio.jsx`**: Deep dive into specific holdings. Renders the data-table for current stock positions.
*   **`Transactions.jsx`**: The ledger. Displays the historical buy/sell log.
*   **`Alerts.jsx`**: Allows users to set target price triggers (Above/Below).

## 🔐 4. Authentication Flow
1.  User enters credentials in `Auth.jsx`.
2.  Backend verifies bcrypt hash and returns a **JWT (JSON Web Token)** and a user object.
3.  Frontend stores `wealthos_token` and `wealthos_user` in `localStorage`.
4.  `api.js` acts as an HTTP interceptor. Every time a frontend component calls `getPortfolio()` or `buyStock()`, `api.js` pulls the token from `localStorage` and injects it into the `Authorization: Bearer <token>` HTTP header.

## 📈 5. Interview Talking Points (Frontend)
*   **CSS Mastery:** *"I purposefully avoided component libraries like Material-UI or Tailwind. I wanted to prove I understand the CSS box model, Flexbox/Grid layout, and advanced features like backdrop-filters and CSS variables to build a design system from scratch."*
*   **Token Management:** *"I implemented a stateless authentication pattern using JWTs stored in localStorage, with an API interceptor pattern that automatically attaches the token to outbound requests."*
