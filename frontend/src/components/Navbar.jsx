import { NavLink } from 'react-router-dom';
import './Navbar.css';
import SiProlamLogo from './SiProlamLogo';

export default function Navbar({ onToggleSidebar, theme = 'dark', onToggleTheme }){
  const linkClass = ({ isActive }) => isActive ? 'active' : undefined;
  const nextTheme = theme === 'dark' ? 'Light' : 'Dark';
  const handleThemeToggle = () => {
    if (typeof onToggleTheme === 'function') onToggleTheme();
  };

  return (
    <nav className="navbar">
      <button className="menu-btn" type="button" aria-label="Toggle sidebar" onClick={onToggleSidebar}>
        <span />
        <span />
        <span />
      </button>
      <div className="brand">
        <SiProlamLogo size={34} className="brand-logo" />
        <div className="brand-text">
          <span className="brand-name">SiProlam</span>
          <span className="brand-tag">Gold Intelligence</span>
        </div>
      </div>
      <div className="navbar-links">
        <NavLink to="/" className={linkClass} end>Dashboard</NavLink>
        <NavLink to="/todos" className={linkClass}>Todos</NavLink>
        <NavLink to="/gold" className={linkClass}>Gold</NavLink>
        <NavLink to="/recommendation" className={linkClass}>AI Note</NavLink>
      </div>
      <button
        className="theme-toggle"
        type="button"
        onClick={handleThemeToggle}
        aria-pressed={theme === 'light'}
        aria-label={`Switch to ${nextTheme} mode`}
      >
        <span className="theme-toggle__icon">{theme === 'dark' ? '☀️' : '🌙'}</span>
        <span>{nextTheme}</span>
      </button>
    </nav>
  );
}
