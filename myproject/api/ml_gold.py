"""Utility helpers for loading the trained XGBoost gold models and running inference."""

from __future__ import annotations

import json
from functools import lru_cache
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
        "default_period": "10y",
        "default_interval": "1wk",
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
    enriched["target"] = enriched["close"].shift(-forecast_steps) - enriched["close"]
    enriched.dropna(inplace=True)
    excluded = {"timestamp", "target", "open", "high", "low", "close", "volume"}
    feature_cols = [col for col in enriched.columns if col not in excluded]
    features = enriched[feature_cols].astype("float32")
    if features.empty:
        raise ValueError("Not enough samples after feature engineering.")
    if return_enriched:
        view = enriched[["timestamp", "close", "target"]].copy()
        return features, feature_cols, view
    return features, feature_cols


@lru_cache(maxsize=None)
def load_model(mode: str = "swing") -> Tuple[XGBRegressor, dict]:
    spec = MODEL_SPECS.get(mode)
    if not spec:
        raise ValueError(f"Unknown model mode '{mode}'.")
    model_path, meta_path = _artifact_paths(spec["artifact_prefix"])
    if not model_path.exists():
        raise FileNotFoundError(
            f"{model_path.name} missing. Run train_gold_model.py for the {mode} profile first."
        )
    model = XGBRegressor()
    model.load_model(model_path)
    meta = {}
    if meta_path.exists():
        meta = json.loads(meta_path.read_text())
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
