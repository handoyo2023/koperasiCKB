#!/usr/bin/env python3
"""Validasi baseline teknis workbook absensi dan lembur Juni 2025."""

from __future__ import annotations

import hashlib
import json
import re
import sys
import warnings
from collections import Counter
from datetime import date, datetime
from pathlib import Path
from typing import Any

from openpyxl import load_workbook


REPO_ROOT = Path(__file__).resolve().parents[2]
ATTENDANCE_FILE = REPO_ROOT / "REFERENCE" / "Rekap Absen Outsource - JUNI 2025.xlsx"
OVERTIME_FILE = REPO_ROOT / "REFERENCE" / "LEMBUR 06- JUNI 2025 PT CKB DM .xlsx"

EXPECTED = {
    "attendance_sha256": "c8cf9d3a788870d6c73d185ddce860a981e700c2458a9dfc9a865f1c8a2709b3",
    "overtime_sha256": "cf04442e8ace826b06e335d91f30388e37b625945448c2ce4c4876903288fa78",
    "attendance_rows": 1430,
    "attendance_workers": 77,
    "attendance_complete": 1307,
    "attendance_missing_in": 48,
    "attendance_missing_out": 75,
    "attendance_subset_rows": 642,
    "attendance_subset_workers": 32,
    "recipients": 57,
    "primary_detail_rows": 837,
    "car_allocation_rows": 47,
    "overtime_formulas": 8389,
    "overtime_total": 75265994,
    "transport_total": 675000,
    "meal_total": 1850000,
    "adjustment_total": -842500,
    "accepted_total": 76948494,
    "fund_request_total": 61479523,
}

PRIMARY_DETAIL_SHEETS = {
    "RINCIAN  LEMBUR   CKB -DM": 360,
    "RINCIAN  LMBR OUTSOU CARASL (2)": 473,
    "RINCIAN  pjam driver RIAN ARI": 4,
}
CAR_ALLOCATION_SHEET = "CAT RINC  LBR DIBYR CAR TEH (3)"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def attendance_date(value: Any) -> date | None:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    try:
        return datetime.strptime(str(value).strip(), "%d/%m/%Y").date()
    except (TypeError, ValueError):
        return None


def is_missing(value: Any) -> bool:
    return str(value or "").strip() in {"", "-"}


def normalized_worker_id(value: Any) -> str | None:
    candidate = str(value or "").strip()
    if candidate.endswith(".0"):
        candidate = candidate[:-2]
    return candidate if re.fullmatch(r"8\d{4}", candidate) else None


def attendance_summary(workbook: Any) -> dict[str, Any]:
    result: dict[str, Any] = {"sheets": {}}
    key_sets: dict[str, set[tuple[str, str, str, str]]] = {}
    worker_sets: dict[str, set[str]] = {}

    for worksheet in workbook.worksheets:
        counters: Counter[str] = Counter()
        keys: set[tuple[str, str, str, str]] = set()
        workers: set[str] = set()
        rows = 0

        for row_number in range(1, worksheet.max_row + 1):
            parsed_date = attendance_date(worksheet.cell(row_number, 2).value)
            if parsed_date is None or parsed_date.strftime("%Y-%m") != "2025-06":
                continue

            rows += 1
            worker_id = str(worksheet.cell(row_number, 1).value or "").strip()
            workers.add(worker_id)
            in_label = str(worksheet.cell(row_number, 3).value or "").strip().upper()
            in_time = worksheet.cell(row_number, 4).value
            out_label = str(worksheet.cell(row_number, 5).value or "").strip().upper()
            out_time = worksheet.cell(row_number, 6).value
            missing_in = in_label != "IN" or is_missing(in_time)
            missing_out = out_label != "OUT" or is_missing(out_time)

            if missing_in and missing_out:
                counters["missing_both"] += 1
            elif missing_in:
                counters["missing_in"] += 1
            elif missing_out:
                counters["missing_out"] += 1
            else:
                counters["complete"] += 1

            keys.add((worker_id, parsed_date.isoformat(), str(in_time), str(out_time)))

        key_sets[worksheet.title] = keys
        worker_sets[worksheet.title] = workers
        result["sheets"][worksheet.title] = {
            "rows": rows,
            "workers": len(workers),
            "unique_rows": len(keys),
            "complete": counters["complete"],
            "missing_in": counters["missing_in"],
            "missing_out": counters["missing_out"],
            "missing_both": counters["missing_both"],
        }

    raw = key_sets["Sheet1"]
    subset = key_sets["Sheet2"] | key_sets["Sheet1 (2)"]
    result["subset"] = {
        "rows": len(subset),
        "workers": len(worker_sets["Sheet2"] | worker_sets["Sheet1 (2)"]),
        "rows_already_in_raw": len(subset & raw),
        "rows_not_in_raw": len(subset - raw),
    }
    return result


def count_june_dates(worksheet: Any) -> int:
    total = 0
    for row_number in range(1, worksheet.max_row + 1):
        value = worksheet.cell(row_number, 5).value
        if isinstance(value, datetime) and value.strftime("%Y-%m") == "2025-06":
            total += 1
        elif isinstance(value, date) and value.strftime("%Y-%m") == "2025-06":
            total += 1
    return total


def overtime_summary(formula_workbook: Any, value_workbook: Any) -> dict[str, Any]:
    formula_count = 0
    formula_errors: Counter[str] = Counter()
    explicit_ids: set[str] = set()

    for worksheet in formula_workbook.worksheets:
        for row in worksheet.iter_rows():
            for cell in row:
                if isinstance(cell.value, str) and cell.value.startswith("="):
                    formula_count += 1

    for worksheet in value_workbook.worksheets:
        for row in worksheet.iter_rows():
            for cell in row:
                if isinstance(cell.value, str) and cell.value.startswith("#"):
                    formula_errors[cell.value] += 1
                worker_id = normalized_worker_id(cell.value)
                if worker_id:
                    explicit_ids.add(worker_id)

    recap = value_workbook["REKAP CKB-DM DATA ASLI"]
    fund_request = value_workbook[" PD CKB DM "]
    recipients = sum(1 for row_number in range(6, 63) if recap.cell(row_number, 2).value not in (None, ""))
    detail_counts = {
        sheet_name: count_june_dates(value_workbook[sheet_name])
        for sheet_name in PRIMARY_DETAIL_SHEETS
    }

    return {
        "sheet_count": len(value_workbook.sheetnames),
        "hidden_sheets": [
            worksheet.title for worksheet in value_workbook.worksheets if worksheet.sheet_state != "visible"
        ],
        "formula_count": formula_count,
        "cached_formula_errors": dict(sorted(formula_errors.items())),
        "recipients": recipients,
        "primary_detail_rows": sum(detail_counts.values()),
        "primary_detail_by_sheet": detail_counts,
        "car_allocation_rows": count_june_dates(value_workbook[CAR_ALLOCATION_SHEET]),
        "explicit_worker_ids": len(explicit_ids),
        "control_totals": {
            "overtime": recap["E64"].value,
            "transport": recap["F64"].value,
            "meal": recap["G64"].value,
            "adjustment": recap["H64"].value,
            "accepted": recap["I64"].value,
            "fund_request": fund_request["H56"].value,
            "opening_sheet_fund_request": value_workbook["Sheet1"]["F10"].value,
        },
    }


def build_checks(summary: dict[str, Any]) -> list[dict[str, Any]]:
    attendance = summary["attendance"]
    overtime = summary["overtime"]
    raw = attendance["sheets"]["Sheet1"]
    totals = overtime["control_totals"]
    actual = {
        "attendance_sha256": summary["inputs"]["attendance"]["sha256"],
        "overtime_sha256": summary["inputs"]["overtime"]["sha256"],
        "attendance_rows": raw["rows"],
        "attendance_workers": raw["workers"],
        "attendance_complete": raw["complete"],
        "attendance_missing_in": raw["missing_in"],
        "attendance_missing_out": raw["missing_out"],
        "attendance_subset_rows": attendance["subset"]["rows"],
        "attendance_subset_workers": attendance["subset"]["workers"],
        "recipients": overtime["recipients"],
        "primary_detail_rows": overtime["primary_detail_rows"],
        "car_allocation_rows": overtime["car_allocation_rows"],
        "overtime_formulas": overtime["formula_count"],
        "overtime_total": totals["overtime"],
        "transport_total": totals["transport"],
        "meal_total": totals["meal"],
        "adjustment_total": totals["adjustment"],
        "accepted_total": totals["accepted"],
        "fund_request_total": totals["fund_request"],
    }
    return [
        {"name": name, "expected": expected, "actual": actual[name], "passed": actual[name] == expected}
        for name, expected in EXPECTED.items()
    ]


def main() -> int:
    missing = [str(path) for path in (ATTENDANCE_FILE, OVERTIME_FILE) if not path.exists()]
    if missing:
        print(json.dumps({"status": "failed", "missing_files": missing}, indent=2))
        return 1

    warnings.filterwarnings("ignore", message="Cell .* is marked as a date")
    attendance_workbook = load_workbook(ATTENDANCE_FILE, data_only=True, read_only=False)
    overtime_formula_workbook = load_workbook(OVERTIME_FILE, data_only=False, read_only=False)
    overtime_value_workbook = load_workbook(OVERTIME_FILE, data_only=True, read_only=False)

    summary = {
        "baseline": "outsource-overtime-2025-06-v1",
        "contains_personal_data": False,
        "inputs": {
            "attendance": {"file": ATTENDANCE_FILE.name, "sha256": sha256(ATTENDANCE_FILE)},
            "overtime": {"file": OVERTIME_FILE.name, "sha256": sha256(OVERTIME_FILE)},
        },
        "attendance": attendance_summary(attendance_workbook),
        "overtime": overtime_summary(overtime_formula_workbook, overtime_value_workbook),
    }
    summary["checks"] = build_checks(summary)
    summary["status"] = "passed" if all(check["passed"] for check in summary["checks"]) else "failed"
    print(json.dumps(summary, indent=2, ensure_ascii=True, default=str))
    return 0 if summary["status"] == "passed" else 1


if __name__ == "__main__":
    sys.exit(main())
