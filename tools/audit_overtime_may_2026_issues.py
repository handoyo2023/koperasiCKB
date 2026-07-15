#!/usr/bin/env python3
"""Klasifikasi issue material Mei 2026 tanpa memutuskan koreksi bisnis."""

from __future__ import annotations

import argparse
import json
import re
import warnings
from collections import defaultdict
from datetime import date, datetime
from pathlib import Path
from typing import Any

from openpyxl import load_workbook


REPO_ROOT = Path(__file__).resolve().parents[2]
ATTENDANCE_FILE = REPO_ROOT / "REFERENCE" / "Absensi Outsource Mei 2026 (1).xlsx"
OVERTIME_FILE = REPO_ROOT / "REFERENCE" / "LEMBUR 05-MEI 2026 PT CKB DM ke P Handoyo.xlsx"
DETAIL_SHEETS = ("RINCIAN  LEMBUR   CKB -DM", "RINCIAN  LMBR OUTSOU CAR")


def normalized_date(value: Any) -> str | None:
    if isinstance(value, (date, datetime)):
        return value.strftime("%Y-%m-%d")
    try:
        return datetime.strptime(str(value).strip(), "%d/%m/%Y").strftime("%Y-%m-%d")
    except (TypeError, ValueError):
        return None


def normalized_id(value: Any) -> str | None:
    candidate = str(value or "").strip()
    if candidate.endswith(".0"):
        candidate = candidate[:-2]
    return candidate if re.fullmatch(r"8\d{4}", candidate) else None


def attendance_exceptions(workbook: Any) -> dict[tuple[str, str], dict[str, Any]]:
    worksheet = workbook["Sheet1 (2)"]
    result = {}
    for row in range(1, worksheet.max_row + 1):
        worker = normalized_id(worksheet.cell(row, 1).value)
        attendance_date = normalized_date(worksheet.cell(row, 2).value)
        if worker is None or attendance_date is None:
            continue
        missing_in = str(worksheet.cell(row, 3).value or "").strip().upper() != "IN" or str(worksheet.cell(row, 4).value or "").strip() in {"", "-"}
        missing_out = str(worksheet.cell(row, 5).value or "").strip().upper() != "OUT" or str(worksheet.cell(row, 6).value or "").strip() in {"", "-"}
        if missing_in or missing_out:
            result[(worker, attendance_date)] = {
                "worker_id": worker,
                "date": attendance_date,
                "attendance_row": row,
                "issue": "missing_in" if missing_in else "missing_out",
            }
    return result


def overtime_blocks(workbook: Any) -> list[dict[str, Any]]:
    blocks = []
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
            id_cells = [
                (parsed, row)
                for row in range(start, end)
                if (parsed := normalized_id(worksheet.cell(row, 2).value)) is not None
            ]
            unique_ids = {item[0] for item in id_cells}
            rows = []
            for row in range(start, end):
                attendance_date = normalized_date(worksheet.cell(row, 5).value)
                paid_hours = worksheet.cell(row, 12).value
                if attendance_date and isinstance(paid_hours, (int, float)) and paid_hours > 0:
                    rows.append({"date": attendance_date, "row": row, "paid_hours": paid_hours})
            blocks.append(
                {
                    "sheet": sheet_name,
                    "name": str(worksheet.cell(start, 2).value or "").strip(),
                    "name_row": start,
                    "worker_id": next(iter(unique_ids)) if len(unique_ids) == 1 else None,
                    "id_row": id_cells[0][1] if len(unique_ids) == 1 else None,
                    "paid_rows": rows,
                }
            )
    return blocks


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--details", action="store_true", help="Tampilkan nama dan row sumber; output mengandung data pribadi.")
    args = parser.parse_args()
    warnings.filterwarnings("ignore", message="Cell .* is marked as a date")

    attendance = load_workbook(ATTENDANCE_FILE, data_only=True, read_only=False)
    overtime = load_workbook(OVERTIME_FILE, data_only=True, read_only=False)
    exceptions = attendance_exceptions(attendance)
    blocks = overtime_blocks(overtime)
    raw_ids = {normalized_id(attendance["Sheet1 (2)"].cell(row, 1).value) for row in range(1, attendance["Sheet1 (2)"].max_row + 1)}
    raw_ids.discard(None)

    material = {}
    block_names: dict[str, list[dict[str, Any]]] = defaultdict(list)
    overtime_ids = set()
    for block in blocks:
        worker = block["worker_id"]
        if worker is None:
            continue
        overtime_ids.add(worker)
        block_names[worker].append(block)
        for paid_row in block["paid_rows"]:
            key = (worker, paid_row["date"])
            if key in exceptions:
                material[key] = {**exceptions[key], "overtime_sheet": block["sheet"], "overtime_row": paid_row["row"]}

    identity_conflicts = {
        worker: rows
        for worker, rows in block_names.items()
        if len({re.sub(r"[^A-Z0-9]", "", row["name"].upper()) for row in rows}) > 1
    }
    summary = {
        "attendance_exception_rows": len(exceptions),
        "attendance_exception_workers": len({item[0] for item in exceptions}),
        "material_exception_rows": len(material),
        "material_exception_workers": len({item[0] for item in material}),
        "other_exception_rows": len(exceptions) - len(material),
        "identity_conflict_ids": len(identity_conflicts),
        "overtime_ids_outside_attendance": sorted(overtime_ids - raw_ids),
        "formula_error": "RINCIAN  LMBR OUTSOU CAR!S776",
        "contains_personal_data": args.details,
    }
    result: dict[str, Any] = {"summary": summary}
    if args.details:
        result["material_exceptions"] = sorted(material.values(), key=lambda row: (row["worker_id"], row["date"]))
        result["identity_conflicts"] = {
            worker: [
                {"name": row["name"], "sheet": row["sheet"], "name_row": row["name_row"], "id_row": row["id_row"]}
                for row in rows
            ]
            for worker, rows in sorted(identity_conflicts.items())
        }

    print(json.dumps(result, indent=2, ensure_ascii=True, default=str))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
