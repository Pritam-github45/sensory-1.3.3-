/**
 * selectorUtils.js — Unique CSS selector generation
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 */

/* global SC133_SELECTOR */
var SC133_SELECTOR = (function () {
  'use strict';

  /**
   * Generate a unique CSS selector for an element.
   * Tries: ID → class chain → nth-child fallback.
   * @param {Element} el
   * @returns {string}
   */
  function getSelector(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return '';
    if (el === document.body) return 'body';
    if (el === document.documentElement) return 'html';

    // Use ID if unique
    if (el.id) {
      try {
        const escaped = CSS.escape(el.id);
        if (document.querySelectorAll(`#${escaped}`).length === 1) {
          return `#${escaped}`;
        }
      } catch (e) { /* ignore */ }
    }

    // Build selector chain
    const parts = [];
    let current = el;

    while (current && current !== document.documentElement && current !== document) {
      let part = current.tagName.toLowerCase();
      const parent = current.parentElement;

      if (!parent) break;

      // Try ID shortcut
      if (current.id) {
        try {
          const escaped = CSS.escape(current.id);
          if (document.querySelectorAll(`#${escaped}`).length === 1) {
            parts.unshift(`#${escaped}`);
            break;
          }
        } catch (e) { /* ignore */ }
      }

      // Add up to 2 classes if they help disambiguate
      if (current.className && typeof current.className === 'string') {
        const classes = current.className.trim().split(/\s+/).filter(c => c && !/^\d/.test(c));
        for (const cls of classes.slice(0, 2)) {
          try {
            const candidate = `${part}.${CSS.escape(cls)}`;
            if (parent.querySelectorAll(candidate).length === 1) {
              part = candidate;
              break;
            }
          } catch (e) { /* ignore */ }
        }
      }

      // Add nth-child if still ambiguous
      const siblings = Array.from(parent.children).filter(
        c => c.tagName === current.tagName
      );
      if (siblings.length > 1) {
        const idx = siblings.indexOf(current) + 1;
        part += `:nth-child(${idx})`;
      }

      parts.unshift(part);
      current = parent;

      if (current && current.tagName.toLowerCase() === 'body') {
        parts.unshift('body');
        break;
      }
    }

    const selector = parts.join(' > ');

    // Validate
    try {
      const matched = document.querySelectorAll(selector);
      if (matched.length === 1) return selector;
      if (matched.length > 1) {
        // Make more specific with nth-of-type
        const idx = Array.from(matched).indexOf(el) + 1;
        return `${selector}:nth-of-type(${idx})`;
      }
    } catch (e) { /* fall through */ }

    return selector;
  }

  /**
   * Find element by CSS selector.
   * @param {string} selector
   * @returns {Element|null}
   */
  function findBySelector(selector) {
    try {
      return document.querySelector(selector);
    } catch (e) {
      return null;
    }
  }

  return {
    getSelector,
    findBySelector
  };
})();
