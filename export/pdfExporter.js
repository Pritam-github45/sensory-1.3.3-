/**
 * pdfExporter.js — PDF report exporter
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 *
 * Strategy: Generates the HTML report and opens it in a new tab
 * with a print dialog (window.print()) pre-triggered.
 * Users save as PDF from the browser print dialog (cross-browser, no deps).
 *
 * If jsPDF is available (libs/jspdf.umd.min.js), a direct PDF is generated.
 */

/* global SC133_PDF, SC133_HTML */
var SC133_PDF = (function () {
  'use strict';

  function exportReport(findings, meta) {
    const compliance = meta.total > 0
      ? Math.round(((meta.passed + meta.warnings * 0.5) / meta.total) * 100)
      : 100;

    // Build printable HTML report
    const htmlContent = buildPrintableHtml(findings, meta, compliance);
    const dataUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(htmlContent);

    // Download directly via extension downloader
    window.SC133_DOWNLOAD(dataUrl, `sc133-print-report-${datestamp()}.html`);
  }

  function buildPrintableHtml(findings, meta, compliance) {
    const errorFindings   = findings.filter(f => f.severity === 'ERROR');
    const warningFindings = findings.filter(f => f.severity === 'WARNING');
    const passFindings    = findings.filter(f => f.severity === 'PASS');

    const allGrouped = [
      { title: 'Errors',   items: errorFindings,   color: '#dc2626' },
      { title: 'Warnings', items: warningFindings, color: '#d97706' },
      { title: 'Passed',   items: passFindings,    color: '#16a34a' }
    ];

    const findingRows = allGrouped.map(group => {
      if (group.items.length === 0) return '';
      return `
        <div class="group">
          <h2 class="group-title" style="color:${group.color}">${group.title} (${group.items.length})</h2>
          <table>
            <thead><tr>
              <th>Result</th><th>Rule</th><th>Description</th>
              <th>Element</th><th>Selector</th><th>Recommendation</th>
            </tr></thead>
            <tbody>
              ${group.items.map(f => `<tr>
                <td>${esc(f.result)}</td>
                <td>${esc(f.guidelineName.replace('Sensory Characteristics — ',''))}</td>
                <td>${esc(f.issueDescription)}</td>
                <td>&lt;${esc(f.tagName)}&gt;${f.elementId ? ' #' + esc(f.elementId) : ''}</td>
                <td style="font-family:monospace;font-size:9px">${esc((f.cssSelector||'').slice(0,60))}</td>
                <td>${esc(f.recommendation)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    }).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>WCAG 1.3.3 Audit Report — ${esc(meta.url)}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Segoe UI',Arial,sans-serif;font-size:11px;color:#1a1d2e;background:#fff;padding:20px}
  h1{font-size:18px;font-weight:800;color:#1a1d2e;margin-bottom:4px}
  .subtitle{font-size:11px;color:#9499b7;margin-bottom:16px}
  .meta-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px}
  .meta-card{border:1px solid #e8ecf5;border-radius:6px;padding:10px;text-align:center}
  .meta-card-num{font-size:24px;font-weight:800}
  .meta-card-label{font-size:9px;font-weight:600;text-transform:uppercase;color:#9499b7;letter-spacing:0.5px}
  .errors-num{color:#dc2626}
  .warnings-num{color:#d97706}
  .passed-num{color:#16a34a}
  .total-num{color:#4f56f5}
  .compliance{border:1px solid #e8ecf5;border-radius:6px;padding:12px;margin-bottom:16px;display:flex;gap:16px;align-items:center}
  .compliance-score{font-size:36px;font-weight:800;color:${compliance >= 80 ? '#16a34a' : compliance >= 50 ? '#d97706' : '#dc2626'}}
  .compliance-info h3{font-size:13px;font-weight:700}
  .bar-track{height:6px;background:#e8ecf5;border-radius:99px;margin-top:6px;width:200px}
  .bar-fill{height:100%;width:${compliance}%;background:${compliance >= 80 ? '#16a34a' : compliance >= 50 ? '#d97706' : '#dc2626'};border-radius:99px}
  .group{margin-bottom:20px;page-break-inside:avoid}
  .group-title{font-size:13px;font-weight:700;margin-bottom:8px;padding-bottom:4px;border-bottom:2px solid currentColor}
  table{width:100%;border-collapse:collapse;font-size:10px}
  th{background:#f1f3f9;padding:6px 8px;text-align:left;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#9499b7;border-bottom:1px solid #e8ecf5}
  td{padding:6px 8px;border-bottom:1px solid #f1f3f9;vertical-align:top}
  tr:nth-child(even) td{background:#fafbfd}
  footer{margin-top:24px;padding-top:12px;border-top:1px solid #e8ecf5;font-size:9px;color:#9499b7;text-align:center}
  @media print{
    body{padding:10px;font-size:10px}
    @page{margin:1cm}
    .group{page-break-inside:avoid}
    table{page-break-inside:auto}
    tr{page-break-inside:avoid;page-break-after:auto}
  }
</style>
</head>
<body>
  <h1>♿ WCAG 2.1 SC 1.3.3 Sensory Characteristics Audit Report</h1>
  <p class="subtitle">URL: ${esc(meta.url)} &bull; Generated: ${new Date(meta.timestamp).toLocaleString()}</p>

  <div class="meta-grid">
    <div class="meta-card"><div class="meta-card-num errors-num">${meta.errors}</div><div class="meta-card-label">Errors</div></div>
    <div class="meta-card"><div class="meta-card-num warnings-num">${meta.warnings}</div><div class="meta-card-label">Warnings</div></div>
    <div class="meta-card"><div class="meta-card-num passed-num">${meta.passed}</div><div class="meta-card-label">Passed</div></div>
    <div class="meta-card"><div class="meta-card-num total-num">${meta.total}</div><div class="meta-card-label">Total</div></div>
  </div>

  <div class="compliance">
    <div class="compliance-score">${compliance}%</div>
    <div class="compliance-info">
      <h3>Compliance Score</h3>
      <p style="font-size:10px;color:#9499b7">${meta.errors} error(s) require immediate remediation.</p>
      <div class="bar-track"><div class="bar-fill"></div></div>
    </div>
  </div>

  ${findingRows}

  <footer>Generated by WCAG 1.3.3 Sensory Characteristics Auditor &bull; WCAG 2.1 Level A SC 1.3.3</footer>
</body>
</html>`;
  }

  function esc(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function datestamp() {
    return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  }

  return { export: exportReport };
})();
