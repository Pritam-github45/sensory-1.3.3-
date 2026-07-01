/**
 * background.js — Service Worker for WCAG 1.3.3 Sensory Auditor
 * Handles: tab screenshot capture, message routing, storage, download triggers
 */

// Script files in correct dependency order
const CONTENT_SCRIPTS = [
  'utils/domUtils.js',
  'utils/xpathUtils.js',
  'utils/selectorUtils.js',
  'utils/visibilityUtils.js',
  'content/accessibilityName.js',
  'content/xpath.js',
  'content/selector.js',
  'rules/keywordDictionary.js',
  'rules/severityEngine.js',
  'rules/sensoryRules.js',
  'content/highlighter.js',
  'content/overlay.js',
  'content/sidebar.js',
  'content/scanner.js'
];

// ─── Extension icon click: toggle sidebar ──────────────────────────────────────
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;

  // Guard: can't inject into chrome:// or extension pages
  const url = tab.url || '';
  if (url.startsWith('chrome://') || url.startsWith('chrome-extension://') || url.startsWith('about:')) {
    console.warn('[SC1.3.3 BG] Cannot inject into this page:', url);
    return;
  }

  try {
    // Step 1: Check if content scripts are already initialised
    const checkResult = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => typeof window.__sc133AuditorLoaded !== 'undefined'
    });

    const alreadyLoaded = checkResult?.[0]?.result === true;

    if (!alreadyLoaded) {
      // Step 2: Inject all content scripts programmatically
      console.log('[SC1.3.3 BG] Injecting content scripts into tab', tab.id);
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: CONTENT_SCRIPTS
      });
      // Give scripts a moment to initialise
      await new Promise(r => setTimeout(r, 250));
    }

    // Step 3: Toggle the sidebar
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        if (window.__sc133AuditorLoaded && typeof window.__sc133AuditorLoaded.toggleSidebar === 'function') {
          window.__sc133AuditorLoaded.toggleSidebar();
        } else {
          console.error('[SC1.3.3] __sc133AuditorLoaded not found after injection!');
        }
      }
    });

  } catch (err) {
    console.error('[SC1.3.3 BG] Toggle error:', err.message, err);
  }
});

// ─── Message Router ────────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return false;
  const { type } = message;



  if (type === 'DOWNLOAD_FILE') {
    handleDownload(message.dataUrl, message.filename, sendResponse);
    return true;
  }

  if (type === 'GET_TAB_ID') {
    sendResponse({ tabId: sender.tab?.id });
    return false;
  }

  return false;
});


// ─── Download Handler ───────────────────────────────────────────────────────────
function handleDownload(dataUrl, filename, sendResponse) {
  chrome.downloads.download(
    { url: dataUrl, filename, saveAs: true },
    (downloadId) => {
      if (chrome.runtime.lastError) {
        console.error('[SC1.3.3 BG] Download failed:', chrome.runtime.lastError.message);
        if (typeof sendResponse === 'function') {
          sendResponse({ error: chrome.runtime.lastError.message });
        }
      } else {
        if (typeof sendResponse === 'function') {
          sendResponse({ downloadId });
        }
      }
    }
  );
}

// ─── Storage initialisation ─────────────────────────────────────────────────────
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    sidebarWidth: 420,
    overlayEnabled: true,
    highlightMode: 'border',
    scanOnLoad: false,
    lastScanResults: null
  });
  console.log('[SC1.3.3] Extension installed / updated. v1.0.1');
});
