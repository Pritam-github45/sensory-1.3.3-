/**
 * overlay.js — Overlay layer coordinator
 * Wraps SC133_HIGHLIGHTER and provides a clean API for the scanner and sidebar.
 * Handles: add/clear/show/hide, element click → sidebar sync, hover sync.
 */

/* global SC133_OVERLAY, SC133_HIGHLIGHTER, SC133_VISIBILITY */
var SC133_OVERLAY = (function () {
  'use strict';

  let _findings = [];
  let _overlayEnabled = true;

  // ─── Render all findings ──────────────────────────────────────────────────────
  function render(findings) {
    _findings = findings;
    SC133_HIGHLIGHTER.clearAll();
    if (!_overlayEnabled) return;

    for (const finding of findings) {
      SC133_HIGHLIGHTER.add(finding);
    }

    // Attach click delegation on the page for element→sidebar sync
    attachPageClickListener();
  }

  // ─── Add a single finding live ────────────────────────────────────────────────
  function addFinding(finding) {
    _findings.push(finding);
    if (_overlayEnabled) {
      SC133_HIGHLIGHTER.add(finding);
    }
  }

  // ─── Clear all ────────────────────────────────────────────────────────────────
  function clear() {
    _findings = [];
    SC133_HIGHLIGHTER.clearAll();
  }

  // ─── Show / hide ──────────────────────────────────────────────────────────────
  function show() {
    _overlayEnabled = true;
    SC133_HIGHLIGHTER.setVisible(true);
  }

  function hide() {
    _overlayEnabled = false;
    SC133_HIGHLIGHTER.setVisible(false);
  }

  function toggle() {
    if (_overlayEnabled) hide(); else show();
    return _overlayEnabled;
  }

  // ─── Highlight a specific finding (hover from sidebar) ────────────────────────
  function highlightFinding(findingId) {
    SC133_HIGHLIGHTER.activateHighlight(findingId);
    // Scroll element into view
    const finding = _findings.find(f => f.id === findingId);
    if (finding?.element) {
      SC133_VISIBILITY.scrollIntoView(finding.element);
    }
  }

  function unhighlightFinding(findingId) {
    SC133_HIGHLIGHTER.deactivateHighlight(findingId);
  }

  function clearAllHighlights() {
    SC133_HIGHLIGHTER.deactivateAll();
  }

  // ─── Page click listener: clicking a highlighted element opens detail panel ──
  let _clickListenerAttached = false;
  function attachPageClickListener() {
    if (_clickListenerAttached) return;
    _clickListenerAttached = true;

    document.addEventListener('click', (e) => {
      // Find the finding whose element was clicked
      const clicked = e.target;
      const finding = _findings.find(f => {
        const el = f.element;
        return el && (el === clicked || el.contains(clicked));
      });

      if (finding) {
        // Tell the sidebar to open the detail panel for this finding
        window.__sc133SidebarBridge?.openFindingDetail(finding.id);
        SC133_HIGHLIGHTER.activateHighlight(finding.id);
      }
    }, { capture: false });
  }

  return {
    render,
    addFinding,
    clear,
    show,
    hide,
    toggle,
    highlightFinding,
    unhighlightFinding,
    clearAllHighlights,
    get isEnabled() { return _overlayEnabled; }
  };
})();
