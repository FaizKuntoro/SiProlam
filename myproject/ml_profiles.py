"""Shared feature profile configurations for gold-price models."""

from __future__ import annotations

PROFILE_CONFIGS = {
    "swing": {
        "return_windows": [1, 3, 6],
        "roll_windows": [6, 12, 24, 48, 96],
        "volume_z_window": 20,
        "volume_trend_short": 12,
        "volume_trend_long": 48,
        "lag_count": 3,
        "momentum_windows": [12, 24, 48],
        "price_z_windows": [24, 72],
        "volatility_windows": [24, 72],
        "ema_fast": 12,
        "ema_slow": 26,
        "reg_window": 48,
        "seasonality": True,
    },
    "intraday": {
        "return_windows": [1, 3, 6],
        "roll_windows": [3, 6, 12, 24, 48],
        "volume_z_window": 30,
        "volume_trend_short": 6,
        "volume_trend_long": 24,
        "lag_count": 4,
        "momentum_windows": [6, 12, 24],
        "price_z_windows": [12, 36],
        "volatility_windows": [12, 36],
        "ema_fast": 6,
        "ema_slow": 18,
        "reg_window": 24,
        "seasonality": True,
    },
    "weekly": {
        "return_windows": [1, 2, 4],
        "roll_windows": [2, 4, 8, 16, 32],
        "volume_z_window": 12,
        "volume_trend_short": 4,
        "volume_trend_long": 12,
        "lag_count": 3,
        "momentum_windows": [4, 8, 16],
        "price_z_windows": [8, 20],
        "volatility_windows": [4, 12],
        "ema_fast": 4,
        "ema_slow": 10,
        "reg_window": 16,
        "seasonality": False,
    },
}


def get_profile(name: str) -> dict:
    """Return the profile config or fall back to swing."""
    return PROFILE_CONFIGS.get(name, PROFILE_CONFIGS["swing"])