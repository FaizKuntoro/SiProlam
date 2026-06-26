"""Streamlit Dashboard untuk Visualisasi Hasil Evaluasi Model Gold Price Prediction.

Fitur:
- Upload CSV data aktual vs prediksi
- Live Model: ambil data real dari Yahoo Finance & jalankan XGBoost model
- Tampilkan metrik evaluasi (MAPE, RMSE, MAE, R2)
- Plot Actual vs Predicted interaktif
- Analisis risiko & rekomendasi bisnis
- Visualisasi distribusi error

Cara menjalankan:
    streamlit run streamlit_eval_dashboard.py
"""

import io
import numpy as np
import pandas as pd
import streamlit as st
import matplotlib.pyplot as plt
import seaborn as sns

st.set_page_config(
    page_title="SiProlam Dashboard",
    page_icon="📈",
    layout="wide",
    initial_sidebar_state="collapsed"
)

# Ensure myproject root is in sys.path (for when Streamlit is launched from elsewhere)
import sys
from pathlib import Path
_THIS_DIR = Path(__file__).resolve().parent
if str(_THIS_DIR) not in sys.path:
    sys.path.insert(0, str(_THIS_DIR))

from evaluation_system import evaluate_model, analyze_risk
from api.ml_gold import MODEL_SPECS, build_feature_frame, load_model
import yfinance as yf

MAPE_LABEL = "MAPE (%)"

# Profil model untuk evaluasi live
LIVE_PROFILES = {
    "Swing (1H bars, 4-step ahead)": {
        "mode": "swing",
        "period": "ytd",
        "interval": "1h",
        "forecast_steps": 4,
    },
    "Intraday (30m bars, 2-step ahead)": {
        "mode": "intraday",
        "period": "60d",
        "interval": "30m",
        "forecast_steps": 2,
    },
    "Weekly (1W bars, 1-step ahead)": {
        "mode": "weekly",
        "period": "max",
        "interval": "1wk",
        "forecast_steps": 1,
    },
    "Daily (1D bars, 1-step ahead)": {
        "mode": "daily",
        "period": "max",
        "interval": "1d",
        "forecast_steps": 1,
    },
}


@st.cache_data(ttl=300, show_spinner=False)
def _fetch_and_predict(mode: str, period: str, interval: str, forecast_steps: int):
    """Fetch live data from Yahoo Finance and run retrospective XGBoost predictions.
    
    This replicates the exact same logic as the web API endpoint
    /api/gold/predict/history/ so the metrics are identical.
    """
    ticker = "GC=F"
    try:
        data = yf.Ticker(ticker).history(period=period, interval=interval)
    except Exception as e:
        return None, f"Gagal fetch data: {e}"

    if data is None or data.empty:
        return None, f"Tidak ada data dari yfinance untuk {ticker} ({period}/{interval})"

    raw = data.rename(columns=str.lower)[["open", "high", "low", "close", "volume"]].copy()
    raw.index.name = "timestamp"
    raw.reset_index(inplace=True)
    raw["timestamp"] = pd.to_datetime(raw["timestamp"], utc=True)

    spec = MODEL_SPECS.get(mode, MODEL_SPECS["swing"])

    try:
        features, _, enriched = build_feature_frame(
            raw, forecast_steps,
            feature_profile=spec["feature_profile"],
            return_enriched=True,
        )
    except (FileNotFoundError, ValueError) as e:
        return None, f"Feature engineering gagal: {e}"

    try:
        model, meta = load_model(mode)
    except FileNotFoundError as e:
        return None, f"Model tidak ditemukan: {e}"

    preds = model.predict(features.values)
    closes = enriched["close"].to_numpy(dtype="float64")
    actual_delta = enriched["target"].to_numpy(dtype="float64")
    timestamps = pd.to_datetime(enriched["timestamp"], utc=True)

    target_mode = (meta or {}).get("target_mode", "delta")
    if target_mode == "return":
        preds = closes * (np.exp(preds) - 1)

    predicted_price = closes + preds
    actual_price = closes + actual_delta

    result = pd.DataFrame({
        "date": timestamps,
        "current": closes,
        "actual": actual_price,
        "predicted": predicted_price,
        "pred_delta": preds,
        "actual_delta": actual_delta,
    })
    result.dropna(inplace=True)

    # Tambahkan kolom split untuk memisahkan data train/test (90/10)
    split_idx = int(len(result) * 0.9)
    result["split"] = ["train"] * split_idx + ["test"] * (len(result) - split_idx)

    info = {
        "mode": mode,
        "ticker": ticker,
        "period": period,
        "interval": interval,
        "forecast_steps": forecast_steps,
        "total_rows": len(raw),
        "eval_rows": len(result),
        "meta": meta,
    }
    return (result, info), None


# Konfigurasi halaman
st.set_page_config(
    page_title="Gold Price Evaluation Dashboard",
    page_icon="📊",
    layout="wide",
    initial_sidebar_state="expanded",
)

# CSS custom untuk styling
st.markdown(
    """
    <style>
    .metric-card {
        background-color: #f0f2f6;
        padding: 20px;
        border-radius: 10px;
        margin: 10px 0;
    }
    .risk-low {
        background-color: #d4edda;
        color: #155724;
        padding: 10px;
        border-radius: 5px;
        font-weight: bold;
    }
    .risk-medium {
        background-color: #fff3cd;
        color: #856404;
        padding: 10px;
        border-radius: 5px;
        font-weight: bold;
    }
    .risk-high {
        background-color: #f8d7da;
        color: #721c24;
        padding: 10px;
        border-radius: 5px;
        font-weight: bold;
    }
    </style>
    """,
    unsafe_allow_html=True,
)


def main():
    st.title("📊 Gold Price Prediction - Evaluation Dashboard")
    st.markdown("---")

    # Sidebar
    st.sidebar.title("⚙️ Pengaturan")
    data_source = st.sidebar.radio(
        "Pilih sumber data:",
        ["🤖 Live Model (Yahoo Finance)", "Upload CSV"],
    )

    y_true = None
    y_pred = None
    dates = None
    future_predictions = None

    # ========== LOAD DATA ==========
    if data_source == "Upload CSV":
        st.sidebar.markdown("### Upload File CSV")
        st.sidebar.markdown(
            "Format CSV harus memiliki kolom:\n"
            "- `date` (opsional)\n"
            "- `actual` (harga aktual)\n"
            "- `predicted` (harga prediksi)\n"
            "- `future_pred` (opsional, untuk forecast risk analysis)"
        )
        uploaded_file = st.sidebar.file_uploader(
            "Pilih file CSV", type=["csv"]
        )

        if uploaded_file is not None:
            df = pd.read_csv(uploaded_file)
            st.sidebar.success(f"✅ File berhasil dimuat ({len(df)} baris)")

            if "actual" in df.columns and "predicted" in df.columns:
                y_true = df["actual"].values
                y_pred = df["predicted"].values

                if "date" in df.columns:
                    dates = pd.to_datetime(df["date"], errors="coerce")

                if "future_pred" in df.columns:
                    future_predictions = df["future_pred"].dropna().values
            else:
                st.error(
                    "❌ CSV harus memiliki kolom 'actual' dan 'predicted'"
                )
        else:
            st.info(
                "👈 Silakan upload file CSV di sidebar untuk memulai evaluasi."
            )

    else:  # Live Model
        st.sidebar.markdown("### 🤖 Live Model Evaluation")
        st.sidebar.info(
            "Mengambil data real dari Yahoo Finance (GC=F) "
            "dan menjalankan model XGBoost secara retrospektif. "
            "Metrik akan sama dengan yang ditampilkan di halaman Recommendation web."
        )

        profile_name = st.sidebar.selectbox(
            "Pilih profil model:",
            list(LIVE_PROFILES.keys()),
        )
        profile = LIVE_PROFILES[profile_name]

        st.sidebar.markdown(
            f"**Mode:** `{profile['mode']}` · "
            f"**Period:** `{profile['period']}` · "
            f"**Interval:** `{profile['interval']}` · "
            f"**Forecast:** `{profile['forecast_steps']} step(s)`"
        )

        with st.spinner(f"⏳ Mengambil data dari Yahoo Finance & menjalankan model {profile['mode']}..."):
            result, error = _fetch_and_predict(
                mode=profile["mode"],
                period=profile["period"],
                interval=profile["interval"],
                forecast_steps=profile["forecast_steps"],
            )

        if error:
            st.error(f"❌ {error}")
        elif result:
            df, info = result
            st.sidebar.success(
                f"✅ Data berhasil dimuat!\n\n"
                f"- **Total baris dari yfinance:** {info['total_rows']}\n"
                f"- **Baris evaluasi (setelah feature engineering):** {info['eval_rows']}\n"
                f"- **Model:** XGBoost {info['mode']}\n"
                f"- **Trained at:** {(info['meta'] or {}).get('trained_at', 'N/A')}"
            )

            # ========== PENGATURAN AKADEMIS ==========
            st.sidebar.markdown("---")
            st.sidebar.markdown("### 🎓 Pengaturan Akademis (Skripsi)")
            
            eval_split = st.sidebar.radio(
                "Fase Data (Mencegah In-Sample Bias):",
                ["Out-of-Sample (Test 10%)", "In-Sample (Train 90%)", "Semua Data (100%)"]
            )
            
            eval_level = st.sidebar.radio(
                "Level Metrik (Mencegah Baseline Bias):",
                ["Level Perubahan/Delta (ML/Akademis)", "Level Harga Absolut (Bisnis)"]
            )

            df_eval = df.copy()
            if "Test" in eval_split and "split" in df_eval.columns:
                df_eval = df_eval[df_eval["split"] == "test"]
            elif "Train" in eval_split and "split" in df_eval.columns:
                df_eval = df_eval[df_eval["split"] == "train"]
                
            if "Harga" in eval_level:
                y_true = df_eval["actual"].values
                y_pred = df_eval["predicted"].values
            else:
                y_true = df_eval["actual_delta"].values
                y_pred = df_eval["pred_delta"].values
                
            dates = df_eval["date"]

            # Gunakan predicted prices terakhir sebagai future predictions untuk risk analysis
            future_predictions = df["predicted"].tail(
                min(30, len(df))
            ).values

    # ========== EVALUASI & VISUALISASI ==========
    if y_true is not None and y_pred is not None:
        # Tab layout
        tab1, tab2, tab3, tab4, tab5 = st.tabs(
            [
                "📈 Metrik Evaluasi",
                "📊 Plot Actual vs Predicted",
                "⚠️ Analisis Risiko",
                "📉 Distribusi Error",
                "🧪 Diagnostics",
            ]
        )

        # ---------- TAB 1: METRIK EVALUASI ----------
        with tab1:
            st.header("📈 Metrik Evaluasi Model")

            y_true_abs = df_eval["actual"].values
            y_pred_abs = df_eval["predicted"].values
            metrics = evaluate_model(y_true, y_pred, y_true_abs, y_pred_abs)

            col1, col2, col3, col4 = st.columns(4)

            with col1:
                if metrics["MAPE"] < 10:
                    mape_grade = "Excellent"
                elif metrics["MAPE"] < 20:
                    mape_grade = "Good"
                else:
                    mape_grade = "Poor"
                st.metric(
                    label=MAPE_LABEL,
                    value=f"{metrics['MAPE']:.2f}%",
                    delta=mape_grade,
                    delta_color=(
                        "normal" if metrics["MAPE"] < 10 else "inverse"
                    ),
                )

            with col2:
                st.metric(
                    label="RMSE",
                    value=f"{metrics['RMSE']:,.0f}",
                )

            with col3:
                st.metric(
                    label="MAE",
                    value=f"{metrics['MAE']:,.0f}",
                )

            with col4:
                st.metric(
                    label="R² Score",
                    value=f"{metrics['R2']:.4f}",
                    delta=(
                        "Good fit"
                        if metrics["R2"] > 0.8
                        else "Moderate fit"
                    ),
                    delta_color="normal" if metrics["R2"] > 0.8 else "off",
                )

            col5, col6, col7, col8 = st.columns(4)

            with col5:
                st.metric(
                    label="sMAPE (%)",
                    value=f"{metrics['sMAPE']:.2f}%",
                )

            with col6:
                st.metric(
                    label="WMAPE (%)",
                    value=f"{metrics['WMAPE']:.2f}%" if np.isfinite(metrics["WMAPE"]) else "—",
                )

            with col7:
                st.metric(
                    label="MdAPE (%)",
                    value=f"{metrics['MdAPE']:.2f}%",
                )

            with col8:
                st.metric(
                    label="Explained Var",
                    value=f"{metrics['ExplainedVariance']:.4f}" if np.isfinite(metrics["ExplainedVariance"]) else "—",
                )

            col9, col10, col11, col12 = st.columns(4)

            with col9:
                st.metric(
                    label="MedAE",
                    value=f"{metrics['MedAE']:,.0f}",
                )

            with col10:
                st.metric(
                    label="MSE",
                    value=f"{metrics['MSE']:,.0f}",
                )

            with col11:
                st.metric(
                    label="Directional Acc",
                    value=f"{metrics['DirectionalAccuracy']:.2f}%" if np.isfinite(metrics["DirectionalAccuracy"]) else "—",
                )

            with col12:
                st.metric(
                    label="Pearson r",
                    value=f"{metrics['PearsonR']:.3f}" if np.isfinite(metrics["PearsonR"]) else "—",
                )

            st.markdown("---")

            # Interpretasi
            st.subheader("📝 Interpretasi Hasil")

            if metrics["MAPE"] < 10:
                st.success(
                    f"✅ **MAPE {metrics['MAPE']:.2f}%** - Model sangat akurat! "
                    "Error rata-rata di bawah 10%, cocok untuk pengambilan keputusan bisnis."
                )
            elif metrics["MAPE"] < 20:
                st.warning(
                    f"⚠️ **MAPE {metrics['MAPE']:.2f}%** - Model cukup baik, "
                    "namun masih ada ruang untuk improvement."
                )
            else:
                st.error(
                    f"❌ **MAPE {metrics['MAPE']:.2f}%** - Model kurang akurat. "
                    "Pertimbangkan untuk menambah fitur atau re-training."
                )

            st.markdown(
                f"""
            - **MAE = {metrics['MAE']:,.0f}**: Rata-rata prediksi meleset sekitar {metrics['MAE']:,.0f} USD per troy ounce.
            - **RMSE = {metrics['RMSE']:,.0f}**: Ada beberapa prediksi yang meleset lebih besar.
            - **R² = {metrics['R2']:.4f}**: Model menjelaskan {metrics['R2']*100:.2f}% variasi data.
            - **sMAPE = {metrics['sMAPE']:.2f}%**: Persentase error simetris.
            - **Directional Accuracy = {metrics['DirectionalAccuracy']:.2f}%**: Ketepatan arah perubahan harga.
            """
            )

            st.markdown("---")
            st.subheader("📚 Klasifikasi Metrik (Lengkap & Terstruktur)")

            def format_value(value):
                if value is None or (isinstance(value, float) and not np.isfinite(value)):
                    return "—"
                return value

            accuracy_metrics = [
                (MAPE_LABEL, metrics["MAPE"]),
                ("sMAPE (%)", metrics["sMAPE"]),
                ("WMAPE (%)", metrics["WMAPE"]),
                ("MdAPE (%)", metrics["MdAPE"]),
                ("MPE (%)", metrics["MPE"]),
                ("MAE", metrics["MAE"]),
                ("MedAE", metrics["MedAE"]),
                ("MSE", metrics["MSE"]),
                ("RMSE", metrics["RMSE"]),
                ("RMSLE", metrics["RMSLE"]),
                ("MASE", metrics["MASE"]),
                ("RAE", metrics["RAE"]),
                ("RSE", metrics["RSE"]),
                ("TheilU1", metrics["TheilU1"]),
                ("N", metrics["N"]),
            ]

            model_findings_metrics = [
                ("R2", metrics["R2"]),
                ("ExplainedVariance", metrics["ExplainedVariance"]),
                ("PearsonR", metrics["PearsonR"]),
                ("DirectionalAccuracy (%)", metrics["DirectionalAccuracy"]),
                ("MeanError", metrics["ME"]),
                ("StdError", metrics["StdError"]),
                ("BiasPct (%)", metrics["BiasPct"]),
                ("TrackingSignal", metrics["TrackingSignal"]),
            ]

            acc_df = pd.DataFrame(accuracy_metrics, columns=["Metric", "Value"])
            acc_df["Value"] = acc_df["Value"].apply(format_value)
            find_df = pd.DataFrame(model_findings_metrics, columns=["Metric", "Value"])
            find_df["Value"] = find_df["Value"].apply(format_value)

            col_a, col_b = st.columns(2)
            with col_a:
                st.markdown("### ✅ Akurasi & Error (Uji Kinerja)")
                st.dataframe(acc_df, use_container_width=True)
                st.caption(
                    "Metrik di sini menilai seberapa akurat model terhadap nilai aktual."
                )

            with col_b:
                st.markdown("### 🧠 Hasil Model & Temuan ML")
                st.dataframe(find_df, use_container_width=True)
                st.caption(
                    "Metrik ini menggambarkan perilaku model, bias, dan arah prediksi."
                )

            st.markdown("---")
            st.subheader("🧩 Ringkasan Temuan")
            bias_hint = "Over-predict" if metrics["ME"] < 0 else "Under-predict"
            if not np.isfinite(metrics["ME"]):
                bias_hint = "—"
            st.markdown(
                f"""
                - **Bias rata-rata (ME)**: {format_value(metrics['ME'])} → indikasi **{bias_hint}**.
                - **Directional Accuracy**: {format_value(metrics['DirectionalAccuracy'])}% → seberapa sering arah prediksi benar.
                - **R2 & Explained Variance**: {format_value(metrics['R2'])} / {format_value(metrics['ExplainedVariance'])} → seberapa banyak variasi data yang dijelaskan model.
                """
            )

        # ---------- TAB 2: PLOT ACTUAL VS PREDICTED ----------
        with tab2:
            st.header("📊 Plot: Actual vs Predicted")

            fig, ax = plt.subplots(figsize=(14, 6))

            if dates is not None:
                x_axis = dates
                ax.set_xlabel("Tanggal", fontsize=12)
            else:
                x_axis = np.arange(len(y_true))
                ax.set_xlabel("Index", fontsize=12)

            ax.plot(
                x_axis,
                y_true,
                label="Actual",
                color="#1f77b4",
                linewidth=2.5,
                marker="o",
                markersize=4,
            )
            ax.plot(
                x_axis,
                y_pred,
                label="Predicted",
                color="#ff7f0e",
                linewidth=2,
                linestyle="--",
                marker="x",
                markersize=4,
            )

            ax.set_ylabel("Harga (USD)", fontsize=12)
            ax.set_title(
                f"Actual vs Predicted Gold Prices (MAPE: {metrics['MAPE']:.2f}%)",
                fontsize=14,
                fontweight="bold",
            )
            ax.legend(loc="best", fontsize=11)
            ax.grid(True, alpha=0.3)
            plt.xticks(rotation=45)
            plt.tight_layout()

            st.pyplot(fig)

            # Download plot
            buf = io.BytesIO()
            fig.savefig(buf, format="png", dpi=150)
            buf.seek(0)
            st.download_button(
                label="💾 Download Plot (PNG)",
                data=buf,
                file_name="actual_vs_predicted.png",
                mime="image/png",
            )

        # ---------- TAB 3: ANALISIS RISIKO ----------
        with tab3:
            st.header("⚠️ Analisis Risiko & Rekomendasi Bisnis")

            if future_predictions is not None and len(future_predictions) > 0:
                risk = analyze_risk(future_predictions)

                col1, col2 = st.columns([1, 1])

                with col1:
                    st.subheader("📊 Ringkasan Risiko")

                    st.metric(
                        "Expected Return (Rata-rata Prediksi)",
                        f"Rp {risk['ExpectedReturn']:,.0f}",
                    )
                    st.metric(
                        "Risk (Volatilitas σ)",
                        f"Rp {risk['RiskSigma']:,.0f}",
                    )
                    st.metric(
                        "Risk Ratio (σ / E(R))",
                        f"{risk['RiskRatio']:.4f}",
                    )

                    st.markdown("**90% Prediction Interval:**")
                    st.write(
                        f"- P10 (Pessimistic): Rp {risk['P10']:,.0f}"
                    )
                    st.write(
                        f"- P90 (Optimistic): Rp {risk['P90']:,.0f}"
                    )
                    st.write(
                        f"- Rentang: Rp {risk['P90'] - risk['P10']:,.0f}"
                    )

                with col2:
                    st.subheader("💡 Rekomendasi")

                    risk_cat = risk["RiskCategory"]
                    recommendation = risk["Recommendation"]

                    if risk_cat == "LOW":
                        st.markdown(
                            f'<div class="risk-low">🟢 Risk: {risk_cat} → Action: {recommendation}</div>',
                            unsafe_allow_html=True,
                        )
                        st.success(
                            "Prediksi stabil dengan volatilitas rendah. "
                            "**Waktu yang baik untuk membeli stok emas.**"
                        )
                    elif risk_cat == "MEDIUM":
                        st.markdown(
                            f'<div class="risk-medium">🟡 Risk: {risk_cat} → Action: {recommendation}</div>',
                            unsafe_allow_html=True,
                        )
                        st.warning(
                            "Volatilitas moderat. "
                            "**Tahan posisi saat ini, tunggu sinyal lebih jelas.**"
                        )
                    else:  # HIGH
                        st.markdown(
                            f'<div class="risk-high">🔴 Risk: {risk_cat} → Action: {recommendation}</div>',
                            unsafe_allow_html=True,
                        )
                        st.error(
                            "Volatilitas tinggi, ketidakpastian besar. "
                            "**Pertimbangkan untuk mengurangi stok atau hindari pembelian baru.**"
                        )

                    st.markdown("---")
                    st.info(
                        f"""
                    **Interpretasi Bisnis:**
                    
                    Berdasarkan {len(future_predictions)} prediksi ke depan:
                    - Harga diperkirakan rata-rata **Rp {risk['ExpectedReturn']:,.0f}**
                    - Dengan 90% keyakinan, harga akan berada di rentang **Rp {risk['P10']:,.0f} – Rp {risk['P90']:,.0f}**
                    - Risk Ratio: **{risk['RiskRatio']:.4f}** → **{risk_cat}**
                    """
                    )

                # Visualisasi distribusi future predictions
                st.markdown("---")
                st.subheader("📉 Distribusi Prediksi Masa Depan")

                fig2, ax2 = plt.subplots(figsize=(10, 5))
                ax2.hist(
                    future_predictions,
                    bins=20,
                    color="skyblue",
                    edgecolor="black",
                    alpha=0.7,
                )
                ax2.axvline(
                    risk["ExpectedReturn"],
                    color="red",
                    linestyle="--",
                    linewidth=2,
                    label=f"Mean: {risk['ExpectedReturn']:,.0f}",
                )
                ax2.axvline(
                    risk["P10"],
                    color="orange",
                    linestyle=":",
                    linewidth=2,
                    label=f"P10: {risk['P10']:,.0f}",
                )
                ax2.axvline(
                    risk["P90"],
                    color="green",
                    linestyle=":",
                    linewidth=2,
                    label=f"P90: {risk['P90']:,.0f}",
                )
                ax2.set_xlabel("Predicted Price (USD)", fontsize=11)
                ax2.set_ylabel("Frequency", fontsize=11)
                ax2.set_title(
                    "Distribusi Prediksi Harga (Future Forecast)",
                    fontsize=13,
                    fontweight="bold",
                )
                ax2.legend()
                ax2.grid(True, alpha=0.3)
                plt.tight_layout()

                st.pyplot(fig2)

            else:
                st.warning(
                    "⚠️ Data future predictions tidak tersedia. "
                    "Upload CSV dengan kolom 'future_pred' atau gunakan Data Contoh."
                )

        # ---------- TAB 4: DISTRIBUSI ERROR ----------
        with tab4:
            st.header("📉 Analisis Distribusi Error")

            errors = y_true - y_pred
            pct_errors = ((y_true - y_pred) / y_true) * 100

            col1, col2 = st.columns(2)

            with col1:
                st.subheader("Histogram Error Absolut")
                fig3, ax3 = plt.subplots(figsize=(7, 5))
                sns.histplot(errors, bins=30, kde=True, color="salmon", ax=ax3)
                ax3.axvline(0, color="black", linestyle="--", linewidth=2)
                ax3.set_xlabel("Error (Actual - Predicted)", fontsize=11)
                ax3.set_ylabel("Frequency", fontsize=11)
                ax3.set_title("Distribusi Error", fontsize=12, fontweight="bold")
                ax3.grid(True, alpha=0.3)
                st.pyplot(fig3)

            with col2:
                st.subheader("Histogram Error Persentase")
                fig4, ax4 = plt.subplots(figsize=(7, 5))
                sns.histplot(pct_errors, bins=30, kde=True, color="lightblue", ax=ax4)
                ax4.axvline(0, color="black", linestyle="--", linewidth=2)
                ax4.set_xlabel("Percentage Error (%)", fontsize=11)
                ax4.set_ylabel("Frequency", fontsize=11)
                ax4.set_title(
                    "Distribusi Error (%)", fontsize=12, fontweight="bold"
                )
                ax4.grid(True, alpha=0.3)
                st.pyplot(fig4)

            st.markdown("---")

            # Residual plot
            st.subheader("Scatter Plot: Predicted vs Residuals")
            fig5, ax5 = plt.subplots(figsize=(10, 5))
            ax5.scatter(y_pred, errors, alpha=0.5, color="purple")
            ax5.axhline(0, color="red", linestyle="--", linewidth=2)
            ax5.set_xlabel("Predicted Price", fontsize=11)
            ax5.set_ylabel("Residual (Actual - Predicted)", fontsize=11)
            ax5.set_title(
                "Residual Plot (cek heteroskedastisitas)",
                fontsize=12,
                fontweight="bold",
            )
            ax5.grid(True, alpha=0.3)
            st.pyplot(fig5)

            st.info(
                "💡 **Interpretasi Residual Plot:** Jika titik-titik tersebar acak "
                "di sekitar garis 0 (tidak ada pola), model sudah cukup baik. "
                "Jika ada pola (misalnya cone shape), model mungkin perlu improvement."
            )

        # ---------- TAB 5: DIAGNOSTICS ----------
        with tab5:
            st.header("🧪 Model Diagnostics")

            errors = y_true - y_pred
            abs_errors = np.abs(errors)

            if dates is not None:
                x_axis = dates
                x_label = "Tanggal"
            else:
                x_axis = np.arange(len(y_true))
                x_label = "Index"

            col1, col2 = st.columns(2)

            with col1:
                st.subheader("Residuals Over Time")
                fig6, ax6 = plt.subplots(figsize=(7, 4))
                ax6.plot(x_axis, errors, color="#6f42c1", linewidth=1.5)
                ax6.axhline(0, color="red", linestyle="--", linewidth=1.5)
                ax6.set_xlabel(x_label, fontsize=11)
                ax6.set_ylabel("Residual (Actual - Predicted)", fontsize=11)
                ax6.set_title("Residuals Over Time", fontsize=12, fontweight="bold")
                ax6.grid(True, alpha=0.3)
                plt.xticks(rotation=45)
                plt.tight_layout()
                st.pyplot(fig6)

            with col2:
                st.subheader("Actual vs Predicted Scatter")
                fig7, ax7 = plt.subplots(figsize=(7, 4))
                ax7.scatter(y_true, y_pred, alpha=0.6, color="#1f77b4")
                min_val = min(np.min(y_true), np.min(y_pred))
                max_val = max(np.max(y_true), np.max(y_pred))
                ax7.plot([min_val, max_val], [min_val, max_val], color="black", linestyle="--")
                ax7.set_xlabel("Actual", fontsize=11)
                ax7.set_ylabel("Predicted", fontsize=11)
                ax7.set_title("Actual vs Predicted (Ideal = y=x)", fontsize=12, fontweight="bold")
                ax7.grid(True, alpha=0.3)
                plt.tight_layout()
                st.pyplot(fig7)

            st.markdown("---")
            st.subheader("Rolling Error (Window = 10)")

            window = min(10, len(y_true)) if len(y_true) > 0 else 1
            roll_mae = pd.Series(abs_errors).rolling(window=window).mean()
            roll_mape = pd.Series(np.where(y_true != 0, (abs_errors / y_true) * 100.0, np.nan)).rolling(window=window).mean()

            fig8, ax8 = plt.subplots(figsize=(12, 4))
            ax8.plot(roll_mae, label="Rolling MAE", color="#ff7f0e", linewidth=2)
            ax8.set_ylabel("MAE", fontsize=11)
            ax8.set_xlabel("Index", fontsize=11)
            ax8.set_title("Rolling MAE", fontsize=12, fontweight="bold")
            ax8.grid(True, alpha=0.3)
            ax8.legend()
            st.pyplot(fig8)

            fig9, ax9 = plt.subplots(figsize=(12, 4))
            ax9.plot(roll_mape, label=f"Rolling {MAPE_LABEL}", color="#2ca02c", linewidth=2)
            ax9.set_ylabel(MAPE_LABEL, fontsize=11)
            ax9.set_xlabel("Index", fontsize=11)
            ax9.set_title(f"Rolling {MAPE_LABEL}", fontsize=12, fontweight="bold")
            ax9.grid(True, alpha=0.3)
            ax9.legend()
            st.pyplot(fig9)

    else:
        st.warning(
            "⚠️ Belum ada data yang dimuat. Pilih sumber data di sidebar."
        )

    # Footer
    st.markdown("---")
    st.markdown(
        "<center><small>Gold Price Prediction Dashboard | Built with Streamlit</small></center>",
        unsafe_allow_html=True,
    )


if __name__ == "__main__":
    main()
