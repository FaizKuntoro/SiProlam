"""Shared feature engineering helpers for gold price models."""

from __future__ import annotations

from math import pi
from typing import Tuple

import numpy as np
import pandas as pd

from ml_profiles import get_profile


def _rolling_stats(series: pd.Series, window: int) -> Tuple[pd.Series, pd.Series]:
    rolled = series.rolling(window=window)
    return rolled.mean(), rolled.std(ddof=0)


def _rsi(series: pd.Series, period: int = 14) -> pd.Series:
    """Calculate RSI using Wilder's smoothing."""
    delta = series.diff()
    gain = delta.where(delta > 0, 0.0)
    loss = -delta.where(delta < 0, 0.0)
    
    avg_gain = gain.ewm(alpha=1/period, min_periods=period, adjust=False).mean()
    avg_loss = loss.ewm(alpha=1/period, min_periods=period, adjust=False).mean()
    
    rs = avg_gain / (avg_loss + 1e-9)
    return 100 - (100 / (1 + rs))


def _atr(high: pd.Series, low: pd.Series, close: pd.Series, period: int = 14) -> pd.Series:
    """Calculate Average True Range."""
    tr1 = high - low
    tr2 = (high - close.shift()).abs()
    tr3 = (low - close.shift()).abs()
    tr = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)
    return tr.ewm(alpha=1/period, min_periods=period, adjust=False).mean()


def add_features(frame: pd.DataFrame, profile_name: str = "swing") -> pd.DataFrame:
    """Create technical factors according to the configured profile."""
    cfg = get_profile(profile_name)
    df = frame.copy()
    
    # Ensure we have required columns, fill with close if missing (fallback)
    if "high" not in df.columns: df["high"] = df["close"]
    if "low" not in df.columns: df["low"] = df["close"]
    if "open" not in df.columns: df["open"] = df["close"]

    # 1. Log Returns (Stationary)
    # Instead of simple pct_change, log returns are often better for ML
    df["log_close"] = np.log(df["close"])
    for ret_window in cfg["return_windows"]:
        df[f"log_return_{ret_window}"] = df["log_close"].diff(ret_window)

    # 2. Rolling Stats (Normalized)
    for window in cfg["roll_windows"]:
        mean, std = _rolling_stats(df["close"], window)
        # Distance from mean in units of std (Z-score)
        df[f"z_score_{window}"] = (df["close"] - mean) / (std + 1e-9)
        # Volatility (normalized by price to be scale-invariant)
        df[f"volatility_{window}"] = std / df["close"]

    # 3. Volume Features
    if "volume" in df.columns:
        # Log volume to compress scale
        log_vol = np.log(df["volume"].replace(0, 1))
        vol_mean = log_vol.rolling(cfg["volume_z_window"]).mean()
        vol_std = log_vol.rolling(cfg["volume_z_window"]).std(ddof=0)
        df["volume_z"] = (log_vol - vol_mean) / (vol_std + 1e-9)
        
        # Volume Trend
        short = cfg["volume_trend_short"]
        long = cfg["volume_trend_long"]
        df["volume_trend"] = (
            df["volume"].rolling(short).mean() / (df["volume"].rolling(long).mean() + 1e-9)
        ) - 1

    # 4. Lagged Returns (instead of lagged prices)
    # Using lagged returns preserves stationarity
    for lag in range(1, cfg["lag_count"] + 1):
        df[f"lag_return_{lag}"] = df["log_close"].diff(1).shift(lag)

    # 5. Momentum (ROC)
    for window in cfg["momentum_windows"]:
        df[f"roc_{window}"] = df["close"].pct_change(window)

    # 6. RSI
    df["rsi"] = _rsi(df["close"], 14)

    # 7. MACD
    ema_fast = df["close"].ewm(span=cfg["ema_fast"], adjust=False).mean()
    ema_slow = df["close"].ewm(span=cfg["ema_slow"], adjust=False).mean()
    macd_line = ema_fast - ema_slow
    signal_line = macd_line.ewm(span=9, adjust=False).mean()
    # Normalize MACD by price to make it scale-invariant
    df["macd_hist"] = (macd_line - signal_line) / df["close"]
    df["macd_line"] = macd_line / df["close"]

    # 8. ATR (Normalized)
    atr = _atr(df["high"], df["low"], df["close"], 14)
    df["natr"] = atr / df["close"]  # Normalized ATR

    # 9. Bollinger Bands %B
    bb_period = 20
    bb_mean = df["close"].rolling(bb_period).mean()
    bb_std = df["close"].rolling(bb_period).std(ddof=0)
    df["bb_width"] = (2 * 2 * bb_std) / bb_mean
    df["bb_pct_b"] = (df["close"] - (bb_mean - 2 * bb_std)) / (4 * bb_std + 1e-9)

    # 10. Rolling Regression Slope (Trend)
    window = cfg["reg_window"]
    # Vectorized slope calculation is hard, sticking to loop but optimizing
    # Or use a simpler proxy: linear regression on normalized prices
    # Let's stick to the existing implementation but normalize y
    indices = np.arange(window)
    x_mean = indices.mean()
    x_var = ((indices - x_mean)**2).sum()
    
    slopes = [np.nan] * len(df)
    # We can normalize the segment by the first value to make slope relative
    closes = df["close"].values
    for start in range(window, len(df) + 1):
        segment = closes[start - window : start]
        # Normalize to percentage change from start of window
        y = (segment / segment[0]) - 1
        y_mean = y.mean()
        
        cov = ((indices - x_mean) * (y - y_mean)).sum()
        slopes[start - 1] = cov / (x_var + 1e-9)
    df["reg_slope"] = slopes

    # 11. Seasonality
    if cfg.get("seasonality", False) and "timestamp" in df.columns:
        ts = pd.to_datetime(df["timestamp"], utc=True)
        hour_angle = 2 * pi * ts.dt.hour / 24
        dow_angle = 2 * pi * ts.dt.dayofweek / 7
        df["sin_hour"] = np.sin(hour_angle)
        df["cos_hour"] = np.cos(hour_angle)
        df["sin_dow"] = np.sin(dow_angle)
        df["cos_dow"] = np.cos(dow_angle)


    # Cleanup
    df.drop(columns=["log_close"], inplace=True, errors="ignore")
    
    df.replace([np.inf, -np.inf], np.nan, inplace=True)
    return df
