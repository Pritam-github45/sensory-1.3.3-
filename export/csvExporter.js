/**
 * csvExporter.js — CSV report exporter
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 */

/* global SC133_CSV */
var SC133_CSV = (function () {
  'use strict';

  if (typeof window.SC133_DOWNLOAD === 'undefined') {
    window.SC133_DOWNLOAD = function (dataUrl, filename) {
      window.parent.postMessage({
        source: 'sc133-sidebar',
        type: 'DOWNLOAD_FILE',
        dataUrl: dataUrl,
        filename: filename
      }, '*');
    };
  }

  const COLUMNS = [
    { key: 'guidelineId',      label: 'Guideline ID' },
    { key: 'guidelineName',    label: 'Guideline Name' },
    { key: 'ruleId',           label: 'Rule ID' },
    { key: 'category',         label: 'Category' },
    { key: 'severity',         label: 'Severity' },
    { key: 'result',           label: 'Result' },
    { key: 'issueDescription', label: 'Issue Description' },
    { key: 'recommendation',   label: 'Recommendation' },
    { key: 'tagName',          label: 'Element Tag' },
    { key: 'elementId',        label: 'Element ID' },
    { key: 'elementClasses',   label: 'Element Classes' },
    { key: 'textContent',      label: 'Text Content' },
    { key: 'matchedText',      label: 'Matched Text' },
    { key: 'accessibleName',   label: 'Accessible Name' },
    { key: 'cssSelector',      label: 'CSS Selector' },
    { key: 'xpath',            label: 'XPath' },
    { key: 'domPath',          label: 'DOM Path' },
    { key: 'lineNumber',       label: 'Line Number (~)' },
    { key: 'visibilityState',  label: 'Visibility' },
    { key: 'timestamp',        label: 'Timestamp' }
  ];

  function exportReport(findings, meta) {
    const lines = [];

    // Executive summary header
    lines.push(`# WCAG 2.1 SC 1.3.3 Sensory Characteristics Audit Report`);
    lines.push(`# Generated: ${meta.timestamp}`);
    lines.push(`# URL: ${meta.url}`);
    lines.push(`# Total: ${meta.total} | Errors: ${meta.errors} | Warnings: ${meta.warnings} | Passed: ${meta.passed}`);
    lines.push('');

    // Column headers
    lines.push(COLUMNS.map(c => quote(c.label)).join(','));

    // Data rows
    for (const finding of findings) {
      const row = COLUMNS.map(col => {
        let val = finding[col.key];
        if (val === null || val === undefined) val = '';
        if (typeof val === 'object') val = JSON.stringify(val);
        return quote(String(val));
      });
      lines.push(row.join(','));
    }

    const csv = lines.join('\r\n');
    downloadText(csv, 'text/csv;charset=utf-8', `sc133-audit-${datestamp()}.csv`);
  }

  function quote(str) {
    // Escape double-quotes and wrap in double quotes
    return '"' + String(str).replace(/"/g, '""') + '"';
  }

  function datestamp() {
    return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  }

  function downloadText(content, mimeType, filename) {
    const bom = '\uFEFF'; // UTF-8 BOM for Excel compatibility
    const dataUrl = 'data:' + mimeType + ',' + encodeURIComponent(bom + content);
    window.SC133_DOWNLOAD(dataUrl, filename);
  }

  return { export: exportReport };
})();
