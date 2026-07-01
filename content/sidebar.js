/**
 * sidebar.js — Sidebar injection and communication bridge
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 *
 * Injects a Shadow DOM host on the right side of the page.
 * Shrinks the page body to make room (like browser DevTools).
 * Manages communication between the sidebar iframe and scanner.
 */

/* global SC133_SIDEBAR, SC133_OVERLAY, SC133_HIGHLIGHTER, SC133_SEVERITY */
var SC133_SIDEBAR = (function () {
  'use strict';

  const DEFAULT_WIDTH = 420;
  const MIN_WIDTH = 300;
  const MAX_WIDTH = 700;

  let sidebarHost = null;
  let iframe = null;
  let isOpen = false;
  let currentWidth = DEFAULT_WIDTH;
  let originalBodyStyles = {};
  let resizing = false;
  let resizeStartX = 0;
  let resizeStartWidth = 0;

  // ─── Open / Close ─────────────────────────────────────────────────────────────
  function open() {
    if (isOpen) return;

    // Restore settings
    chrome.storage.local.get(['sidebarWidth'], (res) => {
      currentWidth = res.sidebarWidth || DEFAULT_WIDTH;
      _injectSidebar();
    });
  }

  function _injectSidebar() {
    if (!sidebarHost) {
      _createHost();
    }

    sidebarHost.style.setProperty('display', 'flex', 'important');
    _shrinkPage(currentWidth);
    isOpen = true;

    // Expose bridge for overlay→sidebar communication
    window.__sc133SidebarBridge = {
      openFindingDetail: (findingId) => {
        _postToSidebar({ type: 'OPEN_FINDING', findingId });
      }
    };
  }

  function close() {
    if (!isOpen) return;
    if (sidebarHost) {
      sidebarHost.style.setProperty('display', 'none', 'important');
    }
    _restorePage();
    isOpen = false;
    window.__sc133SidebarBridge = null;
  }

  // ─── Page width manipulation ──────────────────────────────────────────────────
  function _shrinkPage(width) {
    // Save original styles
    originalBodyStyles = {
      marginRight: document.body.style.marginRight,
      boxSizing: document.body.style.boxSizing,
      transition: document.body.style.transition,
      overflow: document.body.style.overflow
    };

    const body = document.body;
    body.style.setProperty('margin-right', `${width}px`, 'important');
    body.style.setProperty('box-sizing', 'border-box', 'important');
    body.style.setProperty('transition', 'margin-right 0.2s ease', 'important');
    body.style.setProperty('overflow', 'hidden', 'important');
  }

  function _restorePage() {
    const body = document.body;
    body.style.marginRight = originalBodyStyles.marginRight || '';
    body.style.boxSizing = originalBodyStyles.boxSizing || '';
    body.style.transition = originalBodyStyles.transition || '';
    body.style.overflow = originalBodyStyles.overflow || '';
  }

  function _resizePage(width) {
    currentWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, width));
    if (sidebarHost) {
      sidebarHost.style.width = `${currentWidth}px`;
    }
    document.body.style.setProperty('margin-right', `${currentWidth}px`, 'important');
    chrome.storage.local.set({ sidebarWidth: currentWidth });
  }

  // ─── Create sidebar DOM ───────────────────────────────────────────────────────
  function _createHost() {
    sidebarHost = document.createElement('div');
    sidebarHost.id = 'sc133-sidebar-host';
    sidebarHost.setAttribute('aria-label', 'WCAG 1.3.3 Accessibility Auditor Sidebar');
    sidebarHost.setAttribute('role', 'complementary');

    sidebarHost.style.cssText = `
      position: fixed !important;
      top: 0 !important;
      right: 0 !important;
      width: ${currentWidth}px !important;
      height: 100vh !important;
      z-index: 2147483647 !important;
      box-shadow: -4px 0 24px rgba(0,0,0,0.18) !important;
      background: transparent !important;
      border-left: 1px solid rgba(0,0,0,0.12) !important;
      display: flex !important;
      flex-direction: row !important;
      overflow: hidden !important;
    `;

    // Resize handle
    const handle = document.createElement('div');
    handle.id = 'sc133-resize-handle';
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-label', 'Drag to resize sidebar');
    handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('tabindex', '0');
    handle.style.cssText = `
      width: 6px !important;
      height: 100% !important;
      cursor: col-resize !important;
      background: transparent !important;
      flex-shrink: 0 !important;
      position: relative !important;
      z-index: 1 !important;
      transition: background 0.15s !important;
    `;
    handle.addEventListener('mouseenter', () => {
      handle.style.background = 'rgba(59,130,246,0.3)';
    });
    handle.addEventListener('mouseleave', () => {
      if (!resizing) handle.style.background = 'transparent';
    });

    // Iframe for sidebar content
    iframe = document.createElement('iframe');
    iframe.id = 'sc133-sidebar-frame';
    iframe.src = chrome.runtime.getURL('ui/sidebar.html');
    iframe.setAttribute('title', 'WCAG 1.3.3 Accessibility Audit Results');
    iframe.setAttribute('aria-label', 'Accessibility audit results sidebar');
    iframe.style.cssText = `
      flex: 1 !important;
      width: 100% !important;
      height: 100% !important;
      border: none !important;
      background: #fff !important;
    `;

    // Listen for messages from the sidebar iframe
    window.addEventListener('message', _handleIframeMessage);

    sidebarHost.appendChild(handle);
    sidebarHost.appendChild(iframe);
    document.documentElement.appendChild(sidebarHost);

    // Setup resize
    _initResize(handle);

    // Wait for iframe to load, then init
    iframe.addEventListener('load', () => {
      _postToSidebar({ type: 'INIT', version: '1.0.0' });
    });
  }

  // ─── Resize logic ─────────────────────────────────────────────────────────────
  function _initResize(handle) {
    handle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      resizing = true;
      resizeStartX = e.clientX;
      resizeStartWidth = currentWidth;
      handle.style.background = 'rgba(59,130,246,0.5)';
      document.body.style.userSelect = 'none';
    });

    // Keyboard resize
    handle.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { _resizePage(currentWidth + 20); e.preventDefault(); }
      if (e.key === 'ArrowRight') { _resizePage(currentWidth - 20); e.preventDefault(); }
    });

    document.addEventListener('mousemove', (e) => {
      if (!resizing) return;
      const delta = resizeStartX - e.clientX;
      _resizePage(resizeStartWidth + delta);
    }, { passive: true });

    document.addEventListener('mouseup', () => {
      if (resizing) {
        resizing = false;
        handle.style.background = 'transparent';
        document.body.style.userSelect = '';
      }
    });
  }

  // ─── Post message to sidebar iframe ──────────────────────────────────────────
  function _postToSidebar(data) {
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage({ source: 'sc133-host', ...data }, '*');
    }
  }

  // ─── Handle messages FROM the sidebar iframe ──────────────────────────────────
  function _handleIframeMessage(event) {
    if (!event.data || event.data.source !== 'sc133-sidebar') return;
    const { type, findingId, data } = event.data;

    switch (type) {
      case 'IFRAME_READY':
        // Dashboard signals it has loaded — send the INIT handshake
        _postToSidebar({ type: 'INIT', version: '1.0.0' });
        break;

      case 'HOVER_FINDING':
        SC133_OVERLAY.highlightFinding(findingId);
        break;

      case 'UNHOVER_FINDING':
        SC133_OVERLAY.unhighlightFinding(findingId);
        break;

      case 'CLICK_FINDING':
        SC133_OVERLAY.highlightFinding(findingId);
        break;

      case 'RUN_SCAN':
        window.__sc133AuditorLoaded?.runScan();
        break;

      case 'CLEAR_RESULTS':
        window.__sc133AuditorLoaded?.clearResults();
        break;

      case 'TOGGLE_OVERLAY':
        SC133_OVERLAY.toggle();
        _postToSidebar({ type: 'OVERLAY_STATE', enabled: SC133_OVERLAY.isEnabled });
        break;

      case 'CLOSE_SIDEBAR':
        window.__sc133AuditorLoaded?.toggleSidebar();
        break;

      case 'EXPORT_REQUEST':
        _handleExport(data);
        break;

      case 'DOWNLOAD_FILE':
        chrome.runtime.sendMessage({
          type: 'DOWNLOAD_FILE',
          dataUrl: event.data.dataUrl,
          filename: event.data.filename
        });
        break;

      default:
        break;
    }
  }

  // ─── Export handler ───────────────────────────────────────────────────────────
  function _handleExport(data) {
    const findings = window.__sc133AuditorLoaded?.getAllFindings() || [];
    _postToSidebar({ type: 'EXPORT_DATA', findings, format: data?.format });
  }


  // ─── Scanner callbacks ────────────────────────────────────────────────────────
  function onScanStart() {
    _postToSidebar({ type: 'SCAN_START' });
  }

  function onScanProgress(progress, processed, total) {
    _postToSidebar({ type: 'SCAN_PROGRESS', progress, processed, total });
  }

  function onScanComplete(findings) {
    // Strip DOM element references before posting (can't clone DOM nodes)
    const serialized = findings.map(serializeFinding);
    _postToSidebar({ type: 'SCAN_COMPLETE', findings: serialized });
  }

  function onClear() {
    _postToSidebar({ type: 'CLEARED' });
  }

  function showMutationBanner() {
    _postToSidebar({ type: 'DOM_CHANGED' });
  }

  // ─── Serialize finding for postMessage ────────────────────────────────────────
  function serializeFinding(f) {
    const { element, ...rest } = f;
    return {
      ...rest,
      ariaAttributes: f.ariaAttributes || {},
      parentInfo: f.parentInfo || null,
      boundingRect: f.boundingRect || null
    };
  }

  return {
    open,
    close,
    onScanStart,
    onScanProgress,
    onScanComplete,
    onClear,
    showMutationBanner,
    get isOpen() { return isOpen; }
  };
})();
