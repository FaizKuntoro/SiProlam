"""Utility script to train an XGBoost-based gold price forecaster.

Usage:
    python train_gold_model.py --ticker GC=F --period 3mo --interval 30m --forecast-steps 4

The script fetches historical data via yfinance, engineers technical features,
trains an XGBoost regressor to predict the multi-step ahead price delta, and
saves both the model and training metadata under myproject/models/.
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime
from pathlib import Path
from typing import Iterable, Tuple

import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from xgboost import XGBRegressor

from ml_features import add_features

try:
    import yfinance as yf
except ImportError as exc:  # pragma: no cover - script warning path
    raise SystemExit(
        "yfinance is required. Install it with: python -m pip install yfinance"
    ) from exc

ROOT = Path(__file__).resolve().parent
MODEL_DIR = ROOT / "models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)

DEFAULT_MODEL_PARAMS = {
    "n_estimators": 2000,
    "learning_rate": 0.01,
    "max_depth": 5,
    "subsample": 0.7,
    "colsample_bytree": 0.7,
    "reg_lambda": 2.0,
    "reg_alpha": 0.1,
    "objective": "reg:squarederror",
    "n_jobs": -1,
}


def fetch_history(ticker: str, period: str, interval: str) -> pd.DataFrame:
    """Download historical OHLCV data for the given ticker using yfinance."""
    data = yf.Ticker(ticker).history(period=period, interval=interval)
    if data is None or data.empty:
        raise RuntimeError(
            f"No history returned for ticker={ticker} period={period} interval={interval}"
        )
    # Keep high/low/open for advanced feature engineering
    frame = data.rename(columns=str.lower)[["open", "high", "low", "close", "volume"]].copy()
    frame.index.name = "timestamp"
    frame.reset_index(inplace=True)
    frame["timestamp"] = pd.to_datetime(frame["timestamp"], utc=True)
    return frame



def build_dataset(
    df: pd.DataFrame,
    forecast_steps: int,
    target_mode: str = "return",
    feature_profile: str = "swing",
) -> Tuple[np.ndarray, np.ndarray, Iterable[str]]:
    """Prepare feature matrix and target vector for model training."""
    df = add_features(df, feature_profile)
    mode = target_mode.lower()
    future_price = df["close"].shift(-forecast_steps)
    
    if mode == "return":
        # Use log returns for target as well, symmetric and additive
        df["target"] = np.log(future_price / df["close"])
    elif mode == "delta":
        df["target"] = future_price - df["close"]
    else:
        raise ValueError("target_mode must be either 'delta' or 'return'")
    
    df.dropna(inplace=True)
    feature_cols = [col for col in df.columns if col not in {"timestamp", "target", "open", "high", "low", "close", "volume"}]
    X = df[feature_cols].values.astype("float32")
    y = df["target"].values.astype("float32")
    return X, y, feature_cols


def train_model(
    X: np.ndarray,
    y: np.ndarray,
    seed: int = 42,
    params: dict | None = None,
) -> Tuple[XGBRegressor, dict]:
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, shuffle=False
    )
    model_params = DEFAULT_MODEL_PARAMS.copy()
    if params:
        model_params.update(params)
    # Pass early_stopping_rounds to constructor for newer XGBoost versions
    model = XGBRegressor(random_state=seed, early_stopping_rounds=50, **model_params)
    model.fit(
        X_train, y_train,
        eval_set=[(X_train, y_train), (X_test, y_test)],
        verbose=False
    )
    preds = model.predict(X_test)
    mae = float(mean_absolute_error(y_test, preds))
    r2 = float(r2_score(y_test, preds))
    mask = np.abs(y_test) > 1e-6
    directional = float(
        (np.sign(preds[mask]) == np.sign(y_test[mask])).mean()
    ) if mask.any() else float("nan")
    metrics = {"mae": mae, "r2": r2, "directional_accuracy": directional}
    return model, metrics


def save_artifacts(
    model: XGBRegressor,
    metrics: dict,
    feature_cols: Iterable[str],
    args: argparse.Namespace,
    samples: int,
    extra_meta: dict | None = None,
) -> None:
    timestamp = datetime.utcnow().replace(microsecond=0).isoformat() + "Z"
    model_path = MODEL_DIR / f"{args.artifact_prefix}.json"
    meta_path = MODEL_DIR / f"{args.artifact_prefix}_meta.json"
    model.save_model(model_path)
    meta = {
        "ticker": args.ticker,
        "period": args.period,
        "interval": args.interval,
        "forecast_steps": args.forecast_steps,
        "trained_at": timestamp,
        "samples": samples,
        "metrics": metrics,
        "features": list(feature_cols),
        "target_mode": args.target_mode,
        "feature_profile": args.feature_profile,
    }
    if extra_meta:
        meta.update(extra_meta)
    meta_path.write_text(json.dumps(meta, indent=2))
    print(f"Model saved to {model_path}")
    print(f"Metadata saved to {meta_path}")
    print(f"Metrics -> MAE: {metrics['mae']:.4f} | R^2: {metrics['r2']:.4f}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train an XGBoost gold predictor.")
    parser.add_argument("--ticker", default="GC=F", help="Yahoo Finance ticker symbol")
    parser.add_argument("--period", default="6mo", help="History period passed to yfinance")
    parser.add_argument(
        "--interval",
        default="1h",
        help="Sampling interval (e.g. 15m, 30m, 1h). Ensure yfinance supports it.",
    )
    parser.add_argument(
        "--forecast-steps",
        type=int,
        default=4,
        help="How many rows ahead to predict. With 1h interval, 4 steps = 4 hours ahead.",
    )
    parser.add_argument(
        "--feature-profile",
        choices=["swing", "intraday", "weekly"],
        default="swing",
        help="Feature engineering profile (swing = longer horizon, intraday = short-term, weekly = 1-week horizon).",
    )
    parser.add_argument(
        "--artifact-prefix",
        default="gold_xgb",
        help="Base filename for saved model artifacts (e.g., gold_xgb_intraday).",
    )
    parser.add_argument(
        "--target-mode",
        choices=["delta", "return"],
        default="return",
        help="Train on absolute delta or percentage return targets.",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Random seed for reproducibility.",
    )
    parser.add_argument("--n-estimators", type=int, default=DEFAULT_MODEL_PARAMS["n_estimators"], help="Number of boosting rounds")
    parser.add_argument("--learning-rate", type=float, default=DEFAULT_MODEL_PARAMS["learning_rate"], help="Gradient boosting learning rate")
    parser.add_argument("--max-depth", type=int, default=DEFAULT_MODEL_PARAMS["max_depth"], help="Tree depth")
    parser.add_argument("--subsample", type=float, default=DEFAULT_MODEL_PARAMS["subsample"], help="Row subsample ratio")
    parser.add_argument("--colsample-bytree", type=float, default=DEFAULT_MODEL_PARAMS["colsample_bytree"], help="Column subsample ratio")
    parser.add_argument("--reg-lambda", type=float, default=DEFAULT_MODEL_PARAMS["reg_lambda"], help="L2 regularization term")
    parser.add_argument("--reg-alpha", type=float, default=DEFAULT_MODEL_PARAMS["reg_alpha"], help="L1 regularization term")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    print(
        f"Fetching {args.ticker} history: period={args.period}, interval={args.interval}"
    )
    history = fetch_history(args.ticker, args.period, args.interval)
    print(f"Received {len(history)} rows of data")
    X, y, feature_cols = build_dataset(
        history,
        args.forecast_steps,
        target_mode=args.target_mode,
        feature_profile=args.feature_profile,
    )
    if len(X) < 200:
        raise SystemExit(
            f"Not enough samples after feature engineering (got {len(X)}). Expand period or reduce forecast horizon."
        )
    print(f"Training set contains {len(X)} samples and {len(feature_cols)} features")
    model_params = {
        "n_estimators": args.n_estimators,
        "learning_rate": args.learning_rate,
        "max_depth": args.max_depth,
        "subsample": args.subsample,
        "colsample_bytree": args.colsample_bytree,
        "reg_lambda": args.reg_lambda,
        "reg_alpha": args.reg_alpha,
    }
    model, metrics = train_model(X, y, seed=args.seed, params=model_params)
    save_artifacts(
        model,
        metrics,
        feature_cols,
        args,
        samples=len(X),
        extra_meta={"model_params": model_params, "seed": args.seed},
    )


if __name__ == "__main__":
    main()
