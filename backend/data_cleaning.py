"""
backend/data_cleaning.py — CSV Ingestion, Dedup & Normalisation Pipeline

Reads registrations.csv, cleans and normalises each row,
detects duplicate roll numbers, and writes processed_data.json.

Usage (standalone):
    python data_cleaning.py

Usage (from Flask refresh endpoint):
    from data_cleaning import DataCleaner
    DataCleaner('data/registrations.csv', 'data/processed_data.json').run()
"""

import csv
import json
import os
import re
from datetime import datetime
from collections import defaultdict
from typing import Any, Dict, List, Optional, Tuple


PASS_TYPE_MAP = {
    'combo':       'Combo',
    'green + blue': 'Combo',
    'blue + green': 'Combo',
    'both':        'Combo',
    'blue':        'Blue',
    'neon green':  'Green',
    'green':       'Green',
}

KNOWN_HOSTELS = {
    'h-1', 'h-2', 'h-3', 'h-4', 'h-5',
    'h-6', 'h-7', 'h-8', 'h-9', 'h-10',
    'h1',  'h2',  'h3',  'h4',  'h5',
    'h6',  'h7',  'h8',  'h9',  'h10',
    'day scholar', 'day-scholar',
}


class DataCleaner:

    def __init__(self, csv_path: str, output_path: str):
        self._csv  = csv_path
        self._out  = output_path

    # ── Entry Point ───────────────────────────────────────────

    def run(self) -> Dict[str, Any]:
        raw     = self._read_csv()
        records = [self._clean_row(r, i) for i, r in enumerate(raw)]
        records = self._flag_duplicates(records)

        summary = self._compute_summary(records)
        output  = {
            'meta': {
                'generated':       datetime.utcnow().isoformat() + 'Z',
                'source':          os.path.basename(self._csv),
                'totalRows':       len(records),
                'cleanRows':       sum(1 for r in records if r['isClean']),
                'duplicatePairs':  summary['duplicatePairs'],
                'unreadableHostel': sum(1 for r in records if not r['hostelParsed']),
            },
            'summary': summary,
            'passTypeCounts': self._count_by(records, 'passType'),
            'hostelCounts':   self._count_by(records, 'hostel'),
            'hostelRevenue':  self._revenue_by(records, 'hostel'),
            'dailyTrend':     self._daily_trend(records),
            'duplicates':     self._get_duplicate_pairs(records),
            'records':        records,
        }

        with open(self._out, 'w', encoding='utf-8') as f:
            json.dump(output, f, ensure_ascii=False, indent=2)

        print(f"[DataCleaner] Processed {len(records)} rows → {self._out}")
        return {'rows': len(records)}

    # ── CSV Reading ───────────────────────────────────────────

    def _read_csv(self) -> List[Dict[str, str]]:
        with open(self._csv, newline='', encoding='utf-8-sig') as f:
            reader = csv.DictReader(f)
            return list(reader)

    # ── Row Cleaning ──────────────────────────────────────────

    def _clean_row(self, raw: Dict[str, str], idx: int) -> Dict[str, Any]:
        hostel, hostel_parsed = self._parse_hostel(raw.get('Hostel', ''))
        pass_type = self._parse_pass_type(raw.get('PassType', ''))
        wristband_count = 2 if pass_type == 'Combo' else 1 if pass_type in ('Blue', 'Green') else None

        try:
            amount = float(raw.get('Amount', 0) or 0)
        except ValueError:
            amount = 0.0

        return {
            'id':             idx + 1,
            'timestamp':      raw.get('Timestamp', ''),
            'name':           raw.get('Name', '').strip(),
            'email':          raw.get('Email', '').strip().lower(),
            'phone':          re.sub(r'\D', '', raw.get('Phone', '')),
            'rollNumber':     raw.get('RollNumber', '').strip().upper(),
            'hostel':         hostel,
            'hostelParsed':   hostel_parsed,
            'room':           raw.get('Room', '').strip(),
            'passType':       pass_type,
            'amount':         amount,
            'wristbandCount': wristband_count,
            'paymentRef':     raw.get('PaymentRef', '').strip(),
            'notes':          raw.get('Notes', '').strip(),
            'isDuplicate':    False,
            'isClean':        True,
        }

    def _parse_hostel(self, raw: str) -> Tuple[str, bool]:
        normalized = raw.strip().lower()
        if normalized in KNOWN_HOSTELS:
            return raw.strip().upper().replace('H-', 'H-'), True
        # Try to extract H-N pattern
        m = re.search(r'h[\s\-]?(\d+)', normalized)
        if m:
            return f'H-{m.group(1)}', True
        if 'day' in normalized and 'scholar' in normalized:
            return 'Day Scholar', True
        return raw.strip() or '?', False

    def _parse_pass_type(self, raw: str) -> Optional[str]:
        normalized = raw.strip().lower()
        for key, value in PASS_TYPE_MAP.items():
            if key in normalized:
                return value
        return None

    # ── Duplicate Detection ───────────────────────────────────

    def _flag_duplicates(self, records: List[Dict]) -> List[Dict]:
        roll_index: Dict[str, List[int]] = defaultdict(list)
        for i, r in enumerate(records):
            rn = r.get('rollNumber')
            if rn:
                roll_index[rn].append(i)
        for indices in roll_index.values():
            if len(indices) > 1:
                for i in indices:
                    records[i]['isDuplicate'] = True
                    records[i]['isClean']     = False
        return records

    # ── Aggregations ──────────────────────────────────────────

    def _compute_summary(self, records: List[Dict]) -> Dict[str, Any]:
        total    = len(records)
        clean    = sum(1 for r in records if r['isClean'])
        combos   = sum(1 for r in records if r['passType'] == 'Combo')
        revenue  = sum(r['amount'] for r in records)
        wbands   = sum(r['wristbandCount'] or 0 for r in records)
        dup_pairs = len(self._get_duplicate_pairs(records))

        return {
            'totalRegistrations':  total,
            'totalWristbands':     wbands,
            'totalRevenue':        revenue,
            'averageOrderValue':   round(revenue / total, 2) if total else 0,
            'dataQualityScore':    round(clean / total * 100, 1) if total else 0,
            'duplicateRate':       round(dup_pairs * 2 / total * 100, 1) if total else 0,
            'duplicatePairs':      dup_pairs,
            'comboPercent':        round(combos / total * 100, 1) if total else 0,
            'hostelerShare':       round(
                sum(1 for r in records if r['hostel'] not in ('Day Scholar', '?')) / total * 100, 1
            ) if total else 0,
        }

    def _count_by(self, records: List[Dict], key: str) -> Dict[str, int]:
        counts: Dict[str, int] = defaultdict(int)
        for r in records:
            counts[r.get(key) or 'Unknown'] += 1
        return dict(sorted(counts.items(), key=lambda x: -x[1]))

    def _revenue_by(self, records: List[Dict], key: str) -> Dict[str, float]:
        rev: Dict[str, float] = defaultdict(float)
        for r in records:
            rev[r.get(key) or 'Unknown'] += r.get('amount', 0)
        return dict(sorted(rev.items(), key=lambda x: -x[1]))

    def _daily_trend(self, records: List[Dict]) -> List[Dict[str, Any]]:
        counts: Dict[str, int] = defaultdict(int)
        for r in records:
            ts = r.get('timestamp', '')
            date = ts[:10] if ts else 'unknown'
            counts[date] += 1
        return [{'date': d, 'count': c} for d, c in sorted(counts.items())]

    def _get_duplicate_pairs(self, records: List[Dict]) -> List[Dict]:
        roll_index: Dict[str, List] = defaultdict(list)
        for r in records:
            rn = r.get('rollNumber')
            if rn:
                roll_index[rn].append(r)
        return [
            {'rollNumber': rn, 'count': len(rows), 'records': rows}
            for rn, rows in roll_index.items()
            if len(rows) > 1
        ]


# ── CLI ───────────────────────────────────────────────────────

if __name__ == '__main__':
    base   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    csv_p  = os.path.join(base, 'data', 'registrations.csv')
    json_p = os.path.join(base, 'data', 'processed_data.json')
    DataCleaner(csv_p, json_p).run()
