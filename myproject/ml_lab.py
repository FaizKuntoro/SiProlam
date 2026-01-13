"""Interactive console for experimenting with the gold XGBoost model.

Launch with:
    python ml_lab.py

Features:
- Inspect and tweak dataset parameters (ticker, period, interval, horizon).
- Adjust core XGBoost hyperparameters and random seed.
- Run training with the current config and persist artifacts via train_gold_model.save_artifacts.
- Save/load configuration profiles under myproject/models/lab_config.json.
"""

from __future__ import annotations

import json
from argparse import Namespace
from pathlib import Path
from typing import Any

from train_gold_model import (
    MODEL_DIR,
    DEFAULT_MODEL_PARAMS,
    build_dataset,
    fetch_history,
    save_artifacts,
    train_model,
)

CONFIG_PATH = MODEL_DIR / "lab_config.json"
DEFAULT_DATASET = {
    "ticker": "GC=F",
    "period": "6mo",
    "interval": "1h",
    "forecast_steps": 4,
    "target_mode": "return",
}
DEFAULT_MODEL = {
    **DEFAULT_MODEL_PARAMS,
    "seed": 42,
}


def load_config() -> dict:
    if CONFIG_PATH.exists():
        try:
            data = json.loads(CONFIG_PATH.read_text())
            dataset = {**DEFAULT_DATASET, **data.get("dataset", {})}
            model = {**DEFAULT_MODEL, **data.get("model", {})}
            return {"dataset": dataset, "model": model}
        except json.JSONDecodeError:
            pass
    return {"dataset": DEFAULT_DATASET.copy(), "model": DEFAULT_MODEL.copy()}


def save_config(state: dict) -> None:
    CONFIG_PATH.write_text(json.dumps(state, indent=2))
    print(f"Config saved to {CONFIG_PATH}")


def display_state(state: dict) -> None:
    print("\nCurrent dataset config:")
    for key, value in state["dataset"].items():
        print(f"  - {key}: {value}")
    print("\nCurrent model config:")
    for key, value in state["model"].items():
        print(f"  - {key}: {value}")
    print()


def _coerce(value: str, current: Any) -> Any:
    if value == "" or value is None:
        return current
    if isinstance(current, int):
        return int(value)
    if isinstance(current, float):
        return float(value)
    return value


def edit_section(state: dict, section: str) -> None:
    cfg = state[section]
    print(f"\nEditing {section} config (press Enter to keep current value)")
    for key, value in cfg.items():
        new_val = input(f"  {key} [{value}]: ")
        new_val = new_val.strip()
        if not new_val:
            continue
        try:
            cfg[key] = _coerce(new_val, value)
        except ValueError:
            print(f"    ! Invalid value for {key}, keeping {value}")
    print()


def run_training(state: dict) -> None:
    dataset = state["dataset"]
    model_cfg = state["model"].copy()
    seed = int(model_cfg.pop("seed", 42))
    print(
        f"\nFetching {dataset['ticker']} history (period={dataset['period']}, interval={dataset['interval']})"
    )
    try:
        history = fetch_history(dataset["ticker"], dataset["period"], dataset["interval"])
    except Exception as exc:
        print(f"  ! Failed to fetch history: {exc}\n")
        return

    print(f"  Retrieved {len(history)} rows. Building dataset...")
    X, y, feature_cols = build_dataset(
        history,
        dataset["forecast_steps"],
        dataset.get("target_mode", "return"),
    )
    if len(X) < 200:
        print("  ! Not enough samples after feature engineering. Try longer period or smaller horizon.\n")
        return

    print(f"  Training with {len(X)} samples and {len(feature_cols)} features")
    try:
        model, metrics = train_model(X, y, seed=seed, params=model_cfg)
    except Exception as exc:  # pragma: no cover - training crash guard
        print(f"  ! Training failed: {exc}\n")
        return

    args = Namespace(**dataset)
    save_artifacts(
        model,
        metrics,
        feature_cols,
        args,
        samples=len(X),
        extra_meta={"model_params": model_cfg, "seed": seed},
    )
    print()


def main() -> None:
    state = load_config()
    menu = """
==================== ML LAB ====================
1) View current configuration
2) Edit dataset options (ticker/period/interval/horizon)
3) Edit model hyperparameters
4) Run training with current settings
5) Save configuration profile
6) Reload configuration from disk
0) Exit
================================================
Enter choice: """

    while True:
        choice = input(menu).strip()
        if choice == "1":
            display_state(state)
        elif choice == "2":
            edit_section(state, "dataset")
        elif choice == "3":
            edit_section(state, "model")
        elif choice == "4":
            run_training(state)
        elif choice == "5":
            save_config(state)
        elif choice == "6":
            state = load_config()
            print("Config reloaded.\n")
        elif choice == "0":
            print("Goodbye!")
            break
        else:
            print("Unknown option. Please pick from menu.\n")

if __name__ == "__main__":
    main()
