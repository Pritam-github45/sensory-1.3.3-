/**
 * dashboard.js — Sidebar UI controller
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 *
 * Runs inside the sidebar iframe. Communicates with the host page
 * via window.postMessage.
 */

(function () {
  'use strict';

  // ─── State ─────────────────────────────────────────────────────────────────
  let allFindings = [];
  let filteredFindings = [];
  let activeSeverityFilter = 'ALL';
  let activeCategoryFilter = null;
  let searchQuery = '';
  let sortMode = 'severity';
  let activeFindingId = null;

  // ─── DOM refs ──────────────────────────────────────────────────────────────
  const $ = id => document.getElementById(id);
  const $$ = sel => document.querySelectorAll(sel);

  const welcomeScreen    = $('welcome-screen');
  const dashboard        = $('dashboard');
  const toolbar          = $('toolbar');
  const filterBar        = $('filter-bar');
  const findingsPanel    = $('findings-panel');
  const exportPanel      = $('export-panel');
  const detailPanel      = $('detail-panel');
  const scanStatus       = $('scan-status');
  const scanStatusText   = $('scan-status-text');
  const progressBarWrap  = $('progress-bar-wrap');
  const progressBar      = $('progress-bar');
  const mutationBanner   = $('mutation-banner');
  const noResultsMsg     = $('no-results-msg');
  const resultsCount     = $('results-count');

  // ─── Communicate with host page ────────────────────────────────────────────
  function postToHost(data) {
    window.parent.postMessage({ source: 'sc133-sidebar', ...data }, '*');
  }

  // ─── Receive messages from host page ───────────────────────────────────────
  window.addEventListener('message', (event) => {
    if (!event.data || event.data.source !== 'sc133-host') return;
    const { type } = event.data;

    switch (type) {
      case 'INIT':
        onInit();
        break;
      case 'SCAN_START':
        onScanStart();
        break;
      case 'SCAN_PROGRESS':
        onScanProgress(event.data.progress, event.data.processed, event.data.total);
        break;
      case 'SCAN_COMPLETE':
        onScanComplete(event.data.findings || []);
        break;
      case 'CLEARED':
        onCleared();
        break;
      case 'DOM_CHANGED':
        showMutationBanner();
        break;
      case 'OVERLAY_STATE':
        updateOverlayBtn(event.data.enabled);
        break;
      case 'EXPORT_DATA':
        handleExportData(event.data.findings, event.data.format);
        break;
      case 'OPEN_FINDING':
        openFindingDetail(event.data.findingId);
        break;

      default:
        break;
    }
  });

  // ─── Init ─────────────────────────────────────────────────────────────────
  function onInit() {
    // Update page URL display
    try {
      const url = window.parent.location.href;
      $('page-url-display').textContent = url;
      $('page-url-display').title = url;
    } catch (e) { /* cross-origin */ }
  }

  // ─── Scan lifecycle ────────────────────────────────────────────────────────
  function onScanStart() {
    welcomeScreen.hidden = true;
    showElement(scanStatus);
    showElement(progressBarWrap, 'visible');
    progressBar.style.width = '0%';
    progressBarWrap.setAttribute('aria-valuenow', '0');
    scanStatusText.textContent = 'Scanning page…';
    mutationBanner.classList.remove('visible');
    hideFindingsUI();
  }

  function onScanProgress(progress, processed, total) {
    progressBar.style.width = `${progress}%`;
    progressBarWrap.setAttribute('aria-valuenow', progress);
    scanStatusText.textContent = `Scanning… ${processed} / ${total} elements`;
  }

  function onScanComplete(findings) {
    try {
      allFindings = findings;

      hideElement(scanStatus);
      hideElement(progressBarWrap, 'visible');

      showFindingsUI();
      updateDashboard();
      applyFilters();
      renderFindings();
    } catch (err) {
      showDebugError('onScanComplete', err);
    }
  }

  function showDebugError(context, err) {
    console.error(`[SC1.3.3 Debug Error in ${context}]:`, err);
    const div = document.createElement('div');
    div.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:#fee2e2;border-top:2px solid #ef4444;color:#991b1b;padding:12px;font-family:monospace;font-size:10px;z-index:999999;word-break:break-all;overflow-y:auto;max-height:150px;';
    div.innerHTML = `<strong>Error in ${context}:</strong> ${err.message}<br><small>${err.stack}</small>`;
    document.body.appendChild(div);
  }

  function onCleared() {
    allFindings = [];
    filteredFindings = [];
    hideFindingsUI();
    welcomeScreen.hidden = false;
    closeDetailPanel();
    mutationBanner.classList.remove('visible');
  }

  // ─── Dashboard update ──────────────────────────────────────────────────────
  function updateDashboard() {
    const errors   = allFindings.filter(f => f.severity === 'ERROR').length;
    const warnings = allFindings.filter(f => f.severity === 'WARNING').length;
    const passed   = allFindings.filter(f => f.severity === 'PASS').length;
    const total    = allFindings.length;
    const compliance = total > 0 ? Math.round(((passed + warnings * 0.5) / total) * 100) : 100;

    $('count-errors').textContent   = errors;
    $('count-warnings').textContent = warnings;
    $('count-passed').textContent   = passed;
    $('count-total').textContent    = total;
    $('compliance-pct').textContent = `${compliance}%`;

    const bar = $('compliance-bar');
    bar.style.width = `${compliance}%`;
    const parent = bar.closest('[role="progressbar"]');
    if (parent) parent.setAttribute('aria-valuenow', compliance);

    // Color the bar based on compliance
    if (compliance >= 80) {
      bar.style.background = 'var(--color-pass)';
    } else if (compliance >= 50) {
      bar.style.background = 'linear-gradient(90deg, var(--color-warning), var(--color-pass))';
    } else {
      bar.style.background = 'linear-gradient(90deg, var(--color-error), var(--color-warning))';
    }
  }

  // ─── Show / hide UI sections ───────────────────────────────────────────────
  function showFindingsUI() {
    dashboard.hidden    = false;
    toolbar.hidden      = false;
    filterBar.hidden    = false;
    findingsPanel.hidden = false;
    exportPanel.hidden  = false;
  }

  function hideFindingsUI() {
    dashboard.hidden    = true;
    toolbar.hidden      = true;
    filterBar.hidden    = true;
    findingsPanel.hidden = true;
    exportPanel.hidden  = true;
  }

  function showElement(el, cls) {
    if (cls) el.classList.add(cls);
    else el.style.display = 'flex';
  }

  function hideElement(el, cls) {
    if (cls) el.classList.remove(cls);
    else el.style.display = '';
  }

  function applyFilters() {
    try {
      let result = [...allFindings];

      // Severity filter
      if (activeSeverityFilter !== 'ALL') {
        result = result.filter(f => f.severity === activeSeverityFilter);
      }

      // Category filter
      if (activeCategoryFilter) {
        result = result.filter(f => f.category === activeCategoryFilter);
      }

      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        result = result.filter(f =>
          (f.guidelineName || '').toLowerCase().includes(q) ||
          (f.issueDescription || '').toLowerCase().includes(q) ||
          (f.ruleId || '').toLowerCase().includes(q) ||
          (f.tagName || '').toLowerCase().includes(q) ||
          (f.elementId || '').toLowerCase().includes(q) ||
          (f.textContent || '').toLowerCase().includes(q) ||
          (f.matchedText || '').toLowerCase().includes(q)
        );
      }

      // Sort
      result = sortFindings(result);

      filteredFindings = result;
      const totalAll = allFindings.length;
      const totalErr = allFindings.filter(f => f.severity === 'ERROR').length;
      const totalPass = allFindings.filter(f => f.severity === 'PASS').length;
      resultsCount.textContent = `${result.length} finding${result.length !== 1 ? 's' : ''} (Tot:${totalAll} Err:${totalErr} Pass:${totalPass} Filter:${activeSeverityFilter})`;
    } catch (err) {
      showDebugError('applyFilters', err);
    }
  }

  function sortFindings(findings) {
    const severityOrder = { ERROR: 0, WARNING: 1, PASS: 2 };
    switch (sortMode) {
      case 'severity':
        return findings.slice().sort((a, b) =>
          (severityOrder[a.severity] || 1) - (severityOrder[b.severity] || 1)
        );
      case 'dom':
        return findings.slice().sort((a, b) => (a.domOrder || 0) - (b.domOrder || 0));
      case 'category':
        return findings.slice().sort((a, b) => (a.category || '').localeCompare(b.category || ''));
      case 'rule':
        return findings.slice().sort((a, b) => (a.ruleId || '').localeCompare(b.ruleId || ''));
      default:
        return findings;
    }
  }

  function renderFindings() {
    try {
      // Clear existing items (keep no-results msg)
      Array.from(findingsPanel.children).forEach(child => {
        if (child.id !== 'no-results-msg') child.remove();
      });

      if (filteredFindings.length === 0) {
        noResultsMsg.hidden = false;
        return;
      }

      noResultsMsg.hidden = true;

    // Group by severity
    const groups = [
      { label: 'Errors', severity: 'ERROR',   icon: '✕' },
      { label: 'Warnings', severity: 'WARNING', icon: '⚠' },
      { label: 'Passed', severity: 'PASS',    icon: '✓' }
    ];

    const fragment = document.createDocumentFragment();

    for (const group of groups) {
      const groupItems = filteredFindings.filter(f => f.severity === group.severity);
      if (groupItems.length === 0) continue;

      // Group header
      const header = document.createElement('div');
      header.className = 'findings-group-header';
      header.setAttribute('role', 'heading');
      header.setAttribute('aria-level', '3');
      header.innerHTML = `
        <span class="findings-group-badge finding-severity-badge ${group.severity}">${group.icon} ${groupItems.length}</span>
        <span>${group.label}</span>
      `;
      fragment.appendChild(header);

      // Items
      for (const finding of groupItems) {
        fragment.appendChild(createFindingItem(finding));
      }
    }

    findingsPanel.appendChild(fragment);
    } catch (err) {
      showDebugError('renderFindings', err);
    }
  }

  function createFindingItem(finding) {
    const item = document.createElement('div');
    item.className = `finding-item fade-in`;
    item.setAttribute('role', 'listitem');
    item.setAttribute('tabindex', '0');
    item.dataset.findingId = finding.id;
    item.setAttribute('aria-label', `${finding.severity}: ${finding.guidelineName}`);

    const snippet = (finding.textContent || finding.matchedText || '').slice(0, 60);
    const tag = finding.tagName ? `<${finding.tagName}>` : '';
    const idStr = finding.elementId ? `#${finding.elementId}` : '';

    item.innerHTML = `
      <div class="finding-severity-dot ${finding.severity}" aria-hidden="true"></div>
      <div class="finding-content">
        <div class="finding-rule-name">${escapeHtml(finding.guidelineName.replace('Sensory Characteristics — ', ''))}</div>
        <div class="finding-element-info">
          <span class="finding-tag">${escapeHtml(tag + idStr)}</span>
          <span>${escapeHtml(finding.category || '')}</span>
        </div>
        ${snippet ? `<div class="finding-text-snippet">${escapeHtml(snippet)}</div>` : ''}
      </div>
      <span class="finding-severity-badge ${finding.severity}">${finding.result}</span>
    `;

    // Events
    item.addEventListener('click', () => openFindingDetail(finding.id));
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFindingDetail(finding.id); }
    });
    item.addEventListener('mouseenter', () => {
      postToHost({ type: 'HOVER_FINDING', findingId: finding.id });
    });
    item.addEventListener('mouseleave', () => {
      postToHost({ type: 'UNHOVER_FINDING', findingId: finding.id });
    });

    return item;
  }

  // ─── Detail panel ──────────────────────────────────────────────────────────
  function openFindingDetail(findingId) {
    const finding = allFindings.find(f => f.id === findingId);
    if (!finding) return;

    activeFindingId = findingId;

    // Mark active in list
    $$('.finding-item').forEach(item => {
      item.classList.toggle('active', item.dataset.findingId === findingId);
    });

    // Populate detail panel
    populateDetailPanel(finding);
    detailPanel.classList.add('open');
    detailPanel.setAttribute('aria-hidden', 'false');
    $('detail-back').focus();

    postToHost({ type: 'CLICK_FINDING', findingId });
  }

  function closeDetailPanel() {
    detailPanel.classList.remove('open');
    detailPanel.setAttribute('aria-hidden', 'true');
    activeFindingId = null;
    $$('.finding-item').forEach(item => item.classList.remove('active'));
  }

  function populateDetailPanel(f) {
    $('detail-title').textContent = f.guidelineName.replace('Sensory Characteristics — ', '');

    const badge = $('detail-severity-badge');
    badge.textContent = f.result;
    badge.className = `finding-severity-badge ${f.severity}`;

    const body = $('detail-body');
    body.innerHTML = '';



    // Recommendation
    const rec = document.createElement('div');
    rec.className = 'recommendation-box';
    rec.innerHTML = `<strong>Recommendation</strong>${escapeHtml(f.recommendation)}`;
    body.appendChild(rec);

    // Issue details
    body.appendChild(buildDetailSection('Issue', [
      ['Description',  f.issueDescription],
      ['Guideline',    f.guidelineId],
      ['Category',     f.category],
      ['Severity',     f.severity],
      ['Matched Text', f.matchedText || '—']
    ]));

    // Element info
    body.appendChild(buildDetailSection('Element', [
      ['Tag Name',     `<${f.tagName}>` || '—'],
      ['ID',           f.elementId || '—'],
      ['Classes',      f.elementClasses || '—'],
      ['Accessible Name', f.accessibleName || '(none)'],
      ['Visibility',   f.visibilityState || '—'],
      ['Text Content', (f.textContent || '').slice(0, 200) || '—']
    ]));

    // Location
    body.appendChild(buildDetailSection('Location', [
      ['CSS Selector', f.cssSelector || '—'],
      ['XPath',        f.xpath || '—'],
      ['DOM Path',     f.domPath || '—'],
      ['Line (~)',     f.lineNumber ? `~${f.lineNumber}` : '—'],
      ['Bounding Box', f.boundingRect
        ? `x:${f.boundingRect.x} y:${f.boundingRect.y} w:${f.boundingRect.width} h:${f.boundingRect.height}`
        : '—']
    ]));

    // ARIA attributes
    const ariaEntries = Object.entries(f.ariaAttributes || {});
    if (ariaEntries.length > 0) {
      body.appendChild(buildDetailSection('ARIA Attributes', ariaEntries.map(([k, v]) => [k, v])));
    }

    // Parent
    if (f.parentInfo) {
      body.appendChild(buildDetailSection('Parent Container', [
        ['Tag',     `<${f.parentInfo.tag}>`],
        ['ID',      f.parentInfo.id || '—'],
        ['Classes', f.parentInfo.classes || '—']
      ]));
    }

    // HTML snippet
    const htmlSection = buildDetailSection('HTML', []);
    const pre = document.createElement('pre');
    pre.style.cssText = 'font-family:var(--font-mono);font-size:10px;overflow-x:auto;padding:10px 12px;background:var(--color-surface-2);margin:0;white-space:pre-wrap;word-break:break-all;color:var(--color-text-muted);';
    pre.textContent = (f.htmlSnippet || '').slice(0, 400);
    htmlSection.querySelector('.detail-section-header').after(pre);
    body.appendChild(htmlSection);

    // Metadata
    body.appendChild(buildDetailSection('Metadata', [
      ['Rule ID',    f.ruleId],
      ['Timestamp',  f.timestamp]
    ]));
  }



  function buildDetailSection(title, rows) {
    const section = document.createElement('div');
    section.className = 'detail-section';

    const header = document.createElement('div');
    header.className = 'detail-section-header';
    header.textContent = title;
    section.appendChild(header);

    for (const [key, val] of rows) {
      const row = document.createElement('div');
      row.className = 'detail-row';

      const keyEl = document.createElement('div');
      keyEl.className = 'detail-row-key';
      keyEl.textContent = key;

      const valEl = document.createElement('div');
      valEl.className = 'detail-row-value';

      // CSS/XPath/DOM path get mono treatment
      if (['CSS Selector','XPath','DOM Path','Bounding Box'].includes(key)) {
        valEl.className += ' mono';
      }

      valEl.textContent = val || '—';
      row.appendChild(keyEl);
      row.appendChild(valEl);
      section.appendChild(row);
    }

    return section;
  }



  // ─── Export ────────────────────────────────────────────────────────────────
  function requestExport(format) {
    handleExportData(allFindings, format);
  }

  function handleExportData(findings, format) {
    const meta = {
      url: (() => { try { return window.parent.location.href; } catch(e) { return 'unknown'; } })(),
      timestamp: new Date().toISOString(),
      total: findings.length,
      errors: findings.filter(f => f.severity === 'ERROR').length,
      warnings: findings.filter(f => f.severity === 'WARNING').length,
      passed: findings.filter(f => f.severity === 'PASS').length
    };

    switch (format) {
      case 'csv':  SC133_CSV.export(findings, meta); break;
      case 'json': SC133_JSON.export(findings, meta); break;
      case 'html': SC133_HTML.export(findings, meta); break;
      case 'xlsx': SC133_XLSX.export(findings, meta); break;
      case 'pdf':  SC133_PDF.export(findings, meta); break;
    }
  }

  // ─── Mutation banner ───────────────────────────────────────────────────────
  function showMutationBanner() {
    mutationBanner.classList.add('visible');
  }

  // ─── Overlay button ────────────────────────────────────────────────────────
  function updateOverlayBtn(enabled) {
    const btn = $('btn-toggle-overlay');
    btn.classList.toggle('active', enabled);
    btn.setAttribute('aria-pressed', String(enabled));
    btn.title = enabled ? 'Hide overlay highlights' : 'Show overlay highlights';
  }

  // ─── Event bindings ────────────────────────────────────────────────────────
  function bindEvents() {
    $('btn-close').addEventListener('click', () => postToHost({ type: 'CLOSE_SIDEBAR' }));
    $('btn-toggle-overlay').addEventListener('click', () => postToHost({ type: 'TOGGLE_OVERLAY' }));
    $('btn-run-scan').addEventListener('click', () => postToHost({ type: 'RUN_SCAN' }));
    $('btn-run-welcome').addEventListener('click', () => postToHost({ type: 'RUN_SCAN' }));
    $('btn-clear').addEventListener('click', () => postToHost({ type: 'CLEAR_RESULTS' }));

    $('detail-back').addEventListener('click', closeDetailPanel);
    $('btn-rescan-mutation').addEventListener('click', () => {
      mutationBanner.classList.remove('visible');
      postToHost({ type: 'RUN_SCAN' });
    });

    // Search
    $('search-input').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      applyFilters();
      renderFindings();
    });

    // Sort
    $('sort-select').addEventListener('change', (e) => {
      sortMode = e.target.value;
      applyFilters();
      renderFindings();
    });

    // Severity chips
    $$('[data-filter]').forEach(chip => {
      chip.addEventListener('click', () => {
        activeSeverityFilter = chip.dataset.filter;
        $$('[data-filter]').forEach(c => {
          c.classList.toggle('active', c.dataset.filter === activeSeverityFilter);
          c.setAttribute('aria-pressed', String(c.dataset.filter === activeSeverityFilter));
        });
        applyFilters();
        renderFindings();
      });
    });

    // Category chips
    $$('[data-category]').forEach(chip => {
      chip.addEventListener('click', () => {
        const cat = chip.dataset.category;
        if (activeCategoryFilter === cat) {
          activeCategoryFilter = null;
          chip.classList.remove('active');
          chip.setAttribute('aria-pressed', 'false');
        } else {
          activeCategoryFilter = cat;
          $$('[data-category]').forEach(c => {
            c.classList.toggle('active', c.dataset.category === cat);
            c.setAttribute('aria-pressed', String(c.dataset.category === cat));
          });
        }
        applyFilters();
        renderFindings();
      });
    });

    // Export buttons
    $$('.export-btn').forEach(btn => {
      btn.addEventListener('click', () => requestExport(btn.dataset.format));
    });

    // Keyboard: Escape closes detail panel
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && detailPanel.classList.contains('open')) {
        closeDetailPanel();
      }
    });
  }

  // ─── Utilities ─────────────────────────────────────────────────────────────
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // ─── Init ──────────────────────────────────────────────────────────────────
  function init() {
    bindEvents();
    // Signal to host that iframe is ready
    postToHost({ type: 'IFRAME_READY' });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
