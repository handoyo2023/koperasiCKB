#!/usr/bin/env python3
"""Verifikasi snapshot API lembur Mei 2026 terhadap workbook sumber."""

from __future__ import annotations

import importlib.util
import json
import sys
import urllib.request
from pathlib import Path
from typing import Any


TOOLS_DIR = Path(__file__).resolve().parent
SPEC = importlib.util.spec_from_file_location("overtime_importer", TOOLS_DIR / "import_overtime_review_may_2026.py")
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("Importer lembur tidak dapat dimuat.")
IMPORTER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(IMPORTER)


def get_review(token: str) -> dict[str, Any]:
    request = urllib.request.Request(
        f"{IMPORTER.API_BASE}/outsource/overtime-review?period=2026-05",
        headers={"Authorization": f"Bearer {token}"},
    )
    with urllib.request.urlopen(request, timeout=120) as response:
        return json.load(response)["data"]


def close(left: Any, right: Any) -> bool:
    return abs(float(left or 0) - float(right or 0)) < 0.01


def main() -> int:
    workbook = IMPORTER.load_workbook(IMPORTER.SOURCE_FILE, data_only=True, read_only=False)
    expected_recipients = IMPORTER.recipients(workbook)
    expected_details = IMPORTER.details(workbook)
    review = get_review(IMPORTER.token())
    batch = review["batch"]

    errors: list[str] = []
    if int(batch["recipient_count"]) != len(expected_recipients):
        errors.append("Jumlah penerima berbeda.")
    if int(batch["detail_count"]) != len(expected_details):
        errors.append("Jumlah detail berbeda.")

    recap = workbook["REKAP CKB-DM DATA ASLI"]
    controls = {
        "overtime_total": recap["E67"].value,
        "transport_total": recap["F67"].value,
        "meal_total": recap["G67"].value,
        "adjustment_total": recap["H67"].value,
        "accepted_total": recap["I67"].value,
        "car_total": recap["K67"].value,
        "ckb_total": recap["L67"].value,
    }
    for field, expected in controls.items():
        if not close(batch[field], expected):
            errors.append(f"Control total {field} berbeda: API={batch[field]} Excel={expected}")

    api_recipients = {(int(row["source_row"]), row["source_name"]): row for row in review["recipients"]}
    recipient_fields = ("overtime_amount", "transport_amount", "meal_amount", "adjustment_amount", "accepted_amount", "car_amount", "ckb_amount")
    for expected in expected_recipients:
        actual = api_recipients.get((expected["source_row"], expected["source_name"]))
        if not actual:
            errors.append(f"Penerima hilang: row {expected['source_row']} {expected['source_name']}")
            continue
        for field in recipient_fields:
            if not close(actual[field], expected[field]):
                errors.append(f"Penerima row {expected['source_row']} field {field} berbeda.")

    api_details = {(row["source_sheet"], int(row["source_row"])): row for row in review["details"]}
    detail_fields = ("actual_hours", "paid_hours", "first_hours", "next_hours", "coefficient_hours", "special_hours", "excess_hours", "meal_amount")
    for expected in expected_details:
        actual = api_details.get((expected["source_sheet"], expected["source_row"]))
        if not actual:
            errors.append(f"Detail hilang: {expected['source_sheet']}!{expected['source_row']}")
            continue
        for field in detail_fields:
            if not close(actual[field], expected[field]):
                errors.append(f"Detail {expected['source_sheet']}!{expected['source_row']} field {field} berbeda.")

    result = {
        "status": "PASS" if not errors else "FAIL",
        "recipient_count": len(expected_recipients),
        "detail_count": len(expected_details),
        "accepted_total": float(batch["accepted_total"]),
        "car_total": float(batch["car_total"]),
        "ckb_total": float(batch["ckb_total"]),
        "unallocated_car_ckb": float(review.get("control", {}).get("unallocated_total", 0)),
        "errors": errors,
    }
    print(json.dumps(result, indent=2))
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())
