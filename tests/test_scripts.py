"""Tests des garde-fous de téléchargement et de la mise en table longue (sans réseau)."""

import csv
from pathlib import Path

import pytest

from scripts._http import XLSX_MAGIC, check_csv, check_magic
from scripts.extract_eurostat import extract

SDMX_CSV = (
    "DATAFLOW,LAST UPDATE,freq,unit,coicop,geo,TIME_PERIOD,OBS_VALUE,OBS_FLAG,CONF_STATUS\n"
    "ESTAT:PRC_HICP_MIDX(1.0),06/02/26 23:00:00,M,I15,CP00,FR,2022-01,110.5,,\n"
    "ESTAT:PRC_HICP_MIDX(1.0),06/02/26 23:00:00,M,I15,CP00,FR,2022-02,,,\n"
    "ESTAT:PRC_HICP_MIDX(1.0),06/02/26 23:00:00,M,I15,CP00,FR,2022-03,111.9,p,\n"
)


def test_check_csv_accepts_expected_header() -> None:
    check_csv(SDMX_CSV.encode(), "url", first_column="DATAFLOW")


def test_check_csv_rejects_soap_fault() -> None:
    fault = b'<?xml version="1.0"?><S:Fault><faultcode>150</faultcode></S:Fault>'
    with pytest.raises(ValueError, match="CSV attendu"):
        check_csv(fault, "url", first_column="DATAFLOW")


def test_check_csv_rejects_moved_notice() -> None:
    """Cas réel : l'ancienne URL Ember renvoie un avis de déménagement avec un code 200."""
    notice = b'notice,new_url\n"This file is no longer updated."'
    with pytest.raises(ValueError):
        check_csv(notice, "url", first_column="Area")


def test_check_csv_tolerates_utf8_bom() -> None:
    check_csv("﻿KEY,FREQ\n".encode(), "url", first_column="KEY")


def test_check_magic_rejects_html_instead_of_xlsx() -> None:
    with pytest.raises(ValueError, match="format attendu"):
        check_magic(b"<!doctype html><html>", "url", XLSX_MAGIC)


def test_extract_eurostat_drops_technical_columns_and_empty_values(tmp_path: Path) -> None:
    src, out = tmp_path / "in.csv", tmp_path / "out.csv"
    src.write_text(SDMX_CSV, encoding="utf-8")

    assert extract(src, out) == 2
    with out.open(encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    assert list(rows[0]) == ["freq", "unit", "coicop", "geo", "period", "value", "flag"]
    assert [r["period"] for r in rows] == ["2022-01", "2022-03"]
    assert rows[1]["flag"] == "p"
