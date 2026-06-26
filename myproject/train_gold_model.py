"""Utility script to train an XGBoost-based gold price forecaster.

Usage:
    # Train a single profile using a preset:
    python train_gold_model.py --preset swing
    python train_gold_model.py --preset weekly
    python train_gold_model.py --preset intraday

    # Train all profiles at once:
    python train_gold_model.py --train-all

    # Manual configuration:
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
    "n_estimators": 500,
    "learning_rate": 0.05,
    "max_depth": 3,
    "subsample": 0.8,
    "colsample_bytree": 0.8,
    "reg_lambda": 1.0,
    "reg_alpha": 0.0,
    "min_child_weight": 1,
    "objective": "reg:squarederror",
    "n_jobs": -1,
}

# ---------------------------------------------------------------------------
# Per-profile training presets.  Using ``--preset <name>`` or ``--train-all``
# picks up period, interval, forecast_steps, feature_profile, artifact_prefix
# and tuned XGBoost hyper-parameters automatically.
#
# Key design decisions:
#   - Hourly/intraday data is very noisy → lower max_depth, higher
#     regularisation (reg_lambda, reg_alpha, min_child_weight).
#   - Weekly data has a much better signal-to-noise ratio → deeper trees
#     and lighter regularisation are acceptable.
#   - Each preset uses the data interval that matches its prediction
#     horizon (e.g. the weekly model trains on 1wk bars, NOT 1h bars).
# ---------------------------------------------------------------------------
TRAINING_PRESETS = {
    "swing": {
        "period": "ytd",
        "interval": "1h",
        "forecast_steps": 4,
        "feature_profile": "swing",
        "artifact_prefix": "gold_xgb",
        "model_params": {
            "n_estimators": 150,
            "learning_rate": 0.05,
            "max_depth": 3,
            "subsample": 0.8,
            "colsample_bytree": 0.8,
            "reg_lambda": 5.0,
            "reg_alpha": 2.0,
            "min_child_weight": 3,
        },
    },
    "intraday": {
        "period": "60d",
        "interval": "30m",
        "forecast_steps": 2,
        "feature_profile": "intraday",
        "artifact_prefix": "gold_xgb_intraday",
        "model_params": {
            "n_estimators": 150,
            "learning_rate": 0.05,
            "max_depth": 3,
            "subsample": 0.8,
            "colsample_bytree": 0.8,
            "reg_lambda": 5.0,
            "reg_alpha": 2.0,
            "min_child_weight": 3,
        },
    },
    "weekly": {
        "period": "max",
        "interval": "1wk",
        "forecast_steps": 1,
        "feature_profile": "weekly",
        "artifact_prefix": "gold_xgb_weekly",
        "model_params": {
            "n_estimators": 250,
            "learning_rate": 0.08,
            "max_depth": 6,
            "subsample": 1.0,
            "colsample_bytree": 1.0,
            "reg_lambda": 0.5,
            "reg_alpha": 0.0,
            "min_child_weight": 2,
        },
    },
    "daily": {
        "period": "max",
        "interval": "1d",
        "forecast_steps": 1,
        "feature_profile": "daily",
        "artifact_prefix": "gold_xgb_daily",
        "model_params": {
            "n_estimators": 250,
            "learning_rate": 0.08,
            "max_depth": 6,
            "subsample": 1.0,
            "colsample_bytree": 1.0,
            "reg_lambda": 0.5,
            "reg_alpha": 0.0,
            "min_child_weight": 2,
        },
    },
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
        X, y, test_size=0.10, shuffle=False
    )
    model_params = DEFAULT_MODEL_PARAMS.copy()
    if params:
        model_params.update(params)
    model = XGBRegressor(
        random_state=seed,
        **model_params,
    )
    model.fit(
        X_train, y_train,
        eval_set=[(X_test, y_test)],
        verbose=False,
    )
    preds = model.predict(X_test)
    mae = float(mean_absolute_error(y_test, preds))
    r2 = float(r2_score(y_test, preds))
    mask = np.abs(y_test) > 1e-6
    directional = float(
        (np.sign(preds[mask]) == np.sign(y_test[mask])).mean()
    ) if mask.any() else float("nan")

    metrics = {
        "mae": mae,
        "r2": r2,
        "directional_accuracy": directional,
        "n_estimators_used": model_params["n_estimators"],
        "n_train": len(y_train),
        "n_test": len(y_test),
    }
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
    dir_acc = metrics["directional_accuracy"]
    dir_str = f"{dir_acc:.1%}" if not np.isnan(dir_acc) else "N/A"
    print(
        f"Metrics -> MAE: {metrics['mae']:.6f} | "
        f"R²: {metrics['r2']:.4f} | "
        f"Dir.Acc: {dir_str}"
    )
    if metrics.get("best_iteration") is not None:
        print(f"Early stopping: best iteration = {metrics['best_iteration']}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train an XGBoost gold predictor.")
    parser.add_argument("--ticker", default="GC=F", help="Yahoo Finance ticker symbol")
    parser.add_argument("--period", default="6mo", help="History period passed to yfinance")
    parser.add_argument(
        "--interval",
        default="1h",
        help="Sampling interval (e.g. 15m, 30m, 1h, 1wk). Ensure yfinance supports it.",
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
        default="delta",
        help="Train on absolute delta or percentage return targets.",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Random seed for reproducibility.",
    )
    parser.add_argument(
        "--early-stopping-rounds",
        type=int,
        default=50,
        help="Stop training if validation loss doesn't improve for N rounds (default 50).",
    )
    parser.add_argument(
        "--preset",
        choices=list(TRAINING_PRESETS.keys()),
        default=None,
        help="Use a predefined training preset. Overrides period, interval, "
             "forecast-steps, feature-profile, artifact-prefix, and model hyper-params.",
    )
    parser.add_argument(
        "--train-all",
        action="store_true",
        help="Train all presets (swing, intraday, weekly) sequentially.",
    )
    parser.add_argument("--n-estimators", type=int, default=None, help="Number of boosting rounds")
    parser.add_argument("--learning-rate", type=float, default=None, help="Gradient boosting learning rate")
    parser.add_argument("--max-depth", type=int, default=None, help="Tree depth")
    parser.add_argument("--subsample", type=float, default=None, help="Row subsample ratio")
    parser.add_argument("--colsample-bytree", type=float, default=None, help="Column subsample ratio")
    parser.add_argument("--reg-lambda", type=float, default=None, help="L2 regularization term")
    parser.add_argument("--reg-alpha", type=float, default=None, help="L1 regularization term")
    parser.add_argument("--min-child-weight", type=int, default=None, help="Minimum child weight (higher = more conservative)")
    return parser.parse_args()


def _apply_preset(args: argparse.Namespace, preset_name: str) -> None:
    """Apply a training preset, overriding data & profile fields."""
    preset = TRAINING_PRESETS[preset_name]
    args.period = preset["period"]
    args.interval = preset["interval"]
    args.forecast_steps = preset["forecast_steps"]
    args.feature_profile = preset["feature_profile"]
    args.artifact_prefix = preset["artifact_prefix"]


def _build_model_params(args: argparse.Namespace) -> dict:
    """Build the hyperparameter dict to pass to ``train_model(params=...)``."""
    # If using a preset, start from preset-specific model params
    preset_name = getattr(args, "_current_preset", None)
    if preset_name and preset_name in TRAINING_PRESETS:
        base = TRAINING_PRESETS[preset_name]["model_params"].copy()
    else:
        # Fall back to DEFAULT values (excluding objective/n_jobs which live
        # in DEFAULT_MODEL_PARAMS and are applied inside train_model)
        base = {
            "n_estimators": DEFAULT_MODEL_PARAMS["n_estimators"],
            "learning_rate": DEFAULT_MODEL_PARAMS["learning_rate"],
            "max_depth": DEFAULT_MODEL_PARAMS["max_depth"],
            "subsample": DEFAULT_MODEL_PARAMS["subsample"],
            "colsample_bytree": DEFAULT_MODEL_PARAMS["colsample_bytree"],
            "reg_lambda": DEFAULT_MODEL_PARAMS["reg_lambda"],
            "reg_alpha": DEFAULT_MODEL_PARAMS["reg_alpha"],
            "min_child_weight": DEFAULT_MODEL_PARAMS["min_child_weight"],
        }

    # Explicit CLI overrides take highest priority
    cli_overrides = {
        "n_estimators": args.n_estimators,
        "learning_rate": args.learning_rate,
        "max_depth": args.max_depth,
        "subsample": args.subsample,
        "colsample_bytree": args.colsample_bytree,
        "reg_lambda": args.reg_lambda,
        "reg_alpha": args.reg_alpha,
        "min_child_weight": args.min_child_weight,
    }
    for key, val in cli_overrides.items():
        if val is not None:
            base[key] = val

    return base


def _train_single(args: argparse.Namespace) -> None:
    """Fetch data, train, and save a single model."""
    print(f"\n{'=' * 60}")
    print(
        f"Profile: {args.feature_profile} | Interval: {args.interval} | "
        f"Forecast: {args.forecast_steps} step(s)"
    )
    print(f"{'=' * 60}")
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
    min_samples = 100 if args.interval == "1wk" else 200
    if len(X) < min_samples:
        raise SystemExit(
            f"Not enough samples after feature engineering (got {len(X)}). "
            f"Expand period or reduce forecast horizon."
        )

    model_params = _build_model_params(args)
    print(f"Training set contains {len(X)} samples and {len(feature_cols)} features")
    print(
        f"Model params: max_depth={model_params.get('max_depth')}, "
        f"n_estimators={model_params.get('n_estimators')}, "
        f"reg_lambda={model_params.get('reg_lambda')}, "
        f"reg_alpha={model_params.get('reg_alpha')}, "
        f"min_child_weight={model_params.get('min_child_weight')}"
    )

    model, metrics = train_model(
        X,
        y,
        seed=args.seed,
        params=model_params,
    )
    save_artifacts(
        model,
        metrics,
        feature_cols,
        args,
        samples=len(X),
        extra_meta={
            "model_params": model_params,
            "seed": args.seed,
        },
    )


def main() -> None:
    args = parse_args()

    if args.train_all:
        for preset_name in TRAINING_PRESETS:
            preset_args = argparse.Namespace(**vars(args))
            _apply_preset(preset_args, preset_name)
            preset_args._current_preset = preset_name
            _train_single(preset_args)
        print(f"\n{'=' * 60}")
        print("All models trained successfully!")
        print(f"{'=' * 60}")
        return

    if args.preset:
        _apply_preset(args, args.preset)
        args._current_preset = args.preset
    else:
        args._current_preset = None

    _train_single(args)


if __name__ == "__main__":
    main()
