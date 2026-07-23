"""
ml/demand_prediction.py — Time-Series Demand Forecasting

Uses a scikit-learn pipeline (Ridge regression + polynomial features)
to forecast daily registration volumes for the remaining collection window.

Usage:
    from demand_prediction import DemandPredictor
    predictor = DemandPredictor('ml/models')
    forecast  = predictor.forecast(daily_trend_data)

Training:
    python ml/demand_prediction.py --train
"""

import json
import os
import argparse
import numpy as np
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional

try:
    from sklearn.linear_model import Ridge
    from sklearn.preprocessing import PolynomialFeatures
    from sklearn.pipeline import Pipeline
    from sklearn.preprocessing import StandardScaler
    import joblib
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False
    print("[DemandPredictor] scikit-learn not installed. Using naive forecast.")


class DemandPredictor:
    """Predict daily registration demand for the remaining window."""

    MODEL_FILENAME = 'demand_model.pkl'

    def __init__(self, models_dir: str):
        self._models_dir = models_dir
        self._model: Optional[Any] = None
        self._load_model()

    # ── Public API ────────────────────────────────────────────

    def forecast(
        self,
        historical: List[Dict[str, Any]],
        days_ahead: int = 7,
    ) -> List[Dict[str, Any]]:
        """
        Generate a forecast for the next `days_ahead` days.

        :param historical: List of {'date': 'YYYY-MM-DD', 'count': int}
        :param days_ahead: Number of future days to predict
        :returns: List of {'date': 'YYYY-MM-DD', 'predicted': float, 'lower': float, 'upper': float}
        """
        if not historical:
            return []

        X, y = self._build_features(historical)

        if self._model and SKLEARN_AVAILABLE:
            future_X  = np.arange(len(historical), len(historical) + days_ahead).reshape(-1, 1)
            predicted  = self._model.predict(future_X)
        else:
            # Naive: 7-day rolling average
            avg       = np.mean([d['count'] for d in historical[-7:]]) if len(historical) >= 7 else np.mean([d['count'] for d in historical])
            predicted = np.full(days_ahead, avg)

        last_date  = datetime.strptime(historical[-1]['date'], '%Y-%m-%d')
        result = []
        for i, pred in enumerate(predicted):
            date  = last_date + timedelta(days=i + 1)
            count = max(0.0, float(pred))
            result.append({
                'date':      date.strftime('%Y-%m-%d'),
                'predicted': round(count, 1),
                'lower':     round(max(0, count * 0.75), 1),
                'upper':     round(count * 1.25, 1),
            })

        return result

    def train(self, historical: List[Dict[str, Any]]) -> None:
        """Fit and save the demand model."""
        if not SKLEARN_AVAILABLE:
            raise RuntimeError("scikit-learn is required for training.")

        X, y = self._build_features(historical)
        model = Pipeline([
            ('poly',    PolynomialFeatures(degree=3, include_bias=False)),
            ('scaler',  StandardScaler()),
            ('ridge',   Ridge(alpha=1.0)),
        ])
        model.fit(X, y)
        self._model = model
        self._save_model()
        print(f"[DemandPredictor] Model trained on {len(historical)} samples.")

    # ── Internal ──────────────────────────────────────────────

    def _build_features(self, historical):
        X = np.arange(len(historical)).reshape(-1, 1).astype(float)
        y = np.array([d['count'] for d in historical], dtype=float)
        return X, y

    def _load_model(self) -> None:
        if not SKLEARN_AVAILABLE:
            return
        path = os.path.join(self._models_dir, self.MODEL_FILENAME)
        if os.path.exists(path):
            self._model = joblib.load(path)

    def _save_model(self) -> None:
        os.makedirs(self._models_dir, exist_ok=True)
        path = os.path.join(self._models_dir, self.MODEL_FILENAME)
        joblib.dump(self._model, path)
        print(f"[DemandPredictor] Model saved → {path}")


# ── CLI ───────────────────────────────────────────────────────

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='EventPassIQ Demand Predictor')
    parser.add_argument('--train', action='store_true', help='Train the model from processed_data.json')
    parser.add_argument('--forecast', type=int, default=7, help='Days ahead to forecast')
    args = parser.parse_args()

    base      = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    data_path = os.path.join(base, 'data', 'processed_data.json')
    models_dir = os.path.join(base, 'ml', 'models')

    with open(data_path) as f:
        data = json.load(f)

    trend     = data.get('dailyTrend', [])
    predictor = DemandPredictor(models_dir)

    if args.train:
        predictor.train(trend)

    forecast = predictor.forecast(trend, days_ahead=args.forecast)
    print(json.dumps(forecast, indent=2))
