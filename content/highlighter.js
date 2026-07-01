/**
 * highlighter.js — Element highlight box management
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 *
 * Draws absolutely-positioned highlight boxes over flagged elements.
 * Supports hover, click, and persistent modes.
 */

/* global SC133_HIGHLIGHTER, SC133_SEVERITY, SC133_VISIBILITY */
var SC133_HIGHLIGHTER = (function () {
  'use strict';

  // Map: finding.id → { box: HTMLElement, finding: object }
  const boxes = new Map();
  let highlightHost = null;
  let visible = true;

  const COLORS = {
    ERROR:   { border: '#dc2626', bg: 'rgba(220,38,38,0.08)',   badge: '#dc2626' },
    WARNING: { border: '#d97706', bg: 'rgba(217,119,6,0.08)',   badge: '#d97706' },
    PASS:    { border: '#16a34a', bg: 'rgba(22,163,74,0.08)',   badge: '#16a34a' }
  };

  // ─── Host layer ───────────────────────────────────────────────────────────────
  function ensureHost() {
    if (highlightHost && document.documentElement.contains(highlightHost)) return highlightHost;

    highlightHost = document.createElement('div');
    highlightHost.id = 'sc133-overlay-host';
    highlightHost.setAttribute('aria-hidden', 'true');
    highlightHost.style.cssText = `
      position: absolute !important;
      top: 0 !important;
      left: 0 !important;
      width: 0 !important;
      height: 0 !important;
      pointer-events: none !important;
      z-index: 2147483646 !important;
      overflow: visible !important;
    `;

    // Inject styles and keyframe animations for high visibility
    const style = document.createElement('style');
    style.textContent = `
      #sc133-overlay-host .sc133-highlight-box {
        position: absolute !important;
        pointer-events: none !important;
        box-sizing: border-box !important;
        border-radius: 4px !important;
        transition: opacity 0.2s ease, transform 0.2s ease !important;
        z-index: 2147483645 !important;
      }
      #sc133-overlay-host .sc133-error {
        border: 3px dashed #dc2626 !important;
        background: rgba(220, 38, 38, 0.15) !important;
        box-shadow: 0 0 0 2px rgba(220, 38, 38, 0.4), inset 0 0 8px rgba(220, 38, 38, 0.25) !important;
        animation: sc133-pulse-slow 2s infinite ease-in-out !important;
      }
      #sc133-overlay-host .sc133-warning {
        border: 3px dashed #d97706 !important;
        background: rgba(217, 119, 6, 0.15) !important;
        box-shadow: 0 0 0 2px rgba(217, 119, 6, 0.4), inset 0 0 8px rgba(217, 119, 6, 0.25) !important;
        animation: sc133-pulse-slow 2s infinite ease-in-out !important;
      }
      #sc133-overlay-host .sc133-pass {
        border: 3px solid #16a34a !important;
        background: rgba(22, 163, 74, 0.1) !important;
        box-shadow: 0 0 0 1px rgba(22, 163, 74, 0.4) !important;
      }
      #sc133-overlay-host .sc133-active {
        border: 4px solid #3b82f6 !important;
        z-index: 2147483647 !important;
        animation: sc133-active-glow 0.8s infinite ease-in-out !important;
        transform: scale(1.02) !important;
      }
      @keyframes sc133-active-glow {
        0% { box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.9), 0 0 12px rgba(59, 130, 246, 0.6); }
        50% { box-shadow: 0 0 0 8px rgba(59, 130, 246, 0.4), 0 0 24px rgba(59, 130, 246, 0.9); }
        100% { box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.9), 0 0 12px rgba(59, 130, 246, 0.6); }
      }
      @keyframes sc133-pulse-slow {
        0% { opacity: 0.8; }
        50% { opacity: 1; }
        100% { opacity: 0.8; }
      }
    `;
    highlightHost.appendChild(style);

    document.documentElement.appendChild(highlightHost);
    return highlightHost;
  }

  // ─── Create a single highlight box ───────────────────────────────────────────
  function createBox(finding) {
    const { severity, id } = finding;
    const el = finding.element;
    if (!el || !document.documentElement.contains(el)) return null;

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return null;

    const colors = COLORS[severity] || COLORS.WARNING;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    const box = document.createElement('div');
    box.className = `sc133-highlight-box sc133-${severity.toLowerCase()}`;
    box.dataset.findingId = id;
    box.setAttribute('role', 'presentation');

    updateBoxPosition(box, el, rect, colors, scrollX, scrollY);

    // Badge label
    const badge = document.createElement('span');
    badge.className = 'sc133-badge';
    badge.textContent = SC133_SEVERITY.getIcon(severity);
    badge.style.cssText = `
      position: absolute !important;
      top: -10px !important;
      left: -1px !important;
      background: ${colors.badge} !important;
      color: #fff !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      line-height: 1 !important;
      padding: 2px 4px !important;
      border-radius: 3px !important;
      pointer-events: none !important;
      font-family: monospace !important;
      white-space: nowrap !important;
      z-index: 1 !important;
    `;
    box.appendChild(badge);

    return box;
  }

  function updateBoxPosition(box, el, rect, colors, scrollX, scrollY) {
    box.style.setProperty('top', `${rect.top + scrollY - 2}px`, 'important');
    box.style.setProperty('left', `${rect.left + scrollX - 2}px`, 'important');
    box.style.setProperty('width', `${rect.width + 4}px`, 'important');
    box.style.setProperty('height', `${rect.height + 4}px`, 'important');
  }

  // ─── Add a finding highlight ──────────────────────────────────────────────────
  function add(finding) {
    if (!finding || !finding.id || !finding.element) return;
    if (boxes.has(finding.id)) return;

    const host = ensureHost();
    const box = createBox(finding);
    if (!box) return;

    host.appendChild(box);
    boxes.set(finding.id, { box, finding });

    if (!visible) box.style.display = 'none';
  }

  // ─── Remove a finding highlight ───────────────────────────────────────────────
  function remove(findingId) {
    const entry = boxes.get(findingId);
    if (entry) {
      entry.box.remove();
      boxes.delete(findingId);
    }
  }

  // ─── Clear all highlights ─────────────────────────────────────────────────────
  function clearAll() {
    boxes.forEach(({ box }) => box.remove());
    boxes.clear();
  }

  // ─── Toggle overall visibility ────────────────────────────────────────────────
  function setVisible(show) {
    visible = show;
    boxes.forEach(({ box }) => {
      box.style.display = show ? 'block' : 'none';
    });
  }

  function toggleVisibility() {
    setVisible(!visible);
    return visible;
  }

  // ─── Hover highlight (active ring) ───────────────────────────────────────────
  function activateHighlight(findingId) {
    boxes.forEach(({ box }, id) => {
      if (id === findingId) {
        box.classList.add('sc133-active');
      } else {
        box.classList.remove('sc133-active');
      }
    });
  }

  function deactivateHighlight(findingId) {
    const entry = boxes.get(findingId);
    if (entry) {
      entry.box.classList.remove('sc133-active');
    }
  }

  function deactivateAll() {
    boxes.forEach(({ box }) => {
      box.classList.remove('sc133-active');
    });
  }

  // ─── Reposition all on scroll/resize ─────────────────────────────────────────
  function repositionAll() {
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    boxes.forEach(({ box, finding }) => {
      const el = finding.element;
      if (!el || !document.documentElement.contains(el)) {
        box.style.display = 'none';
        return;
      }
      const rect = el.getBoundingClientRect();
      const colors = COLORS[finding.severity] || COLORS.WARNING;
      updateBoxPosition(box, el, rect, colors, scrollX, scrollY);
    });
  }

  // ─── Scroll / resize listeners ────────────────────────────────────────────────
  let repositionRaf = null;
  function scheduleReposition() {
    if (repositionRaf) cancelAnimationFrame(repositionRaf);
    repositionRaf = requestAnimationFrame(repositionAll);
  }

  window.addEventListener('scroll', scheduleReposition, { passive: true });
  window.addEventListener('resize', scheduleReposition, { passive: true });

  return {
    add,
    remove,
    clearAll,
    setVisible,
    toggleVisibility,
    activateHighlight,
    deactivateHighlight,
    deactivateAll,
    repositionAll,
    get isVisible() { return visible; }
  };
})();
