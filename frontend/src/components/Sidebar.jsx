import { NavLink } from 'react-router-dom';
import { useMemo, useState } from 'react';
import './Sidebar.css';
import { useTranslation } from '../context/PreferencesContext';

const quickTags = ['Momentum', 'Carry', 'Volatility'];

export default function Sidebar(){
  const user = { name: 'Faiz K', initials: 'FK', role: 'Trader' };
  const t = useTranslation();
  const [collapsedSections, setCollapsedSections] = useState({ main: false, insights: false, account: false });

  const sections = useMemo(() => ([
    {
      key: 'main',
      label: t('nav.main'),
      meta: 'Workspace',
      items: [
        { type: 'link', exact: true, to: '/', label: t('nav.dashboard'), badge: 'Live', badgeTone: 'soft' },
        { type: 'link', to: '/gold', label: t('nav.gold') },
        { type: 'link', to: '/todos', label: t('nav.todos'), badge: '3' }
      ]
    },
    {
      key: 'insights',
      label: t('nav.insights'),
      meta: 'Models',
      items: [
        { type: 'link', to: '/recommendation', label: t('nav.recommendation'), badge: 'New', badgeTone: 'outline' },
        { type: 'link', to: '/watchlist', label: t('nav.watchlist'), badge: '12' },
        { type: 'link', to: '/alerts', label: t('nav.alerts'), badge: '2', badgeTone: 'danger' }
      ]
    },
    {
      key: 'account',
      label: t('nav.account'),
      meta: 'Controls',
      items: [
        { type: 'link', to: '/settings', label: t('nav.settings') },
        { type: 'link', to: '/help', label: t('nav.help') },
        { type: 'button', label: t('nav.signOut'), tone: 'danger', onClick: () => alert('Sign out placeholder') }
      ]
    }
  ]), [t]);

  const toggleSection = (key) => {
    setCollapsedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <aside className="sidebar" aria-label="Primary">
      <div className="profile">
        <div className="avatar" aria-hidden>{user.initials}</div>
        <div className="info">
          <div className="name" title={user.name}>{user.name}</div>
          <div className="role">{user.role}</div>
        </div>
      </div>

      <div className="pulse-card" aria-label="Session summary">
        <div className="pulse-card__header">
          <span className="pulse-card__label">Session pulse</span>
          <span className="pulse-card__status">Calm bias</span>
        </div>
        <div className="pulse-card__value">+0.84%</div>
        <div className="pulse-card__meta">Projected drift next 1h</div>
        <div className="pulse-tags">
          {quickTags.map(tag => (
            <span key={tag} className="pill">{tag}</span>
          ))}
        </div>
      </div>

      <nav className="nav">
        {sections.map(section => (
          <section className="nav-section" key={section.key}>
            <button type="button" className="group-toggle" onClick={() => toggleSection(section.key)} aria-expanded={!collapsedSections[section.key]}>
              <div className="group-text">
                <span className="group-label">{section.label}</span>
                <span className="group-meta">{section.meta}</span>
              </div>
              <span className={`chevron ${collapsedSections[section.key] ? '' : 'open'}`} aria-hidden="true" />
            </button>
            {!collapsedSections[section.key] && (
              <div className="section-items">
                {section.items.map(item => {
                  if (item.type === 'button') {
                    return (
                      <button key={item.label} type="button" className={`item ${item.tone === 'danger' ? 'danger' : ''}`} onClick={item.onClick}>
                        <span className="item-label">{item.label}</span>
                      </button>
                    );
                  }
                  return (
                    <NavLink
                      key={item.label}
                      end={item.exact}
                      to={item.to}
                      className={({ isActive }) => `item ${isActive ? 'active' : ''}`}
                    >
                      <span className="item-label">{item.label}</span>
                      {item.badge && <span className={`badge ${item.badgeTone || ''}`}>{item.badge}</span>}
                    </NavLink>
                  );
                })}
              </div>
            )}
          </section>
        ))}
        <div className="spacer" />
        <div className="sidebar-actions">
          <button type="button" className="ghost" onClick={() => alert('Creating alert...')}>New alert</button>
          <button type="button" className="ghost" onClick={() => alert('Adding task...')}>Add task</button>
        </div>
      </nav>
    </aside>
  );
}
