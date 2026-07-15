#!/usr/bin/env python3
"""Terapkan override sementara TUGIYONO ke 80206 dan pulihkan raw absensi Mei."""

from __future__ import annotations

import json
import os
import sys
import urllib.request
from datetime import date, datetime, time
from pathlib import Path
from typing import Any

from openpyxl import load_workbook


REPO_ROOT = Path(__file__).resolve().parents[2]
ATTENDANCE_FILE = REPO_ROOT / "REFERENCE" / "Absensi Outsource Mei 2026 (1).xlsx"
API_BASE = os.environ.get("CKB_API_BASE", "http://127.0.0.1:8000/api").rstrip("/")
WORKER_NO = "80206"
PERIOD = "2026-05"
SOURCE_SHEET = "RINCIAN  LMBR OUTSOU CAR"
NAME_ROW = 421


def post(path: str, payload: dict[str, Any], token: str | None = None) -> dict[str, Any]:
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(
        f"{API_BASE}{path}",
        data=json.dumps(payload, default=str).encode(),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=120) as response:
        return json.load(response)


def admin_token() -> str:
    existing = os.environ.get("CKB_API_TOKEN", "").strip()
    if existing:
        return existing
    email = os.environ.get("CKB_ADMIN_EMAIL", "").strip()
    password = os.environ.get("CKB_ADMIN_PASSWORD", "")
    if not email or not password:
        raise RuntimeError("Set CKB_API_TOKEN atau CKB_ADMIN_EMAIL dan CKB_ADMIN_PASSWORD.")
    return post("/auth/login", {"email": email, "password": password})["token"]


def date_value(value: Any) -> str | None:
    if isinstance(value, (date, datetime)):
        return value.strftime("%Y-%m-%d")
    try:
        return datetime.strptime(str(value).strip(), "%d/%m/%Y").strftime("%Y-%m-%d")
    except (TypeError, ValueError):
        return None


def time_value(value: Any) -> str | None:
    if isinstance(value, (time, datetime)):
        return value.strftime("%H:%M:%S")
    candidate = str(value or "").strip()
    return candidate if candidate and candidate != "-" else None


def attendance_rows() -> list[dict[str, Any]]:
    workbook = load_workbook(ATTENDANCE_FILE, data_only=True)
    worksheet = workbook["Sheet1 (2)"]
    rows = []
    for row in range(1, worksheet.max_row + 1):
        if str(worksheet.cell(row, 1).value or "").strip() != WORKER_NO:
            continue
        rows.append(
            {
                "worker_no": WORKER_NO,
                "attendance_date": date_value(worksheet.cell(row, 2).value),
                "in_label": str(worksheet.cell(row, 3).value or "").strip(),
                "clock_in": time_value(worksheet.cell(row, 4).value),
                "out_label": str(worksheet.cell(row, 5).value or "").strip(),
                "clock_out": time_value(worksheet.cell(row, 6).value),
                "source_sheet": worksheet.title,
                "source_row": row,
            }
        )
    return rows


def main() -> int:
    rows = attendance_rows()
    if len(rows) != 17:
        raise RuntimeError(f"Control count raw 80206 tidak cocok: {len(rows)}")
    token = admin_token()
    override = post(
        "/outsource/overtime-review/identity-overrides",
        {
            "period_month": PERIOD,
            "source_sheet": SOURCE_SHEET,
            "name_row": NAME_ROW,
            "revised_worker_no": WORKER_NO,
            "reason": "Keputusan sementara user berdasarkan analisis pola raw absensi Mei 2026; perlu konfirmasi master resmi.",
        },
        token,
    )
    restore = post(
        "/outsource/attendance-staging/restore-worker",
        {"period_month": PERIOD, "worker_no": WORKER_NO, "rows": rows},
        token,
    )
    reconciliation = post(
        "/outsource/attendance-reference-history/reconcile",
        {"period_month": PERIOD},
        token,
    )
    print(json.dumps({"override": override, "restore": restore, "reconciliation": reconciliation}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
