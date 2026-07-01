/**
 * visibilityUtils.js — Element visibility detection and bounding rect utilities
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 */

/* global SC133_VISIBILITY */
var SC133_VISIBILITY = (function () {
  'use strict';

  /**
   * Check if an element is visible in the DOM
   * (not hidden via CSS, aria-hidden, or zero dimensions).
   * @param {Element} el
   * @returns {boolean}
   */
  function isVisible(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;

    // aria-hidden check
    if (el.getAttribute('aria-hidden') === 'true') return false;

    // Check computed style chain
    let current = el;
    while (current && current !== document.documentElement) {
      const style = window.getComputedStyle(current);
      if (style.display === 'none') return false;
      if (style.visibility === 'hidden' || style.visibility === 'collapse') return false;
      if (parseFloat(style.opacity) === 0) return false;
      current = current.parentElement;
    }

    // Check dimensions (collapsed elements)
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;

    return true;
  }

  /**
   * Check if element is in the viewport.
   * @param {Element} el
   * @returns {boolean}
   */
  function isInViewport(el) {
    if (!isVisible(el)) return false;
    const rect = el.getBoundingClientRect();
    return (
      rect.top < window.innerHeight &&
      rect.bottom > 0 &&
      rect.left < window.innerWidth &&
      rect.right > 0
    );
  }

  /**
   * Get bounding rectangle with scroll offset included.
   * @param {Element} el
   * @returns {{ x: number, y: number, width: number, height: number, top: number, left: number, right: number, bottom: number }}
   */
  function getBoundingRect(el) {
    if (!el) return { x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0 };
    try {
      const rect = el.getBoundingClientRect();
      const scrollX = window.scrollX || window.pageXOffset || 0;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      return {
        x: Math.round(rect.left + scrollX),
        y: Math.round(rect.top + scrollY),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        top: Math.round(rect.top + scrollY),
        left: Math.round(rect.left + scrollX),
        right: Math.round(rect.right + scrollX),
        bottom: Math.round(rect.bottom + scrollY),
        // For screenshot cropping (viewport-relative, with DPR)
        viewportX: Math.round(rect.left),
        viewportY: Math.round(rect.top),
        dpr: window.devicePixelRatio || 1
      };
    } catch (e) {
      return { x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0 };
    }
  }

  /**
   * Get visibility state as a descriptive string.
   * @param {Element} el
   * @returns {string}
   */
  function getVisibilityState(el) {
    if (!el) return 'unknown';
    if (!isVisible(el)) return 'hidden';
    if (!isInViewport(el)) return 'visible-offscreen';
    return 'visible';
  }

  /**
   * Scroll element into view.
   * @param {Element} el
   */
  function scrollIntoView(el) {
    if (!el) return;
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    } catch (e) {
      el.scrollIntoView(false);
    }
  }

  return {
    isVisible,
    isInViewport,
    getBoundingRect,
    getVisibilityState,
    scrollIntoView
  };
})();
