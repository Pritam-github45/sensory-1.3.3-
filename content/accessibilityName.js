/**
 * accessibilityName.js — Accessible name computation (AccName 1.1 simplified)
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 *
 * Computes the accessible name for a given element following:
 * https://www.w3.org/TR/accname-1.1/
 */

/* global SC133_ACCNAME */
var SC133_ACCNAME = (function () {
  'use strict';

  /**
   * Compute the accessible name for an element.
   * @param {Element} el
   * @returns {string}
   */
  function getAccessibleName(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return '';

    // 1. aria-labelledby (highest priority)
    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
      const name = labelledBy.split(/\s+/)
        .map(id => {
          const ref = document.getElementById(id);
          return ref ? (ref.textContent || '').trim() : '';
        })
        .filter(Boolean)
        .join(' ');
      if (name) return name;
    }

    // 2. aria-label
    const ariaLabel = el.getAttribute('aria-label');
    if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim();

    const tag = el.tagName.toLowerCase();

    // 3. For <img>: alt attribute
    if (tag === 'img') {
      const alt = el.getAttribute('alt');
      if (alt !== null) return alt.trim(); // empty string = decorative
      const title = el.getAttribute('title');
      if (title) return title.trim();
      return '';
    }

    // 4. For <input type="image">: alt
    if (tag === 'input' && el.getAttribute('type') === 'image') {
      const alt = el.getAttribute('alt');
      if (alt) return alt.trim();
    }

    // 5. For form controls: associated <label>
    if (['input','select','textarea','button'].includes(tag)) {
      // via for/id
      if (el.id) {
        const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (label) {
          const labelName = computeTextAlternative(label);
          if (labelName) return labelName;
        }
      }
      // wrapping label
      const wrappingLabel = el.closest('label');
      if (wrappingLabel) {
        // Text content of label excluding the control's own text
        const clone = wrappingLabel.cloneNode(true);
        const control = clone.querySelector(tag);
        if (control) control.remove();
        const labelName = (clone.textContent || '').replace(/\s+/g, ' ').trim();
        if (labelName) return labelName;
      }
    }

    // 6. For <input>: placeholder, value
    if (tag === 'input') {
      const type = (el.getAttribute('type') || '').toLowerCase();
      if (['button','submit','reset'].includes(type)) {
        const value = el.getAttribute('value');
        if (value) return value.trim();
        // Default button names
        if (type === 'submit') return 'Submit';
        if (type === 'reset') return 'Reset';
      }
      const placeholder = el.getAttribute('placeholder');
      if (placeholder) return placeholder.trim();
    }

    // 7. For <button>, <a>: text content
    if (['button','a','summary'].includes(tag)) {
      const text = computeTextAlternative(el);
      if (text) return text;
    }

    // 8. title attribute
    const title = el.getAttribute('title');
    if (title && title.trim()) return title.trim();

    // 9. For SVG: <title> child element
    if (tag === 'svg') {
      const titleEl = el.querySelector(':scope > title');
      if (titleEl) return (titleEl.textContent || '').trim();
    }

    // 10. figcaption for <figure>
    if (tag === 'figure') {
      const caption = el.querySelector('figcaption');
      if (caption) return (caption.textContent || '').trim();
    }

    // 11. For table: <caption>
    if (tag === 'table') {
      const caption = el.querySelector('caption');
      if (caption) return (caption.textContent || '').trim();
    }

    // 12. role=group / fieldset: legend
    if (tag === 'fieldset') {
      const legend = el.querySelector(':scope > legend');
      if (legend) return (legend.textContent || '').trim();
    }

    // 13. Generic: text content for inline elements
    const inlineTags = ['span','strong','em','b','i','u','abbr','code','kbd','mark','small','sub','sup'];
    if (inlineTags.includes(tag)) {
      return (el.textContent || '').replace(/\s+/g, ' ').trim();
    }

    return '';
  }

  /**
   * Compute text alternative for an element (simplified AccName).
   * Traverses children, resolving img alt, aria-label, etc.
   * @param {Element} el
   * @returns {string}
   */
  function computeTextAlternative(el) {
    if (!el) return '';

    const parts = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType === Node.TEXT_NODE) {
          const text = (node.nodeValue || '').trim();
          return text ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
        if (node.nodeType === Node.ELEMENT_NODE) {
          const tag = node.tagName.toLowerCase();
          if (['script','style'].includes(tag)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_REJECT;
      }
    });

    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeType === Node.TEXT_NODE) {
        parts.push((node.nodeValue || '').trim());
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const tag = node.tagName.toLowerCase();
        if (tag === 'img') {
          const alt = node.getAttribute('alt');
          if (alt !== null) parts.push(alt.trim());
        }
      }
    }

    return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }

  /**
   * Get all ARIA attributes from an element as a key-value object.
   * @param {Element} el
   * @returns {object}
   */
  function getAriaAttributes(el) {
    if (!el) return {};
    const attrs = {};
    for (const attr of el.attributes) {
      if (attr.name.startsWith('aria-') || attr.name === 'role') {
        attrs[attr.name] = attr.value;
      }
    }
    return attrs;
  }

  /**
   * Get the ARIA role of an element (explicit or implicit).
   * @param {Element} el
   * @returns {string}
   */
  function getRole(el) {
    if (!el) return '';

    const explicit = el.getAttribute('role');
    if (explicit) return explicit.toLowerCase().trim();

    // Implicit roles by tag
    const tag = el.tagName.toLowerCase();
    const type = (el.getAttribute('type') || '').toLowerCase();
    const implicitRoles = {
      a: el.hasAttribute('href') ? 'link' : 'generic',
      button: 'button',
      input: {
        checkbox: 'checkbox',
        radio: 'radio',
        text: 'textbox',
        search: 'searchbox',
        range: 'slider',
        number: 'spinbutton',
        submit: 'button',
        reset: 'button',
        button: 'button',
        image: 'button',
        email: 'textbox',
        tel: 'textbox',
        url: 'textbox'
      }[type] || 'textbox',
      select: el.hasAttribute('multiple') ? 'listbox' : 'combobox',
      textarea: 'textbox',
      table: 'table',
      th: 'columnheader',
      td: 'cell',
      tr: 'row',
      ul: 'list',
      ol: 'list',
      li: 'listitem',
      nav: 'navigation',
      main: 'main',
      header: 'banner',
      footer: 'contentinfo',
      aside: 'complementary',
      section: 'region',
      article: 'article',
      h1: 'heading',
      h2: 'heading',
      h3: 'heading',
      h4: 'heading',
      h5: 'heading',
      h6: 'heading',
      form: 'form',
      dialog: 'dialog',
      img: el.getAttribute('alt') === '' ? 'presentation' : 'img',
      svg: 'graphics-document',
      figure: 'figure',
      figcaption: 'caption'
    };

    return (tag === 'input' ? implicitRoles[tag] : implicitRoles[tag]) || '';
  }

  return {
    getAccessibleName,
    computeTextAlternative,
    getAriaAttributes,
    getRole
  };
})();
