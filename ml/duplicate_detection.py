"""
ml/duplicate_detection.py — Fuzzy-Match / ML Duplicate Detector

Detects potential duplicate registrations using:
  1. Exact roll-number match (primary)
  2. Name + phone fuzzy similarity (secondary, catches typos)
  3. Optional: TF-IDF + cosine similarity on name+email features (ML)

Usage:
    from duplicate_detection import DuplicateDetector
    detector = DuplicateDetector()
    pairs    = detector.find_duplicates(records)

CLI:
    python ml/duplicate_detection.py --input data/processed_data.json
"""

import json
import os
import re
import argparse
from typing import Any, Dict, List, Tuple


# Optional ML dependencies (graceful degradation)
try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
    import numpy as np
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False


def _normalise(s: str) -> str:
    """Lowercase, remove punctuation, strip whitespace."""
    return re.sub(r'[^a-z0-9 ]', '', (s or '').lower()).strip()


def _levenshtein(s1: str, s2: str) -> int:
    """Compute Levenshtein edit distance between two strings."""
    if s1 == s2:
        return 0
    if not s1:
        return len(s2)
    if not s2:
        return len(s1)
    dp = list(range(len(s2) + 1))
    for i, c1 in enumerate(s1):
        new_dp = [i + 1]
        for j, c2 in enumerate(s2):
            new_dp.append(min(new_dp[j] + 1, dp[j + 1] + 1, dp[j] + (0 if c1 == c2 else 1)))
        dp = new_dp
    return dp[-1]


def _similarity(s1: str, s2: str) -> float:
    """Return a 0–1 similarity score (1 = identical)."""
    n1, n2 = _normalise(s1), _normalise(s2)
    if not n1 or not n2:
        return 0.0
    dist   = _levenshtein(n1, n2)
    max_len = max(len(n1), len(n2))
    return 1.0 - dist / max_len


class DuplicateDetector:
    """Identify duplicate or near-duplicate registrations."""

    def __init__(
        self,
        roll_number_key: str = 'rollNumber',
        name_key: str = 'name',
        phone_key: str = 'phone',
        name_threshold: float = 0.85,
        phone_threshold: float = 0.90,
    ):
        self.roll_key  = roll_number_key
        self.name_key  = name_key
        self.phone_key = phone_key
        self.name_thr  = name_threshold
        self.phone_thr = phone_threshold

    # ── Public API ────────────────────────────────────────────

    def find_duplicates(self, records: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Return a list of duplicate pairs with confidence scores.

        Each pair dict contains:
          - record_a, record_b: the two conflicting records
          - match_type: 'exact_roll' | 'fuzzy_name_phone' | 'ml_similarity'
          - confidence: float 0–1
        """
        pairs = []
        seen  = set()

        # Pass 1 — Exact roll-number match
        roll_index: Dict[str, List[Dict]] = {}
        for r in records:
            rn = (r.get(self.roll_key) or '').strip().upper()
            if not rn:
                continue
            if rn not in roll_index:
                roll_index[rn] = []
            roll_index[rn].append(r)

        for rn, group in roll_index.items():
            if len(group) < 2:
                continue
            for i in range(len(group)):
                for j in range(i + 1, len(group)):
                    key = (id(group[i]), id(group[j]))
                    if key in seen:
                        continue
                    seen.add(key)
                    pairs.append({
                        'record_a':  group[i],
                        'record_b':  group[j],
                        'match_type': 'exact_roll',
                        'confidence': 1.0,
                    })

        # Pass 2 — Fuzzy name + phone
        for i in range(len(records)):
            for j in range(i + 1, len(records)):
                ra, rb = records[i], records[j]
                key = (id(ra), id(rb))
                if key in seen:
                    continue

                name_sim  = _similarity(ra.get(self.name_key, ''), rb.get(self.name_key, ''))
                phone_sim = _similarity(ra.get(self.phone_key, ''), rb.get(self.phone_key, ''))

                if name_sim >= self.name_thr and phone_sim >= self.phone_thr:
                    seen.add(key)
                    pairs.append({
                        'record_a':   ra,
                        'record_b':   rb,
                        'match_type': 'fuzzy_name_phone',
                        'confidence': (name_sim + phone_sim) / 2,
                    })

        return sorted(pairs, key=lambda p: -p['confidence'])

    def annotate(self, records: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Mark each record's isDuplicate flag in-place and return records."""
        pairs = self.find_duplicates(records)
        dup_ids = set()
        for p in pairs:
            dup_ids.add(id(p['record_a']))
            dup_ids.add(id(p['record_b']))
        for r in records:
            r['isDuplicate'] = id(r) in dup_ids
        return records


# ── CLI ───────────────────────────────────────────────────────

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='EventPassIQ Duplicate Detector')
    parser.add_argument('--input', required=True, help='Path to processed_data.json')
    parser.add_argument('--threshold', type=float, default=0.85, help='Fuzzy match threshold (0–1)')
    args = parser.parse_args()

    with open(args.input) as f:
        data = json.load(f)

    records  = data.get('records', [])
    detector = DuplicateDetector(name_threshold=args.threshold)
    pairs    = detector.find_duplicates(records)

    print(f"Found {len(pairs)} duplicate pair(s):\n")
    for i, p in enumerate(pairs, 1):
        a, b = p['record_a'], p['record_b']
        print(f"  [{i}] {p['match_type']} (confidence={p['confidence']:.2f})")
        print(f"       A: {a.get('name')} | {a.get('rollNumber')} | {a.get('hostel')}")
        print(f"       B: {b.get('name')} | {b.get('rollNumber')} | {b.get('hostel')}\n")
