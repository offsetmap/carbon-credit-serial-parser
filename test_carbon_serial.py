"""Run with: python -m pytest -q test_carbon_serial.py"""
import pytest

from carbon_serial import SUPPORTED, parse

VERRA = "12788-445112270-445113045-VCS-VCU-259-VER-CD-14-934-01012018-31122018-1"
GOLD = "GS1-1-CN-GS2640-4-2013-17450-22501-33998"
ACR = "ACR-US-374-2019-1147-1 to 48522"
CAR = "CAR-1-US-102-1-102-CA-2013-1431-127109 to 144000"


def field(r, label):
    return next(v for k, v in r["fields"] if k == label)


def test_verra_vcu():
    r = parse(VERRA)
    assert r["ok"] is True
    assert r["registry"] == "Verra"
    assert r["projectId"] == "VCS934"
    assert r["quantity"] == 776
    assert field(r, "Vintage start") == "2018-01-01"
    assert field(r, "Vintage end") == "2018-12-31"
    assert field(r, "Country code") == "CD"
    assert r["lookupUrl"] == "/tools/carbon-credit-project-lookup?q=VCS934"
    assert r["searchUrl"] == "https://registry.verra.org/app/search/VCS"


def test_gold_standard():
    r = parse(GOLD)
    assert r["ok"] is True
    assert r["registry"] == "Gold Standard"
    assert r["projectId"] == "GS2640"
    assert r["quantity"] == 11498
    assert field(r, "Vintage year") == "2013"


def test_acr_has_no_project_id():
    r = parse(ACR)
    assert r["ok"] is True
    assert r["registry"] == "ACR"
    assert r["projectId"] is None
    assert "lookupUrl" not in r
    assert r["quantity"] == 48522


def test_car_unit_types():
    r = parse(CAR)
    assert r["ok"] is True
    assert r["projectId"] == "CAR102"
    assert r["quantity"] == 16892
    assert field(r, "Unit type") == "Climate Reserve Tonne (CRT)"
    roc = parse(CAR.replace("CAR-1-", "CAR-ROC-"))
    assert field(roc, "Unit type") == "Registry Offset Credit (ROC)"


def test_normalisation_case_dashes_spaces():
    assert parse("  gs1–1–cn–gs2640–4–2013–17450–22501–33998  ")["projectId"] == "GS2640"
    assert parse("ACR-US-374-2019-1147-1   -   48522")["quantity"] == 48522


def test_block_end_below_start_warns_without_count():
    r = parse("ACR-US-374-2019-1147-500-10")
    assert r["ok"] is True
    assert "quantity" not in r
    assert "block end is lower" in r["warning"]


@pytest.mark.parametrize("bad", ["hello world", "GS1-1-CN"])
def test_malformed_input_is_rejected(bad):
    r = parse(bad)
    assert r["ok"] is False
    assert "not a serial number format" in r["error"]
    assert r["supported"] == SUPPORTED


def test_empty_input():
    assert parse("   ") == {"ok": False, "error": "Paste a serial number to decode it.", "supported": SUPPORTED}
    assert parse(None)["ok"] is False
