/**
 * jsonExporter.js — JSON report exporter
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 */

/* global SC133_JSON */
var SC133_JSON = (function () {
  'use strict';

  function exportReport(findings, meta) {
    const report = {
      reportType: 'WCAG 2.1 SC 1.3.3 Sensory Characteristics Audit',
      generatedAt: meta.timestamp,
      auditTarget: meta.url,
      summary: {
        total:      meta.total,
        errors:     meta.errors,
        warnings:   meta.warnings,
        passed:     meta.passed,
        compliance: meta.total > 0
          ? Math.round(((meta.passed + meta.warnings * 0.5) / meta.total) * 100)
          : 100
      },
      wcag: {
        successCriterion: '1.3.3',
        name: 'Sensory Characteristics',
        level: 'A',
        url: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
      },
      findings: findings.map(sanitizeFinding)
    };

    const json = JSON.stringify(report, null, 2);
    downloadText(json, 'application/json', `sc133-audit-${datestamp()}.json`);
  }

  function sanitizeFinding(f) {
    const { element, ...rest } = f;
    return rest;
  }

  function datestamp() {
    return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  }

  function downloadText(content, mimeType, filename) {
    const dataUrl = 'data:' + mimeType + ',' + encodeURIComponent(content);
    window.SC133_DOWNLOAD(dataUrl, filename);
  }

  return { export: exportReport };
})();
