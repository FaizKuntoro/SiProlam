import json

import pandas as pd

from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST, require_http_methods
from django.views.decorators.csrf import csrf_exempt
from .models import Todo, GoldPrice
from .ml_gold import MODEL_SPECS, build_feature_frame, predict_delta, summarize_meta, load_model
from .heuristic import build_heuristic_history

_YF_NOT_INSTALLED = 'yfinance not installed'


@csrf_exempt
@require_http_methods(["GET", "POST"])
def todos_list(request):
	"""Return todos or create new ones."""
	if request.method == 'POST':
		try:
			payload = json.loads(request.body or '{}')
		except json.JSONDecodeError:
			return JsonResponse({'error': 'invalid JSON body'}, status=400)
		title = (payload.get('title') or '').strip()
		completed = bool(payload.get('completed', False))
		if not title:
			return JsonResponse({'error': 'title is required'}, status=400)
		todo = Todo.objects.create(title=title, completed=completed)
		return JsonResponse({'id': todo.id, 'title': todo.title, 'completed': todo.completed}, status=201)

	qs = Todo.objects.order_by('id').values('id', 'title', 'completed')
	data = list(qs)
	return JsonResponse(data, safe=False)


@csrf_exempt
@require_http_methods(["GET", "PUT", "PATCH", "DELETE"])
def todo_detail(request, pk):
	"""Retrieve, update, or delete a single todo."""
	try:
		todo = Todo.objects.get(pk=pk)
	except Todo.DoesNotExist:
		return JsonResponse({'error': 'todo not found'}, status=404)

	if request.method == 'GET':
		return JsonResponse({'id': todo.id, 'title': todo.title, 'completed': todo.completed})

	if request.method == 'DELETE':
		deleted_id = todo.id
		todo.delete()
		return JsonResponse({'status': 'deleted', 'id': deleted_id})

	try:
		payload = json.loads(request.body or '{}')
	except json.JSONDecodeError:
		return JsonResponse({'error': 'invalid JSON body'}, status=400)

	title = payload.get('title')
	completed = payload.get('completed')
	updated = False

	if title is not None:
		title = title.strip()
		if not title:
			return JsonResponse({'error': 'title cannot be empty'}, status=400)
		todo.title = title
		updated = True

	if completed is not None:
		todo.completed = bool(completed)
		updated = True

	if updated:
		todo.save()

	return JsonResponse({'id': todo.id, 'title': todo.title, 'completed': todo.completed})


@require_GET
def gold_info(request):
	"""Fetch latest gold price using yfinance and return JSON.

	Requires `yfinance` to be installed. If not installed, returns helpful error.
	Uses Yahoo ticker `GC=F` (COMEX Gold Futures). Adjust if you prefer another ticker.
	"""
	try:
		import yfinance as yf
	except Exception as e:
		return JsonResponse({
			'error': _YF_NOT_INSTALLED,
			'install': 'python -m pip install yfinance',
			'detail': str(e),
		}, status=500)

	# Allow intraday updates via query params
	ticker_sym = request.GET.get('ticker', 'GC=F')
	period = request.GET.get('period', '1d')
	interval = request.GET.get('interval', '1m')  # use 1m by default for fresher data

	tkr = yf.Ticker(ticker_sym)

	# Yahoo Finance frequently returns empty for some (ticker, period, interval)
	# combinations (notably 1d/1m for futures). Since this endpoint only needs
	# the latest price, we can safely fall back to coarser intervals / longer periods.
	requested = (period, interval)
	fallbacks = [
		requested,
		('5d', interval),
		('5d', '2m'),
		('5d', '5m'),
		('5d', '15m'),
		('1mo', '30m'),
		('1mo', '1d'),
		('3mo', '1d'),
	]

	hist = None
	used_period, used_interval = period, interval
	attempted = []
	for p, i in fallbacks:
		attempted.append({'period': p, 'interval': i})
		try:
			hist = tkr.history(period=p, interval=i)
		except Exception:
			hist = None
		if hist is not None and not hist.empty:
			used_period, used_interval = p, i
			break

	if hist is None or hist.empty:
		return JsonResponse(
			{
				'error': f'no data returned from yfinance for {ticker_sym}',
				'attempted': attempted,
				'note': 'Yahoo may block or return empty for some intraday intervals; try a longer period like 5d/15m.'
			},
			status=502,
		)

	last_price = float(hist['Close'].iloc[-1])
	ts = hist.index[-1].to_pydatetime().isoformat()

	return JsonResponse({
		'ticker': ticker_sym,
		'price': last_price,
		'timestamp': ts,
		'period': used_period,
		'interval': used_interval,
		'requested_period': period,
		'requested_interval': interval,
	})


@require_GET
def gold_history(request):
	"""Return gold price time-series from yfinance.

	Query params:
	- ticker: Yahoo symbol (default GC=F)
	- period: 1d,5d,1mo,3mo,6mo,1y,5y,max (default 1mo)
	- interval: 1m,5m,15m,1h,1d,1wk,1mo (default 1d)
	"""
	try:
		import yfinance as yf
	except Exception as e:
		return JsonResponse({'error': _YF_NOT_INSTALLED, 'detail': str(e)}, status=500)

	ticker = request.GET.get('ticker', 'GC=F')
	period = request.GET.get('period', '1mo')
	interval = request.GET.get('interval', '1d')

	try:
		data = yf.Ticker(ticker).history(period=period, interval=interval)
	except Exception as e:
		return JsonResponse({'error': 'failed to fetch history', 'detail': str(e)}, status=502)

	if data is None or data.empty:
		return JsonResponse({'error': 'no data', 'ticker': ticker, 'period': period, 'interval': interval}, status=502)

	points = [
		{'t': idx.to_pydatetime().isoformat(), 'close': float(row['Close'])}
		for idx, row in data.iterrows() if row['Close'] is not None
	]

	return JsonResponse({'ticker': ticker, 'period': period, 'interval': interval, 'points': points})


def _run_gold_prediction(request, mode: str):
	try:
		import yfinance as yf
	except Exception as e:  # pragma: no cover - dependency guard
		return JsonResponse({'error': _YF_NOT_INSTALLED, 'detail': str(e)}, status=500)

	spec = MODEL_SPECS.get(mode) or MODEL_SPECS['swing']
	ticker = request.GET.get('ticker', 'GC=F')
	period = request.GET.get('period', spec['default_period'])
	interval = request.GET.get('interval', spec['default_interval'])
	forecast_steps = int(request.GET.get('forecast_steps', spec['forecast_steps']))

	try:
		data = yf.Ticker(ticker).history(period=period, interval=interval)
	except Exception as e:
		return JsonResponse({'error': 'failed to fetch history', 'detail': str(e)}, status=502)

	if data is None or data.empty:
		return JsonResponse({'error': 'no data for ticker', 'ticker': ticker}, status=502)

	raw = data.rename(columns=str.lower)[['open', 'high', 'low', 'close', 'volume']].copy()
	raw.index.name = 'timestamp'
	raw.reset_index(inplace=True)
	raw['timestamp'] = pd.to_datetime(raw['timestamp'], utc=True)

	try:
		features, feature_cols = build_feature_frame(
			raw,
			forecast_steps,
			feature_profile=spec['feature_profile'],
		)
	except FileNotFoundError as missing:
		return JsonResponse({'error': 'model-missing', 'detail': str(missing)}, status=503)
	except ValueError as err:
		return JsonResponse({'error': 'insufficient history', 'detail': str(err)}, status=422)

	current_price = float(raw['close'].iloc[-1])
	try:
		delta = predict_delta(features, mode=mode, current_price=current_price)
	except ValueError as err:
		return JsonResponse({'error': 'inference', 'detail': str(err)}, status=500)

	predicted_price = current_price + delta
	meta = summarize_meta(mode)

	return JsonResponse({
		'ticker': ticker,
		'period': period,
		'interval': interval,
		'forecast_steps': forecast_steps,
		'current': current_price,
		'predicted': float(predicted_price),
		'delta': float(delta),
		'model_metrics': meta.get('metrics'),
		'trained_at': meta.get('trained_at'),
		'feature_count': len(feature_cols),
		'samples': meta.get('samples'),
		'model_mode': mode,
		'feature_profile': spec['feature_profile'],
	})


@require_GET
def gold_predict(request):
	"""Run the swing-horizon XGBoost model."""
	return _run_gold_prediction(request, mode='swing')


@require_GET
def gold_predict_intraday(request):
	"""Run the intraday-optimized XGBoost model."""
	return _run_gold_prediction(request, mode='intraday')


@require_GET
def gold_predict_weekly(request):
	"""Run the weekly-horizon XGBoost model."""
	return _run_gold_prediction(request, mode='weekly')


@require_GET
def gold_prediction_history(request):
	"""Return retrospective predictions from the trained XGBoost models."""
	try:
		import yfinance as yf
	except Exception as e:
		return JsonResponse({'error': _YF_NOT_INSTALLED, 'detail': str(e)}, status=500)

	mode = request.GET.get('mode', 'swing')
	spec = MODEL_SPECS.get(mode) or MODEL_SPECS['swing']
	ticker = request.GET.get('ticker', 'GC=F')
	period = request.GET.get('period', spec['default_period'])
	interval = request.GET.get('interval', spec['default_interval'])
	forecast_steps = int(request.GET.get('forecast_steps', spec['forecast_steps']))
	limit = int(request.GET.get('limit', '200'))
	strategy = request.GET.get('strategy', 'model')

	try:
		data = yf.Ticker(ticker).history(period=period, interval=interval)
	except Exception as e:
		return JsonResponse({'error': 'failed to fetch history', 'detail': str(e)}, status=502)

	if data is None or data.empty:
		return JsonResponse({'error': 'no data for ticker', 'ticker': ticker}, status=502)

	raw = data.rename(columns=str.lower)[['open', 'high', 'low', 'close', 'volume']].copy()
	raw.index.name = 'timestamp'
	raw.reset_index(inplace=True)
	raw['timestamp'] = pd.to_datetime(raw['timestamp'], utc=True)

	if strategy == 'heuristic':
		rows, accuracy = build_heuristic_history(raw[['timestamp', 'close']], forecast_steps, limit)
		return JsonResponse({
			'mode': mode,
			'strategy': strategy,
			'ticker': ticker,
			'period': period,
			'interval': interval,
			'forecast_steps': forecast_steps,
			'count': len(rows),
			'accuracy': accuracy,
			'rows': rows,
		})

	try:
		features, _, enriched = build_feature_frame(
			raw,
			forecast_steps,
			feature_profile=spec['feature_profile'],
			return_enriched=True,
		)
	except FileNotFoundError as missing:
		return JsonResponse({'error': 'model-missing', 'detail': str(missing)}, status=503)
	except ValueError as err:
		return JsonResponse({'error': 'insufficient history', 'detail': str(err)}, status=422)

	try:
		model, meta = load_model(mode)
	except FileNotFoundError as missing:
		return JsonResponse({'error': 'model-missing', 'detail': str(missing)}, status=503)

	preds = model.predict(features.values)
	closes = enriched['close'].to_numpy(dtype='float64')
	actual_delta = enriched['target'].to_numpy(dtype='float64')
	target_mode = (meta or {}).get('target_mode', 'delta')
	
	if target_mode == 'return':
		# Model predicted log return: log(future/current)
		# We need to convert this to price delta: current * (exp(pred) - 1)
		import numpy as np
		# preds is log return, convert to delta
		preds = closes * (np.exp(preds) - 1)
		# actual_delta in enriched frame is ALREADY the price delta (future - current)
		# because build_feature_frame calculates it that way:
		# enriched["target"] = enriched["close"].shift(-forecast_steps) - enriched["close"]
		# So we don't need to convert actual_delta.
	
	predicted_price = closes + preds
	actual_price = closes + actual_delta
	timestamps = pd.to_datetime(enriched['timestamp'], utc=True)

	start = max(0, len(preds) - limit)
	rows = []
	hit_count = 0
	for idx in range(start, len(preds)):
		hit = bool((preds[idx] >= 0 and actual_delta[idx] >= 0) or (preds[idx] < 0 and actual_delta[idx] < 0))
		if hit:
			hit_count += 1
		rows.append({
			'timestamp': timestamps.iloc[idx].isoformat(),
			'current': float(closes[idx]),
			'predicted': float(predicted_price[idx]),
			'actual': float(actual_price[idx]),
			'pred_delta': float(preds[idx]),
			'actual_delta': float(actual_delta[idx]),
			'hit': hit,
		})

	accuracy = (hit_count / len(rows) * 100) if rows else None

	# Compute price-level MAPE (comparable to Streamlit dashboard)
	price_mape = None
	if rows:
		ape_values = []
		for r in rows:
			actual_val = r['actual']
			pred_val = r['predicted']
			if actual_val and actual_val != 0:
				ape_values.append(abs((actual_val - pred_val) / actual_val) * 100)
		if ape_values:
			price_mape = sum(ape_values) / len(ape_values)

	return JsonResponse({
		'mode': mode,
		'strategy': 'model',
		'ticker': ticker,
		'period': period,
		'interval': interval,
		'forecast_steps': forecast_steps,
		'count': len(rows),
		'accuracy': accuracy,
		'price_mape': price_mape,
		'rows': rows,
	})


@csrf_exempt
@require_POST
def save_gold(request):
	"""Fetch gold price and save to `GoldPrice` model (requires migrations).

	Returns the saved object on success. If the model/table isn't migrated, returns error.
	"""
	try:
		import yfinance as yf
	except Exception as e:
		return JsonResponse({'error': _YF_NOT_INSTALLED, 'detail': str(e)}, status=500)

	ticker = yf.Ticker('GC=F')
	hist = ticker.history(period='1d')
	if hist.empty:
		return JsonResponse({'error': 'no data returned from yfinance for GC=F'}, status=502)

	last_price = float(hist['Close'].iloc[-1])
	ts = hist.index[-1].to_pydatetime()

	# Try to save to DB; if migrations haven't been applied this will raise.
	try:
		gp = GoldPrice.objects.create(ticker='GC=F', price=last_price, fetched_at=ts)
	except Exception as e:
		return JsonResponse({'error': 'failed to save to DB', 'detail': str(e)}, status=500)

	return JsonResponse({'id': gp.id, 'ticker': gp.ticker, 'price': float(gp.price), 'fetched_at': gp.fetched_at.isoformat()})
