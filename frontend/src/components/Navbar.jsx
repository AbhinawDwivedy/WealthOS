import { useLocation } from 'react-router-dom';

const titles = {
  '/': 'Dashboard',
  '/portfolio': 'Portfolio',
  '/transactions': 'Transactions',
  '/alerts': 'Alerts',
};

export default function Navbar() {
  const { pathname } = useLocation();
  const title = titles[pathname] || 'WealthOS';

  const user = JSON.parse(localStorage.getItem("wealthos_user") || "{}");
  const initials = user.full_name ? user.full_name.substring(0, 2).toUpperCase() : "WO";

  const handleLogout = () => {
    localStorage.removeItem("wealthos_token");
    localStorage.removeItem("wealthos_user");
    window.location.reload();
  };

  return (
    <header className="navbar">
      <h2 className="navbar-title">{title}</h2>
      <div className="navbar-right">
        <span className="navbar-badge">● Live</span>
        <div className="navbar-avatar" title={user.full_name || "User"}>{initials}</div>
        <button onClick={handleLogout} className="btn btn-ghost btn-sm" style={{ marginLeft: '12px' }}>
          Logout
        </button>
      </div>
    </header>
  );
}
