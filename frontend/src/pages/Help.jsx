import { useState } from 'react';
import './Placeholders.css';

const faqs = [
  { q:'How often does gold price update?', a:'Live price polls every 5 seconds and the chart aggregates by the chosen interval.' },
  { q:'Can I save my watchlist?', a:'Not yet. Current watchlist items are stored only in memory as placeholders.' },
  { q:'Will alerts trigger notifications?', a:'This placeholder UI only simulates alerts; real notifications would require backend & push integration.' },
];

export default function Help(){
  const [open, setOpen] = useState(null);
  const [text, setText] = useState('');
  const maxLen = 400;
  const left = maxLen - text.length;

  return (
    <div className="placeholder-wrap">
      <h1 className="placeholder-title">Help & Feedback</h1>

      <div className="card">
        <h2>FAQ</h2>
        <div className="accordion">
          {faqs.map((f,i) => (
            <div key={i} className="acc-item">
              <button onClick={()=>setOpen(open===i?null:i)}>
                <span>{f.q}</span>
                <span style={{fontSize:12,color:'#9ca3af'}}>{open===i?'▲':'▼'}</span>
              </button>
              {open===i && <div className="acc-body">{f.a}</div>}
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Send quick feedback</h2>
        <div className="feedback-box">
          <textarea value={text} maxLength={maxLen} placeholder="Share an idea or report an issue (local only)" onChange={e=>setText(e.target.value)} />
          <div className="feedback-meta">
            <span>{left} chars left</span>
            <span>{text.length ? Math.ceil(text.length/5)+' tokens est.' : '0 tokens'}</span>
          </div>
          <button className="action-btn" disabled={!text.trim()} onClick={()=>{alert('Feedback captured locally.'); setText('');}}>Submit</button>
        </div>
        <div className="notice">This form does not send data — placeholder only.</div>
      </div>
    </div>
  );
}
