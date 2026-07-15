#!/usr/bin/env python3
"""Validasi baseline teknis absensi dan lembur Mei 2026 tanpa menampilkan data pribadi."""

from __future__ import annotations

import hashlib
import json
import sys
import warnings
from collections import Counter
from datetime import date, datetime
from pathlib import Path
from typing import Any

from openpyxl import load_workbook


REPO_ROOT = Path(__file__).resolve().parents[2]
ATTENDANCE_FILE = REPO_ROOT / "REFERENCE" / "Absensi Outsource Mei 2026 (1).xlsx"
OVERTIME_FILE = REPO_ROOT / "REFERENCE" / "LEMBUR 05-MEI 2026 PT CKB DM ke P Handoyo.xlsx"

EXPECTED = {
    "attendance_sha256": "908b80866922ad82543357eb6278e665ee1320f23944e48aa9c3d4a9d7127e4e",
    "overtime_sha256": "a814ba9d946245c2aae6d7058bd005ea37f29db9807312a595be52676dbaa7f4",
    "attendance_rows": 1340,
    "attendance_workers": 77,
    "attendance_complete": 1165,
    "attendance_missing_in": 44,
    "attendance_missing_out": 131,
    "attendance_named_workers": 21,
    "recipients": 60,
    "primary_detail_rows": 778,
    "overtime_formulas": 7323,
    "overtime_total": 75631875,
    "transport_total": 900000,
    "meal_total": 1790000,
    "adjustment_total": -45621,
    "accepted_total": 78276254,
    "car_total": 55811834,
    "ckb_total": 22464420,
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def missing(value: Any) -> bool:
    return str(value or "").strip() in {"", "-"}


def attendance_summary(workbook: Any) -> dict[str, Any]:
    worksheet = workbook["Sheet1 (2)"]
    counters: Counter[str] = Counter()
    workers = set()
    rows = 0
    for row in worksheet.iter_rows(values_only=True):
        worker = str(row[0] or "").strip()
        if not worker:
            continue
        rows += 1
        workers.add(worker)
        missing_in = str(row[2] or "").strip().upper() != "IN" or missing(row[3])
        missing_out = str(row[4] or "").strip().upper() != "OUT" or missing(row[5])
        if missing_in and missing_out:
            counters["missing_both"] += 1
        elif missing_in:
            counters["missing_in"] += 1
        elif missing_out:
            counters["missing_out"] += 1
        else:
            counters["complete"] += 1

    named_workers = set()
    for sheet_name, name_column in (("Sheet3", 8), ("Sheet2", 7)):
        source = workbook[sheet_name]
        for row_number in range(1, source.max_row + 1):
            worker = str(source.cell(row_number, 1).value or "").strip()
            name = source.cell(row_number, name_column).value
            if worker and isinstance(name, str) and name.strip():
                named_workers.add(worker)

    return {
        "source_sheet": worksheet.title,
        "rows": rows,
        "workers": len(workers),
        "complete": counters["complete"],
        "missing_in": counters["missing_in"],
        "missing_out": counters["missing_out"],
        "missing_both": counters["missing_both"],
        "named_workers": len(named_workers),
    }


def is_may_2026(value: Any) -> bool:
    return isinstance(value, (date, datetime)) and value.strftime("%Y-%m") == "2026-05"


def overtime_summary(formula_workbook: Any, value_workbook: Any) -> dict[str, Any]:
    formula_count = sum(
        1
        for worksheet in formula_workbook.worksheets
        for row in worksheet.iter_rows()
        for cell in row
        if isinstance(cell.value, str) and cell.value.startswith("=")
    )
    formula_errors: Counter[str] = Counter()
    error_locations = []
    for worksheet in value_workbook.worksheets:
        for row in worksheet.iter_rows():
            for cell in row:
                if isinstance(cell.value, str) and cell.value.startswith("#"):
                    formula_errors[cell.value] += 1
                    error_locations.append(f"{worksheet.title}!{cell.coordinate}")

    detail_counts = {
        sheet_name: sum(1 for row in range(1, value_workbook[sheet_name].max_row + 1) if is_may_2026(value_workbook[sheet_name].cell(row, 5).value))
        for sheet_name in ("RINCIAN  LEMBUR   CKB -DM", "RINCIAN  LMBR OUTSOU CAR")
    }
    recap = value_workbook["REKAP CKB-DM DATA ASLI"]
    recipients = sum(1 for row in range(5, 67) if recap.cell(row, 2).value not in (None, "", "TOTAL"))
    return {
        "sheet_count": len(value_workbook.sheetnames),
        "formula_count": formula_count,
        "cached_formula_errors": dict(formula_errors),
        "error_locations": error_locations,
        "recipients": recipients,
        "primary_detail_rows": sum(detail_counts.values()),
        "primary_detail_by_sheet": detail_counts,
        "control_totals": {
            "overtime": recap["E67"].value,
            "transport": recap["F67"].value,
            "meal": recap["G67"].value,
            "adjustment": recap["H67"].value,
            "accepted": recap["I67"].value,
            "car": recap["K67"].value,
            "ckb": recap["L67"].value,
        },
    }


def main() -> int:
    warnings.filterwarnings("ignore", message="Cell .* is marked as a date")
    attendance = load_workbook(ATTENDANCE_FILE, data_only=True, read_only=False)
    overtime_formula = load_workbook(OVERTIME_FILE, data_only=False, read_only=False)
    overtime_value = load_workbook(OVERTIME_FILE, data_only=True, read_only=False)
    attendance_data = attendance_summary(attendance)
    overtime_data = overtime_summary(overtime_formula, overtime_value)
    totals = overtime_data["control_totals"]
    actual = {
        "attendance_sha256": sha256(ATTENDANCE_FILE),
        "overtime_sha256": sha256(OVERTIME_FILE),
        "attendance_rows": attendance_data["rows"],
        "attendance_workers": attendance_data["workers"],
        "attendance_complete": attendance_data["complete"],
        "attendance_missing_in": attendance_data["missing_in"],
        "attendance_missing_out": attendance_data["missing_out"],
        "attendance_named_workers": attendance_data["named_workers"],
        "recipients": overtime_data["recipients"],
        "primary_detail_rows": overtime_data["primary_detail_rows"],
        "overtime_formulas": overtime_data["formula_count"],
        "overtime_total": totals["overtime"],
        "transport_total": totals["transport"],
        "meal_total": totals["meal"],
        "adjustment_total": totals["adjustment"],
        "accepted_total": totals["accepted"],
        "car_total": totals["car"],
        "ckb_total": totals["ckb"],
    }
    checks = [
        {"name": name, "expected": expected, "actual": actual[name], "passed": actual[name] == expected}
        for name, expected in EXPECTED.items()
    ]
    result = {
        "baseline": "outsource-overtime-2026-05-v1",
        "contains_personal_data": False,
        "attendance": attendance_data,
        "overtime": overtime_data,
        "checks": checks,
        "status": "passed" if all(check["passed"] for check in checks) else "failed",
    }
    print(json.dumps(result, indent=2, ensure_ascii=True, default=str))
    return 0 if result["status"] == "passed" else 1


if __name__ == "__main__":
    sys.exit(main())
