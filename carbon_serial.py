"""Carbon credit serial number parser (Verra VCS, Gold Standard, ACR, CAR).

Python port of carbon_serial.js. Pure functions, standard library only, no network.
Demo: https://offsetmap.com/tools/carbon-credit-serial-number-decoder
"""
import re
from urllib.parse import quote

SEARCH = {
    "Verra": "https://registry.verra.org/app/search/VCS",
    "Gold Standard": "https://registry.goldstandard.org/projects",
    "ACR": "https://acr2.apx.com/",
    "CAR": "https://thereserve2.apx.com/",
}
SUPPORTED = (
    "Verra VCU (12788-445112270-445113045-VCS-VCU-259-VER-CD-14-934-01012018-31122018-1), "
    "Gold Standard (GS1-1-CN-GS2640-4-2013-17450-22501-33998), ACR (ACR-US-374-2019-1147-1 to 48522) and "
    "CAR (CAR-1-US-102-1-102-CA-2013-1431-127109 to 144000)."
)
CODE = "Registry code"  # a position the registries do not document: shown as written, never guessed

_DASHES = re.compile("[‐-―]")
_SPACES = re.compile(r"\s+")
_VERRA = re.compile(
    r"^(\d+)-(\d+)-(\d+)-(VCS)-(VCU)-(\d+)-([A-Z]{2,4})-([A-Z]{2})-(\d+)-(\d+)-(\d{8})-(\d{8})-(\d+)$", re.ASCII
)
_GOLD = re.compile(r"^GS(\d+)-(\d+)-([A-Z]{2})-GS(\d+)-(\d+)-(\d{4})-(\d+)-(\d+)-(\d+)$", re.ASCII)
_ACR = re.compile(r"^ACR-([A-Z]{2})-(\d+)-(\d{4})-(\d+)-(\d+) ?(?:TO|-) ?(\d+)$", re.ASCII)
_CAR = re.compile(
    r"^CAR-(\d+|ROC)-([A-Z]{2})-(\d+)-(\d+)-(\d+)-([A-Z]{2})-(\d{4})-(\d+)-(\d+) ?(?:TO|-) ?(\d+)$", re.ASCII
)


def _date(s):
    """DDMMYYYY -> YYYY-MM-DD, or the raw text when it is not a date."""
    d, m = int(s[0:2]), int(s[2:4])
    if 1 <= d <= 31 and 1 <= m <= 12:
        return "%s-%s-%s" % (s[4:], s[2:4], s[0:2])
    return s


def _block(fields, start, end, out):
    """Adds the block range and the credit count when the range is valid."""
    fields.append(("First serial in the block", start))
    fields.append(("Last serial in the block", end))
    if int(end) >= int(start):
        out["quantity"] = int(end) - int(start) + 1
    else:
        out["warning"] = "The block end is lower than the block start, so no credit count is shown."


def _result(registry, project_id, fields, out):
    out.update(ok=True, registry=registry, projectId=project_id, fields=fields, searchUrl=SEARCH[registry])
    if project_id:
        # A path on offsetmap.com; prefix with https://offsetmap.com to make it absolute.
        out["lookupUrl"] = "/tools/carbon-credit-project-lookup?q=" + quote(project_id, safe="-_.!~*'()")
    return out


def parse(text):
    """Decode a carbon credit serial number.

    Returns {"ok": True, "registry", "projectId", "fields": [(label, value), ...], "searchUrl",
    "lookupUrl"?, "quantity"?, "warning"?} or {"ok": False, "error", "supported"}.
    """
    s = "" if text is None else str(text)
    s = _SPACES.sub(" ", _DASHES.sub("-", s.strip().upper()))[:200]
    if not s:
        return {"ok": False, "error": "Paste a serial number to decode it.", "supported": SUPPORTED}

    m = _VERRA.match(s)
    if m:
        out = {}
        f = [("Program", "Verra Verified Carbon Standard (VCS)"), ("Unit type", "Verified Carbon Unit (VCU)"), (CODE, m.group(1))]
        _block(f, m.group(2), m.group(3), out)
        f += [(CODE, m.group(6)), (CODE, m.group(7)), ("Country code", m.group(8)), ("Sectoral scope", m.group(9)),
              ("Project ID", "VCS" + m.group(10)), ("Vintage start", _date(m.group(11))),
              ("Vintage end", _date(m.group(12))), (CODE + " (last digit)", m.group(13))]
        return _result("Verra", "VCS" + m.group(10), f, out)

    m = _GOLD.match(s)
    if m:
        out = {}
        f = [(CODE, "GS" + m.group(1)), (CODE, m.group(2)), ("Country code", m.group(3)), ("Project ID", "GS" + m.group(4)),
             (CODE, m.group(5)), ("Vintage year", m.group(6)), (CODE, m.group(7))]
        _block(f, m.group(8), m.group(9), out)
        return _result("Gold Standard", "GS" + m.group(4), f, out)

    # The ACR middle number is probably the project number, but no registry page confirms it: no project ID is made.
    m = _ACR.match(s)
    if m:
        out = {}
        f = [("Registry", "American Carbon Registry (ACR)"), ("Country code", m.group(1)), (CODE, m.group(2)),
             ("Vintage year", m.group(3)), (CODE, m.group(4))]
        _block(f, m.group(5), m.group(6), out)
        return _result("ACR", None, f, out)

    m = _CAR.match(s)
    if m:
        out = {}
        unit = "Climate Reserve Tonne (CRT)" if m.group(1) == "1" else "Registry Offset Credit (ROC)"
        f = [("Registry", "Climate Action Reserve (CAR)"), ("Unit type", unit), ("Country code", m.group(2)),
             ("Project ID", "CAR" + m.group(3)), ("Project type code", m.group(4)), ("Project developer ID", m.group(5)),
             ("Project state", m.group(6)), ("Vintage year", m.group(7)), ("Batch number", m.group(8))]
        _block(f, m.group(9), m.group(10), out)
        return _result("CAR", "CAR" + m.group(3), f, out)

    return {"ok": False, "error": "This is not a serial number format the decoder knows.", "supported": SUPPORTED}
