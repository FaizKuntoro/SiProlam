"""Utility helpers for loading the trained XGBoost gold models and running inference."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Iterable, Tuple

import pandas as pd
from xgboost import XGBRegressor

from ml_features import add_features

ROOT = Path(__file__).resolve().parent.parent
MODEL_DIR = ROOT / "models"

MODEL_SPECS = {
    "swing": {
        "artifact_prefix": "gold_xgb",
        "feature_profile": "swing",
        "default_period": "6mo",
        "default_interval": "1h",
        "forecast_steps": 4,
    },
    "intraday": {
        "artifact_prefix": "gold_xgb_intraday",
        "feature_profile": "intraday",
        "default_period": "60d",
        "default_interval": "30m",
        "forecast_steps": 2,
    },
    "weekly": {
        "artifact_prefix": "gold_xgb_weekly",
        "feature_profile": "weekly",
        "default_period": "max",
        "default_interval": "1wk",
        "forecast_steps": 1,
    },
    "daily": {
        "artifact_prefix": "gold_xgb_daily",
        "feature_profile": "daily",
        "default_period": "max",
        "default_interval": "1d",
        "forecast_steps": 1,
    },
}


def _artifact_paths(prefix: str) -> Tuple[Path, Path]:
    model_path = MODEL_DIR / f"{prefix}.json"
    meta_path = MODEL_DIR / f"{prefix}_meta.json"
    return model_path, meta_path


def build_feature_frame(
    df: pd.DataFrame,
    forecast_steps: int,
    feature_profile: str = "swing",
    return_enriched: bool = False,
) -> Tuple[pd.DataFrame, Iterable[str]]:
    enriched = add_features(df, feature_profile)
    excluded = {"timestamp", "target", "open", "high", "low", "close", "volume"}
    feature_cols = [col for col in enriched.columns if col not in excluded]

    if return_enriched:
        enriched["target"] = enriched["close"].shift(-forecast_steps) - enriched["close"]
        enriched.dropna(subset=feature_cols + ["target"], inplace=True)
    else:
        enriched.dropna(subset=feature_cols, inplace=True)
    feature_cols = [col for col in enriched.columns if col not in excluded]
    features = enriched[feature_cols].astype("float32")
    if features.empty:
        raise ValueError("Not enough samples after feature engineering.")
    if return_enriched:
        view = enriched[["timestamp", "close", "target"]].copy()
        return features, feature_cols, view
    return features, feature_cols


_model_cache: dict[str, tuple] = {}  # mode -> (model, meta, mtime)


def load_model(mode: str = "swing") -> Tuple[XGBRegressor, dict]:
    """Load model from disk, re-reading automatically when the file changes."""
    spec = MODEL_SPECS.get(mode)
    if not spec:
        raise ValueError(f"Unknown model mode '{mode}'.")
    model_path, meta_path = _artifact_paths(spec["artifact_prefix"])
    if not model_path.exists():
        raise FileNotFoundError(
            f"{model_path.name} missing. Run train_gold_model.py for the {mode} profile first."
        )
    current_mtime = model_path.stat().st_mtime
    cached = _model_cache.get(mode)
    if cached and cached[2] == current_mtime:
        return cached[0], cached[1]
    model = XGBRegressor()
    model.load_model(model_path)
    meta = {}
    if meta_path.exists():
        meta = json.loads(meta_path.read_text())
    _model_cache[mode] = (model, meta, current_mtime)
    return model, meta


def predict_delta(
    features: pd.DataFrame,
    mode: str = "swing",
    current_price: float | None = None,
) -> float:
    model, meta = load_model(mode)
    last_row = features.tail(1)
    if last_row.empty:
        raise ValueError("Feature frame is empty; need more history for inference.")
    prediction = float(model.predict(last_row.values)[0])
    target_mode = (meta or {}).get("target_mode", "delta")
    if target_mode == "return":
        if current_price is None:
            raise ValueError("current_price is required for return-mode models")
        # Target was log return: log(future/current)
        # future = current * exp(prediction)
        # delta = future - current = current * (exp(prediction) - 1)
        import numpy as np
        return current_price * (np.exp(prediction) - 1)
    return prediction


def summarize_meta(mode: str = "swing") -> dict:
    _, meta = load_model(mode)
    return meta or {}
