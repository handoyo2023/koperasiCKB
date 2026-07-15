#!/usr/bin/env python3
"""Audit kandidat mapping employee ID tanpa mengandalkan posisi raw attendance."""

from __future__ import annotations

import argparse
import json
import re
import warnings
from collections import defaultdict
from pathlib import Path
from typing import Any

from openpyxl import load_workbook


REPO_ROOT = Path(__file__).resolve().parents[2]
ATTENDANCE_FILE = REPO_ROOT / "REFERENCE" / "Rekap Absen Outsource - JUNI 2025.xlsx"
OVERTIME_FILE = REPO_ROOT / "REFERENCE" / "LEMBUR 06- JUNI 2025 PT CKB DM .xlsx"
CURRENT_DETAIL_SHEETS = (
    "RINCIAN  LEMBUR   CKB -DM",
    "RINCIAN  LMBR OUTSOU CARASL (2)",
    "CAT RINC  LBR DIBYR CAR TEH (3)",
    "RINCIAN  pjam driver RIAN ARI",
)


def worker_id(value: Any) -> str | None:
    candidate = str(value or "").strip()
    if candidate.endswith(".0"):
        candidate = candidate[:-2]
    return candidate if re.fullmatch(r"8\d{4}", candidate) else None


def name_key(value: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", value.upper())


def attendance_ids(workbook: Any) -> set[str]:
    worksheet = workbook["Sheet1"]
    return {
        parsed
        for row in range(1, worksheet.max_row + 1)
        if (parsed := worker_id(worksheet.cell(row, 1).value)) is not None
    }


def detail_blocks(workbook: Any) -> tuple[dict[str, list[dict[str, Any]]], list[dict[str, Any]]]:
    candidates: dict[str, list[dict[str, Any]]] = defaultdict(list)
    without_id: list[dict[str, Any]] = []

    for sheet_name in CURRENT_DETAIL_SHEETS:
        worksheet = workbook[sheet_name]
        starts = []
        for row in range(1, worksheet.max_row + 1):
            sequence = str(worksheet.cell(row, 1).value or "").strip()
            name = worksheet.cell(row, 2).value
            salary = worksheet.cell(row, 3).value
            if sequence == "1" and isinstance(name, str) and name.strip() and isinstance(salary, (int, float)) and salary > 500_000:
                starts.append(row)

        for index, start in enumerate(starts):
            next_start = starts[index + 1] if index + 1 < len(starts) else worksheet.max_row + 1
            end = next_start
            for row in range(start + 1, next_start):
                label = str(worksheet.cell(row, 12).value or "").strip().lower()
                if label.startswith("jumlah jam"):
                    end = row
                    break

            ids = []
            for row in range(start, end):
                parsed = worker_id(worksheet.cell(row, 2).value)
                if parsed is not None:
                    ids.append({"worker_id": parsed, "row": row})

            block = {
                "name": worksheet.cell(start, 2).value.strip(),
                "position": str(worksheet.cell(start, 4).value or "").strip(),
                "sheet": sheet_name,
                "name_row": start,
                "id_cells": ids,
            }
            unique_ids = {item["worker_id"] for item in ids}
            if len(unique_ids) == 1:
                parsed = next(iter(unique_ids))
                candidates[parsed].append({"source": "block", **block})
            else:
                without_id.append(block)

    return candidates, without_id


def explicit_reference_pairs(workbook: Any, candidates: dict[str, list[dict[str, Any]]]) -> None:
    worksheet = workbook["RINCIAN  LEMBUR   CKB -DM"]
    for row in range(1, worksheet.max_row + 1):
        parsed = worker_id(worksheet.cell(row, 28).value)  # AB
        name = worksheet.cell(row, 29).value  # AC
        if parsed is None or not isinstance(name, str) or not name.strip():
            continue
        candidates[parsed].append(
            {
                "source": "reference_pair",
                "name": name.strip(),
                "position": "",
                "sheet": worksheet.title,
                "name_row": row,
                "id_cells": [{"worker_id": parsed, "row": row}],
            }
        )


def mapping_status(records: list[dict[str, Any]]) -> str:
    reference_names = {name_key(row["name"]) for row in records if row["source"] == "reference_pair"}
    block_names = {name_key(row["name"]) for row in records if row["source"] == "block"}
    if len(reference_names) == 1:
        if not block_names:
            return "reference_only"
        if block_names == reference_names:
            return "reference_confirmed"
        return "conflict"
    if not reference_names and len(block_names) == 1:
        return "block_only"
    return "conflict"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--details", action="store_true", help="Tampilkan nama dan lokasi sumber (mengandung data pribadi).")
    args = parser.parse_args()

    warnings.filterwarnings("ignore", message="Cell .* is marked as a date")
    attendance = load_workbook(ATTENDANCE_FILE, data_only=True, read_only=False)
    overtime = load_workbook(OVERTIME_FILE, data_only=True, read_only=False)
    raw_ids = attendance_ids(attendance)
    candidates, without_id = detail_blocks(overtime)
    explicit_reference_pairs(overtime, candidates)

    statuses = {parsed: mapping_status(rows) for parsed, rows in candidates.items()}
    mapped_raw = raw_ids & set(candidates)
    summary = {
        "attendance_ids": len(raw_ids),
        "mapped_candidate_ids": len(mapped_raw),
        "unmapped_attendance_ids": len(raw_ids - set(candidates)),
        "reference_confirmed_ids": sum(1 for parsed in mapped_raw if statuses[parsed] == "reference_confirmed"),
        "reference_only_ids": sum(1 for parsed in mapped_raw if statuses[parsed] == "reference_only"),
        "block_only_ids": sum(1 for parsed in mapped_raw if statuses[parsed] == "block_only"),
        "conflict_ids": sum(1 for parsed in mapped_raw if statuses[parsed] == "conflict"),
        "detail_ids_outside_attendance": sorted(set(candidates) - raw_ids),
        "name_blocks_without_unique_id": len(without_id),
        "contains_personal_data": args.details,
    }
    result: dict[str, Any] = {"summary": summary}
    if args.details:
        result["mapping"] = {
            parsed: {"status": statuses[parsed], "candidates": rows}
            for parsed, rows in sorted(candidates.items())
        }
        result["unmapped_attendance_ids"] = sorted(raw_ids - set(candidates))
        result["name_blocks_without_unique_id"] = without_id

    print(json.dumps(result, indent=2, ensure_ascii=True, default=str))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
