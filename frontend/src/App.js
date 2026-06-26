import './App.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import './components/Sidebar.css';
import Dashboard from './pages/Dashboard';
import Recommendation from './pages/Recommendation';
import Todos from './pages/Todos';
import Gold from './pages/Gold';
import Watchlist from './pages/Watchlist';
import Alerts from './pages/Alerts';
import Settings from './pages/Settings';
import Help from './pages/Help';
import { PreferencesProvider } from './context/PreferencesContext';

const getInitialTheme = () => {
  if (typeof window === 'undefined') return 'dark';
  try {
    const stored = window.localStorage.getItem('theme');
    if (stored === 'light' || stored === 'dark') return stored;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
  } catch {
    /* ignore */
  }
  return 'dark';
};

export default function App(){
  const [theme, setTheme] = useState(getInitialTheme);
  const [showSidebar, setShowSidebar] = useState(() => {
    try { return localStorage.getItem('sidebarOpen') === '1'; } catch { return false; }
  });
  const toggleSidebar = () => setShowSidebar(s => !s);
  const [isMobile, setIsMobile] = useState(() => {
    try { return window.matchMedia('(max-width: 900px)').matches; } catch { return false; }
  });
  useEffect(() => {
    try {
      const mql = window.matchMedia('(max-width: 900px)');
      const handler = (e) => setIsMobile(e.matches);
      if (mql.addEventListener) mql.addEventListener('change', handler);
      else mql.addListener(handler);
      return () => {
        if (mql.removeEventListener) mql.removeEventListener('change', handler);
        else mql.removeListener(handler);
      };
    } catch { /* no-op */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem('sidebarOpen', showSidebar ? '1' : '0'); } catch {}
  }, [showSidebar]);
  // Prevent background scroll on small screens when sidebar overlay is open
  useEffect(() => {
    try {
      if (isMobile) {
        document.body.style.overflow = showSidebar ? 'hidden' : '';
      }
    } catch {}
    return () => { try { document.body.style.overflow = ''; } catch {} };
  }, [showSidebar, isMobile]);

  useEffect(() => {
    try {
      document.documentElement.dataset.theme = theme;
      localStorage.setItem('theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const toggleTheme = () => setTheme(cur => (cur === 'dark' ? 'light' : 'dark'));

  return (
    <PreferencesProvider>
      <BrowserRouter>
        <div className="app-shell">
          <Navbar onToggleSidebar={toggleSidebar} onToggleTheme={toggleTheme} theme={theme} />
          <div className={`layout ${showSidebar ? 'with-sidebar' : ''}`}>
            {showSidebar && <Sidebar />}
            {showSidebar && isMobile && <div className="backdrop" onClick={toggleSidebar} aria-hidden="true" />}
            <main className="content">
              <div className="content-inner">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/todos" element={<Todos />} />
                  <Route path="/gold" element={<Gold />} />
                  <Route path="/recommendation" element={<Recommendation />} />
                  <Route path="/watchlist" element={<Watchlist />} />
                  <Route path="/alerts" element={<Alerts />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/help" element={<Help />} />
                </Routes>
              </div>
            </main>
          </div>
        </div>
      </BrowserRouter>
    </PreferencesProvider>
  );
}
