import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchGold, fetchGoldHistory } from '../utils/api';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  TimeScale,
} from 'chart.js';
import 'chartjs-adapter-date-fns';
import { startOfDay, startOfMonth, startOfWeek } from 'date-fns';
import './Gold.css';
import { useCurrencyFormatter } from '../context/PreferencesContext';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, TimeScale);

export default function Gold(){
  const [latest, setLatest] = useState(null);
  const [series, setSeries] = useState([]);
  const [period, setPeriod] = useState('1mo');
  // Use distinct names to avoid shadowing the global timer function setInterval
  const [histInterval, setHistInterval] = useState('1d');
  const [error, setError] = useState(null);
  const [loadingPrice, setLoadingPrice] = useState(false);
  const [loadingSeries, setLoadingSeries] = useState(false);
  const refreshMs = 5000; // locked to 5s
  const prevPriceRef = useRef(null);
  const [priceDir, setPriceDir] = useState(null); // 'up' | 'down' | null
  // Allowed interval options per period
  const allowedIntervalsByPeriod = useMemo(() => ({
    '1d': ['1m'],
    '5d': ['1m','5m','15m','30m','1h'],
    '1mo': ['5m','15m','30m','1h','1d'],
    '3mo': ['1h','1d'],
    '6mo': ['1d','1wk'],
    '1y': ['1d','1wk','1mo'],
    '5y': ['1d','1wk','1mo'],
    'max': ['1d','1wk','1mo'],
  }), []);

  const onRefresh = async () => {
    setError(null);
    setLoadingPrice(true);
    try { setLatest(await fetchGold({ period: '1d', interval: '1m' })); } catch (e){ setError(e.message); }
    finally { setLoadingPrice(false); }
  };

  const normalizePeriodForInterval = (p, i) => {
    const minuteish = ['1m','2m','5m','15m','30m','60m','90m','1h'];
    if (i === '1m') return (p === '1d' || p === '5d') ? p : '5d';
    if (minuteish.includes(i) && i !== '1m') {
      const allowed = ['5d','1mo','3mo'];
      return allowed.includes(p) ? p : '1mo';
    }
    return p;
  };

  const loadHistory = async (p=period, i=histInterval) => {
    setError(null);
    setLoadingSeries(true);
    try {
      const np = normalizePeriodForInterval(p, i);
      const h = await fetchGoldHistory({ period: np, interval: i });
      setSeries(h.points || []);
    } catch (e) {
      setError(e.message);
      setSeries([]);
    } finally { setLoadingSeries(false); }
  };

  useEffect(() => {
    onRefresh();
    loadHistory(period, histInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track price direction based on latest updates
  useEffect(() => {
    if (latest && typeof latest.price === 'number') {
      const prev = prevPriceRef.current;
      if (typeof prev === 'number') {
        if (latest.price > prev) setPriceDir('up');
        else if (latest.price < prev) setPriceDir('down');
        else setPriceDir(null);
      }
      prevPriceRef.current = latest.price;
    }
  }, [latest, histInterval]);

  useEffect(() => {
    loadHistory(period, histInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, histInterval]);

  // Ensure the selected interval is valid for the chosen period
  useEffect(() => {
    const allowed = allowedIntervalsByPeriod[period] || ['1d'];
    if (!allowed.includes(histInterval)) {
      setHistInterval(allowed[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, histInterval]);

  // Auto-refresh current price on an interval
  useEffect(() => {
    // Use window.setInterval explicitly to avoid any chance of name collisions
    const id = window.setInterval(() => { onRefresh(); }, refreshMs);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshMs]);

  // (pulsing dot removed)

  // Make the chart follow the latest price changes in near-real-time
  useEffect(() => {
    if (!latest || !latest.timestamp || typeof latest.price !== 'number') return;
    const bucketStart = (d, i) => {
      // Map history interval to bucket start so we update the last candle rather than appending mismatched points
      const ms = d.getTime();
      const minute = 60 * 1000;
      const hour = 60 * minute;
      const floor = (x, base) => Math.floor(x / base) * base;
      switch (i) {
        case '1m': return floor(ms, minute);
        case '2m': return floor(ms, 2 * minute);
        case '5m': return floor(ms, 5 * minute);
        case '15m': return floor(ms, 15 * minute);
        case '30m': return floor(ms, 30 * minute);
        case '60m':
        case '1h': return floor(ms, hour);
        case '90m': return floor(ms, 90 * minute);
        case '1wk': return startOfWeek(d, { weekStartsOn: 1 }).getTime();
        case '1mo': return startOfMonth(d).getTime();
        case '1d':
        default: return startOfDay(d).getTime();
      }
    };

    setSeries(prev => {
      if (!prev || prev.length === 0) return prev;
      const lastIdx = prev.length - 1;
      const lastD = new Date(prev[lastIdx].t);
      const curD = new Date(latest.timestamp);
      const lastBucket = bucketStart(lastD, histInterval);
      const curBucket = bucketStart(curD, histInterval);
      const pt = { t: new Date(curBucket).toISOString(), close: Number(latest.price) };
      if (curBucket > lastBucket) return [...prev, pt];
      if (curBucket === lastBucket) {
        const next = prev.slice();
        // keep the original label time for that bucket to avoid jittering x-axis
        next[lastIdx] = { t: prev[lastIdx].t, close: pt.close };
        return next;
      }
      return prev;
    });
  }, [latest, histInterval]);

  const chartData = useMemo(() => {
    const labels = series.map(p => p.t);
    const data = series.map(p => p.close);

    if (latest && latest.timestamp && typeof latest.price === 'number' && labels.length) {
      const minute = 60 * 1000; const hour = 60 * minute; const floor = (x, base) => Math.floor(x / base) * base;
      const bucketStart = (d, i) => {
        const t = d.getTime();
        switch (i) {
          case '1m': return floor(t, minute);
          case '2m': return floor(t, 2*minute);
          case '5m': return floor(t, 5*minute);
          case '15m': return floor(t, 15*minute);
          case '30m': return floor(t, 30*minute);
          case '60m':
          case '1h': return floor(t, hour);
          case '90m': return floor(t, 90*minute);
          case '1wk': return startOfWeek(new Date(t), { weekStartsOn: 1 }).getTime();
          case '1mo': return startOfMonth(new Date(t)).getTime();
          case '1d':
          default: return startOfDay(new Date(t)).getTime();
        }
      };

      const lastLabel = labels[labels.length - 1];
      const lastBucket = bucketStart(new Date(lastLabel), histInterval);
      const curBucket = bucketStart(new Date(latest.timestamp), histInterval);
      const curBucketIso = new Date(curBucket).toISOString();

      if (curBucket > lastBucket) {
        // Append a live point for the current bucket if not already appended
        if (lastLabel !== curBucketIso) {
          labels.push(curBucketIso);
          data.push(Number(latest.price));
        }
      } else if (curBucket === lastBucket) {
        // Replace the last point's value to follow the live price
        data[data.length - 1] = Number(latest.price);
      }
    }

    const trendDown = data.length > 1 ? (data[data.length - 1] < data[0]) : false;
    const lineColor = trendDown ? '#ef4444' : '#22c55e';
    const fillColor = trendDown ? 'rgba(239,68,68,0.18)' : 'rgba(34,197,94,0.18)';

    return {
      labels,
      datasets: [{
        label: 'Gold (Close)',
        data,
        borderColor: lineColor,
        backgroundColor: fillColor,
        fill: true,
        pointRadius: 0,
        tension: 0.25,
      }]
    };
  }, [series, latest, histInterval]);

  const chartOptions = useMemo(() => {
    const intraday = ['1m','2m','5m','15m','30m','60m','90m','1h'];
    // Only show hourly ticks for short periods (1d/5d). For longer periods, use day/week/month regardless of interval.
    let xUnit;
    if (period === '1d' || period === '5d') {
      xUnit = intraday.includes(histInterval) ? 'hour' : 'day';
    } else if (histInterval === '1wk') {
      xUnit = 'week';
    } else if (histInterval === '1mo') {
      xUnit = 'month';
    } else {
      xUnit = 'day';
    }
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { mode: 'index', intersect: false } },
      scales: {
        x: {
          type: 'time',
          time: { unit: xUnit, tooltipFormat: 'PPp', displayFormats: { hour: 'p', day: 'MMM d', week: 'MMM d', month: 'MMM yyyy' } },
          ticks: { color:'#9ca3af', autoSkip: true, maxTicksLimit: 8, maxRotation: 0 },
          grid: { color: '#242833' }
        },
        y: { ticks: { color: '#9ca3af' }, grid: { color: '#242833' } }
      }
    };
  }, [histInterval, period]);

  const last = series.length ? series[series.length - 1] : null;
  const prev = series.length > 1 ? series[series.length - 2] : null;
  const delta = (last && prev) ? (last.close - prev.close) : null;

  const minClose = useMemo(() => series.length ? Math.min(...series.map(p=>p.close)) : null, [series]);
  const maxClose = useMemo(() => series.length ? Math.max(...series.map(p=>p.close)) : null, [series]);
  const pct = useMemo(() => (delta!==null && prev) ? (delta / prev.close) * 100 : null, [delta, prev]);

  const PeriodSeg = (
    <div className="seg" role="tablist" aria-label="Range">
      {['1d','5d','1mo','3mo','6mo','1y','5y','max'].map(p => (
        <button key={p} className={p===period?'active':''} onClick={()=>setPeriod(p)} role="tab" aria-selected={p===period}>{p.toUpperCase()}</button>
      ))}
    </div>
  );

  const IntervalSeg = (
    <div className="seg" role="tablist" aria-label="Interval">
      {(allowedIntervalsByPeriod[period] || ['1d']).map(i => (
        <button key={i} className={i===histInterval?'active':''} onClick={()=>setHistInterval(i)} role="tab" aria-selected={i===histInterval}>{i.toUpperCase()}</button>
      ))}
    </div>
  );

  const { format, formatSigned } = useCurrencyFormatter();

  return (
    <div className="wrap">
      <div className="header">
        <div>
          <h1 className="title">Gold price</h1>
        </div>
        <div className="kpi">
          <div className={`price ${priceDir==='up' ? 'up' : priceDir==='down' ? 'down' : ''}`}>{latest ? format(Number(latest.price)) : (loadingPrice ? <span className="spinner"/> : '—')}</div>
          {delta !== null && (
            <div className={`delta ${delta>=0?'up':'down'}`}>
              {formatSigned(delta, { maximumFractionDigits: 2 })}
            </div>
          )}
          <div className="live">Live</div>
        </div>
      </div>

      <div className="controls">
        {PeriodSeg}
        {IntervalSeg}
      </div>

      

      {error && <div style={{color:'crimson', marginTop: 8}}>Error: {error}</div>}

      <div className="card chart-wrap">
        {loadingSeries ? (
          <div className="muted" style={{display:'flex',alignItems:'center',gap:8,height:'100%'}}>
            <span className="spinner"/> Loading chart…
          </div>
        ) : (
          <Line data={chartData} options={chartOptions} />
        )}
      </div>

      <div className="stats">
        <div className="stat">
          <div className="label">24h Change</div>
          <div className="value">{delta!==null ? `${formatSigned(delta, { maximumFractionDigits: 2 })} (${pct?.toFixed(2)}%)` : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">Low</div>
          <div className="value">{minClose!==null ? format(minClose) : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">High</div>
          <div className="value">{maxClose!==null ? format(maxClose) : '—'}</div>
        </div>
      </div>

      
    </div>
  );
}
