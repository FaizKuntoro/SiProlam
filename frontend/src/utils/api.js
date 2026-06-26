// Simple API helpers. CRA dev proxy forwards /api to Django during development.
const json = (res) => {
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
};

export const fetchTodos = () => fetch('/api/todos/').then(json);
export const createTodo = ({ title, completed=false }) => fetch('/api/todos/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title, completed })
}).then(json);
export const updateTodo = (id, payload) => fetch(`/api/todos/${id}/`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload)
}).then(json);
export const deleteTodo = (id) => fetch(`/api/todos/${id}/`, {
  method: 'DELETE'
}).then(json);
export const fetchGold = (params={}) => {
  const { ticker='GC=F', period='1d', interval='1m' } = params;
  const qs = new URLSearchParams({ ticker, period, interval }).toString();
  return fetch(`/api/gold/?${qs}`).then(json);
};
export const saveGold = () => fetch('/api/gold/save/', { method: 'POST' }).then(json);
export const fetchGoldHistory = (params={}) => {
  const { ticker='GC=F', period='1mo', interval='1d' } = params;
  const qs = new URLSearchParams({ ticker, period, interval }).toString();
  return fetch(`/api/gold/history/?${qs}`).then(json);
};

export const fetchGoldPrediction = (params={}) => {
  const {
    ticker='GC=F',
    period='6mo',
    interval='1h',
    forecastSteps=4,
    model='swing'
  } = params;
  const qs = new URLSearchParams({ ticker, period, interval, forecast_steps: forecastSteps }).toString();
  const endpointMap = {
    swing: '/api/gold/predict/',
    intraday: '/api/gold/predict/intraday/',
    weekly: '/api/gold/predict/weekly/'
  };
  const endpoint = endpointMap[model] || endpointMap.swing;
  return fetch(`${endpoint}?${qs}`).then(json);
};

export const fetchGoldPredictionHistory = (params={}) => {
  const search = new URLSearchParams();
  const {
    mode='swing',
    ticker='GC=F',
    period,
    interval,
    forecastSteps,
    limit,
    strategy
  } = params;
  search.set('mode', mode);
  if(ticker) search.set('ticker', ticker);
  if(period) search.set('period', period);
  if(interval) search.set('interval', interval);
  if(typeof forecastSteps === 'number') search.set('forecast_steps', String(forecastSteps));
  if(typeof limit === 'number') search.set('limit', String(limit));
  if(strategy) search.set('strategy', strategy);
  return fetch(`/api/gold/predict/history/?${search.toString()}`).then(json);
};
