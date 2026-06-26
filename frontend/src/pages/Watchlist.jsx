import { useState } from 'react';
import './Placeholders.css';

export default function Watchlist(){
  const [items, setItems] = useState(() => {
    try { const raw = localStorage.getItem('watchlist'); if(raw) return JSON.parse(raw); } catch {}
    return [
      { id: 1, symbol: 'XAUUSD', note: 'Gold spot' },
      { id: 2, symbol: 'BTCUSD', note: 'Bitcoin' }
    ];
  });
  const [symbol, setSymbol] = useState('');
  const [note, setNote] = useState('');

  const persist = (next) => { setItems(next); try { localStorage.setItem('watchlist', JSON.stringify(next)); } catch {} };
  const addItem = () => {
    if(!symbol.trim()) return;
    persist([...items, { id: Date.now(), symbol: symbol.trim().toUpperCase(), note: note.trim() }]);
    setSymbol(''); setNote('');
  };
  const remove = id => {
    const next = items.filter(p => p.id !== id);
    persist(next);
  };

  return (
    <div className="placeholder-wrap">
      <h1 className="placeholder-title">Watchlist</h1>
      <div className="card">
        <h2>Add symbol</h2>
        <div className="inline-form">
          <input className="lux-input" placeholder="Symbol (e.g. AAPL)" value={symbol} onChange={e=>setSymbol(e.target.value)} />
          <input className="lux-input" placeholder="Note (optional)" value={note} onChange={e=>setNote(e.target.value)} />
          <button className="lux-button" onClick={addItem} disabled={!symbol.trim()}>Add</button>
        </div>
        <div className="notice">Stored locally in your browser (placeholder persistence).</div>
      </div>

      <div className="grid">
        <div className="card" style={{flex:1}}>
          <h2>Tracked symbols</h2>
          <div className="list">
            {items.map(it => (
              <div key={it.id} className="list-item">
                <div style={{display:'flex',flexDirection:'column',gap:4}}>
                  <strong>{it.symbol}</strong>
                  {it.note && <span className="notice" style={{margin:0}}>{it.note}</span>}
                </div>
                <div style={{display:'flex',gap:8}}>
                  <span className="badge">LIVE</span>
                  <button className="lux-button lux-button--ghost" onClick={()=>remove(it.id)}>Remove</button>
                </div>
              </div>
            ))}
            {items.length===0 && <div className="notice">No symbols yet.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
