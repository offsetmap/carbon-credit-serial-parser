/*
 * Carbon credit serial number parser (Verra VCS, Gold Standard, ACR, CAR).
 * Pure functions, no network, no dependencies. Works in browsers (window.CarbonSerial),
 * in Node (require) and as an ES module via the UMD wrapper.
 * Port of the OffsetMap serial decoder: https://offsetmap.com/tools/carbon-credit-serial-number-decoder
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CarbonSerial = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var SEARCH = {
    Verra: 'https://registry.verra.org/app/search/VCS',
    'Gold Standard': 'https://registry.goldstandard.org/projects',
    ACR: 'https://acr2.apx.com/',
    CAR: 'https://thereserve2.apx.com/'
  };
  // Examples are real serials from public retirement certificates and registry credit-block pages.
  var SUPPORTED = 'Verra VCU (12788-445112270-445113045-VCS-VCU-259-VER-CD-14-934-01012018-31122018-1), ' +
    'Gold Standard (GS1-1-CN-GS2640-4-2013-17450-22501-33998), ACR (ACR-US-374-2019-1147-1 to 48522) and ' +
    'CAR (CAR-1-US-102-1-102-CA-2013-1431-127109 to 144000).';
  var CODE = 'Registry code'; // a position the registries do not document: shown as written, never guessed

  function date(s) { // DDMMYYYY -> YYYY-MM-DD, or the raw text when it is not a date
    var d = +s.slice(0, 2), m = +s.slice(2, 4);
    return d >= 1 && d <= 31 && m >= 1 && m <= 12 ? s.slice(4) + '-' + s.slice(2, 4) + '-' + s.slice(0, 2) : s;
  }
  function block(f, start, end, out) { // adds the block range and the credit count when the range is valid
    f.push(['First serial in the block', start], ['Last serial in the block', end]);
    if (+end >= +start) out.quantity = +end - +start + 1;
    else out.warning = 'The block end is lower than the block start, so no credit count is shown.';
  }
  function result(registry, projectId, fields, out) {
    out.ok = true; out.registry = registry; out.projectId = projectId; out.fields = fields; out.searchUrl = SEARCH[registry];
    if (projectId) out.lookupUrl = '/tools/carbon-credit-project-lookup?q=' + encodeURIComponent(projectId); // path on offsetmap.com
    return out;
  }

  function parse(text) {
    var s = String(text == null ? '' : text).trim().toUpperCase().replace(/[‐-―]/g, '-').replace(/\s+/g, ' ').slice(0, 200);
    var m, f, out;
    if (!s) return { ok: false, error: 'Paste a serial number to decode it.', supported: SUPPORTED };
    // Verra (checked on 3 public retirement certificates): code - first serial - last serial - VCS - VCU - code - VER - country - sectoral scope - project - vintage start - vintage end - code
    if ((m = /^(\d+)-(\d+)-(\d+)-(VCS)-(VCU)-(\d+)-([A-Z]{2,4})-([A-Z]{2})-(\d+)-(\d+)-(\d{8})-(\d{8})-(\d+)$/.exec(s))) {
      out = {}; f = [['Program', 'Verra Verified Carbon Standard (VCS)'], ['Unit type', 'Verified Carbon Unit (VCU)'], [CODE, m[1]]];
      block(f, m[2], m[3], out);
      f.push([CODE, m[6]], [CODE, m[7]], ['Country code', m[8]], ['Sectoral scope', m[9]],
        ['Project ID', 'VCS' + m[10]], ['Vintage start', date(m[11])], ['Vintage end', date(m[12])], [CODE + ' (last digit)', m[13]]);
      return result('Verra', 'VCS' + m[10], f, out);
    }
    // Gold Standard (checked on 2 registry credit-block pages): GS1 - code - country - GS project - code - vintage year - code - block start - block end
    if ((m = /^GS(\d+)-(\d+)-([A-Z]{2})-GS(\d+)-(\d+)-(\d{4})-(\d+)-(\d+)-(\d+)$/.exec(s))) {
      out = {}; f = [[CODE, 'GS' + m[1]], [CODE, m[2]], ['Country code', m[3]], ['Project ID', 'GS' + m[4]],
        [CODE, m[5]], ['Vintage year', m[6]], [CODE, m[7]]];
      block(f, m[8], m[9], out);
      return result('Gold Standard', 'GS' + m[4], f, out);
    }
    // ACR (checked on 3 public retirement certificates): ACR - country - code - vintage year - code - block start (to|-) end.
    // The middle number is probably the ACR project number, but no registry page confirms it, so no project ID or lookup link is made.
    if ((m = /^ACR-([A-Z]{2})-(\d+)-(\d{4})-(\d+)-(\d+) ?(?:TO|-) ?(\d+)$/.exec(s))) {
      out = {}; f = [['Registry', 'American Carbon Registry (ACR)'], ['Country code', m[1]], [CODE, m[2]], ['Vintage year', m[3]], [CODE, m[4]]];
      block(f, m[5], m[6], out);
      return result('ACR', null, f, out);
    }
    // CAR (Reserve serial number guide + 5 public certificates): CAR - unit type - country - project ID - project type - developer ID - state - vintage - batch - block start (to|-) end
    if ((m = /^CAR-(\d+|ROC)-([A-Z]{2})-(\d+)-(\d+)-(\d+)-([A-Z]{2})-(\d{4})-(\d+)-(\d+) ?(?:TO|-) ?(\d+)$/.exec(s))) {
      out = {}; f = [['Registry', 'Climate Action Reserve (CAR)'], ['Unit type', m[1] === '1' ? 'Climate Reserve Tonne (CRT)' : 'Registry Offset Credit (ROC)'],
        ['Country code', m[2]], ['Project ID', 'CAR' + m[3]], ['Project type code', m[4]], ['Project developer ID', m[5]], ['Project state', m[6]],
        ['Vintage year', m[7]], ['Batch number', m[8]]];
      block(f, m[9], m[10], out);
      return result('CAR', 'CAR' + m[3], f, out);
    }
    return { ok: false, error: 'This is not a serial number format the decoder knows.', supported: SUPPORTED };
  }

  return { parse: parse, SUPPORTED: SUPPORTED };
});
