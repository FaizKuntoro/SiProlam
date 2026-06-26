"""Evaluation + business recommendation utilities.

Context:
- Gold Price Prediction and Decision Support System
- Model: XGBoost (prediction model), but this module focuses on evaluation & business logic.

Requirements implemented:
1) evaluate_model(y_true, y_pred) -> dict of MAPE, RMSE, MAE, R2
2) analyze_risk(predicted_prices) -> dict of Risk Ratio, Risk Category, Recommendation, P10, P90
3) plot_evaluation(y_true, y_pred, dates=None) -> matplotlib plot
4) Unit tests via unittest.TestCase

Libraries used:
- pandas, numpy, sklearn.metrics, matplotlib.pyplot, xgboost

Note:
- xgboost is imported to match the stated library set; it is not required by these functions.
"""

from __future__ import annotations

from typing import Any, Dict, Iterable, Optional

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# Imported to satisfy the "libraries to use" requirement.
# This module does not train a model; it only evaluates predictions.
import xgboost as xgb  # noqa: F401


def _to_1d_float_array(values: Iterable[Any]) -> np.ndarray:
    """Convert an input iterable into a 1D float numpy array."""
    arr = np.asarray(list(values), dtype=float)
    return arr.reshape(-1)


def _safe_div(numer: float, denom: float) -> float:
    """Safe division with zero/near-zero handling."""
    return float(numer / denom) if not np.isclose(denom, 0.0) else float("nan")


def evaluate_model(
    y_true: Iterable[Any],
    y_pred: Iterable[Any],
    y_true_abs: Optional[Iterable[Any]] = None,
    y_pred_abs: Optional[Iterable[Any]] = None,
) -> Dict[str, float]:
    """Evaluate regression metrics.

    Metrics (core):
    - MAPE: mean(|(y_true - y_pred) / y_true|) * 100
      This is a percentage error. Target: < 10% to be considered "Excellent".
    - RMSE: sqrt(mean((y_true - y_pred)^2))
    - MAE: mean(|y_true - y_pred|)
    - R2: coefficient of determination

    Additional metrics (extended):
    - MSE, MedAE, MPE, MdAPE, sMAPE, WMAPE, RMSLE
    - ME (mean error), StdError
    - RAE, RSE, ExplainedVariance, PearsonR
    - MASE, TheilU1, DirectionalAccuracy, BiasPct

    Returns a dict with keys including: MAPE, RMSE, MAE, R2, plus extensions.

    Notes about MAPE:
    - The raw formula divides by y_true. If y_true contains zeros, MAPE is undefined.
      Here we ignore zero targets (treat as NaN) and compute the mean over the rest.
    """

    y_true_arr = _to_1d_float_array(y_true)
    y_pred_arr = _to_1d_float_array(y_pred)

    if y_true_arr.shape[0] != y_pred_arr.shape[0]:
        raise ValueError("y_true and y_pred must have the same length")

    # Remove NaN/inf pairs before computing metrics
    valid_mask = np.isfinite(y_true_arr) & np.isfinite(y_pred_arr)
    y_true_arr = y_true_arr[valid_mask]
    y_pred_arr = y_pred_arr[valid_mask]

    if y_true_arr.size == 0:
        raise ValueError("y_true and y_pred contain no valid numeric pairs")

    errors = y_true_arr - y_pred_arr
    abs_errors = np.abs(errors)
    squared_errors = errors**2

    # Core metrics
    mae = float(np.mean(abs_errors))
    mse = float(np.mean(squared_errors))
    rmse = float(np.sqrt(mse))
    r2 = float(r2_score(y_true_arr, y_pred_arr))

    # Percentage-based metrics (handle zero targets)
    if y_true_abs is not None and y_pred_abs is not None:
        y_true_abs_arr = _to_1d_float_array(y_true_abs)
        y_pred_abs_arr = _to_1d_float_array(y_pred_abs)
        denom = np.where(np.isclose(y_true_abs_arr, 0.0), np.nan, y_true_abs_arr)
        ape = np.abs(abs_errors / denom) * 100.0
        smape_denom = np.abs(y_true_abs_arr) + np.abs(y_pred_abs_arr)
        smape = float(
            np.nanmean(
                np.where(
                    np.isclose(smape_denom, 0.0),
                    np.nan,
                    (2.0 * abs_errors / smape_denom) * 100.0,
                )
            )
        )
        wmape_denom = np.sum(np.abs(y_true_abs_arr))
        wmape = _safe_div(np.sum(abs_errors) * 100.0, wmape_denom)
    else:
        denom = np.where(np.isclose(y_true_arr, 0.0), np.nan, y_true_arr)
        ape = np.abs(abs_errors / denom) * 100.0
        smape_denom = np.abs(y_true_arr) + np.abs(y_pred_arr)
        smape = float(
            np.nanmean(
                np.where(
                    np.isclose(smape_denom, 0.0),
                    np.nan,
                    (2.0 * abs_errors / smape_denom) * 100.0,
                )
            )
        )
        wmape_denom = np.sum(np.abs(y_true_arr))
        wmape = _safe_div(np.sum(abs_errors) * 100.0, wmape_denom)

    mape = float(np.nanmean(ape))
    mdape = float(np.nanmedian(ape))
    mpe = float(np.nanmean((errors / denom) * 100.0))

    # RMSLE (only if all values are non-negative)
    if np.any(y_true_arr < 0) or np.any(y_pred_arr < 0):
        rmsle = float("nan")
    else:
        rmsle = float(
            np.sqrt(
                np.mean((np.log1p(y_true_arr) - np.log1p(y_pred_arr)) ** 2)
            )
        )

    # Error stats
    mean_error = float(np.mean(errors))
    std_error = float(np.std(errors, ddof=0))
    median_ae = float(np.median(abs_errors))
    mean_true = float(np.mean(y_true_arr))
    bias_pct = _safe_div(mean_error * 100.0, mean_true)

    # Relative error metrics
    y_mean = float(np.mean(y_true_arr))
    rae_denom = float(np.sum(np.abs(y_true_arr - y_mean)))
    rse_denom = float(np.sum((y_true_arr - y_mean) ** 2))
    rae = _safe_div(np.sum(abs_errors), rae_denom)
    rse = _safe_div(np.sum(squared_errors), rse_denom)

    # Explained variance
    var_true = float(np.var(y_true_arr))
    var_res = float(np.var(errors))
    explained_variance = (
        float(1.0 - _safe_div(var_res, var_true)) if not np.isclose(var_true, 0.0) else float("nan")
    )

    # Pearson correlation
    pearson_r = (
        float(np.corrcoef(y_true_arr, y_pred_arr)[0, 1])
        if y_true_arr.size > 1
        else float("nan")
    )

    # MASE (using naive one-step in-sample forecast)
    if y_true_arr.size > 1:
        naive_mae = float(np.mean(np.abs(np.diff(y_true_arr))))
        mase = _safe_div(mae, naive_mae)
    else:
        mase = float("nan")

    # Theil's U1
    theil_denom = float(
        np.sqrt(np.mean(y_true_arr**2)) + np.sqrt(np.mean(y_pred_arr**2))
    )
    theil_u1 = _safe_div(rmse, theil_denom)

    # Directional accuracy
    if y_true_arr.size > 1:
        actual_dir = np.sign(np.diff(y_true_arr))
        pred_dir = np.sign(np.diff(y_pred_arr))
        directional_hits = np.mean(actual_dir == pred_dir) * 100.0
        directional_accuracy = float(directional_hits)
    else:
        directional_accuracy = float("nan")

    # Tracking signal = cumulative error / MAD
    tracking_signal = _safe_div(np.sum(errors), mae)

    return {
        "N": float(y_true_arr.size),
        "MAPE": mape,
        "RMSE": rmse,
        "MAE": mae,
        "R2": r2,
        "MSE": mse,
        "MedAE": median_ae,
        "MPE": mpe,
        "MdAPE": mdape,
        "sMAPE": smape,
        "WMAPE": wmape,
        "RMSLE": rmsle,
        "ME": mean_error,
        "StdError": std_error,
        "BiasPct": bias_pct,
        "RAE": rae,
        "RSE": rse,
        "ExplainedVariance": explained_variance,
        "PearsonR": pearson_r,
        "MASE": mase,
        "TheilU1": theil_u1,
        "DirectionalAccuracy": directional_accuracy,
        "TrackingSignal": tracking_signal,
    }


def analyze_risk(predicted_prices: Iterable[Any]) -> Dict[str, float | str]:
    """Analyze forecast risk and return a business recommendation.

    Inputs:
    - predicted_prices: list/array of predicted future prices (forecast samples)

    Business logic:
    a) Expected Return E(R) = mean(predicted_prices)
    b) Risk (Sigma) = std(predicted_prices)
    c) Risk Ratio Rr = Sigma / E(R)
    d) 90% prediction interval approximated via percentiles: P10, P90

    Recommendation rules:
    - If Rr < 0.5           => Risk: LOW,    Action: BUY
    - If 0.5 <= Rr < 1.0    => Risk: MEDIUM, Action: HOLD
    - If Rr >= 1.0          => Risk: HIGH,   Action: SELL

    Returns a dict with keys:
    - ExpectedReturn, RiskSigma, RiskRatio, RiskCategory, Recommendation, P10, P90
    """

    preds = _to_1d_float_array(predicted_prices)
    if preds.size == 0:
        raise ValueError("predicted_prices must not be empty")

    expected_return = float(np.mean(preds))
    risk_sigma = float(np.std(preds, ddof=0))

    # Risk ratio Rr = Sigma / E(R)
    if np.isclose(expected_return, 0.0):
        risk_ratio = float("inf") if risk_sigma > 0 else 0.0
    else:
        risk_ratio = float(risk_sigma / expected_return)

    # 90% prediction interval using percentiles
    p10 = float(np.percentile(preds, 10))
    p90 = float(np.percentile(preds, 90))

    if risk_ratio < 0.5:
        risk_category = "LOW"
        recommendation = "BUY"
    elif risk_ratio < 1.0:
        risk_category = "MEDIUM"
        recommendation = "HOLD"
    else:
        risk_category = "HIGH"
        recommendation = "SELL"

    return {
        "ExpectedReturn": expected_return,
        "RiskSigma": risk_sigma,
        "RiskRatio": risk_ratio,
        "RiskCategory": risk_category,
        "Recommendation": recommendation,
        "P10": p10,
        "P90": p90,
    }


def plot_evaluation(
    y_true: Iterable[Any],
    y_pred: Iterable[Any],
    dates: Optional[Iterable[Any]] = None,
) -> None:
    """Plot Actual vs Predicted prices.

    - If dates is provided, it is used on the x-axis.
    - Title includes the MAPE score.
    """

    y_true_arr = _to_1d_float_array(y_true)
    y_pred_arr = _to_1d_float_array(y_pred)

    if y_true_arr.shape[0] != y_pred_arr.shape[0]:
        raise ValueError("y_true and y_pred must have the same length")

    metrics = evaluate_model(y_true_arr, y_pred_arr)
    mape = metrics["MAPE"]

    if dates is None:
        x = np.arange(y_true_arr.shape[0])
        x_label = "Index"
    else:
        # Accept anything pandas can interpret as datetime-like or category-like.
        x = pd.to_datetime(list(dates), errors="ignore")
        x_label = "Date"

    plt.figure(figsize=(12, 5))
    plt.plot(x, y_true_arr, label="Actual", color="tab:blue", linewidth=2)
    plt.plot(x, y_pred_arr, label="Predicted", color="tab:orange", linewidth=2, linestyle="--")

    plt.title(f"Actual vs Predicted Gold Prices (MAPE: {mape:.2f}%)")
    plt.xlabel(x_label)
    plt.ylabel("Price")
    plt.grid(True, alpha=0.3)
    plt.legend()
    plt.tight_layout()
    plt.show()


# ==========================
# Unit Tests
# ==========================

import unittest


class TestEvaluationSystem(unittest.TestCase):
    def test_evaluate_model_mape_simple(self) -> None:
        # Example: y_true=100, y_pred=90 => |(100-90)/100|*100 = 10%
        # Use >=2 samples so R2 is well-defined.
        y_true = [100, 100]
        y_pred = [90, 90]
        metrics = evaluate_model(y_true, y_pred)
        self.assertAlmostEqual(metrics["MAPE"], 10.0, places=7)

    def test_analyze_risk_low_vs_high(self) -> None:
        # Low variance predictions -> LOW risk
        low_var = [100, 101, 99, 100, 100]
        low_result = analyze_risk(low_var)
        self.assertEqual(low_result["RiskCategory"], "LOW")
        self.assertEqual(low_result["Recommendation"], "BUY")

        # High variance + low expected return -> HIGH risk (sigma > mean)
        # A few extreme spikes among small values makes sigma larger than mean.
        high_var = [1, 1, 1, 1000]
        high_result = analyze_risk(high_var)
        self.assertEqual(high_result["RiskCategory"], "HIGH")
        self.assertEqual(high_result["Recommendation"], "SELL")


if __name__ == "__main__":
    unittest.main(verbosity=2)
