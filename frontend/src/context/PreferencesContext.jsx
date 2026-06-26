import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const readStorage = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ?? fallback;
  } catch {
    return fallback;
  }
};

const writeStorage = (key, value) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
};

const currencyConfig = {
  USD: { rate: 1, locale: 'en-US', decimals: 2 },
  EUR: { rate: 0.92, locale: 'de-DE', decimals: 2 },
  IDR: { rate: 15450, locale: 'id-ID', decimals: 0 },
  JPY: { rate: 150, locale: 'ja-JP', decimals: 0 }
};

const translations = {
  en: {
    'nav.main': 'Main',
    'nav.insights': 'Insights',
    'nav.account': 'Account',
    'nav.dashboard': 'Dashboard',
    'nav.gold': 'Gold',
    'nav.todos': 'Todos',
    'nav.recommendation': 'Recommendation',
    'nav.watchlist': 'Watchlist',
    'nav.alerts': 'Alerts',
    'nav.settings': 'Settings',
    'nav.help': 'Help',
    'nav.signOut': 'Sign out',
    'settings.title': 'Settings',
    'settings.preferences': 'Preferences',
    'settings.currency': 'Currency',
    'settings.language': 'Language',
    'settings.accent': 'Accent Theme',
    'settings.compact': 'Compact Layout',
    'settings.notice': 'Values stored locally; change accent propagates immediately.',
    'settings.language.en': 'English',
    'settings.language.id': 'Bahasa Indonesia'
  },
  id: {
    'nav.main': 'Menu Utama',
    'nav.insights': 'Wawasan',
    'nav.account': 'Akun',
    'nav.dashboard': 'Dasbor',
    'nav.gold': 'Emas',
    'nav.todos': 'Daftar Tugas',
    'nav.recommendation': 'Rekomendasi',
    'nav.watchlist': 'Pantauan',
    'nav.alerts': 'Peringatan',
    'nav.settings': 'Pengaturan',
    'nav.help': 'Bantuan',
    'nav.signOut': 'Keluar',
    'settings.title': 'Pengaturan',
    'settings.preferences': 'Preferensi',
    'settings.currency': 'Mata Uang',
    'settings.language': 'Bahasa',
    'settings.accent': 'Tema Aksen',
    'settings.compact': 'Tata Letak Ringkas',
    'settings.notice': 'Nilai disimpan lokal dan perubahan aksen langsung berlaku.',
    'settings.language.en': 'Inggris',
    'settings.language.id': 'Bahasa Indonesia'
  }
};

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const [currency, setCurrency] = useState(() => readStorage('prefCurrency', 'USD'));
  const [language, setLanguage] = useState(() => readStorage('prefLanguage', 'en'));

  useEffect(() => { writeStorage('prefCurrency', currency); }, [currency]);
  useEffect(() => { writeStorage('prefLanguage', language); }, [language]);
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language === 'id' ? 'id' : 'en';
    }
  }, [language]);

  const value = useMemo(() => ({
    currency,
    setCurrency,
    language,
    setLanguage
  }), [currency, language]);

  return (
    <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
  );
}

export const usePreferences = () => {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error('usePreferences must be used within PreferencesProvider');
  return context;
};

export const useTranslation = () => {
  const { language } = usePreferences();
  const dict = translations[language] || translations.en;
  return (key) => dict[key] || translations.en[key] || key;
};

export const useCurrencyFormatter = () => {
  const { currency, language } = usePreferences();
  const meta = currencyConfig[currency] || currencyConfig.USD;
  const locale = language === 'id' ? 'id-ID' : meta.locale;

  const format = (value, options = {}) => {
    if (typeof value !== 'number' || Number.isNaN(value)) return '—';
    const converted = value * (meta.rate || 1);
    const formatter = new Intl.NumberFormat(options.locale || locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: options.maximumFractionDigits ?? meta.decimals,
      minimumFractionDigits: options.minimumFractionDigits ?? Math.min(meta.decimals, 2),
      signDisplay: options.signDisplay || 'auto'
    });
    return formatter.format(converted);
  };

  const formatSigned = (value, options = {}) => {
    if (typeof value !== 'number' || Number.isNaN(value)) return '—';
    const magnitude = Math.abs(value);
    const rendered = format(magnitude, { ...options, signDisplay: 'never' });
    return `${value >= 0 ? '+' : '-'}${rendered}`;
  };

  return { format, formatSigned };
};

export const supportedLanguages = [
  { labelKey: 'settings.language.en', value: 'en' },
  { labelKey: 'settings.language.id', value: 'id' }
];

export const supportedCurrencies = Object.keys(currencyConfig);
