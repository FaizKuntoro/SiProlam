import { useEffect, useMemo, useState } from 'react';
import { fetchGoldHistory } from '../utils/api';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, TimeScale } from 'chart.js';
import 'chartjs-adapter-date-fns';
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, TimeScale);

export default function Sparkline({ period='1d', interval='1m' }){
  const [series,setSeries] = useState([]);
  const [error,setError] = useState(null);
  useEffect(()=>{ let active=true; (async()=>{ try{ setError(null); const h = await fetchGoldHistory({period,interval}); if(active) setSeries(h.points||[]);}catch(e){ if(active){setError(e.message); setSeries([]);} }})(); return ()=>{active=false}; },[period,interval]);
  const data = useMemo(()=>{
    const pts = series.map(p=>p.close);
    const labels = series.map(p=>p.t);
    const down = pts.length>1 && pts[pts.length-1] < pts[0];
    return {
      labels,
      datasets:[{
        data:pts,
        borderColor: down? '#ef4444':'#22c55e',
        backgroundColor: down? 'rgba(239,68,68,.15)':'rgba(34,197,94,.15)',
        fill:true,
        pointRadius:0,
        tension:.3
      }]
    };
  },[series]);
  const options = useMemo(()=>({
    responsive:true,maintainAspectRatio:false,
    plugins:{legend:{display:false},tooltip:{enabled:false}},
    scales:{x:{display:false},y:{display:false}}
  }),[]);
  if(error) return <div style={{fontSize:12,color:'#ef4444'}}>err</div>;
  return <div className="sparkline"><Line data={data} options={options} /></div>;
}
