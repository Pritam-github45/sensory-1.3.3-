/**
 * domUtils.js — DOM traversal and utility helpers
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 */

/* global SC133_DOM */
var SC133_DOM = (function () {
  'use strict';

  /**
   * Get normalized text content of an element (collapses whitespace).
   * @param {Element} el
   * @returns {string}
   */
  function getTextContent(el) {
    if (!el) return '';
    return (el.textContent || el.innerText || '').replace(/\s+/g, ' ').trim();
  }

  /**
   * Get all text nodes within an element.
   * @param {Element} root
   * @returns {Text[]}
   */
  function getTextNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const text = (node.nodeValue || '').trim();
        if (!text) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.tagName.toLowerCase();
        if (['script','style','noscript','template'].includes(tag)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    return nodes;
  }

  /**
   * Get all elements matching a set of tags.
   * @param {Element} root
   * @param {string[]} tags
   * @returns {Element[]}
   */
  function getElementsByTags(root, tags) {
    const results = [];
    for (const tag of tags) {
      root.querySelectorAll(tag).forEach(el => results.push(el));
    }
    return results;
  }

  /**
   * Get the closest ancestor matching a selector.
   * @param {Element} el
   * @param {string} selector
   * @returns {Element|null}
   */
  function closestAncestor(el, selector) {
    if (!el) return null;
    return el.closest(selector);
  }

  /**
   * Get parent container information.
   * @param {Element} el
   * @returns {object}
   */
  function getParentInfo(el) {
    const parent = el && el.parentElement;
    if (!parent) return null;
    return {
      tag: parent.tagName.toLowerCase(),
      id: parent.id || '',
      classes: (parent.className || '').trim(),
      role: parent.getAttribute('role') || '',
      textContent: getTextContent(parent).slice(0, 100)
    };
  }

  /**
   * Collect all elements from document that should be audited.
   * Uses TreeWalker for efficient traversal.
   * @param {Element} root - root element (usually document.body)
   * @returns {Element[]}
   */
  function getAllAuditableElements(root) {
    const elements = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
      acceptNode(node) {
        const tag = node.tagName.toLowerCase();
        // Skip utility/non-visible elements
        if (['script','style','noscript','template','meta','link','head'].includes(tag)) {
          return NodeFilter.FILTER_REJECT;
        }
        // Skip our own injected sidebar/overlay
        if (node.id && node.id.startsWith('sc133-')) {
          return NodeFilter.FILTER_REJECT;
        }
        if (node.classList && node.classList.contains('sc133-overlay')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    let node;
    while ((node = walker.nextNode())) {
      elements.push(node);
    }
    return elements;
  }

  /**
   * Split elements into batches for incremental processing.
   * @param {Element[]} elements
   * @param {number} batchSize
   * @returns {Element[][]}
   */
  function batchElements(elements, batchSize = 100) {
    const batches = [];
    for (let i = 0; i < elements.length; i += batchSize) {
      batches.push(elements.slice(i, i + batchSize));
    }
    return batches;
  }

  /**
   * Get element attribute map as a plain object.
   * @param {Element} el
   * @returns {object}
   */
  function getAttributes(el) {
    if (!el || !el.attributes) return {};
    const attrs = {};
    for (const attr of el.attributes) {
      attrs[attr.name] = attr.value;
    }
    return attrs;
  }

  /**
   * Check if element is inside our extension's UI.
   * @param {Element} el
   * @returns {boolean}
   */
  function isExtensionElement(el) {
    if (!el) return false;
    return !!(
      el.closest('#sc133-sidebar-host') ||
      el.closest('#sc133-overlay-host') ||
      el.id?.startsWith('sc133-') ||
      el.classList?.contains('sc133-')
    );
  }

  return {
    getTextContent,
    getTextNodes,
    getElementsByTags,
    closestAncestor,
    getParentInfo,
    getAllAuditableElements,
    batchElements,
    getAttributes,
    isExtensionElement
  };
})();
