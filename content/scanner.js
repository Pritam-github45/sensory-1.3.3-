/**
 * scanner.js — Main DOM scanning orchestrator
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 *
 * Responsibilities:
 *  - Coordinate full-page incremental scan using requestIdleCallback
 *  - MutationObserver for dynamic content
 *  - Dispatch results to overlay and sidebar
 *  - Provide public API via window.__sc133AuditorLoaded
 */

/* global SC133_DOM, SC133_RULES, SC133_SEVERITY, SC133_OVERLAY, SC133_SIDEBAR */

// Guard: if already initialized, just toggle the sidebar and exit
if (window.__sc133AuditorLoaded) {
  window.__sc133AuditorLoaded.toggleSidebar();
} else {

(function () {
  'use strict';

  // ─── State ────────────────────────────────────────────────────────────────────
  let findings = [];
  let isScanning = false;
  let scanAbortController = null;
  let mutationObserver = null;
  let mutationDebounceTimer = null;
  let sidebarOpen = false;

  const BATCH_SIZE = 80;
  const MUTATION_DEBOUNCE_MS = 400;

  // ─── Finding ID generator ─────────────────────────────────────────────────────
  let findingIdCounter = 0;
  function nextId() {
    return `sc133-finding-${++findingIdCounter}`;
  }

  // ─── Main scan function ───────────────────────────────────────────────────────
  async function runScan() {
    if (isScanning) {
      console.log('[SC1.3.3] Scan already in progress, aborting previous...');
      abortScan();
    }

    isScanning = true;
    findings = [];
    findingIdCounter = 0;

    // Notify sidebar that scan has started
    SC133_SIDEBAR.onScanStart();

    const root = document.body;
    const elements = SC133_DOM.getAllAuditableElements(root);
    const batches = SC133_DOM.batchElements(elements, BATCH_SIZE);
    const total = elements.length;
    let processed = 0;

    for (const batch of batches) {
      if (!isScanning) break; // Aborted

      await processBatch(batch);

      processed += batch.length;
      const progress = Math.round((processed / total) * 100);
      SC133_SIDEBAR.onScanProgress(progress, processed, total);

      // Yield to browser between batches
      await yieldToMain();
    }

    isScanning = false;

    // Assign IDs and DOM order index
    findings.forEach((f, i) => {
      f.id = nextId();
      f.domOrder = i;
    });

    // Update overlay and sidebar with results
    SC133_OVERLAY.render(findings);
    SC133_SIDEBAR.onScanComplete(findings);

    console.log(`[SC1.3.3] Scan complete. ${findings.length} findings.`);
  }

  async function processBatch(elements) {
    return new Promise((resolve) => {
      const work = () => {
        for (const el of elements) {
          if (SC133_DOM.isExtensionElement(el)) continue;
          try {
            const elFindings = SC133_RULES.scanElement(el);
            findings.push(...elFindings);

            // Live highlight as we find issues
            for (const finding of elFindings) {
              SC133_OVERLAY.addFinding(finding);
            }
          } catch (e) {
            // Silently skip errors on individual elements
          }
        }
        resolve();
      };

      if (typeof requestIdleCallback !== 'undefined') {
        requestIdleCallback(work, { timeout: 500 });
      } else {
        setTimeout(work, 0);
      }
    });
  }

  function abortScan() {
    isScanning = false;
    if (scanAbortController) {
      scanAbortController.abort();
      scanAbortController = null;
    }
  }

  function clearResults() {
    findings = [];
    findingIdCounter = 0;
    SC133_OVERLAY.clear();
    SC133_SIDEBAR.onClear();
  }

  // ─── MutationObserver (dynamic content) ──────────────────────────────────────
  function startMutationObserver() {
    if (mutationObserver) return;

    mutationObserver = new MutationObserver((mutations) => {
      // Ignore our own DOM changes (overlay/sidebar inserts)
      const hasRelevantMutation = mutations.some(m => {
        const target = m.target;
        return !SC133_DOM.isExtensionElement(target);
      });

      if (!hasRelevantMutation) return;

      // Debounce re-scan
      clearTimeout(mutationDebounceTimer);
      mutationDebounceTimer = setTimeout(() => {
        if (findings.length > 0 && sidebarOpen) {
          // Only auto-rescan if sidebar is open
          SC133_SIDEBAR.showMutationBanner();
        }
      }, MUTATION_DEBOUNCE_MS);
    });

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-label', 'aria-labelledby', 'alt', 'role', 'class', 'style']
    });
  }

  function stopMutationObserver() {
    if (mutationObserver) {
      mutationObserver.disconnect();
      mutationObserver = null;
    }
    clearTimeout(mutationDebounceTimer);
  }

  // ─── Sidebar toggle ───────────────────────────────────────────────────────────
  function toggleSidebar() {
    if (sidebarOpen) {
      SC133_SIDEBAR.close();
      SC133_OVERLAY.hide();
      stopMutationObserver();
      sidebarOpen = false;
    } else {
      SC133_SIDEBAR.open();
      SC133_OVERLAY.show();
      startMutationObserver();
      sidebarOpen = true;

      // Auto-run scan if no results yet
      if (findings.length === 0) {
        setTimeout(runScan, 300);
      }
    }
  }

  // ─── Summary helper ───────────────────────────────────────────────────────────
  function getSummary() {
    const errors = findings.filter(f => f.severity === 'ERROR').length;
    const warnings = findings.filter(f => f.severity === 'WARNING').length;
    const passes = findings.filter(f => f.severity === 'PASS').length;
    const total = findings.length;
    const compliance = total > 0 ? Math.round(((passes + warnings * 0.5) / total) * 100) : 100;
    return { errors, warnings, passes, total, compliance };
  }

  // ─── Finding by ID ────────────────────────────────────────────────────────────
  function getFindingById(id) {
    return findings.find(f => f.id === id) || null;
  }

  function getAllFindings() {
    return findings;
  }

  // ─── Idle yield ───────────────────────────────────────────────────────────────
  function yieldToMain() {
    return new Promise(resolve => setTimeout(resolve, 0));
  }

  // ─── Listen for custom toggle event from background.js ───────────────────────
  document.addEventListener('sc133:toggle', toggleSidebar);

  // ─── Public API ───────────────────────────────────────────────────────────────
  window.__sc133AuditorLoaded = {
    toggleSidebar,
    runScan,
    clearResults,
    abortScan,
    getSummary,
    getFindingById,
    getAllFindings,
    get findings() { return findings; },
    get isScanning() { return isScanning; }
  };

  console.log('[SC1.3.3] Auditor content script loaded. Click extension icon to open sidebar.');
})();

} // end else (double-injection guard)
