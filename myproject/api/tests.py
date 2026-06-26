"""
Pengujian Otomatis — Backend API (Django)
Test Case TC-74 s/d TC-97

Menguji seluruh endpoint REST API pada project SiProlam:
  - Todo CRUD    : POST / PUT / DELETE / GET  (/api/todos/)
  - Gold Info    : GET /api/gold/
  - Gold History : GET /api/gold/history/
  - Gold Predict : GET /api/gold/predict/  (swing, intraday, weekly)
  - Prediction History : GET /api/gold/predict/history/

Gold endpoints di-mock agar tidak bergantung pada yfinance / internet.
"""

import json
from datetime import datetime, timezone
from unittest.mock import patch, MagicMock

import numpy as np
import pandas as pd
from django.test import TestCase, Client


# ---------------------------------------------------------------------------
#  Helper: buat DataFrame yfinance-like (untuk mock)
# ---------------------------------------------------------------------------
def _make_yf_dataframe(rows=200, base_price=3200.0):
    """Simulasi DataFrame yang mirip output yf.Ticker.history()."""
    dates = pd.date_range(
        end=datetime.now(tz=timezone.utc),
        periods=rows,
        freq="h",
    )
    close = base_price + np.cumsum(np.random.randn(rows) * 5)
    df = pd.DataFrame({
        "Open": close - 1,
        "High": close + 2,
        "Low": close - 2,
        "Close": close,
        "Volume": np.random.randint(100, 10000, size=rows),
    }, index=dates)
    df.index.name = "Datetime"
    return df


# ═══════════════════════════════════════════════════════════════════════════
#  MODULE 7 — BACKEND API (DJANGO)
# ═══════════════════════════════════════════════════════════════════════════


class TC74_PostTodoValid(TestCase):
    """TC-74 : POST /api/todos/ — todo valid → 201 Created."""

    def test_post_todo_valid(self):
        resp = self.client.post(
            "/api/todos/",
            data=json.dumps({"title": "Test Todo"}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 201)
        body = resp.json()
        self.assertEqual(body["title"], "Test Todo")
        self.assertIn("id", body)


class TC75_PostTodoNoTitle(TestCase):
    """TC-75 : POST /api/todos/ — tanpa field title → 400."""

    def test_post_todo_no_title(self):
        resp = self.client.post(
            "/api/todos/",
            data=json.dumps({}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 400)
        self.assertIn("title is required", resp.json().get("error", ""))


class TC76_PostTodoEmptyTitle(TestCase):
    """TC-76 : POST /api/todos/ — title kosong → 400."""

    def test_post_todo_empty_title(self):
        resp = self.client.post(
            "/api/todos/",
            data=json.dumps({"title": ""}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 400)
        self.assertIn("title is required", resp.json().get("error", ""))


class TC77_PostTodoSpaceTitle(TestCase):
    """TC-77 : POST /api/todos/ — title hanya spasi → 400."""

    def test_post_todo_space_title(self):
        resp = self.client.post(
            "/api/todos/",
            data=json.dumps({"title": "   "}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 400)
        self.assertIn("title is required", resp.json().get("error", ""))


class TC78_PostTodoNotJson(TestCase):
    """TC-78 : POST /api/todos/ — body bukan JSON → 400."""

    def test_post_todo_not_json(self):
        resp = self.client.post(
            "/api/todos/",
            data="ini-bukan-json",
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 400)
        self.assertIn("invalid JSON body", resp.json().get("error", ""))


class TC79_PutTodoValid(TestCase):
    """TC-79 : PUT /api/todos/<id>/ — update judul valid → 200."""

    def test_put_todo_valid(self):
        # Buat dulu
        create = self.client.post(
            "/api/todos/",
            data=json.dumps({"title": "Old Title"}),
            content_type="application/json",
        )
        todo_id = create.json()["id"]

        # Update
        resp = self.client.put(
            f"/api/todos/{todo_id}/",
            data=json.dumps({"title": "New Title"}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["title"], "New Title")


class TC80_PutTodoEmptyTitle(TestCase):
    """TC-80 : PUT /api/todos/<id>/ — update title kosong → 400."""

    def test_put_todo_empty_title(self):
        create = self.client.post(
            "/api/todos/",
            data=json.dumps({"title": "Keep Me"}),
            content_type="application/json",
        )
        todo_id = create.json()["id"]

        resp = self.client.put(
            f"/api/todos/{todo_id}/",
            data=json.dumps({"title": ""}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 400)
        self.assertIn("title cannot be empty", resp.json().get("error", ""))


class TC81_PutTodoCompleted(TestCase):
    """TC-81 : PUT /api/todos/<id>/ — update completed → 200."""

    def test_put_todo_completed(self):
        create = self.client.post(
            "/api/todos/",
            data=json.dumps({"title": "Mark done"}),
            content_type="application/json",
        )
        todo_id = create.json()["id"]

        resp = self.client.put(
            f"/api/todos/{todo_id}/",
            data=json.dumps({"completed": True}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)
        self.assertTrue(resp.json()["completed"])


class TC82_DeleteTodoValid(TestCase):
    """TC-82 : DELETE /api/todos/<id>/ — hapus valid → 200."""

    def test_delete_todo_valid(self):
        create = self.client.post(
            "/api/todos/",
            data=json.dumps({"title": "Delete Me"}),
            content_type="application/json",
        )
        todo_id = create.json()["id"]

        resp = self.client.delete(f"/api/todos/{todo_id}/")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["status"], "deleted")


class TC83_DeleteTodoNotFound(TestCase):
    """TC-83 : DELETE /api/todos/9999/ — ID tidak ditemukan → 404."""

    def test_delete_todo_not_found(self):
        resp = self.client.delete("/api/todos/9999/")
        self.assertEqual(resp.status_code, 404)
        self.assertIn("todo not found", resp.json().get("error", ""))


class TC84_GetTodoNotFound(TestCase):
    """TC-84 : GET /api/todos/9999/ — ID tidak ditemukan → 404."""

    def test_get_todo_not_found(self):
        resp = self.client.get("/api/todos/9999/")
        self.assertEqual(resp.status_code, 404)
        self.assertIn("todo not found", resp.json().get("error", ""))


# ═══════════════════════════════════════════════════════════════════════════
#  GOLD API TESTS  (TC-85 s/d TC-97) — Menggunakan mock yfinance
# ═══════════════════════════════════════════════════════════════════════════

def _mock_yf_ticker(history_df=None, raise_exc=None):
    """Return a mock yf.Ticker() whose .history() returns <history_df>."""
    mock_ticker_cls = MagicMock()
    mock_instance = MagicMock()
    if raise_exc:
        mock_instance.history.side_effect = raise_exc
    else:
        mock_instance.history.return_value = history_df if history_df is not None else _make_yf_dataframe()
    mock_ticker_cls.return_value = mock_instance
    return mock_ticker_cls


class TC85_GoldInfoDefault(TestCase):
    """TC-85 : GET /api/gold/ — default → 200 OK."""

    @patch("api.views.yf", create=True)
    def test_gold_info_default(self, mock_yf_module):
        import api.views as views_mod
        df = _make_yf_dataframe(50)
        mock_yf_module.Ticker.return_value.history.return_value = df

        with patch.dict("sys.modules", {"yfinance": mock_yf_module}):
            resp = self.client.get("/api/gold/")

        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertIn("price", body)
        self.assertIn("ticker", body)


class TC86_GoldInfoCustomTicker(TestCase):
    """TC-86 : GET /api/gold/?ticker=SI=F → 200 OK (Silver)."""

    @patch("api.views.yf", create=True)
    def test_gold_info_custom_ticker(self, mock_yf_module):
        df = _make_yf_dataframe(50, base_price=28.0)
        mock_yf_module.Ticker.return_value.history.return_value = df
        with patch.dict("sys.modules", {"yfinance": mock_yf_module}):
            resp = self.client.get("/api/gold/?ticker=SI=F")

        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertIn("price", body)


class TC87_GoldInfoCustomPeriod(TestCase):
    """TC-87 : GET /api/gold/?period=5d → 200 OK."""

    @patch("api.views.yf", create=True)
    def test_gold_info_custom_period(self, mock_yf_module):
        df = _make_yf_dataframe(50)
        mock_yf_module.Ticker.return_value.history.return_value = df
        with patch.dict("sys.modules", {"yfinance": mock_yf_module}):
            resp = self.client.get("/api/gold/?period=5d")

        self.assertEqual(resp.status_code, 200)


class TC88_GoldHistoryDefault(TestCase):
    """TC-88 : GET /api/gold/history/ — default → 200 OK."""

    @patch("api.views.yf", create=True)
    def test_gold_history_default(self, mock_yf_module):
        df = _make_yf_dataframe(50)
        mock_yf_module.Ticker.return_value.history.return_value = df
        with patch.dict("sys.modules", {"yfinance": mock_yf_module}):
            resp = self.client.get("/api/gold/history/")

        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertIn("points", body)
        self.assertIsInstance(body["points"], list)


class TC89_GoldHistoryCustom(TestCase):
    """TC-89 : GET /api/gold/history/?period=3mo&interval=1d → 200 OK."""

    @patch("api.views.yf", create=True)
    def test_gold_history_custom(self, mock_yf_module):
        df = _make_yf_dataframe(90)
        mock_yf_module.Ticker.return_value.history.return_value = df
        with patch.dict("sys.modules", {"yfinance": mock_yf_module}):
            resp = self.client.get("/api/gold/history/?period=3mo&interval=1d")

        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertIn("points", body)


class TC90_GoldPredictSwing(TestCase):
    """TC-90 : GET /api/gold/predict/ — swing → 200 OK."""

    @patch("api.views.predict_delta", return_value=5.0)
    @patch("api.views.summarize_meta", return_value={"metrics": {}, "trained_at": "2025-01-01"})
    @patch("api.views.build_feature_frame")
    def test_gold_predict_swing(self, mock_bf, mock_meta, mock_pd):
        mock_bf.return_value = (pd.DataFrame({"f1": [1.0]}), ["f1"])

        with patch("api.views.yf", create=True) as mock_yf:
            df = _make_yf_dataframe(200)
            mock_yf.Ticker.return_value.history.return_value = df
            with patch.dict("sys.modules", {"yfinance": mock_yf}):
                resp = self.client.get("/api/gold/predict/")

        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertIn("predicted", body)
        self.assertIn("current", body)


class TC91_GoldPredictIntraday(TestCase):
    """TC-91 : GET /api/gold/predict/intraday/ → 200 OK."""

    @patch("api.views.predict_delta", return_value=2.0)
    @patch("api.views.summarize_meta", return_value={})
    @patch("api.views.build_feature_frame")
    def test_gold_predict_intraday(self, mock_bf, mock_meta, mock_pd):
        mock_bf.return_value = (pd.DataFrame({"f1": [1.0]}), ["f1"])

        with patch("api.views.yf", create=True) as mock_yf:
            df = _make_yf_dataframe(200)
            mock_yf.Ticker.return_value.history.return_value = df
            with patch.dict("sys.modules", {"yfinance": mock_yf}):
                resp = self.client.get("/api/gold/predict/intraday/")

        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertIn("predicted", body)


class TC92_GoldPredictWeekly(TestCase):
    """TC-92 : GET /api/gold/predict/weekly/ → 200 OK."""

    @patch("api.views.predict_delta", return_value=-3.0)
    @patch("api.views.summarize_meta", return_value={})
    @patch("api.views.build_feature_frame")
    def test_gold_predict_weekly(self, mock_bf, mock_meta, mock_pd):
        mock_bf.return_value = (pd.DataFrame({"f1": [1.0]}), ["f1"])

        with patch("api.views.yf", create=True) as mock_yf:
            df = _make_yf_dataframe(200)
            mock_yf.Ticker.return_value.history.return_value = df
            with patch.dict("sys.modules", {"yfinance": mock_yf}):
                resp = self.client.get("/api/gold/predict/weekly/")

        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertIn("predicted", body)


class TC93_PredictionHistory(TestCase):
    """TC-93 : GET /api/gold/predict/history/?mode=swing → 200 OK."""

    @patch("api.views.load_model")
    @patch("api.views.build_feature_frame")
    def test_prediction_history(self, mock_bf, mock_lm):
        n = 50
        features = pd.DataFrame({"f1": np.random.randn(n).astype("float32")})
        enriched = pd.DataFrame({
            "timestamp": pd.date_range("2025-01-01", periods=n, freq="h", tz="UTC"),
            "close": 3200 + np.random.randn(n) * 10,
            "target": np.random.randn(n) * 5,
        })
        mock_bf.return_value = (features, ["f1"], enriched)

        mock_model = MagicMock()
        mock_model.predict.return_value = np.random.randn(n) * 3
        mock_lm.return_value = (mock_model, {"target_mode": "delta"})

        with patch("api.views.yf", create=True) as mock_yf:
            df = _make_yf_dataframe(200)
            mock_yf.Ticker.return_value.history.return_value = df
            with patch.dict("sys.modules", {"yfinance": mock_yf}):
                resp = self.client.get("/api/gold/predict/history/?mode=swing")

        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertIn("rows", body)
        self.assertIn("accuracy", body)


class TC94_PredictionHistoryHeuristic(TestCase):
    """TC-94 : GET /api/gold/predict/history/?strategy=heuristic → 200 OK."""

    @patch("api.views.build_heuristic_history")
    def test_prediction_history_heuristic(self, mock_hh):
        mock_hh.return_value = ([{"timestamp": "2025-01-01", "hit": True}], 75.0)

        with patch("api.views.yf", create=True) as mock_yf:
            df = _make_yf_dataframe(200)
            mock_yf.Ticker.return_value.history.return_value = df
            with patch.dict("sys.modules", {"yfinance": mock_yf}):
                resp = self.client.get("/api/gold/predict/history/?strategy=heuristic")

        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["strategy"], "heuristic")


class TC95_GoldInfoYfinanceError(TestCase):
    """TC-95 : GET /api/gold/ — yfinance error → 502."""

    @patch("api.views.yf", create=True)
    def test_gold_yfinance_error(self, mock_yf_module):
        mock_yf_module.Ticker.return_value.history.return_value = pd.DataFrame()
        with patch.dict("sys.modules", {"yfinance": mock_yf_module}):
            resp = self.client.get("/api/gold/?ticker=INVALID_TICKER")

        self.assertEqual(resp.status_code, 502)
        body = resp.json()
        self.assertIn("error", body)


class TC96_GoldPredictModelMissing(TestCase):
    """TC-96 : GET /api/gold/predict/ — model file missing → 503."""

    @patch("api.views.build_feature_frame", side_effect=FileNotFoundError("model file not found"))
    def test_gold_predict_model_missing(self, mock_bf):
        with patch("api.views.yf", create=True) as mock_yf:
            df = _make_yf_dataframe(200)
            mock_yf.Ticker.return_value.history.return_value = df
            with patch.dict("sys.modules", {"yfinance": mock_yf}):
                resp = self.client.get("/api/gold/predict/")

        self.assertEqual(resp.status_code, 503)
        body = resp.json()
        self.assertEqual(body["error"], "model-missing")


class TC97_GoldPredictInsufficientData(TestCase):
    """TC-97 : GET /api/gold/predict/ — data tidak cukup → 422."""

    @patch("api.views.build_feature_frame", side_effect=ValueError("insufficient history"))
    def test_gold_predict_insufficient(self, mock_bf):
        with patch("api.views.yf", create=True) as mock_yf:
            df = _make_yf_dataframe(10)
            mock_yf.Ticker.return_value.history.return_value = df
            with patch.dict("sys.modules", {"yfinance": mock_yf}):
                resp = self.client.get("/api/gold/predict/")

        self.assertEqual(resp.status_code, 422)
        body = resp.json()
        self.assertEqual(body["error"], "insufficient history")
