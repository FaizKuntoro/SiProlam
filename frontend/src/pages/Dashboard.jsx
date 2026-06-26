import { useEffect, useMemo, useRef, useState } from 'react';
import './Dashboard.css';
import Sparkline from '../components/Sparkline';
import { fetchGold, fetchGoldHistory } from '../utils/api';
import { useCurrencyFormatter } from '../context/PreferencesContext';

export default function Dashboard(){
  const [latest,setLatest] = useState(null);
  const [history,setHistory] = useState([]);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState(null);
  const prevPriceRef = useRef(null);
  const [dir,setDir] = useState(null);

  const refresh = async () => {
    try { setError(null); setLoading(true); const p = await fetchGold({period:'1d',interval:'1m'}); setLatest(p); } catch(e){ setError(e.message);} finally { setLoading(false); }
  };
  const loadHist = async () => { try { const h = await fetchGoldHistory({period:'1d',interval:'1m'}); setHistory(h.points||[]);} catch(e){ /* ignore */ } };
  useEffect(()=>{ refresh(); loadHist(); const id=setInterval(refresh,5000); return ()=>clearInterval(id); },[]);
  useEffect(()=>{ if(latest && typeof latest.price==='number'){ const prev=prevPriceRef.current; if(prev!=null){ if(latest.price>prev) setDir('up'); else if(latest.price<prev) setDir('down'); else setDir(null);} prevPriceRef.current=latest.price; } },[latest]);

  // localStorage integration for watchlist & alerts placeholders
  const watchlist = useMemo(()=>{ try { return JSON.parse(localStorage.getItem('watchlist')||'[]'); } catch { return []; } }, []);
  const alerts = useMemo(()=>{ try { return JSON.parse(localStorage.getItem('alerts')||'[]'); } catch { return []; } }, []);
  const enabledAlerts = alerts.filter(a=>a.enabled).length;

  const { format, formatSigned } = useCurrencyFormatter();

  const delta = useMemo(()=>{
    if(history.length>1){ return history[history.length-1].close - history[history.length-2].close; }
    return null;
  },[history]);

  return (
    <div className="dash-wrap">
      <h1 className="dash-title">Dashboard Overview</h1>
      <div className="dash-grid">
        <div className="panel col-span-3" style={{minHeight:160}}>
          <div className="panel-header"><h2>Gold Spot</h2><span className="badge-small">LIVE</span></div>
          <div className="kpi-value">
            <span style={{color: dir==='down'? '#ef4444':'#22c55e'}}>{latest?format(Number(latest.price)) : loading? '…':'—'}</span>
            {delta!==null && (
              <span className={`kpi-delta ${delta>=0?'up':'down'}`}>
                {formatSigned(delta, { maximumFractionDigits: 2 })}
              </span>
            )}
          </div>
          <Sparkline period="1d" interval="1m" />
        </div>
        <div className="panel col-span-3" style={{minHeight:160}}>
          <div className="panel-header"><h2>Watchlist</h2><span className="badge-small">LOCAL</span></div>
          {watchlist.length? (
            <div className="list-condensed">
              {watchlist.slice(0,4).map(w => (
                <div key={w.id} className="row"><span>{w.symbol}</span><span className="secondary">{w.note||'—'}</span></div>
              ))}
              {watchlist.length>4 && <div className="secondary" style={{fontSize:12,color:'#9ca3af'}}>+{watchlist.length-4} more</div>}
            </div>
          ) : <div className="empty-msg">No items yet.</div>}
          <a className="link-btn" href="/watchlist">Manage</a>
        </div>
        <div className="panel col-span-3" style={{minHeight:160}}>
          <div className="panel-header"><h2>Alerts</h2><span className="badge-small">LOCAL</span></div>
          {alerts.length? (
            <div className="flex-col" style={{fontSize:13}}>
              <div>Enabled: <strong>{enabledAlerts}</strong></div>
              <div>Total: <strong>{alerts.length}</strong></div>
              <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                {alerts.slice(0,5).map(a => (
                  <span key={a.id} className="badge-small" style={{borderColor:a.enabled?'#22c55e':'#374151',color:a.enabled?'#22c55e':'#9ca3af'}}>{a.symbol} {a.type} {a.level}</span>
                ))}
                {alerts.length>5 && <span className="badge-small">+{alerts.length-5}</span>}
              </div>
            </div>
          ) : <div className="empty-msg">No alerts configured.</div>}
          <a className="link-btn" href="/alerts">Manage</a>
        </div>
        <div className="panel col-span-3" style={{minHeight:160}}>
          <div className="panel-header"><h2>Quick Actions</h2></div>
          <div className="flex-row">
            <a className="link-btn" href="/gold">Gold Chart</a>
            <a className="link-btn" href="/todos">Todos</a>
            <a className="link-btn" href="/settings">Settings</a>
          </div>
        </div>
        <div className="panel col-span-6" style={{minHeight:240}}>
          <div className="panel-header"><h2>Intraday Momentum</h2><span className="badge-small">EXPERIMENT</span></div>
          <Sparkline period="1d" interval="1m" />
          <div style={{fontSize:12,color:'#9ca3af'}}>Simplified sparkline of today’s movement. Use Gold page for full controls.</div>
        </div>
        <div className="panel col-span-6" style={{minHeight:240}}>
          <div className="panel-header"><h2>System Status</h2><span className="badge-small">OK</span></div>
          <div className="flex-col" style={{fontSize:13}}>
            <div>Price polling: <strong>5s</strong></div>
            <div>Theme accent: <strong>{getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()}</strong></div>
            <div>Watchlist items: <strong>{watchlist.length}</strong></div>
            <div>Alerts enabled: <strong>{enabledAlerts}</strong></div>
            <div>Viewport: <strong>{typeof window!=='undefined'?window.innerWidth+'x'+window.innerHeight:'—'}</strong></div>
          </div>
        </div>
      </div>
      {error && <div style={{color:'#ef4444',marginTop:16}}>Error: {error}</div>}
    </div>
  );
}
