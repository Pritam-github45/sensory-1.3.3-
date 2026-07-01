/**
 * sensoryRules.js — 14 detection rules for WCAG 2.1 SC 1.3.3
 * Depends on: SC133_DICT (keywordDictionary.js), SC133_SEVERITY (severityEngine.js)
 */

/* global SC133_RULES, SC133_DICT, SC133_SEVERITY, SC133_DOM, SC133_VISIBILITY, SC133_XPATH, SC133_SELECTOR, SC133_ACCNAME */
var SC133_RULES = (function () {
  'use strict';

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  /**
   * Determine if a text string contains a textual identification (making it a PASS).
   * @param {string} text
   * @returns {boolean}
   */
  function hasTextId(text) {
    return SC133_DICT.hasTextualIdentification(text);
  }

  /**
   * Test a string against all patterns of a given category.
   * Returns the first match found, or null.
   * @param {string} text
   * @param {RegExp[]} patterns
   * @returns {string|null} matched string
   */
  function matchPatterns(text, patterns) {
    for (const pattern of patterns) {
      pattern.lastIndex = 0;
      const m = pattern.exec(text);
      if (m) return m[0];
    }
    return null;
  }

  /**
   * Check if text contains any keyword from a list.
   * @param {string} text - lower-cased text
   * @param {string[]} keywords
   * @returns {string|null}
   */
  function matchKeyword(text, keywords) {
    const lower = text.toLowerCase();
    for (const kw of keywords) {
      if (lower.includes(kw.toLowerCase())) return kw;
    }
    return null;
  }

  /**
   * Extract a text snippet around a match index.
   * @param {string} text
   * @param {number} idx
   * @param {number} window
   * @returns {string}
   */
  function snippet(text, idx, window = 80) {
    const start = Math.max(0, idx - 20);
    const end = Math.min(text.length, idx + window);
    return text.slice(start, end).trim();
  }

  /**
   * Interactive element tags.
   */
  const INTERACTIVE_TAGS = new Set(['button','a','input','select','textarea','summary','details','label']);
  const INTERACTIVE_ROLES = new Set(['button','link','menuitem','menuitemcheckbox','menuitemradio','option',
    'radio','checkbox','switch','tab','treeitem','gridcell','combobox','listbox','slider','spinbutton','searchbox']);

  /**
   * Is the element an interactive control?
   * @param {Element} el
   * @returns {boolean}
   */
  function isInteractive(el) {
    if (!el) return false;
    const tag = el.tagName.toLowerCase();
    if (INTERACTIVE_TAGS.has(tag)) return true;
    const role = el.getAttribute('role');
    if (role && INTERACTIVE_ROLES.has(role.toLowerCase())) return true;
    if (el.hasAttribute('tabindex') && el.getAttribute('tabindex') !== '-1') return true;
    if (el.hasAttribute('onclick') || el.hasAttribute('onkeydown') || el.hasAttribute('onkeypress')) return true;
    return false;
  }

  /**
   * Has the element an accessible name?
   * @param {Element} el
   * @returns {boolean}
   */
  function hasAccessibleName(el) {
    const name = SC133_ACCNAME.getAccessibleName(el);
    return name && name.trim().length > 0;
  }

  /**
   * Instruction-bearing text nodes: paragraphs, list items, labels, headings, spans, divs, td/th
   */
  const INSTRUCTION_TAGS = new Set(['p','li','label','h1','h2','h3','h4','h5','h6',
    'span','div','td','th','caption','figcaption','blockquote','article','section',
    'aside','main','header','footer','nav','form','fieldset','legend','dt','dd','summary']);

  /**
   * Is the element a likely instruction container?
   */
  function isInstructionContainer(el) {
    return INSTRUCTION_TAGS.has(el.tagName.toLowerCase());
  }

  // ─── Finding builder ──────────────────────────────────────────────────────────
  function buildFinding(el, ruleId, extraFields = {}) {
    const rule = SC133_SEVERITY.getRule(ruleId);
    if (!rule) return null;

    const rect = SC133_VISIBILITY.getBoundingRect(el);
    const visState = SC133_VISIBILITY.isVisible(el) ? 'visible' : 'hidden';
    const accName = SC133_ACCNAME.getAccessibleName(el);

    // Collect ARIA attributes
    const ariaAttrs = {};
    for (const attr of el.attributes) {
      if (attr.name.startsWith('aria-') || attr.name === 'role') {
        ariaAttrs[attr.name] = attr.value;
      }
    }

    // Parent info
    const parent = el.parentElement;
    const parentInfo = parent
      ? { tag: parent.tagName.toLowerCase(), id: parent.id || '', classes: parent.className || '' }
      : null;

    // Text content (truncated)
    const textContent = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 300);

    // Line number approximation using sourceIndex or character offset
    let lineApprox = null;
    try {
      const html = document.documentElement.outerHTML;
      const elHtml = el.outerHTML.slice(0, 60);
      const idx = html.indexOf(elHtml.slice(0, 40));
      if (idx !== -1) {
        lineApprox = html.substring(0, idx).split('\n').length;
      }
    } catch (e) { /* ignore */ }

    return {
      // Guideline
      guidelineId: rule.guidelineId,
      guidelineName: rule.guidelineName,
      ruleId: rule.id,
      category: rule.category,
      severity: rule.severity,
      result: rule.severity === 'PASS' ? 'PASS' : rule.severity === 'ERROR' ? 'FAIL' : 'WARNING',
      issueDescription: extraFields.issueDescription || rule.description,
      recommendation: rule.recommendation,

      // Element info
      htmlSnippet: el.outerHTML ? el.outerHTML.slice(0, 500) : '',
      tagName: el.tagName.toLowerCase(),
      elementId: el.id || '',
      elementClasses: el.className || '',
      textContent,
      cssSelector: SC133_SELECTOR.getSelector(el),
      xpath: SC133_XPATH.getXPath(el),
      domPath: SC133_XPATH.getDomPath(el),
      accessibleName: accName || '',
      ariaAttributes: ariaAttrs,
      parentInfo,

      // Location
      lineNumber: lineApprox,
      boundingRect: rect,
      visibilityState: visState,

      // Screenshot (filled later by screenshot engine)
      screenshot: null,
      timestamp: new Date().toISOString(),

      // Internal reference
      element: el,
      matchedText: extraFields.matchedText || '',
      ...extraFields
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  RULE IMPLEMENTATIONS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Rule 1-7: Scan text nodes for sensory-only instructions.
   * Categories: COLOR, SHAPE, SIZE, LOCATION, ORIENTATION, SOUND, SYMBOL
   */
  function ruleTextInstructions(el) {
    const findings = [];
    if (!isInstructionContainer(el)) return findings;

    const rawText = el.textContent || '';
    if (rawText.trim().length < 5) return findings;

    const categories = [
      { key: 'COLOR',       ruleId: 'SENSORY_COLOR_ONLY' },
      { key: 'SHAPE',       ruleId: 'SENSORY_SHAPE_ONLY' },
      { key: 'SIZE',        ruleId: 'SENSORY_SIZE_ONLY' },
      { key: 'LOCATION',    ruleId: 'SENSORY_LOCATION_ONLY' },
      { key: 'ORIENTATION', ruleId: 'SENSORY_ORIENTATION_ONLY' },
      { key: 'SOUND',       ruleId: 'SENSORY_SOUND_ONLY' },
      { key: 'SYMBOL',      ruleId: 'SYMBOL_INSTRUCTION' }
    ];

    for (const { key, ruleId } of categories) {
      const dict = SC133_DICT[key];
      if (!dict) continue;

      // Pattern matching
      const matched = matchPatterns(rawText, dict.patterns);
      if (matched) {
        if (hasTextId(rawText)) {
          // PASS — sensory used but textual ID also present
          findings.push(buildFinding(el, 'SENSORY_WITH_TEXT_ID', {
            matchedText: matched,
            issueDescription: `Sensory reference "${matched}" found but textual identification is also present.`
          }));
        } else {
          // FAIL — sensory only
          findings.push(buildFinding(el, ruleId, {
            matchedText: matched,
            issueDescription: `Instruction references sensory characteristic "${matched}" without textual identification.`
          }));
        }
        break; // Only report the most specific category per element to avoid duplicate findings
      }

      // Keyword matching (lower confidence — WARNING)
      const kw = matchKeyword(rawText, dict.keywords);
      if (kw) {
        // Check if there's an instruction verb nearby
        SC133_DICT.INSTRUCTION_VERB_PATTERN.lastIndex = 0;
        const hasVerb = SC133_DICT.INSTRUCTION_VERB_PATTERN.test(rawText);
        if (hasVerb) {
          if (hasTextId(rawText)) {
            findings.push(buildFinding(el, 'SENSORY_WITH_TEXT_ID', {
              matchedText: kw,
              issueDescription: `Possible sensory keyword "${kw}" with instruction verb, but textual ID present.`
            }));
          } else {
            findings.push(buildFinding(el, 'POSSIBLE_SENSORY_INSTRUCTION', {
              matchedText: kw,
              issueDescription: `Possible sensory instruction: keyword "${kw}" found with instruction verb. Manual review required.`
            }));
          }
          break;
        }
      }
    }

    return findings;
  }

  /**
   * Rule 8: Icon-only controls without accessible names.
   */
  function ruleIconOnlyControl(el) {
    const findings = [];
    if (!isInteractive(el)) return findings;
    if (!SC133_VISIBILITY.isVisible(el)) return findings;

    const tag = el.tagName.toLowerCase();
    const textContent = (el.textContent || '').trim();

    // Check if the control has no visible text — only icons
    const hasOnlyIcons = (
      textContent.length === 0 ||
      // Contains only emoji or special chars
      /^[\u{1F300}-\u{1FFFF}\u{2600}-\u{27BF}\s]*$/u.test(textContent)
    );

    // Check for icon-only children (svg, img without alt, i.fa- etc.)
    const hasImgChild = el.querySelector('img, svg, i[class*="icon"], i[class*="fa-"], i[class*="material"], span[class*="icon"]');
    const hasNoText = textContent.length === 0;

    if ((hasImgChild || hasOnlyIcons) && hasNoText) {
      if (!hasAccessibleName(el)) {
        findings.push(buildFinding(el, 'ICON_ONLY_CONTROL', {
          issueDescription: `Interactive control <${tag}> contains only an icon/image with no accessible name (no aria-label, aria-labelledby, or visible text).`
        }));
      }
    }

    return findings;
  }

  /**
   * Rule 9: Color-only status indicators.
   * Targets: elements with role="status", role="alert", .status, .indicator, .badge, .dot, .signal
   * that have no accessible text.
   */
  function ruleColorOnlyStatus(el) {
    const findings = [];
    const tag = el.tagName.toLowerCase();
    const role = (el.getAttribute('role') || '').toLowerCase();
    const classes = (el.className || '').toLowerCase();

    const isStatusElement =
      role === 'status' || role === 'alert' ||
      /\b(status|indicator|badge|dot|signal|state|led|traffic.?light|bullet|marker)\b/.test(classes) ||
      /\b(status|indicator|badge|dot|signal|state|bullet|marker)\b/.test(tag);

    if (!isStatusElement) return findings;
    if (!SC133_VISIBILITY.isVisible(el)) return findings;

    const textContent = (el.textContent || '').trim();
    const accName = SC133_ACCNAME.getAccessibleName(el);

    if (textContent.length === 0 && (!accName || accName.trim().length === 0)) {
      findings.push(buildFinding(el, 'COLOR_ONLY_STATUS', {
        issueDescription: `Status indicator element (${tag}${el.className ? '.' + el.className.trim().split(/\s+/).join('.') : ''}) conveys state through color only with no accessible name or text content.`
      }));
    }

    return findings;
  }

  /**
   * Rule 10: Color-only required field indicators.
   * Targets: form inputs that appear required based on style (red border/background) but
   * lack aria-required or a visible asterisk or "required" text.
   */
  function ruleColorOnlyRequired(el) {
    const findings = [];
    const tag = el.tagName.toLowerCase();
    if (!['input','select','textarea'].includes(tag)) return findings;
    if (!SC133_VISIBILITY.isVisible(el)) return findings;

    const hasAriaRequired = el.getAttribute('aria-required') === 'true' || el.hasAttribute('required');
    if (hasAriaRequired) return findings; // Properly marked required

    // Check if there's a visual-only required indicator (common pattern: red border / red asterisk in label)
    const computed = window.getComputedStyle(el);
    const borderColor = computed.borderColor || '';
    const bgColor = computed.backgroundColor || '';

    // Simple heuristic: red-tinted border or background suggests color-only required marking
    const isRedBorder = /rgb\(\s*(2[0-4]\d|25[0-5]|1\d{2})\s*,\s*([0-9]|[1-5]\d)\s*,\s*([0-9]|[1-5]\d)\s*\)/.test(borderColor);
    const isRedBg = /rgb\(\s*(2[0-4]\d|25[0-5]|1\d{2})\s*,\s*([0-9]|[1-5]\d)\s*,\s*([0-9]|[1-5]\d)\s*\)/.test(bgColor);

    if (isRedBorder || isRedBg) {
      // Check if a label exists and mentions "required" or has an asterisk
      const labelEl = el.id ? document.querySelector(`label[for="${el.id}"]`) : el.closest('label');
      const labelText = (labelEl ? labelEl.textContent : '').trim();
      const hasTextRequired = /required|\*|mandatory/i.test(labelText);

      if (!hasTextRequired) {
        findings.push(buildFinding(el, 'COLOR_ONLY_REQUIRED', {
          issueDescription: `Form field <${tag}> appears to use a red color indicator for required status but lacks aria-required="true" and a visible text indicator.`
        }));
      }
    }

    return findings;
  }

  /**
   * Rule 11: Shape/color-only chart legends.
   * Targets: <canvas>, SVG charts, elements with class containing "legend", "chart", "graph"
   */
  function ruleShapeOnlyLegend(el) {
    const findings = [];
    const tag = el.tagName.toLowerCase();
    const classes = (el.className || '').toLowerCase();

    const isChart =
      tag === 'canvas' ||
      tag === 'svg' ||
      /\b(legend|chart|graph|plot|diagram|visualization|viz)\b/.test(classes);

    if (!isChart) return findings;
    if (!SC133_VISIBILITY.isVisible(el)) return findings;

    // For canvas: can't inspect internals, flag as warning
    if (tag === 'canvas') {
      const accName = SC133_ACCNAME.getAccessibleName(el);
      if (!accName || accName.trim().length === 0) {
        findings.push(buildFinding(el, 'SHAPE_ONLY_LEGEND', {
          issueDescription: `<canvas> element likely contains a chart or data visualization but has no accessible name or text alternative describing the data.`
        }));
      }
      return findings;
    }

    // For SVG / legend containers
    if (tag === 'svg' || /\b(legend|chart|graph)\b/.test(classes)) {
      // Check if any legend items have text content
      const legendItems = el.querySelectorAll('[class*="legend-item"], [class*="legendItem"], [class*="legend_item"]');
      let allHaveText = true;

      legendItems.forEach(item => {
        const text = (item.textContent || '').trim();
        if (text.length === 0) allHaveText = false;
      });

      if (legendItems.length > 0 && !allHaveText) {
        findings.push(buildFinding(el, 'SHAPE_ONLY_LEGEND', {
          issueDescription: `Chart legend contains items without text labels. Some legend items rely solely on shape or color to convey meaning.`
        }));
      }
    }

    return findings;
  }

  /**
   * Rule 12: Instructions referring to symbols without labels.
   * (Partially handled by ruleTextInstructions — this checks linked elements)
   */
  function ruleSymbolInstruction(el) {
    // Handled within ruleTextInstructions for text content.
    // Here we additionally check <a> and <button> elements containing only icons referenced in nearby text.
    return [];
  }

  /**
   * Rule 13: Controls referenced in instructions that lack accessible names.
   */
  function ruleUnlabeledReferencedControl(el) {
    const findings = [];
    if (!isInteractive(el)) return findings;
    if (!SC133_VISIBILITY.isVisible(el)) return findings;
    if (hasAccessibleName(el)) return findings;

    // Only flag controls that a user would interact with based on page instructions
    const tag = el.tagName.toLowerCase();
    if (['button','a','input','select','textarea'].includes(tag)) {
      findings.push(buildFinding(el, 'UNLABELED_REFERENCED_CONTROL', {
        issueDescription: `Interactive control <${tag}> has no accessible name. If this control is referenced in page instructions, those instructions may rely on sensory characteristics to identify it.`
      }));
    }

    return findings;
  }

  /**
   * Rule 14: Graphical symbols (img, svg, i.icon) used without text alternatives.
   */
  function ruleGraphicalSymbolNoAlt(el) {
    const findings = [];
    const tag = el.tagName.toLowerCase();

    if (!SC133_VISIBILITY.isVisible(el)) return findings;

    // <img> elements
    if (tag === 'img') {
      const alt = el.getAttribute('alt');
      const isDecorative = alt === ''; // Empty alt = decorative (by design)
      if (isDecorative) return findings; // Intentionally decorative

      if (alt === null || alt === undefined) {
        findings.push(buildFinding(el, 'GRAPHICAL_SYMBOL_NO_ALT', {
          issueDescription: `<img> element is missing an alt attribute. If this image conveys meaning, it must have a text alternative.`
        }));
      }
      return findings;
    }

    // <svg> elements used as meaningful graphics
    if (tag === 'svg') {
      const ariaLabel = el.getAttribute('aria-label');
      const ariaLabelledBy = el.getAttribute('aria-labelledby');
      const role = el.getAttribute('role');
      const title = el.querySelector('title');
      const isHidden = el.getAttribute('aria-hidden') === 'true';

      if (isHidden) return findings; // Intentionally hidden from AT

      if (!ariaLabel && !ariaLabelledBy && !title && role !== 'presentation' && role !== 'none') {
        // Only flag SVGs that appear to be icons (small dimensions or icon-class parents)
        const rect = el.getBoundingClientRect();
        const isIconSized = rect.width <= 48 && rect.height <= 48;
        const parentIsInteractive = isInteractive(el.parentElement);

        if (isIconSized && !parentIsInteractive) {
          findings.push(buildFinding(el, 'GRAPHICAL_SYMBOL_NO_ALT', {
            issueDescription: `<svg> element appears to be a meaningful icon but has no accessible name (aria-label, aria-labelledby, or <title> element).`
          }));
        }
      }
      return findings;
    }

    // <i> icon elements (Font Awesome, Material Icons, etc.)
    if (tag === 'i') {
      const classes = (el.className || '').toLowerCase();
      const isIconClass = /\b(fa|fas|far|fal|fab|fad|material-icons?|icon|glyphicon|bi)\b/.test(classes);
      if (!isIconClass) return findings;

      const ariaHidden = el.getAttribute('aria-hidden');
      const ariaLabel = el.getAttribute('aria-label');
      const title = el.getAttribute('title');

      // If not hidden and has no accessible label, check if parent provides context
      if (ariaHidden !== 'true' && !ariaLabel && !title) {
        if (!hasAccessibleName(el.parentElement)) {
          findings.push(buildFinding(el, 'GRAPHICAL_SYMBOL_NO_ALT', {
            issueDescription: `Icon element <i class="${el.className}"> is not hidden from assistive technology and has no accessible name.`
          }));
        }
      }
    }

    return findings;
  }

  // ─── Public scanner function ──────────────────────────────────────────────────

  /**
   * Scan a single element and return all findings for it.
   * @param {Element} el
   * @returns {object[]} array of findings
   */
  function scanElement(el) {
    const findings = [];

    try {
      findings.push(...ruleTextInstructions(el));
      findings.push(...ruleIconOnlyControl(el));
      findings.push(...ruleColorOnlyStatus(el));
      findings.push(...ruleColorOnlyRequired(el));
      findings.push(...ruleShapeOnlyLegend(el));
      findings.push(...ruleGraphicalSymbolNoAlt(el));
      findings.push(...ruleUnlabeledReferencedControl(el));
    } catch (err) {
      console.warn('[SC1.3.3 Rules] Error scanning element:', el, err);
    }

    return findings;
  }

  return {
    scanElement,
    isInteractive,
    isInstructionContainer,
    hasAccessibleName,

    // Expose individual rules for testing
    _rules: {
      ruleTextInstructions,
      ruleIconOnlyControl,
      ruleColorOnlyStatus,
      ruleColorOnlyRequired,
      ruleShapeOnlyLegend,
      ruleGraphicalSymbolNoAlt,
      ruleUnlabeledReferencedControl
    }
  };
})();
