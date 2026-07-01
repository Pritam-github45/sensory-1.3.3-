/**
 * htmlExporter.js — Self-contained HTML report exporter
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 *
 * Generates a standalone, print-ready HTML report with:
 *  - Executive summary
 *  - Compliance gauge
 *  - Findings table (with embedded screenshots)
 *  - Recommendations
 */

/* global SC133_HTML */
var SC133_HTML = (function () {
  'use strict';

  function exportReport(findings, meta) {
    const compliance = meta.total > 0
      ? Math.round(((meta.passed + meta.warnings * 0.5) / meta.total) * 100)
      : 100;

    const html = buildHtmlReport(findings, meta, compliance);
    downloadHtml(html, `sc133-audit-${datestamp()}.html`);
  }

  function buildHtmlReport(findings, meta, compliance) {
    const errorFindings   = findings.filter(f => f.severity === 'ERROR');
    const warningFindings = findings.filter(f => f.severity === 'WARNING');
    const passFindings    = findings.filter(f => f.severity === 'PASS');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>WCAG 1.3.3 Audit Report — ${escHtml(meta.url)}</title>
<meta name="description" content="WCAG 2.1 SC 1.3.3 Sensory Characteristics accessibility audit report">
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Segoe UI',system-ui,sans-serif;font-size:14px;color:#1a1d2e;background:#f8f9fc;line-height:1.5}
  a{color:#4f56f5}
  .container{max-width:1200px;margin:0 auto;padding:24px}
  /* Header */
  .report-header{background:linear-gradient(135deg,#1a1d27,#2d3250);color:#fff;padding:32px;border-radius:12px;margin-bottom:24px}
  .report-header h1{font-size:24px;font-weight:800;margin-bottom:6px}
  .report-header p{font-size:13px;opacity:0.7}
  .report-meta{display:flex;gap:24px;margin-top:16px;flex-wrap:wrap}
  .report-meta-item{font-size:12px;opacity:0.8}
  .report-meta-item strong{display:block;font-size:14px;opacity:1;margin-bottom:2px}
  /* Summary cards */
  .summary-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:24px}
  .card{background:#fff;border:1px solid #e8ecf5;border-radius:10px;padding:16px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,0.06)}
  .card-num{font-size:32px;font-weight:800;line-height:1;margin-bottom:4px}
  .card-label{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.7px;color:#9499b7}
  .card.errors .card-num{color:#dc2626}
  .card.warnings .card-num{color:#d97706}
  .card.passed .card-num{color:#16a34a}
  .card.total .card-num{color:#4f56f5}
  /* Compliance */
  .compliance-section{background:#fff;border:1px solid #e8ecf5;border-radius:10px;padding:16px 20px;margin-bottom:24px;display:flex;align-items:center;gap:16px}
  .compliance-score{font-size:48px;font-weight:800;color:${compliance >= 80 ? '#16a34a' : compliance >= 50 ? '#d97706' : '#dc2626'}}
  .compliance-info{flex:1}
  .compliance-info h2{font-size:16px;font-weight:700;margin-bottom:4px}
  .compliance-info p{font-size:12px;color:#9499b7}
  .compliance-bar-track{height:8px;background:#e8ecf5;border-radius:99px;overflow:hidden;margin-top:10px}
  .compliance-bar-fill{height:100%;width:${compliance}%;background:${compliance >= 80 ? '#16a34a' : compliance >= 50 ? '#d97706' : '#dc2626'};border-radius:99px}
  /* Findings */
  .section{margin-bottom:28px}
  .section h2{font-size:16px;font-weight:700;margin-bottom:12px;display:flex;align-items:center;gap:8px}
  .section-badge{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 6px;border-radius:99px;font-size:11px;font-weight:700}
  .error-badge{background:#fee2e2;color:#dc2626}
  .warn-badge{background:#fef3c7;color:#d97706}
  .pass-badge{background:#dcfce7;color:#16a34a}
  /* Table */
  table{width:100%;border-collapse:collapse;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.06);font-size:12px}
  thead{background:#f1f3f9}
  th{padding:9px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#9499b7;border-bottom:1px solid #e8ecf5}
  td{padding:9px 12px;border-bottom:1px solid #f1f3f9;vertical-align:top;max-width:200px;word-break:break-word}
  tr:last-child td{border-bottom:none}
  tr:hover td{background:#f8f9fc}
  .severity-pill{display:inline-block;padding:2px 8px;border-radius:99px;font-size:10px;font-weight:700}
  .pill-error{background:#fee2e2;color:#dc2626}
  .pill-warning{background:#fef3c7;color:#d97706}
  .pill-pass{background:#dcfce7;color:#16a34a}
  .mono{font-family:monospace;font-size:10px;background:#f1f3f9;padding:1px 4px;border-radius:4px;word-break:break-all}
  /* Print */
  @media print{
    body{background:#fff;font-size:11px}
    .container{padding:0}
    .report-header{color:#000!important;background:#f0f0f0!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    table{box-shadow:none}
    .no-print{display:none}
  }
  /* Responsive */
  @media(max-width:768px){
    .summary-grid{grid-template-columns:repeat(2,1fr)}
    .compliance-section{flex-direction:column;text-align:center}
  }
</style>
</head>
<body>
<div class="container">

  <!-- Header -->
  <header class="report-header">
    <h1>♿ WCAG 2.1 SC 1.3.3 Sensory Characteristics Audit Report</h1>
    <p>Accessibility audit for sensory-only instructions and references</p>
    <div class="report-meta">
      <div class="report-meta-item"><strong>URL</strong>${escHtml(meta.url)}</div>
      <div class="report-meta-item"><strong>Generated</strong>${new Date(meta.timestamp).toLocaleString()}</div>
      <div class="report-meta-item"><strong>Guideline</strong>WCAG 2.1 Level A</div>
      <div class="report-meta-item"><strong>Standard</strong>SC 1.3.3 Sensory Characteristics</div>
    </div>
  </header>

  <!-- Summary -->
  <div class="summary-grid">
    <div class="card errors"><div class="card-num">${meta.errors}</div><div class="card-label">Errors</div></div>
    <div class="card warnings"><div class="card-num">${meta.warnings}</div><div class="card-label">Warnings</div></div>
    <div class="card passed"><div class="card-num">${meta.passed}</div><div class="card-label">Passed</div></div>
    <div class="card total"><div class="card-num">${meta.total}</div><div class="card-label">Total Checks</div></div>
  </div>

  <!-- Compliance -->
  <div class="compliance-section">
    <div class="compliance-score">${compliance}%</div>
    <div class="compliance-info">
      <h2>Compliance Score</h2>
      <p>Based on ${meta.total} total checks. ${meta.errors} error(s) require immediate remediation.</p>
      <div class="compliance-bar-track"><div class="compliance-bar-fill"></div></div>
    </div>
  </div>

  <!-- Errors -->
  ${buildFindingsSection('Errors', errorFindings, 'error')}

  <!-- Warnings -->
  ${buildFindingsSection('Warnings', warningFindings, 'warning')}

  <!-- Passed -->
  ${buildFindingsSection('Passed Checks', passFindings, 'pass')}

  <footer style="margin-top:32px;padding-top:16px;border-top:1px solid #e8ecf5;font-size:11px;color:#9499b7;text-align:center">
    Generated by WCAG 1.3.3 Sensory Characteristics Auditor &bull;
    <a href="https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html" target="_blank" rel="noopener">WCAG 2.1 SC 1.3.3 Reference</a>
  </footer>

</div>
</body>
</html>`;
  }

  function buildFindingsSection(title, findings, type) {
    if (findings.length === 0) return '';

    const badgeClass = type === 'error' ? 'error-badge' : type === 'warning' ? 'warn-badge' : 'pass-badge';
    const pillClass  = type === 'error' ? 'pill-error' : type === 'warning' ? 'pill-warning' : 'pill-pass';
    const icon       = type === 'error' ? '✕' : type === 'warning' ? '⚠' : '✓';

    const rows = findings.map(f => {
      return `<tr>
        <td><span class="severity-pill ${pillClass}">${icon} ${f.result}</span></td>
        <td>${escHtml(f.guidelineName.replace('Sensory Characteristics — ', ''))}</td>
        <td>${escHtml(f.issueDescription)}</td>
        <td><span class="mono">&lt;${escHtml(f.tagName)}&gt;</span>${f.elementId ? `<br><span class="mono">#${escHtml(f.elementId)}</span>` : ''}</td>
        <td class="mono">${escHtml((f.cssSelector || '').slice(0, 80))}</td>
        <td>${escHtml((f.textContent || '').slice(0, 100))}</td>
        <td>${escHtml(f.recommendation)}</td>
      </tr>`;
    }).join('');

    return `<section class="section">
      <h2>
        <span class="section-badge ${badgeClass}">${findings.length}</span>
        ${escHtml(title)}
      </h2>
      <table>
        <thead>
          <tr>
            <th>Result</th>
            <th>Rule</th>
            <th>Description</th>
            <th>Element</th>
            <th>Selector</th>
            <th>Text</th>
            <th>Recommendation</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </section>`;
  }

  function escHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function datestamp() {
    return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  }

  function downloadHtml(content, filename) {
    const dataUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(content);
    window.SC133_DOWNLOAD(dataUrl, filename);
  }

  return { export: exportReport };
})();
