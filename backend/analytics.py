"""
backend/analytics.py — Aggregation & Analytics Engine

Reads processed_data.json and provides aggregation helpers
for the Flask API layer. All heavy computation is done here,
keeping app.py thin.
"""

import json
import os
from typing import Optional, List, Dict, Any


class Analytics:
    """Load and query processed registration data."""

    def __init__(self, json_path: str):
        self._path = json_path
        self._data: Dict[str, Any] = {}
        self._reload()

    # ── Public API ────────────────────────────────────────────

    def get_summary(self) -> Dict[str, Any]:
        """Return the top-level summary dict."""
        return {
            'meta':    self._data.get('meta', {}),
            'summary': self._data.get('summary', {}),
            'passTypeCounts': self._data.get('passTypeCounts', {}),
            'hostelCounts':   self._data.get('hostelCounts', {}),
            'hostelRevenue':  self._data.get('hostelRevenue', {}),
        }

    def get_records(
        self,
        hostel: Optional[str] = None,
        pass_type: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Return records, optionally filtered."""
        records = self._data.get('records', [])
        if hostel:
            records = [r for r in records if r.get('hostel') == hostel]
        if pass_type:
            records = [
                r for r in records
                if pass_type.lower() in (r.get('passType') or '').lower()
            ]
        return records

    def find_by_roll(self, roll_number: str) -> Optional[Dict[str, Any]]:
        """Find a registration by roll number (case-insensitive)."""
        rn = roll_number.lower()
        for r in self._data.get('records', []):
            if (r.get('rollNumber') or '').lower() == rn:
                return r
        return None

    def get_duplicates(self) -> List[Dict[str, Any]]:
        """Return all duplicate roll-number entries."""
        return self._data.get('duplicates', [])

    def get_daily_trend(self) -> List[Dict[str, Any]]:
        """Return the daily registration trend array."""
        return self._data.get('dailyTrend', [])

    # ── Internal ──────────────────────────────────────────────

    def _reload(self) -> None:
        if os.path.exists(self._path):
            with open(self._path, encoding='utf-8') as f:
                self._data = json.load(f)
        else:
            self._data = {}
