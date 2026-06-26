import { useEffect, useMemo, useState, useRef } from 'react';
import './Recommendation.css';
import { fetchGold, fetchGoldHistory, fetchGoldPrediction, fetchGoldPredictionHistory } from '../utils/api';
import { useCurrencyFormatter } from '../context/PreferencesContext';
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
  Filler,
} from 'chart.js';
import 'chartjs-adapter-date-fns';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, TimeScale, Filler);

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

/* ═══ Custom Chart.js plugin: draw pulsing "NOW" dot at the boundary ═══ */
const nowMarkerPlugin = {
  id: 'nowMarker',
  _animFrameId: null,
  afterDatasetsDraw(chart) {
    const meta = chart.getDatasetMeta(0); // history dataset
    if (!meta || !meta.data || meta.data.length === 0) return;
    const lastPoint = meta.data[meta.data.length - 1];
    if (!lastPoint) return;
    const { x, y } = lastPoint;
    const ctx = chart.ctx;
    if (!ctx) return; // Guard against unmounted canvas

    // Animated pulse ring (using timestamp for animation)
    const pulse = (Date.now() % 2000) / 2000;
    const pulseRadius = 8 + pulse * 14;
    const pulseAlpha = 0.35 * (1 - pulse);

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, pulseRadius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(212, 165, 40, ${pulseAlpha})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.closePath();

    // Outer glow
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(212, 165, 40, 0.12)';
    ctx.fill();
    ctx.closePath();

    // Mid ring
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(212, 165, 40, 0.25)';
    ctx.fill();
    ctx.closePath();

    // Core dot
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#d4a528';
    ctx.shadowColor = 'rgba(212, 165, 40, 0.8)';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.closePath();
    ctx.shadowBlur = 0;

    ctx.restore();

    // Schedule a re-render for pulse animation (debounced, not infinite loop)
    if (this._animFrameId) cancelAnimationFrame(this._animFrameId);
    this._animFrameId = requestAnimationFrame(() => {
      this._animFrameId = null;
      if (chart.canvas && chart.ctx) {
        chart.draw();
      }
    });
  },
  beforeDestroy() {
    if (this._animFrameId) {
      cancelAnimationFrame(this._animFrameId);
      this._animFrameId = null;
    }
  }
};

/* ═══ Custom plugin: prediction target star ═══ */
const targetStarPlugin = {
  id: 'targetStar',
  afterDatasetsDraw(chart) {
    const predMeta = chart.getDatasetMeta(1); // prediction dataset
    if (!predMeta || !predMeta.data || predMeta.data.length < 2) return;
    const lastPoint = predMeta.data[predMeta.data.length - 1];
    if (!lastPoint) return;
    const { x, y } = lastPoint;
    const ctx = chart.ctx;
    if (!ctx) return;

    ctx.save();

    // Large outer glow halo
    const grad = ctx.createRadialGradient(x, y, 0, x, y, 24);
    grad.addColorStop(0, 'rgba(245, 212, 66, 0.30)');
    grad.addColorStop(0.5, 'rgba(245, 212, 66, 0.10)');
    grad.addColorStop(1, 'rgba(245, 212, 66, 0)');
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.closePath();

    // Mid glow ring
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(245, 212, 66, 0.15)';
    ctx.fill();
    ctx.closePath();

    // Diamond shape (larger)
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x + 8, y);
    ctx.lineTo(x, y + 10);
    ctx.lineTo(x - 8, y);
    ctx.closePath();
    ctx.fillStyle = '#f5d442';
    ctx.shadowColor = 'rgba(245, 212, 66, 0.8)';
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 230, 100, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner highlight dot
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = 0.7;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.restore();
  }
};

/* ═══ Custom plugin: dashed horizontal target lines ═══ */
const targetLinesPlugin = {
  id: 'targetLines',
  beforeDatasetsDraw(chart) {
    const targetLines = chart.options?.plugins?.targetLines?.lines;
    if (!targetLines || !targetLines.length) return;
    const ctx = chart.ctx;
    if (!ctx) return;
    const yScale = chart.scales.y;
    const { left, right } = chart.chartArea;
    ctx.save();

    for (const line of targetLines) {
      const yPixel = yScale.getPixelForValue(line.value);
      if (yPixel < chart.chartArea.top || yPixel > chart.chartArea.bottom) continue;
      ctx.beginPath();
      ctx.setLineDash(line.dash || [6, 4]);
      ctx.strokeStyle = line.color || 'rgba(255,255,255,0.3)';
      ctx.lineWidth = line.width || 1.5;
      ctx.moveTo(left, yPixel);
      ctx.lineTo(right, yPixel);
      ctx.stroke();
      ctx.setLineDash([]);

      if (line.label) {
        // Label pill background
        ctx.font = '700 10px Sora, Inter, sans-serif';
        const priceText = `$${line.value.toFixed(2)}`;
        const fullLabel = `${line.label} ${priceText}`;
        const textWidth = ctx.measureText(fullLabel).width;
        const pillW = textWidth + 14;
        const pillH = 18;
        const pillX = right - pillW - 6;
        const pillY = yPixel - pillH - 2;

        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 5);
        ctx.fillStyle = line.bgColor || 'rgba(0, 0, 0, 0.5)';
        ctx.fill();
        ctx.strokeStyle = line.color || 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        ctx.fillStyle = line.color || 'rgba(255,255,255,0.5)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fullLabel, pillX + pillW / 2, pillY + pillH / 2);
      }
    }
    ctx.restore();
  }
};

/* ═══ Custom plugin: prediction glow effect ═══ */
const predictionGlowPlugin = {
  id: 'predictionGlow',
  afterDatasetsDraw(chart) {
    const predMeta = chart.getDatasetMeta(1); // prediction dataset
    if (!predMeta || !predMeta.data || predMeta.data.length < 2) return;
    const ctx = chart.ctx;
    if (!ctx) return;
    ctx.save();

    // Draw a glow line behind the prediction
    ctx.beginPath();
    let started = false;
    for (const point of predMeta.data) {
      if (!point || isNaN(point.y)) continue;
      if (!started) {
        ctx.moveTo(point.x, point.y);
        started = true;
      } else {
        ctx.lineTo(point.x, point.y);
      }
    }
    ctx.strokeStyle = 'rgba(245, 212, 66, 0.25)';
    ctx.lineWidth = 10;
    ctx.shadowColor = 'rgba(245, 212, 66, 0.4)';
    ctx.shadowBlur = 20;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.restore();
  }
};

ChartJS.register(nowMarkerPlugin, targetStarPlugin, targetLinesPlugin, predictionGlowPlugin);


/* ═══ PredictionChart Component ═══ */
function PredictionChart({ historyPoints, currentPrice, predictedPrice, bullTarget, bearTarget, selectedHorizon }) {
  const chartRef = useRef(null);

  const { chartData, chartOptions } = useMemo(() => {
    if (!historyPoints || historyPoints.length < 2 || !currentPrice) {
      return { chartData: null, chartOptions: null };
    }

    // --- Build timestamps and closes from history ---
    const timestamps = historyPoints.map(p => p.t);
    const closes = historyPoints.map(p => p.close);

    const lastTs = new Date(timestamps[timestamps.length - 1]).getTime();
    // Determine average step between recent points
    const recentCount = Math.min(10, timestamps.length);
    const recentSteps = [];
    for (let i = timestamps.length - recentCount; i < timestamps.length - 1; i++) {
      recentSteps.push(new Date(timestamps[i + 1]).getTime() - new Date(timestamps[i]).getTime());
    }
    const avgStep = recentSteps.length ? recentSteps.reduce((a, b) => a + b, 0) / recentSteps.length : 3600000;

    // Number of forecast points to project
    const forecastSteps = selectedHorizon === '1w' ? 7 : selectedHorizon === '1d' ? 6 : 4;

    // --- Build projection points ---
    const projTimestamps = [];
    const projCloses = [];
    const projBull = [];
    const projBear = [];
    for (let i = 0; i <= forecastSteps; i++) {
      const t = i === 0 ? lastTs : lastTs + avgStep * i;
      const progress = i / forecastSteps;
      // Ease-in-out interpolation for smooth curve
      const ease = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      const basePrice = i === 0 ? currentPrice : currentPrice + (predictedPrice - currentPrice) * ease;
      const bullPrice = i === 0 ? currentPrice : currentPrice + (bullTarget - currentPrice) * ease;
      const bearPrice = i === 0 ? currentPrice : currentPrice + (bearTarget - currentPrice) * ease;
      projTimestamps.push(new Date(t).toISOString());
      projCloses.push(basePrice);
      projBull.push(bullPrice);
      projBear.push(bearPrice);
    }

    // Combined labels: history + projection (no overlap — projection starts at last history point)
    const allLabels = [...timestamps, ...projTimestamps.slice(1)];
    const histLen = timestamps.length;

    // History dataset: data for history portion, NaN for projection portion
    const historyData = [...closes, ...Array(forecastSteps).fill(NaN)];
    // Prediction dataset: NaN for history, then projection
    const predData = [...Array(histLen - 1).fill(NaN), currentPrice, ...projCloses.slice(1)];
    // Bull upper bound
    const bullData = [...Array(histLen - 1).fill(NaN), currentPrice, ...projBull.slice(1)];
    // Bear lower bound
    const bearData = [...Array(histLen - 1).fill(NaN), currentPrice, ...projBear.slice(1)];

    // Determine trend direction for history line
    const trendUp = closes[closes.length - 1] >= closes[0];
    const histColor = trendUp ? '#22c55e' : '#ef4444';
    const histFill = trendUp ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)';

    const data = {
      labels: allLabels,
      datasets: [
        // 0: History line
        {
          label: 'Price History',
          data: historyData,
          borderColor: histColor,
          backgroundColor: histFill,
          fill: true,
          pointRadius: 0,
          tension: 0.3,
          borderWidth: 1.8,
          spanGaps: false,
          order: 2,
        },
        // 1: Prediction line (bold, gold, highly visible)
        {
          label: 'AI Prediction',
          data: predData,
          borderColor: '#f5d442',
          borderWidth: 2.6,
          borderDash: [7, 5],
          pointRadius: (ctx) => {
            // Show dots on prediction points only
            const idx = ctx.dataIndex;
            const val = ctx.dataset.data[idx];
            if (val == null || isNaN(val)) return 0;
            return idx === ctx.dataset.data.length - 1 ? 0 : 2; // skip last (has diamond)
          },
          pointBackgroundColor: '#f5d442',
          pointBorderColor: 'rgba(245, 212, 66, 0.5)',
          pointBorderWidth: 2,
          pointHoverRadius: 6,
          tension: 0.4,
          fill: false,
          spanGaps: false,
          order: 1,
        },
        // 2: Bull upper bound (visible dashed line + fill)
        {
          label: 'Bull Range',
          data: bullData,
          borderColor: 'rgba(34, 197, 94, 0.26)',
          borderWidth: 1,
          borderDash: [4, 4],
          pointRadius: 0,
          fill: '+1', // fill between this dataset and the next one (bear)
          backgroundColor: 'rgba(212, 165, 40, 0.08)',
          spanGaps: false,
          order: 3,
        },
        // 3: Bear lower bound (visible dashed line)
        {
          label: 'Bear Range',
          data: bearData,
          borderColor: 'rgba(239, 68, 68, 0.26)',
          borderWidth: 1,
          borderDash: [4, 4],
          pointRadius: 0,
          fill: false,
          spanGaps: false,
          order: 4,
        },
      ]
    };

    // Build target lines for the plugin
    const targetLinesList = [];
    if (predictedPrice) {
      targetLinesList.push({
        value: predictedPrice,
        color: 'rgba(245, 212, 66, 0.42)',
        dash: [7, 5],
        width: 1,
        label: null
      });
    }
    if (bullTarget && bullTarget !== predictedPrice) {
      targetLinesList.push({
        value: bullTarget,
        color: 'rgba(34, 197, 94, 0.28)',
        dash: [5, 4],
        width: 1,
        label: null
      });
    }
    if (bearTarget && bearTarget !== predictedPrice) {
      targetLinesList.push({
        value: bearTarget,
        color: 'rgba(239, 68, 68, 0.28)',
        dash: [5, 4],
        width: 1,
        label: null
      });
    }

    // Chart.js time unit
    let xUnit = 'hour';
    if (selectedHorizon === '1d') xUnit = 'hour';
    if (selectedHorizon === '1w') xUnit = 'day';

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 900,
        easing: 'easeInOutQuart',
      },
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          mode: 'index',
          intersect: false,
          backgroundColor: 'rgba(12, 15, 20, 0.92)',
          borderColor: 'rgba(212, 165, 40, 0.3)',
          borderWidth: 1,
          titleFont: { family: 'Sora, Inter, sans-serif', size: 11, weight: '600' },
          bodyFont: { family: 'Sora, Inter, sans-serif', size: 12 },
          padding: 10,
          cornerRadius: 10,
          callbacks: {
            label: function(ctx) {
              if (ctx.dataset.label === 'Bull Range' || ctx.dataset.label === 'Bear Range') return null;
              const val = ctx.parsed.y;
              if (val == null || isNaN(val)) return null;
              return `${ctx.dataset.label}: $${val.toFixed(2)}`;
            }
          },
          filter: function(item) {
            return item.parsed.y != null && !isNaN(item.parsed.y);
          }
        },
        targetLines: {
          lines: targetLinesList,
        }
      },
      scales: {
        x: {
          type: 'time',
          time: {
            unit: xUnit,
            tooltipFormat: 'PPp',
            displayFormats: {
              hour: 'p',
              day: 'MMM d',
              week: 'MMM d',
              month: 'MMM yyyy'
            }
          },
          ticks: {
            color: '#6b7280',
            autoSkip: true,
            maxTicksLimit: 7,
            maxRotation: 0,
            font: { size: 10, family: 'Sora, Inter, sans-serif' },
          },
          grid: {
            color: 'rgba(148,163,184,0.12)',
            drawBorder: false,
          },
          border: { display: false },
        },
        y: {
          ticks: {
            color: '#6b7280',
            font: { size: 10, family: 'Sora, Inter, sans-serif' },
            callback: function(val) { return '$' + val.toFixed(0); }
          },
          grid: {
            color: 'rgba(148,163,184,0.12)',
            drawBorder: false,
          },
          border: { display: false },
        }
      }
    };

    return { chartData: data, chartOptions: options };
  }, [historyPoints, currentPrice, predictedPrice, bullTarget, bearTarget, selectedHorizon]);

  if (!chartData) {
    return (
      <div className="prediction-chart-wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ color: 'var(--lux-muted)', fontSize: '0.9rem' }}>Loading chart data…</span>
      </div>
    );
  }

  return (
    <div className="prediction-chart-wrap">
      <Line ref={chartRef} data={chartData} options={chartOptions} />
    </div>
  );
}


/* ═══ Main Recommendation Page ═══ */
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
    // Each horizon maps to exactly ONE model — no cross-horizon fallback
    // to avoid showing predictions from wrong time-scales
    if(selectedHorizon === '1h'){
      return mlIntradayPrediction ?? null;
    }
    if(selectedHorizon === '1w'){
      if(weeklyMode === 'legacy') return null;
      return mlWeeklyPrediction ?? null;
    }
    // 1d → swing model
    return mlSwingPrediction ?? null;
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
    // Always use direct model prediction — no linear scaling that amplifies error
    return {
      predicted: metrics.predicted,
      expectedChange: metrics.expectedChange,
      confidence: metrics.confidence,
      horizonLabel: config.label,
      isHeuristic: !metrics.mlTag,
    };
  }, [metrics, selectedHorizon]);

  // Select the right history for the chart based on horizon
  const chartHistory = useMemo(() => {
    if (selectedHorizon === '1h') return history;
    if (selectedHorizon === '1d') {
      // Show last 60 days of daily data
      return dailyHistory.slice(-60);
    }
    // 1w: show last 52 weeks
    return weeklyHistory.slice(-52);
  }, [selectedHorizon, history, dailyHistory, weeklyHistory]);

  // Chart prediction targets
  const chartPredicted = displayedForecast?.predicted ?? metrics?.predicted ?? null;
  const chartBull = metrics?.scenarios?.[0]?.target ?? null;
  const chartBear = metrics?.scenarios?.[2]?.target ?? null;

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
    // Price-level MAPE (same method as Streamlit dashboard)
    const mape = mapped.length 
      ? (mapped.reduce((sum, r) => sum + (r.actual ? Math.abs((r.actual - r.predicted) / r.actual) : 0), 0) / mapped.length) * 100 
      : null;
    // Also use server-computed price_mape if available (more accurate)
    const serverMape = source?.price_mape ?? null;
    return { accuracy, mape: serverMape ?? mape, rows: mapped };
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
        <div className="rec-sub">AI-powered prediction engine using XGBoost models with intraday momentum + volatility analysis. Refreshes every 30s.</div>
      </div>

      {error && <div style={{color:'#ef4444',marginBottom:14}}>Error: {error}</div>}

      {/* Heuristic fallback warning */}
      {!loading && displayedForecast?.isHeuristic && (
        <div className="rec-heuristic-warning">
          <span>⚠️</span>
          <div>
            <strong>Menggunakan heuristik (bukan ML model)</strong>
            <div style={{fontSize:13,opacity:0.8}}>Model XGBoost tidak tersedia untuk horizon ini. Hasil prediksi menggunakan EMA + momentum sederhana dan mungkin kurang akurat dibanding Streamlit dashboard.</div>
          </div>
        </div>
      )}

      <div className="rec-grid">
        {/* ═══ AI Trader Prediction Chart Card ═══ */}
        <div className="rec-card rec-card--chart" style={{gridColumn:'span 12'}}>
          <div className="chart-header">
            <div className="chart-title-group">
              <h2>AI prediction</h2>
              {metrics?.mlTag && (
                <div className="ml-banner">
                  <span className="dot" aria-hidden="true"/>ML · {metrics.mlTag.source}
                  {metrics.mlTag.mode && (
                    <span className="ml-meta">{metrics.mlTag.mode === 'intraday' ? 'Intraday' : metrics.mlTag.mode === 'weekly' ? 'Weekly' : 'Swing'}</span>
                  )}
                  {metrics.mlTag.trainedAt && (
                    <span className="ml-meta">Trained {new Date(metrics.mlTag.trainedAt).toLocaleDateString()}</span>
                  )}
                </div>
              )}
            </div>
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

          {/* Overlay KPIs */}
          {(!metrics || loading) ? (
            <div className="chart-loading">Loading model...</div>
          ) : (
            <>
              <div className="chart-overlay-metrics">
                <div className="metric chart-metric-card">
                  <div className="metric-label">Current</div>
                  <div className="metric-value">{format(metrics.current)}</div>
                </div>
                <div className="metric chart-metric-card chart-metric-card--accent">
                  <div className="metric-label">Predicted ({displayedForecast?.horizonLabel || '1H'})</div>
                  <div className="metric-value metric-value--gold">
                    {format(displayedForecast?.predicted ?? metrics.predicted)}
                  </div>
                </div>
                <div className="metric chart-metric-card">
                  <div className="metric-label">Expected Δ</div>
                  <div className={`metric-value ${(displayedForecast?.expectedChange ?? metrics.expectedChange)>=0 ? 'metric-value--positive' : 'metric-value--negative'}`}>
                    {formatSigned(displayedForecast?.expectedChange ?? metrics.expectedChange, { maximumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="metric chart-metric-card chart-metric-card--compact">
                  <div className="metric-label">Risk</div>
                  <div className={`flag ${metrics.risk}`}>{metrics.risk.toUpperCase()}</div>
                </div>
                <div className="metric chart-metric-card chart-metric-card--compact">
                  <div className="metric-label">Confidence</div>
                  <div className="metric-value">{(displayedForecast?.confidence ?? metrics.confidence).toFixed(0)}%</div>
                </div>
              </div>

              {/* The actual prediction chart */}
              <PredictionChart
                historyPoints={chartHistory}
                currentPrice={metrics.current}
                predictedPrice={chartPredicted}
                bullTarget={chartBull}
                bearTarget={chartBear}
                selectedHorizon={selectedHorizon}
              />

              {/* Legend */}
              <div className="prediction-legend">
                <div className="legend-item">
                  <span className="legend-swatch legend-swatch--history" />
                  Price History
                </div>
                <div className="legend-item">
                  <span className="legend-swatch legend-swatch--prediction" />
                  AI Prediction
                </div>
                <div className="legend-item">
                  <span className="legend-swatch legend-swatch--cone" />
                  Bull / Bear Range
                </div>
              </div>
            </>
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
                <div className="accuracy-label">MAPE (Price-level, same as Streamlit)</div>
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

        <div className="rec-card rec-card--action" style={{gridColumn:'span 12', padding: 0, overflow: 'hidden'}}>
          {metrics ? (
            <div className={`ql-alert ql-alert-${metrics.risk}`}>
              <div className="ql-alert-header">
                <div className="ql-alert-title">
                  <span className="ql-alert-icon">
                    {metrics.risk === 'low' ? '🟢' : metrics.risk === 'medium' ? '🟡' : '🔴'}
                  </span>
                  <strong>Risk Level: {metrics.risk.toUpperCase()}</strong>
                </div>
                <div className="ql-alert-action">
                  Action: <span>{metrics.stance}</span>
                </div>
              </div>
              <div className="ql-alert-body">
                <p>
                  {metrics.risk === 'low' 
                    ? 'Prediksi harga menunjukkan stabilitas dengan volatilitas yang sangat terukur. Ini adalah momen fundamental yang sangat tepat untuk menambah eksposur stok aset fisik.'
                    : metrics.risk === 'medium'
                    ? 'Pasar bergerak dalam volatilitas moderat. Sinyal fluktuasi kurang pasti. Sangat disarankan untuk menahan posisi tunai (hold) sambil memantau indikator momentum selanjutnya.'
                    : 'Turbulensi pergerakan harga mencapai batas waspada dengan ketidakpastian ekstrem. Pertimbangkan untuk melakukan lindung nilai (hedging) atau mengurangi kepemilikan komoditas.'}
                </p>
                <ul className="ql-alert-details">
                  <li>Model Confidence: <strong>{metrics.confidence.toFixed(0)}%</strong></li>
                  <li>Volatility: <strong>{(metrics.volatilityPct * 100).toFixed(2)}%</strong></li>
                  <li>Momentum: <strong>{metrics.momentum > 0 ? 'Bullish' : 'Bearish'}</strong></li>
                </ul>
              </div>
              <div className="ql-alert-footer">
                <div className="actions" style={{marginTop: 0}}>
                  {actions.map(action => (
                    <a key={action.label} href={action.href}>{action.label}</a>
                  ))}
                </div>
                <div className="disclaimer">This algorithmic projection is built on rolling averages. Not financial advice.</div>
              </div>
            </div>
          ) : <div style={{padding: '24px'}}>Waiting for model...</div>}
        </div>
      </div>
    </div>
  );
}
