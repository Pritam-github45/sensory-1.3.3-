/**
 * xpathUtils.js — XPath and DOM path generation
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 */

/* global SC133_XPATH */
var SC133_XPATH = (function () {
  'use strict';

  /**
   * Generate XPath for an element.
   * Produces a unique, absolute XPath string.
   * @param {Element} el
   * @returns {string}
   */
  function getXPath(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return '';
    if (el === document.body) return '/html/body';
    if (el === document.documentElement) return '/html';

    // Use ID if available (shorter, stable)
    if (el.id && /^[a-zA-Z][\w:-]*$/.test(el.id)) {
      // Verify ID uniqueness
      if (document.querySelectorAll(`#${CSS.escape(el.id)}`).length === 1) {
        return `//*[@id="${el.id}"]`;
      }
    }

    const parts = [];
    let current = el;

    while (current && current.nodeType === Node.ELEMENT_NODE && current !== document.documentElement) {
      const tag = current.tagName.toLowerCase();
      const parent = current.parentElement;

      if (!parent) break;

      // Count siblings of same tag to determine index
      const siblings = Array.from(parent.children).filter(
        c => c.tagName.toLowerCase() === tag
      );

      if (siblings.length === 1) {
        parts.unshift(tag);
      } else {
        const idx = siblings.indexOf(current) + 1;
        parts.unshift(`${tag}[${idx}]`);
      }

      current = parent;
    }

    return '/html/' + parts.join('/');
  }

  /**
   * Generate a readable DOM path (e.g., "body > main > section > div#content > p").
   * @param {Element} el
   * @returns {string}
   */
  function getDomPath(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return '';

    const parts = [];
    let current = el;

    while (current && current !== document.documentElement && current !== document) {
      const tag = current.tagName.toLowerCase();
      let part = tag;

      if (current.id) {
        part += `#${current.id}`;
      } else if (current.className && typeof current.className === 'string') {
        const classes = current.className.trim().split(/\s+/).slice(0, 2).join('.');
        if (classes) part += `.${classes}`;
      }

      parts.unshift(part);
      current = current.parentElement;

      // Stop at body
      if (current && current.tagName.toLowerCase() === 'body') {
        parts.unshift('body');
        break;
      }
    }

    return parts.join(' > ');
  }

  /**
   * Resolve an XPath expression to elements on the current document.
   * @param {string} xpath
   * @returns {Element[]}
   */
  function resolveXPath(xpath) {
    try {
      const result = document.evaluate(
        xpath,
        document,
        null,
        XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
        null
      );
      const elements = [];
      for (let i = 0; i < result.snapshotLength; i++) {
        elements.push(result.snapshotItem(i));
      }
      return elements;
    } catch (e) {
      return [];
    }
  }

  /**
   * Find an element by its DOM path string (best-effort, uses last id/class segment).
   * @param {string} domPath
   * @returns {Element|null}
   */
  function findByDomPath(domPath) {
    try {
      const selector = domPath.replace(/ > /g, ' ');
      return document.querySelector(selector);
    } catch (e) {
      return null;
    }
  }

  return {
    getXPath,
    getDomPath,
    resolveXPath,
    findByDomPath
  };
})();
