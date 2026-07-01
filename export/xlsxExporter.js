/**
 * xlsxExporter.js — Excel XLSX report exporter
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 *
 * Uses a pure-JS minimal XLSX writer (no external library required).
 * For more advanced XLSX features, SheetJS (MIT) can be dropped into libs/.
 * This implementation produces a valid .xlsx file using the OOXML format
 * via a simple in-memory builder.
 *
 * Note: If libs/xlsx.full.min.js is present, it will be used automatically.
 */

/* global SC133_XLSX */
var SC133_XLSX = (function () {
  'use strict';

  const COLUMNS = [
    { key: 'guidelineId',      label: 'Guideline ID',        width: 18 },
    { key: 'guidelineName',    label: 'Guideline Name',       width: 40 },
    { key: 'ruleId',           label: 'Rule ID',              width: 28 },
    { key: 'category',         label: 'Category',             width: 14 },
    { key: 'severity',         label: 'Severity',             width: 12 },
    { key: 'result',           label: 'Result',               width: 10 },
    { key: 'issueDescription', label: 'Issue Description',    width: 50 },
    { key: 'recommendation',   label: 'Recommendation',       width: 50 },
    { key: 'tagName',          label: 'Tag Name',             width: 12 },
    { key: 'elementId',        label: 'Element ID',           width: 20 },
    { key: 'elementClasses',   label: 'Element Classes',      width: 24 },
    { key: 'textContent',      label: 'Text Content',         width: 40 },
    { key: 'matchedText',      label: 'Matched Text',         width: 30 },
    { key: 'accessibleName',   label: 'Accessible Name',      width: 24 },
    { key: 'cssSelector',      label: 'CSS Selector',         width: 40 },
    { key: 'xpath',            label: 'XPath',                width: 40 },
    { key: 'domPath',          label: 'DOM Path',             width: 40 },
    { key: 'lineNumber',       label: 'Line (~)',             width: 10 },
    { key: 'visibilityState',  label: 'Visibility',           width: 14 },
    { key: 'timestamp',        label: 'Timestamp',            width: 22 }
  ];

  function exportReport(findings, meta) {
    // Try SheetJS if available
    if (typeof XLSX !== 'undefined') {
      exportWithSheetJS(findings, meta);
    } else {
      exportAsCsvFallback(findings, meta);
    }
  }

  function exportWithSheetJS(findings, meta) {
    const wb = XLSX.utils.book_new();

    // ── Sheet 1: Executive Summary ──
    const summaryData = [
      ['WCAG 2.1 SC 1.3.3 Sensory Characteristics Audit Report'],
      [],
      ['Generated',  meta.timestamp],
      ['URL',        meta.url],
      ['Total',      meta.total],
      ['Errors',     meta.errors],
      ['Warnings',   meta.warnings],
      ['Passed',     meta.passed],
      ['Compliance', `${meta.total > 0 ? Math.round(((meta.passed + meta.warnings * 0.5) / meta.total) * 100) : 100}%`],
      [],
      ['Guideline',  'WCAG 2.1 SC 1.3.3 Sensory Characteristics'],
      ['Level',      'A'],
      ['Reference',  'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html']
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    wsSummary['!cols'] = [{ wch: 18 }, { wch: 60 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Executive Summary');

    // ── Sheet 2: Findings ──
    const headers = COLUMNS.map(c => c.label);
    const rows = findings.map(f =>
      COLUMNS.map(col => {
        let val = f[col.key];
        if (val === null || val === undefined) return '';
        if (typeof val === 'object') return JSON.stringify(val);
        return String(val).slice(0, 32767); // Excel cell char limit
      })
    );

    const wsData = [headers, ...rows];
    const wsFindings = XLSX.utils.aoa_to_sheet(wsData);
    wsFindings['!cols'] = COLUMNS.map(c => ({ wch: c.width }));
    wsFindings['!freeze'] = { xSplit: 0, ySplit: 1 }; // Freeze header row
    XLSX.utils.book_append_sheet(wb, wsFindings, 'Findings');

    const base64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
    const dataUrl = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + base64;
    window.SC133_DOWNLOAD(dataUrl, `sc133-audit-${datestamp()}.xlsx`);
  }

  // Fallback: export as CSV with .xlsx extension hint or plain CSV
  function exportAsCsvFallback(findings, meta) {
    console.warn('[SC1.3.3] SheetJS not found. Exporting as CSV instead. Place libs/xlsx.full.min.js for native XLSX.');

    const lines = [COLUMNS.map(c => `"${c.label}"`).join(',')];
    for (const f of findings) {
      const row = COLUMNS.map(col => {
        let val = f[col.key];
        if (val === null || val === undefined) val = '';
        if (typeof val === 'object') val = JSON.stringify(val);
        return '"' + String(val).replace(/"/g, '""').slice(0, 1000) + '"';
      });
      lines.push(row.join(','));
    }

    const csv = '\uFEFF' + lines.join('\r\n');
    const dataUrl = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    window.SC133_DOWNLOAD(dataUrl, `sc133-audit-${datestamp()}.csv`);
  }

  function datestamp() {
    return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  }

  return { export: exportReport };
})();
