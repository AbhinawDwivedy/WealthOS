import { NavLink } from 'react-router-dom';
import { HiOutlineChartPie, HiOutlineBriefcase, HiOutlineArrowsRightLeft, HiOutlineBell, HiOutlineCog6Tooth } from 'react-icons/hi2';

const links = [
  { to: '/', label: 'Dashboard', icon: <HiOutlineChartPie /> },
  { to: '/portfolio', label: 'Portfolio', icon: <HiOutlineBriefcase /> },
  { to: '/transactions', label: 'Transactions', icon: <HiOutlineArrowsRightLeft /> },
  { to: '/alerts', label: 'Alerts', icon: <HiOutlineBell /> },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">W</div>
        <h1>WealthOS</h1>
      </div>

      <nav className="sidebar-nav">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            end={link.to === '/'}
          >
            <span className="icon">{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '16px', marginTop: '16px' }}>
        <div className="nav-link" style={{ cursor: 'default' }}>
          <span className="icon"><HiOutlineCog6Tooth /></span>
          Settings
        </div>
      </div>
    </aside>
  );
}
