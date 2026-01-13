import { useEffect, useMemo, useState } from 'react';
import './Recommendation.css';
import { fetchGold, fetchGoldHistory, fetchGoldPrediction, fetchGoldPredictionHistory } from '../utils/api';
import { useCurrencyFormatter } from '../context/PreferencesContext';

const pct = (value) => `${(value * 100).toFixed(1)}%`;
const horizonOptions = [
  { label:'1H', value:'1h', factor:1 },
  { label:'1D', value:'1d', factor:6 },
  { label:'1W', value:'1w', factor:20 }
];
const accuracyModes = [
  { key: 'hour', label: 'Hours', unit: 'h', fullUnit: 'hours', prefix: 'H', windows: [10, 24, 72] },
  { key: 'day', label: 'Days', unit: 'd', fullUnit: 'days', prefix: 'D', windows: [120] },
  { key: 'week', label: 'Weeks', unit: 'w', fullUnit: 'weeks', prefix: 'W', windows: [48] }
];

const computeEMA = (values, period) => {
  if(!values.length) return null;
  const k = 2 / (period + 1);
  let ema = values[0];
  for(let i=1;i<values.length;i++){
    ema = values[i] * k + ema * (1 - k);
  }
  return ema;
};

const regressionSlope = (values) => {
  const n = values.length;
  if(n < 2) return 0;
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((sum,v)=>sum+v,0)/n;
  let num = 0;
  let den = 0;
  for(let i=0;i<n;i++){
    const x = i - meanX;
    const y = values[i] - meanY;
    num += x * y;
    den += x * x;
  }
  return den === 0 ? 0 : num / den;
};

const deriveMetrics = (currentPrice, closes) => {
  if(!currentPrice || !closes || closes.length === 0) return null;
  const mean = closes.reduce((sum,v)=>sum+v,0)/closes.length;
  const shortWindow = closes.slice(-20);
  const longWindow = closes.slice(-80);
  const shortMean = shortWindow.reduce((sum,v)=>sum+v,0)/shortWindow.length;
  const longMean = longWindow.length ? longWindow.reduce((sum,v)=>sum+v,0)/longWindow.length : shortMean;
  const rawMomentum = shortMean - longMean;
  const emaFast = computeEMA(closes.slice(-60), 8) ?? shortMean;
  const emaSlow = computeEMA(closes, 34) ?? longMean;
  const emaSpread = emaFast - emaSlow;
  const regression = regressionSlope(closes.slice(-60));
  const slopeProjection = regression * 10; // look ~10 samples ahead
  const blendedMomentum = (rawMomentum * 0.4) + (emaSpread * 0.6);
  const std = Math.sqrt(closes.reduce((sum,v)=>sum+Math.pow(v-mean,2),0)/closes.length);
  const volatilityPct = std / currentPrice;
  const volatilityDrag = 1 - Math.min(0.65, volatilityPct * 8);
  const directionalDelta = (blendedMomentum * 0.7) + slopeProjection;
  const predicted = currentPrice + directionalDelta * volatilityDrag;
  let risk='low';
  if(volatilityPct>0.018) risk='medium';
  if(volatilityPct>0.032) risk='high';
  let stance='Hold';
  if(blendedMomentum>0 && risk!=='high') stance='Accumulate';
  if(blendedMomentum<0 && risk==='high') stance='Wait';
  const alignmentBoost = Math.sign(blendedMomentum) === Math.sign(regression) ? 8 : -5;
  const confidenceBase = 60 + alignmentBoost - volatilityPct * 500;
  const confidence = Math.max(40, Math.min(92, confidenceBase + Math.min(10, Math.abs(directionalDelta) / currentPrice * 5000)));
  const baseChange = predicted - currentPrice;
  const bull = predicted + std*0.55;
  const bear = predicted - std*0.55;
  return {
    current: currentPrice,
    predicted,
    expectedChange: baseChange,
    momentum: blendedMomentum,
    volatilityPct,
    risk,
    stance,
    confidence,
    scenarios:[
      { label:'Bull case', probability:0.32 + (blendedMomentum>0?0.08:0), target:bull, note:'Momentum extends higher high' },
      { label:'Base case', probability:0.48, target:predicted, note:'Mean reverts toward blended average' },
      { label:'Bear case', probability:0.2 + (blendedMomentum<0?0.15:0), target:bear, note:'Volatility shock pulls back' }
    ]
  };
};

export default function Recommendation(){
  const [latest,setLatest] = useState(null);
  const [history,setHistory] = useState([]);
  const [dailyHistory, setDailyHistory] = useState([]);
  const [weeklyHistory, setWeeklyHistory] = useState([]);
  const [mlSwingPrediction, setMlSwingPrediction] = useState(null);
  const [mlIntradayPrediction, setMlIntradayPrediction] = useState(null);
  const [mlWeeklyPrediction, setMlWeeklyPrediction] = useState(null);
  const [retroSwingDay, setRetroSwingDay] = useState(null);
  const [retroWeekly, setRetroWeekly] = useState(null);
  const [retroWeeklyLegacy, setRetroWeeklyLegacy] = useState(null);
  const [retroIntraday, setRetroIntraday] = useState(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState(null);
  const [selectedHorizon, setSelectedHorizon] = useState(horizonOptions[0].value);
  const [retroInterval, setRetroInterval] = useState(accuracyModes[0].key);
  const [retroWindow, setRetroWindow] = useState(accuracyModes[0].windows[0]);
  const [weeklyMode, setWeeklyMode] = useState('model');
  const { format, formatSigned } = useCurrencyFormatter();

  useEffect(() => {
    const mode = accuracyModes.find(entry => entry.key === retroInterval) ?? accuracyModes[0];
    setRetroWindow(prev => (mode.windows.includes(prev) ? prev : mode.windows[0]));
  }, [retroInterval]);

  useEffect(()=>{
    let active = true;
    const load = async () => {
      try {
        setError(null);
        setLoading(true);
        const mlSwingPromise = fetchGoldPrediction({ period:'6mo', interval:'1h', forecastSteps:4, model:'swing' }).catch(() => null);
        const mlIntradayPromise = fetchGoldPrediction({ period:'60d', interval:'30m', forecastSteps:2, model:'intraday' }).catch(() => null);
        const mlWeeklyPromise = fetchGoldPrediction({ period:'10y', interval:'1wk', forecastSteps:1, model:'weekly' }).catch(() => null);
        const retroIntradayPromise = fetchGoldPredictionHistory({ mode:'intraday', period:'60d', interval:'30m', forecastSteps:2, limit:240 }).catch(() => null);
        const retroSwingDayPromise = fetchGoldPredictionHistory({ mode:'swing', period:'3y', interval:'1d', forecastSteps:1, limit:240 }).catch(() => null);
        const retroWeeklyPromise = fetchGoldPredictionHistory({ mode:'weekly', period:'10y', interval:'1wk', forecastSteps:1, limit:156 }).catch(() => null);
        const retroWeeklyLegacyPromise = fetchGoldPredictionHistory({ mode:'weekly', period:'10y', interval:'1wk', forecastSteps:1, limit:156, strategy:'heuristic' }).catch(() => null);
        const safeHistory = (params) => fetchGoldHistory(params).catch(() => ({ points: [] }));
        const [priceRes, intradayRes, dailyRes, weeklyRes, swingRes, intradayModelRes, weeklyModelRes, retroIntradayRes, retroSwingDayRes, retroWeeklyRes, retroWeeklyLegacyRes] = await Promise.all([
          fetchGold({ period:'1d', interval:'1m' }),
          safeHistory({ period:'5d', interval:'15m' }),
          safeHistory({ period:'3y', interval:'1d' }),
          safeHistory({ period:'10y', interval:'1wk' }),
          mlSwingPromise,
          mlIntradayPromise,
          mlWeeklyPromise,
          retroIntradayPromise,
          retroSwingDayPromise,
          retroWeeklyPromise,
          retroWeeklyLegacyPromise
        ]);
        if(!active) return;
        setLatest(priceRes);
        setHistory(intradayRes.points || []);
        setDailyHistory(dailyRes.points || []);
        setWeeklyHistory(weeklyRes.points || []);
        setMlSwingPrediction(swingRes);
        setMlIntradayPrediction(intradayModelRes);
        setMlWeeklyPrediction(weeklyModelRes);
        setRetroIntraday(retroIntradayRes);
        setRetroSwingDay(retroSwingDayRes);
        setRetroWeekly(retroWeeklyRes);
        setRetroWeeklyLegacy(retroWeeklyLegacyRes);
      } catch (e){
        if(active) setError(e.message);
      } finally {
        if(active) setLoading(false);
      }
    };
    load();
    const id = setInterval(load, 1000*30);
    return () => { active=false; clearInterval(id); };
  }, []);

  const closes = useMemo(()=> history.map(p=>p.close).filter(v=>typeof v === 'number'), [history]);

  const activeMlPrediction = useMemo(() => {
    if(selectedHorizon === '1h'){
      return mlIntradayPrediction || mlSwingPrediction || mlWeeklyPrediction;
    }
    if(selectedHorizon === '1w'){
      if(weeklyMode === 'legacy') return null;
      return mlWeeklyPrediction || mlSwingPrediction || mlIntradayPrediction;
    }
    return mlSwingPrediction || mlIntradayPrediction || mlWeeklyPrediction;
  }, [selectedHorizon, weeklyMode, mlIntradayPrediction, mlSwingPrediction, mlWeeklyPrediction]);

  const metrics = useMemo(()=>{
    if(!latest || !closes.length) return null;
    const base = deriveMetrics(latest.price, closes);
    if(activeMlPrediction?.predicted){
      const delta = activeMlPrediction.delta;
      base.predicted = activeMlPrediction.predicted;
      base.expectedChange = delta;
      base.mlTag = {
        trainedAt: activeMlPrediction.trained_at,
        metrics: activeMlPrediction.model_metrics,
        source: 'XGBoost',
        interval: activeMlPrediction.interval,
        period: activeMlPrediction.period,
        mode: activeMlPrediction.model_mode
      };
      if(typeof delta === 'number'){
        const bias = Math.min(10, Math.max(-10, delta / base.current * 1200));
        base.confidence = Math.max(30, Math.min(95, base.confidence + bias));
      }
    }
    return base;
  }, [latest, closes, activeMlPrediction]);

  const displayedForecast = useMemo(()=>{
    if(!metrics) return null;
    const config = horizonOptions.find(opt=>opt.value===selectedHorizon) ?? horizonOptions[0];
    const useScaling = !metrics.mlTag;
    const predicted = useScaling
      ? metrics.current + (metrics.predicted - metrics.current) * config.factor
      : metrics.predicted;
    const expectedChange = useScaling ? predicted - metrics.current : metrics.expectedChange;
    const adjustedConfidence = useScaling
      ? Math.max(20, Math.min(95, metrics.confidence - (config.factor-1)*4))
      : metrics.confidence;
    return {
      predicted,
      expectedChange,
      confidence: adjustedConfidence,
      horizonLabel: config.label
    };
  }, [metrics, selectedHorizon]);

  const riskDetails = useMemo(()=>{
    if(!metrics) return [];
    return [
      { label:'Volatility (σ)', value:`${(metrics.volatilityPct*100).toFixed(2)}%` },
      { label:'Momentum (short-long)', value:metrics.momentum.toFixed(2) },
      { label:'Expected delta', value: formatSigned(metrics.expectedChange, { maximumFractionDigits: 2 }) },
      { label:'Confidence level', value:`${metrics.confidence.toFixed(0)}%` }
    ];
  }, [metrics, formatSigned]);

  const timeframeSignals = useMemo(()=>{
    if(!latest || history.length < 2) return [];
    const windows = [
      { label:'15m pulse', window: 15, note:'Scalp bias' },
      { label:'60m drift', window: 60, note:'Intraday glide' },
      { label:'4h regime', window: 240, note:'Session structure' }
    ];
    return windows.map(({label, window, note})=>{
      const slice = history.slice(-Math.max(2, Math.min(window, history.length)));
      const start = slice[0]?.close ?? latest.price;
      const end = slice[slice.length-1]?.close ?? latest.price;
      const changePct = start ? ((end - start) / start) * 100 : 0;
      const slope = slice.length > 1 ? (end - start) / slice.length : 0;
      let tone = 'neutral';
      if(changePct > 0.15) tone = 'positive';
      if(changePct < -0.15) tone = 'negative';
      return {
        label,
        note,
        changePct,
        slope,
        tone,
        width: Math.min(100, Math.abs(changePct) * 4)
      };
    });
  }, [history, latest]);

  const retrospective = useMemo(()=>{
    const mode = accuracyModes.find(entry => entry.key === retroInterval) ?? accuracyModes[0];
    let source = retroIntraday;
    if(retroInterval === 'day') source = retroSwingDay;
    if(retroInterval === 'week') source = weeklyMode === 'legacy' ? retroWeeklyLegacy : retroWeekly;
    const rows = source?.rows || [];
    if(!rows.length) return { accuracy:null, rows:[] };
    const slice = rows.slice(-retroWindow);
    const mapped = slice.map((row, index) => {
      const labelDate = row.timestamp ? new Date(row.timestamp) : null;
      const label = labelDate
        ? (retroInterval === 'hour'
          ? labelDate.toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })
          : labelDate.toLocaleDateString([], { month:'short', day:'numeric' }))
        : `${mode.prefix}-${slice.length - index}`;
      return {
        horizon: `${mode.prefix}-${slice.length - index}`,
        label,
        expectedChange: row.pred_delta,
        actualChange: row.actual_delta,
        hit: !!row.hit,
        predicted: row.predicted,
        actual: row.actual
      };
    });
    const accuracy = mapped.length ? (mapped.filter(r => r.hit).length / mapped.length) * 100 : null;
    const mape = mapped.length 
      ? (mapped.reduce((sum, r) => sum + (r.actual ? Math.abs((r.actual - r.predicted) / r.actual) : 0), 0) / mapped.length) * 100 
      : null;
    return { accuracy, mape, rows: mapped };
  }, [retroIntraday, retroSwingDay, retroWeekly, retroWeeklyLegacy, retroInterval, retroWindow, weeklyMode]);

  const guardrails = useMemo(()=>{
    if(!metrics || !latest) return [];
    const stopBuffer = (metrics.volatilityPct * 1.6 * 100).toFixed(2);
    const allocation = Math.max(25, Math.min(85, Math.round(metrics.confidence * 0.7)));
    const cooldown = metrics.volatilityPct > 0.03 ? '45m after exit' : '30m trailing';
    return [
      { label:'Stop buffer', value:`${stopBuffer}%`, detail:'Suggested downside cushion' },
      { label:'Max allocation', value:`${allocation}% NAV`, detail:'Cap per signal' },
      { label:'Bias', value: metrics.momentum >= 0 ? 'Favor longs' : 'Favor hedges', detail:`Momentum ${metrics.momentum.toFixed(2)}` },
      { label:'Re-entry timer', value: cooldown, detail:'Minimum wait after exit' }
    ];
  }, [metrics, latest]);

  const currentAccuracyMode = useMemo(() => accuracyModes.find(mode => mode.key === retroInterval) ?? accuracyModes[0], [retroInterval]);
  const summaryUnit = currentAccuracyMode?.fullUnit ?? 'hours';
  const summaryText = `Directional hits last ${retroWindow} ${retroWindow === 1 ? summaryUnit.replace(/s$/, '') : summaryUnit}`;
  const windowUnit = currentAccuracyMode?.unit ?? 'h';
  const hasRetroRows = retrospective.rows.length > 0;

  const actions = [
    { label:'View Gold Chart', href:'/gold' },
    { label:'Adjust Alerts', href:'/alerts' },
    { label:'Update Watchlist', href:'/watchlist' }
  ];

  return (
    <div className="rec-wrap rec-wrap--flush">
      <div className="rec-header">
        <h1 className="rec-title">Recommendation</h1>
        <div className="rec-sub">Lightweight model using intraday momentum + volatility to propose an action. Refreshes every 30s.</div>
      </div>

      {error && <div style={{color:'#ef4444',marginBottom:14}}>Error: {error}</div>}

      <div className="rec-grid">
        <div className="rec-card rec-card--hero" style={{gridColumn:'span 12'}}>
          <div className="rec-card__header">
            <h2>Model output</h2>
            <div className="horizon-toggle" role="group" aria-label="Prediction horizon">
              {horizonOptions.map(option=>(
                <button
                  key={option.value}
                  type="button"
                  className={option.value===selectedHorizon ? 'active' : ''}
                  onClick={()=>setSelectedHorizon(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          {metrics?.mlTag && (
            <div className="ml-banner">
              <span className="dot" aria-hidden="true"/>ML model · {metrics.mlTag.source}
              {metrics.mlTag.mode && (
                <span className="ml-meta">{metrics.mlTag.mode === 'intraday' ? 'Intraday focus' : 'Swing focus'}</span>
              )}
              {metrics.mlTag.trainedAt && (
                <span className="ml-meta">Trained {new Date(metrics.mlTag.trainedAt).toLocaleDateString()}</span>
              )}
            </div>
          )}
          {(!metrics || loading) ? (
            <div>Loading…</div>
          ) : (
            <div className="metric-row">
              <div className="metric">
                <div className="metric-label">Current</div>
                <div className="metric-value">{format(metrics.current)}</div>
              </div>
              <div className="metric">
                <div className="metric-label">Predicted ({displayedForecast?.horizonLabel || '1H'})</div>
                <div className="metric-value">{format(displayedForecast?.predicted ?? metrics.predicted)}</div>
              </div>
              <div className="metric">
                <div className="metric-label">Expected change</div>
                <div className="metric-value" style={{color:(displayedForecast?.expectedChange ?? metrics.expectedChange)>=0?'#22c55e':'#ef4444'}}>
                  {formatSigned(displayedForecast?.expectedChange ?? metrics.expectedChange, { maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="metric" style={{minWidth:180}}>
                <div className="metric-label">Risk</div>
                <div className={`flag ${metrics.risk}`}>{metrics.risk.toUpperCase()}</div>
              </div>
              <div className="metric" style={{minWidth:180}}>
                <div className="metric-label">Confidence</div>
                <div className="metric-value">{(displayedForecast?.confidence ?? metrics.confidence).toFixed(0)}%</div>
              </div>
            </div>
          )}
        </div>

        <div className="rec-card rec-card--scenario" style={{gridColumn:'span 6'}}>
          <h2>Scenario map</h2>
          {metrics ? (
            <div className="scenario-list">
              {metrics.scenarios.map((s,i)=>(
                <div key={s.label} className={`scenario scenario--${i+1}`}>
                  <div style={{display:'flex',justifyContent:'space-between'}}>
                    <strong>{s.label}</strong>
                    <span>{pct(s.probability)}</span>
                  </div>
                  <div style={{fontSize:22,fontWeight:800}}>{format(s.target)}</div>
                  <div style={{fontSize:13,color:'#9ca3af'}}>{s.note}</div>
                  <div className="progress">
                    <div style={{width:pct(Math.min(1,s.probability*1.2))}}></div>
                  </div>
                </div>
              ))}
            </div>
          ) : <div>Gathering data…</div>}
        </div>

        <div className="rec-card rec-card--risk" style={{gridColumn:'span 6'}}>
          <h2>Risk briefing</h2>
          {metrics ? (
            <div className="details-list">
              {riskDetails.map(row=>(
                <div key={row.label} className="row">
                  <span>{row.label}</span>
                  <strong>{row.value}</strong>
                </div>
              ))}
              <div className="row">
                <span>Suggested action</span>
                <strong>{metrics.stance}</strong>
              </div>
            </div>
          ) : <div>Need price data…</div>}
        </div>

        {timeframeSignals.length > 0 && (
          <div className="rec-card rec-card--radar" style={{gridColumn:'span 6'}}>
            <h2>Tactical radar</h2>
            <div className="radar-grid">
              {timeframeSignals.map(signal=>(
                <div key={signal.label} className={`radar-row tone-${signal.tone}`}>
                  <div>
                    <strong>{signal.label}</strong>
                    <div className="radar-note">{signal.note}</div>
                  </div>
                  <div className="radar-change">
                    <span>{signal.changePct >= 0?'+':''}{signal.changePct.toFixed(2)}%</span>
                    <div className="radar-bar">
                      <div style={{width:`${signal.width}%`, background: signal.tone==='negative' ? 'var(--lux-danger)' : 'var(--lux-accent)'}}></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {guardrails.length > 0 && (
          <div className="rec-card rec-card--guard" style={{gridColumn:'span 6'}}>
            <h2>Risk guardrails</h2>
            <div className="guard-grid">
              {guardrails.map(item=>(
                <div key={item.label} className="guard-item">
                  <span className="guard-label">{item.label}</span>
                  <span className="guard-value">{item.value}</span>
                  <span className="guard-detail">{item.detail}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rec-card rec-card--accuracy" style={{gridColumn:'span 12'}}>
          <div className="rec-card__header">
            <h2>Retrospective accuracy</h2>
            <div style={{display:'flex', gap:'32px'}}>
              <div className="accuracy-summary">
                <div className="accuracy-value">{retrospective.accuracy ? `${retrospective.accuracy.toFixed(0)}%` : '—'}</div>
                <div className="accuracy-label">{summaryText}</div>
              </div>
              <div className="accuracy-summary">
                <div className="accuracy-value" style={{color:'var(--lux-muted)'}}>
                  {retrospective.mape ? `${retrospective.mape.toFixed(3)}%` : '—'}
                </div>
                <div className="accuracy-label">MAPE (Error)</div>
              </div>
            </div>
          </div>
          <div className="accuracy-controls">
            <div className="accuracy-controls__group">
              <span className="accuracy-controls__label">Interval</span>
              <div className="accuracy-toggle" role="group" aria-label="Accuracy interval">
                {accuracyModes.map(mode => (
                  <button
                    key={mode.key}
                    type="button"
                    className={mode.key === retroInterval ? 'active' : ''}
                    onClick={()=>setRetroInterval(mode.key)}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="accuracy-controls__group">
              <span className="accuracy-controls__label">Window</span>
              <div className="accuracy-toggle" role="group" aria-label="Accuracy lookback">
                {(currentAccuracyMode?.windows || []).map(option => (
                  <button
                    key={option}
                    type="button"
                    className={option === retroWindow ? 'active' : ''}
                    onClick={()=>setRetroWindow(option)}
                  >
                    {option}{windowUnit}
                  </button>
                ))}
              </div>
            </div>
            {retroInterval === 'week' && (
              <div className="accuracy-controls__group">
                <span className="accuracy-controls__label">Weekly source</span>
                <div className="accuracy-toggle" role="group" aria-label="Weekly mode">
                  <button
                    type="button"
                    className={weeklyMode === 'model' ? 'active' : ''}
                    onClick={()=>setWeeklyMode('model')}
                  >
                    Model
                  </button>
                  <button
                    type="button"
                    className={weeklyMode === 'legacy' ? 'active' : ''}
                    onClick={()=>setWeeklyMode('legacy')}
                  >
                    Legacy
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="accuracy-table" role="table" aria-label="Prediction accuracy checks">
            <div className="accuracy-row accuracy-row--head" role="row">
              <span>Horizon</span>
              <span>Predicted Δ</span>
              <span>Actual Δ</span>
              <span>Status</span>
            </div>
            {hasRetroRows ? (
              retrospective.rows.map(row => (
                <div key={`${row.horizon}-${row.label}`} className={`accuracy-row ${row.hit ? 'hit' : 'miss'}`} role="row">
                  <span>{row.horizon}<small>{row.label}</small></span>
                  <span>{formatSigned(row.expectedChange, { maximumFractionDigits: 2 })}</span>
                  <span>{formatSigned(row.actualChange, { maximumFractionDigits: 2 })}</span>
                  <span className="status-pill">{row.hit ? 'Aligned' : 'Miss'}</span>
                </div>
              ))
            ) : (
              <div className="accuracy-empty">Need more history for this interval.</div>
            )}
          </div>
        </div>

        <div className="rec-card rec-card--action" style={{gridColumn:'span 12'}}>
          <h2>Suggested move</h2>
          {metrics ? (
            <div>
              <div className="recommendation-tag">{metrics.stance}</div>
              <div style={{color:'#9ca3af',margin:'6px 0 12px'}}>Model confidence {metrics.confidence.toFixed(0)}% with {metrics.risk} risk. Adjust size based on your mandate.</div>
              <div className="actions">
                {actions.map(action => (
                  <a key={action.label} href={action.href}>{action.label}</a>
                ))}
              </div>
              <div className="disclaimer">This simple model uses rolling averages and recent volatility only. It is not financial advice.</div>
            </div>
          ) : <div>Waiting for model...</div>}
        </div>
      </div>
    </div>
  );
}
