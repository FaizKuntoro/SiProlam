import { useEffect, useState } from 'react';
import './Placeholders.css';
import { supportedLanguages, usePreferences, useTranslation } from '../context/PreferencesContext';

export default function Settings(){
  const { currency, setCurrency, language, setLanguage } = usePreferences();
  const [accent, setAccent] = useState(() => localStorage.getItem('accentColor') || 'green');
  const [compact, setCompact] = useState(() => localStorage.getItem('layoutCompact') === '1');
  const t = useTranslation();

  useEffect(()=>{ try { localStorage.setItem('accentColor', accent); document.documentElement.style.setProperty('--accent', accent==='green'?'#22c55e':'#3b82f6'); document.documentElement.style.setProperty('--accent-2', accent==='green'?'#16a34a':'#1d4ed8'); } catch {} }, [accent]);
  useEffect(()=>{ try { localStorage.setItem('layoutCompact', compact ? '1':'0'); document.body.dataset.compact = compact ? '1':'0'; } catch {} }, [compact]);

  return (
    <div className="placeholder-wrap">
      <h1 className="placeholder-title">{t('settings.title')}</h1>
      <div className="card">
        <h2>{t('settings.preferences')}</h2>
        <div className="toggle-row">
          <span>{t('settings.currency')}</span>
          <select className="select" value={currency} onChange={e=>setCurrency(e.target.value)}>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="IDR">IDR</option>
            <option value="JPY">JPY</option>
          </select>
        </div>
        <div className="toggle-row">
          <span>{t('settings.language')}</span>
          <select className="select" value={language} onChange={e=>setLanguage(e.target.value)}>
            {supportedLanguages.map(option => (
              <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
            ))}
          </select>
        </div>
        <div className="toggle-row">
          <span>{t('settings.accent')}</span>
          <select className="select" value={accent} onChange={e=>setAccent(e.target.value)}>
            <option value="green">Green</option>
            <option value="blue">Blue</option>
          </select>
        </div>
        <div className="toggle-row">
          <span>{t('settings.compact')}</span>
          <input type="checkbox" checked={compact} onChange={e=>setCompact(e.target.checked)} />
        </div>
        <div className="notice">{t('settings.notice')}</div>
      </div>
    </div>
  );
}
