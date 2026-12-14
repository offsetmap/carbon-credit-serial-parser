# carbon-credit-serial-parser

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25175448.svg)](https://doi.org/10.5281/zenodo.25175448)

Parse carbon credit serial numbers from four public registries into their fields: registry, program, project ID, vintage, country, and the credit count of a block. Two ports of the same parser, with the same output:

- `carbon_serial.js`: one dependency-free file, for browsers (`window.CarbonSerial`), Node (`require`) and bundlers (UMD).
- `carbon_serial.py`: one standard-library module for Python 3.8+.

Live demo and the decoder this code runs in: https://offsetmap.com/tools/carbon-credit-serial-number-decoder
Project lookup by project ID: https://offsetmap.com/tools/carbon-credit-project-lookup

## What it parses

| Registry | Example serial | Project ID | Block count |
| --- | --- | --- | --- |
| Verra VCU (VCS) | `12788-445112270-445113045-VCS-VCU-259-VER-CD-14-934-01012018-31122018-1` | `VCS934` | yes |
| Gold Standard | `GS1-1-CN-GS2640-4-2013-17450-22501-33998` | `GS2640` | yes |
| ACR | `ACR-US-374-2019-1147-1 to 48522` | none (not stated in the serial) | yes |
| CAR | `CAR-1-US-102-1-102-CA-2013-1431-127109 to 144000` | `CAR102` | yes |

Positions the registries do not document are returned as `Registry code`, shown as written and never guessed. Input is case-insensitive, accepts Unicode dashes (U+2010 to U+2015) and extra whitespace, and accepts `to` or `-` between the first and last serial of a block. Anything longer than 200 characters is cut.

The format rules were checked against public retirement certificates and registry credit-block pages, not against registry data. The library parses text only: it does not check that a credit exists.

## Usage

JavaScript (browser or Node):

```js
const { parse } = require('./carbon_serial.js');   // Node
// <script src="carbon_serial.js"></script> then window.CarbonSerial.parse(...) in a browser

const r = parse('GS1-1-CN-GS2640-4-2013-17450-22501-33998');
// r.ok === true, r.registry === 'Gold Standard', r.projectId === 'GS2640', r.quantity === 11498
// r.fields is an array of [label, value] pairs; r.lookupUrl is a path on offsetmap.com
```

Python:

```python
from carbon_serial import parse

r = parse("CAR-1-US-102-1-102-CA-2013-1431-127109 to 144000")
# r["ok"] is True, r["projectId"] == "CAR102", r["quantity"] == 16892
```

Malformed input returns `{"ok": False, "error": ..., "supported": ...}` (`ok: false` in JavaScript), so the caller can show the message without a try/catch.

## Result shape

- `ok`: true when the serial matched one of the four formats.
- `registry`, `projectId` (null for ACR), `fields`, `searchUrl` (the registry's public search page).
- `lookupUrl`: a relative path on offsetmap.com; prefix it with `https://offsetmap.com`. Absent when there is no project ID.
- `quantity`: last serial minus first serial plus one. Absent when the block end is below the start; `warning` then explains why.

## Tests

```
node test.js
python -m pytest -q test_carbon_serial.py
```

Both cover the four sample serials, normalisation, a reversed block range and two malformed inputs.

## License

MIT. See LICENSE.
