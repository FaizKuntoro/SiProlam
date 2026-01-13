# ML Lab Console

Interactive helper for tuning the gold-price XGBoost model without editing code manually.

## Launching

From the project root run:

```powershell
python myproject/ml_lab.py
```

(Use `C:/Users/faizk/Desktop/Skripsi/venv/Scripts/python.exe` if you prefer the virtual environment explicitly.)

## Menu actions

1. **View current configuration** – prints dataset + model settings currently in memory.
2. **Edit dataset options** – change ticker, history period, sampling interval, or forecast horizon. Press Enter to leave a field untouched.
3. **Edit model hyperparameters** – tweak `n_estimators`, `learning_rate`, `max_depth`, subsampling ratios, regularization, and RNG seed.
4. **Run training** – downloads data with the chosen settings, engineers features, fits XGBoost, and writes the resulting `gold_xgb.json` + metadata.
5. **Save configuration profile** – persists the in-memory settings to `myproject/models/lab_config.json`.
6. **Reload configuration** – loads the saved profile back into the session.
0. **Exit** – closes the lab.

Training logs and metrics are printed inline; artifacts land in `myproject/models/`. Adjust parameters iteratively to hunt for setups with lower MAE / higher R², then restart the Django server so the frontend picks up the refreshed model.
