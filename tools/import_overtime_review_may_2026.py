#!/usr/bin/env python3
"""Import golden snapshot lembur Mei 2026 melalui API CKB2026."""

from __future__ import annotations

import hashlib
import json
import os
import re
import sys
import urllib.request
import warnings
from datetime import date, datetime, time
from pathlib import Path
from typing import Any

from openpyxl import load_workbook


REPO_ROOT = Path(__file__).resolve().parents[2]
SOURCE_FILE = REPO_ROOT / "REFERENCE" / "LEMBUR 05-MEI 2026 PT CKB DM ke P Handoyo.xlsx"
DETAIL_SHEETS = ("RINCIAN  LEMBUR   CKB -DM", "RINCIAN  LMBR OUTSOU CAR")
API_BASE = os.environ.get("CKB_API_BASE", "http://127.0.0.1:8000/api").rstrip("/")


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


def token() -> str:
    existing = os.environ.get("CKB_API_TOKEN", "").strip()
    if existing:
        return existing
    email = os.environ.get("CKB_ADMIN_EMAIL", "").strip()
    password = os.environ.get("CKB_ADMIN_PASSWORD", "")
    if not email or not password:
        raise RuntimeError("Set CKB_API_TOKEN atau CKB_ADMIN_EMAIL dan CKB_ADMIN_PASSWORD.")
    return post("/auth/login", {"email": email, "password": password})["token"]


def number(value: Any) -> float:
    return float(value or 0) if isinstance(value, (int, float)) else 0.0


def hour_value(value: Any) -> float:
    if isinstance(value, time):
        return round(value.hour + value.minute / 60 + value.second / 3600, 2)
    if isinstance(value, datetime):
        # Excel can expose a sub-day duration as a dated datetime (for example
        # 1900-01-24 07:00 for seven hours). A daily overtime value uses only
        # its clock portion; paid-hours remains the workbook control value.
        return round(value.hour + value.minute / 60 + value.second / 3600, 2)
    return round(number(value), 2)


def clock(value: Any) -> str | None:
    if isinstance(value, (time, datetime)):
        return value.strftime("%H:%M:%S")
    candidate = str(value or "").strip()
    return candidate or None


def worker_id(value: Any) -> str | None:
    candidate = str(value or "").strip()
    if candidate.endswith(".0"):
        candidate = candidate[:-2]
    return candidate if re.fullmatch(r"8\d{4}", candidate) else None


def recipients(workbook: Any) -> list[dict[str, Any]]:
    worksheet = workbook["REKAP CKB-DM DATA ASLI"]
    result = []
    for row in range(6, 67):
        name = str(worksheet.cell(row, 2).value or "").strip()
        if not name or name.upper() == "TOTAL":
            continue
        result.append(
            {
                "source_row": row,
                "sequence_no": int(worksheet.cell(row, 1).value or 0),
                "source_name": name,
                "account_no": str(worksheet.cell(row, 3).value or "").strip(),
                "division": str(worksheet.cell(row, 4).value or "").strip(),
                "overtime_amount": number(worksheet.cell(row, 5).value),
                "transport_amount": number(worksheet.cell(row, 6).value),
                "meal_amount": number(worksheet.cell(row, 7).value),
                "adjustment_amount": number(worksheet.cell(row, 8).value),
                "accepted_amount": number(worksheet.cell(row, 9).value),
                "car_amount": number(worksheet.cell(row, 11).value),
                "ckb_amount": number(worksheet.cell(row, 12).value),
            }
        )
    return result


def identities(workbook: Any) -> list[dict[str, Any]]:
    result = []
    for sheet_name in DETAIL_SHEETS:
        worksheet = workbook[sheet_name]
        starts = [
            row
            for row in range(1, worksheet.max_row + 1)
            if str(worksheet.cell(row, 1).value or "").strip() == "1"
            and isinstance(worksheet.cell(row, 2).value, str)
            and isinstance(worksheet.cell(row, 3).value, (int, float))
            and worksheet.cell(row, 3).value > 500_000
        ]
        for index, start in enumerate(starts):
            next_start = starts[index + 1] if index + 1 < len(starts) else worksheet.max_row + 1
            end = next_start
            for row in range(start + 1, next_start):
                if str(worksheet.cell(row, 12).value or "").strip().lower().startswith("jumlah jam"):
                    end = row
                    break
            id_cells = [
                (parsed, row)
                for row in range(start, end)
                if (parsed := worker_id(worksheet.cell(row, 2).value)) is not None
            ]
            unique_ids = {item[0] for item in id_cells}
            result.append(
                {
                    "source_sheet": sheet_name,
                    "name_row": start,
                    "id_row": id_cells[0][1] if len(unique_ids) == 1 else None,
                    "source_name": str(worksheet.cell(start, 2).value or "").strip(),
                    "raw_worker_no": next(iter(unique_ids)) if len(unique_ids) == 1 else "",
                    "salary_base": number(worksheet.cell(start, 3).value),
                    "position": str(worksheet.cell(start, 4).value or "").strip(),
                }
            )
    return result


def details(workbook: Any) -> list[dict[str, Any]]:
    result = []
    for sheet_name in DETAIL_SHEETS:
        worksheet = workbook[sheet_name]
        starts = []
        for row in range(1, worksheet.max_row + 1):
            if (
                str(worksheet.cell(row, 1).value or "").strip() == "1"
                and isinstance(worksheet.cell(row, 2).value, str)
                and isinstance(worksheet.cell(row, 3).value, (int, float))
                and worksheet.cell(row, 3).value > 500_000
            ):
                starts.append(row)
        for index, start in enumerate(starts):
            next_start = starts[index + 1] if index + 1 < len(starts) else worksheet.max_row + 1
            end = next_start
            for row in range(start + 1, next_start):
                if str(worksheet.cell(row, 12).value or "").strip().lower().startswith("jumlah jam"):
                    end = row
                    break
            ids = {
                parsed
                for row in range(start, end)
                if (parsed := worker_id(worksheet.cell(row, 2).value)) is not None
            }
            raw_worker_no = next(iter(ids)) if len(ids) == 1 else ""
            source_name = str(worksheet.cell(start, 2).value or "").strip()
            salary_base = number(worksheet.cell(start, 3).value)
            position = str(worksheet.cell(start, 4).value or "").strip()
            for row in range(start, end):
                overtime_date = worksheet.cell(row, 5).value
                if not isinstance(overtime_date, (date, datetime)) or overtime_date.strftime("%Y-%m") != "2026-05":
                    continue
                funding_text = str(worksheet.cell(row, 3).value or "").upper()
                funding_source = "CAR" if "CAR" in funding_text else "CKB" if "CKB" in funding_text else ""
                result.append(
                    {
                        "source_sheet": sheet_name,
                        "source_row": row,
                        "sequence_no": int(worksheet.cell(row, 1).value or 0),
                        "source_name": source_name,
                        "raw_worker_no": raw_worker_no,
                        "salary_base": salary_base,
                        "position": position,
                        "overtime_date": overtime_date.strftime("%Y-%m-%d"),
                        "day_flag": str(worksheet.cell(row, 6).value or "").strip(),
                        "start_time": clock(worksheet.cell(row, 8).value),
                        "end_time": clock(worksheet.cell(row, 9).value),
                        "actual_hours": hour_value(worksheet.cell(row, 10).value),
                        "paid_hours": number(worksheet.cell(row, 12).value),
                        "first_hours": number(worksheet.cell(row, 13).value),
                        "next_hours": number(worksheet.cell(row, 14).value),
                        "coefficient_hours": number(worksheet.cell(row, 15).value),
                        "special_hours": number(worksheet.cell(row, 16).value),
                        "excess_hours": number(worksheet.cell(row, 17).value),
                        "meal_amount": number(worksheet.cell(row, 18).value),
                        "funding_source": funding_source,
                    }
                )
    return result


def main() -> int:
    warnings.filterwarnings("ignore", message="Cell .* is marked as a date")
    workbook = load_workbook(SOURCE_FILE, data_only=True, read_only=False)
    recap = workbook["REKAP CKB-DM DATA ASLI"]
    recipient_rows = recipients(workbook)
    identity_rows = identities(workbook)
    detail_rows = details(workbook)
    payload = {
        "file_name": SOURCE_FILE.name,
        "file_checksum": hashlib.sha256(SOURCE_FILE.read_bytes() + b"|overtime-review-v2").hexdigest(),
        "period_month": "2026-05",
        "notes": "Golden snapshot hasil review manual workbook lembur Mei 2026.",
        "recipients": recipient_rows,
        "identities": identity_rows,
        "details": detail_rows,
        "totals": {
            "overtime": number(recap["E67"].value),
            "transport": number(recap["F67"].value),
            "meal": number(recap["G67"].value),
            "adjustment": number(recap["H67"].value),
            "accepted": number(recap["I67"].value),
            "car": number(recap["K67"].value),
            "ckb": number(recap["L67"].value),
        },
    }
    if len(recipient_rows) != 60 or len(identity_rows) != 65 or len(detail_rows) != 778:
        raise RuntimeError(f"Control count tidak cocok: recipients={len(recipient_rows)}, identities={len(identity_rows)}, details={len(detail_rows)}")
    result = post("/outsource/overtime-review/import", payload, token())
    print(json.dumps({"recipients": len(recipient_rows), "identities": len(identity_rows), "details": len(detail_rows), "result": result}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
