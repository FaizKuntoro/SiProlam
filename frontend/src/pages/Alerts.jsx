import { useState } from 'react';
import './Placeholders.css';

export default function Alerts(){
  const [alerts, setAlerts] = useState(() => {
    try { const raw = localStorage.getItem('alerts'); if(raw) return JSON.parse(raw); } catch {}
    return [
      { id:1, symbol:'XAUUSD', type:'Above', level:4000, enabled:true },
      { id:2, symbol:'BTCUSD', type:'Below', level:60000, enabled:false }
    ];
  });
  const [symbol, setSymbol] = useState('');
  const [type, setType] = useState('Above');
  const [level, setLevel] = useState('');

  const persist = (next) => { setAlerts(next); try { localStorage.setItem('alerts', JSON.stringify(next)); } catch {} };
  const addAlert = () => {
    if(!symbol.trim() || !level) return;
    persist([...alerts, { id:Date.now(), symbol:symbol.trim().toUpperCase(), type, level:Number(level), enabled:true }]);
    setSymbol(''); setLevel('');
  };
  const toggle = id => {
    const next = alerts.map(a => a.id===id?{...a, enabled:!a.enabled}:a);
    persist(next);
  };
  const remove = id => {
    const next = alerts.filter(a=>a.id!==id);
    persist(next);
  };

  return (
    <div className="placeholder-wrap">
      <h1 className="placeholder-title">Price Alerts</h1>

      <div className="card">
        <h2>Create alert</h2>
        <div className="inline-form" style={{flexWrap:'wrap'}}>
          <input placeholder="Symbol" value={symbol} onChange={e=>setSymbol(e.target.value)} style={{minWidth:120}} />
          <select className="select" value={type} onChange={e=>setType(e.target.value)}>
            <option>Above</option>
            <option>Below</option>
          </select>
          <input placeholder="Target price" type="number" value={level} onChange={e=>setLevel(e.target.value)} style={{minWidth:140}} />
          <button onClick={addAlert} disabled={!symbol.trim() || !level}>Add</button>
        </div>
        <div className="notice">Stored locally (placeholder) — no backend yet.</div>
      </div>

      <div className="card">
        <h2>Active alerts</h2>
        <div className="list">
          {alerts.map(a => (
            <div key={a.id} className="list-item">
              <div style={{display:'flex',flexDirection:'column'}}>
                <strong>{a.symbol}</strong>
                <span style={{fontSize:12,color:'#9ca3af'}}>{a.type} {a.level}</span>
              </div>
              <div style={{display:'flex',gap:8}}>
                <button onClick={()=>toggle(a.id)}>{a.enabled?'Disable':'Enable'}</button>
                <button onClick={()=>remove(a.id)} style={{background:'#2e1f23',borderColor:'#402a31'}}>Delete</button>
              </div>
            </div>
          ))}
          {alerts.length===0 && <div style={{color:'#9ca3af'}}>No alerts configured.</div>}
        </div>
      </div>
    </div>
  );
}
