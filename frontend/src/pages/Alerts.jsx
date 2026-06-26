import { useEffect, useMemo, useState } from 'react';
import { fetchGold } from '../utils/api';
import './Alerts.css';

const formatUsd = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return '$--';
  return number.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2
  });
};

const defaultAlerts = [
  { id: 1, symbol: 'XAUUSD', type: 'Above', level: 4297, enabled: true },
  { id: 2, symbol: 'XAUUSD', type: 'Below', level: 4195, enabled: false }
];

export default function Alerts(){
  const [alerts, setAlerts] = useState(() => {
    try {
      const raw = localStorage.getItem('alerts');
      if(raw) return JSON.parse(raw);
    } catch {}
    return defaultAlerts;
  });
  const [symbol, setSymbol] = useState('XAUUSD');
  const [type, setType] = useState('Above');
  const [level, setLevel] = useState('');
  const [latestPrice, setLatestPrice] = useState(null);
  const [priceState, setPriceState] = useState('loading');

  useEffect(() => {
    let alive = true;
    fetchGold()
      .then(data => {
        if (!alive) return;
        setLatestPrice(Number(data?.price) || null);
        setPriceState('ready');
      })
      .catch(() => {
        if (!alive) return;
        setLatestPrice(null);
        setPriceState('offline');
      });
    return () => { alive = false; };
  }, []);

  const persist = (next) => {
    setAlerts(next);
    try { localStorage.setItem('alerts', JSON.stringify(next)); } catch {}
  };

  const activeAlerts = useMemo(() => alerts.filter(a => a.enabled), [alerts]);
  const aboveCount = useMemo(() => alerts.filter(a => a.type === 'Above').length, [alerts]);
  const belowCount = alerts.length - aboveCount;

  const targetDistance = useMemo(() => {
    if (!latestPrice || !level) return null;
    const distance = Number(level) - latestPrice;
    return {
      value: distance,
      pct: Math.abs(distance / latestPrice) * 100,
      direction: distance >= 0 ? 'above' : 'below'
    };
  }, [latestPrice, level]);

  const addAlert = (e) => {
    e.preventDefault();
    if(!symbol.trim() || !level) return;
    persist([
      {
        id: Date.now(),
        symbol: symbol.trim().toUpperCase(),
        type,
        level: Number(level),
        enabled: true
      },
      ...alerts
    ]);
    setLevel('');
  };

  const setQuickTarget = (offset) => {
    if (!latestPrice) return;
    const next = type === 'Above' ? latestPrice + offset : latestPrice - offset;
    setLevel(next.toFixed(2));
  };

  const toggle = id => {
    persist(alerts.map(a => a.id===id ? {...a, enabled:!a.enabled} : a));
  };

  const remove = id => {
    persist(alerts.filter(a=>a.id!==id));
  };

  return (
    <div className="alerts-page">
      <header className="alerts-hero">
        <div>
          <p className="alerts-eyebrow">Trading alerts</p>
          <h1>Price Alerts</h1>
          <p>Atur level harga penting dan pantau kondisi alert seperti di aplikasi trading.</p>
        </div>
        <div className="market-card">
          <span>XAU/USD Spot</span>
          <strong>{priceState === 'loading' ? 'Loading...' : latestPrice ? formatUsd(latestPrice) : 'Offline'}</strong>
          <small>{activeAlerts.length} active of {alerts.length} alerts</small>
        </div>
      </header>

      <section className="alerts-summary" aria-label="Alert summary">
        <div className="summary-tile">
          <span>Active</span>
          <strong>{activeAlerts.length}</strong>
          <small>Alerts armed</small>
        </div>
        <div className="summary-tile">
          <span>Above</span>
          <strong>{aboveCount}</strong>
          <small>Breakout levels</small>
        </div>
        <div className="summary-tile">
          <span>Below</span>
          <strong>{belowCount}</strong>
          <small>Pullback levels</small>
        </div>
      </section>

      <div className="alerts-layout">
        <section className="alert-builder">
          <div className="section-head">
            <div>
              <h2>Create Alert</h2>
              <p>Pilih arah trigger, masukkan target, lalu aktifkan alert.</p>
            </div>
            <span className={`connection-chip ${priceState}`}>{priceState === 'ready' ? 'Live price' : priceState}</span>
          </div>

          <form className="alert-form" onSubmit={addAlert}>
            <label className="alert-field alert-field-symbol">
              <span>Symbol</span>
              <input value={symbol} onChange={e=>setSymbol(e.target.value)} placeholder="XAUUSD" />
            </label>

            <div className="alert-field">
              <span>Trigger</span>
              <div className="trigger-toggle" role="group" aria-label="Alert trigger direction">
                {['Above', 'Below'].map(option => (
                  <button
                    key={option}
                    type="button"
                    className={type === option ? 'active' : ''}
                    onClick={() => setType(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <label className="alert-field alert-field-price">
              <span>Target Price</span>
              <input
                placeholder="e.g. 4300"
                type="number"
                min="1"
                step="0.01"
                value={level}
                onChange={e=>setLevel(e.target.value)}
              />
            </label>

            <button className="alert-submit" type="submit" disabled={!symbol.trim() || !level}>
              Add Alert
            </button>
          </form>

          <div className="quick-targets">
            <span>Quick target</span>
            {[10, 25, 50].map(offset => (
              <button key={offset} type="button" onClick={() => setQuickTarget(offset)} disabled={!latestPrice}>
                {type === 'Above' ? '+' : '-'}${offset}
              </button>
            ))}
          </div>

          <div className="target-preview">
            <span>Trigger preview</span>
            <strong>
              {level
                ? `${symbol || 'SYMBOL'} ${type.toLowerCase()} ${formatUsd(level)}`
                : 'Set a target price'}
            </strong>
            <small>
              {targetDistance
                ? `${targetDistance.pct.toFixed(2)}% ${targetDistance.direction} current spot`
                : 'Stored locally until backend notifications are connected.'}
            </small>
          </div>
        </section>

        <section className="alerts-list-card">
          <div className="section-head">
            <div>
              <h2>Active Alerts</h2>
              <p>Kelola alert yang aktif dan nonaktif dari satu tempat.</p>
            </div>
          </div>

          <div className="alerts-list">
            {alerts.length === 0 && (
              <div className="alerts-empty">
                <strong>No alerts configured</strong>
                <span>Buat alert pertama untuk memantau breakout atau pullback harga.</span>
              </div>
            )}

            {alerts.map(a => {
              const distance = latestPrice ? a.level - latestPrice : null;
              const crossed = latestPrice
                ? (a.type === 'Above' ? latestPrice >= a.level : latestPrice <= a.level)
                : false;

              return (
                <article key={a.id} className={`alert-ticket ${a.enabled ? 'is-enabled' : 'is-muted'} ${crossed ? 'is-triggered' : ''}`}>
                  <div className="ticket-main">
                    <div className={`direction-mark ${a.type.toLowerCase()}`}>{a.type === 'Above' ? 'UP' : 'DN'}</div>
                    <div>
                      <div className="ticket-symbol">{a.symbol}</div>
                      <div className="ticket-meta">
                        Trigger when price is {a.type.toLowerCase()} {formatUsd(a.level)}
                      </div>
                    </div>
                  </div>

                  <div className="ticket-price">
                    <span>Target</span>
                    <strong>{formatUsd(a.level)}</strong>
                    <small>
                      {latestPrice && Number.isFinite(distance)
                        ? `${distance >= 0 ? '+' : ''}${formatUsd(distance)} away`
                        : 'Waiting for spot'}
                    </small>
                  </div>

                  <div className="ticket-status">
                    <span className={`status-pill ${crossed ? 'triggered' : a.enabled ? 'armed' : 'paused'}`}>
                      {crossed ? 'Triggered' : a.enabled ? 'Armed' : 'Paused'}
                    </span>
                  </div>

                  <div className="ticket-actions">
                    <button type="button" onClick={()=>toggle(a.id)}>{a.enabled ? 'Pause' : 'Arm'}</button>
                    <button type="button" className="danger" onClick={()=>remove(a.id)}>Delete</button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
