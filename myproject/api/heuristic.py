"""Legacy heuristic prediction helpers used for retrospective packaging."""

from __future__ import annotations

from dataclasses import dataclass
from typing import List, Sequence, Tuple

import numpy as np
import pandas as pd


@dataclass
class HeuristicResult:
    predicted: float
    expected_change: float


def _compute_ema(values: Sequence[float], period: int) -> float:
    if len(values) == 0:
        return 0.0
    k = 2 / (period + 1)
    ema = values[0]
    for value in values[1:]:
        ema = value * k + ema * (1 - k)
    return float(ema)


def _regression_slope(values: Sequence[float]) -> float:
    n = len(values)
    if n < 2:
        return 0.0
    x = np.arange(n, dtype=float)
    y = np.asarray(values, dtype=float)
    x -= x.mean()
    y -= y.mean()
    denom = np.sum(x**2)
    if denom == 0:
        return 0.0
    return float(np.sum(x * y) / denom)


def _heuristic_predict(history: Sequence[float]) -> HeuristicResult | None:
    if len(history) < 40:
        return None
    closes = np.asarray(history, dtype=float)
    current = closes[-1]
    if current == 0:
        return None
    short_window = closes[-20:]
    long_window = closes[-80:] if len(closes) >= 80 else closes[-20:]
    short_mean = float(short_window.mean())
    long_mean = float(long_window.mean()) if len(long_window) else short_mean
    raw_momentum = short_mean - long_mean
    ema_fast = _compute_ema(closes[-60:] if len(closes) >= 60 else closes, 8) or short_mean
    ema_slow = _compute_ema(closes, 34) or long_mean
    ema_spread = ema_fast - ema_slow
    regression = _regression_slope(closes[-60:] if len(closes) >= 60 else closes)
    slope_projection = regression * 10
    blended = raw_momentum * 0.4 + ema_spread * 0.6
    std = float(np.std(closes, ddof=0))
    volatility_pct = std / current if current else 0.0
    volatility_drag = 1 - min(0.65, volatility_pct * 8)
    directional_delta = blended * 0.7 + slope_projection
    predicted = current + directional_delta * volatility_drag
    expected_change = predicted - current
    return HeuristicResult(predicted=float(predicted), expected_change=float(expected_change))


def build_heuristic_history(
    frame: pd.DataFrame,
    forecast_steps: int,
    limit: int,
) -> Tuple[List[dict], float | None]:
    closes = frame["close"].to_numpy(dtype=float)
    timestamps = pd.to_datetime(frame["timestamp"], utc=True)
    rows: List[dict] = []
    lookback = 120
    horizon = max(1, forecast_steps)
    for idx in range(lookback, len(closes) - horizon):
        history = closes[:idx]
        result = _heuristic_predict(history)
        if result is None:
            continue
        current_price = history[-1]
        future_price = closes[idx + horizon - 1]
        pred_delta = result.predicted - current_price
        actual_delta = future_price - current_price
        hit = bool((pred_delta >= 0 and actual_delta >= 0) or (pred_delta <= 0 and actual_delta <= 0))
        rows.append(
            {
                "timestamp": timestamps.iloc[idx + horizon - 1].isoformat(),
                "current": float(current_price),
                "predicted": float(result.predicted),
                "actual": float(future_price),
                "pred_delta": float(pred_delta),
                "actual_delta": float(actual_delta),
                "hit": hit,
            }
        )
    if limit and len(rows) > limit:
        rows = rows[-limit:]
    accuracy = (
        sum(1 for row in rows if row["hit"]) / len(rows) * 100 if rows else None
    )
    return rows, accuracy
