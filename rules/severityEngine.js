/**
 * severityEngine.js — Maps rule IDs to severity levels and metadata
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 */

/* global SC133_SEVERITY */
var SC133_SEVERITY = (function () {
  'use strict';

  /**
   * @typedef {'ERROR'|'WARNING'|'PASS'} Severity
   */

  /**
   * Rule metadata registry.
   * Each entry maps a ruleId to its severity, display name, and WCAG reference.
   */
  const RULES = {

    // ── ERROR-level rules ───────────────────────────────────────────────────

    SENSORY_COLOR_ONLY: {
      id: 'SENSORY_COLOR_ONLY',
      severity: 'ERROR',
      category: 'COLOR',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Color Only Reference',
      description: 'Instructions reference content by color alone without any textual identification.',
      recommendation:
        'Supplement color references with a text label. Example: change "Click the green button" to ' +
        '"Click the green Submit button" or "Click the Submit button".',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    SENSORY_SHAPE_ONLY: {
      id: 'SENSORY_SHAPE_ONLY',
      severity: 'ERROR',
      category: 'SHAPE',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Shape Only Reference',
      description: 'Instructions reference content by shape alone without any textual identification.',
      recommendation:
        'Add a text label alongside shape references. Example: change "Press the round icon" to ' +
        '"Press the round Play button".',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    SENSORY_LOCATION_ONLY: {
      id: 'SENSORY_LOCATION_ONLY',
      severity: 'ERROR',
      category: 'LOCATION',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Location Only Reference',
      description: 'Instructions identify content by visual location alone (e.g., "the button on the right").',
      recommendation:
        'Provide a text label in addition to location. Example: change "Click the button on the right" to ' +
        '"Click the Continue button on the right".',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    SENSORY_SIZE_ONLY: {
      id: 'SENSORY_SIZE_ONLY',
      severity: 'ERROR',
      category: 'SIZE',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Size Only Reference',
      description: 'Instructions identify content by size alone (e.g., "click the large button").',
      recommendation:
        'Supplement size references with a text label. Example: change "Click the large icon" to ' +
        '"Click the large Settings icon".',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    SENSORY_ORIENTATION_ONLY: {
      id: 'SENSORY_ORIENTATION_ONLY',
      severity: 'ERROR',
      category: 'ORIENTATION',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Orientation Only Reference',
      description: 'Instructions identify content by orientation alone (e.g., "the top menu").',
      recommendation:
        'Provide a descriptive label alongside orientation references. Example: change "Use the top menu" to ' +
        '"Use the Navigation menu at the top".',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    SENSORY_SOUND_ONLY: {
      id: 'SENSORY_SOUND_ONLY',
      severity: 'ERROR',
      category: 'SOUND',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Sound Only Reference',
      description: 'Instructions rely on auditory cues alone (e.g., "after the beep, press Start").',
      recommendation:
        'Provide a visual or textual cue alongside sound instructions. Example: change "After the beep, press Start" to ' +
        '"After the beep (or when the Start button becomes active), press Start".',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    ICON_ONLY_CONTROL: {
      id: 'ICON_ONLY_CONTROL',
      severity: 'ERROR',
      category: 'SYMBOL',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Icon-Only Interactive Control',
      description: 'An interactive control (button, link, input) uses only an icon/image with no accessible name.',
      recommendation:
        'Add an aria-label, aria-labelledby, or visible text label to the control. ' +
        'Example: <button aria-label="Close dialog"><svg ...></svg></button>',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    COLOR_ONLY_STATUS: {
      id: 'COLOR_ONLY_STATUS',
      severity: 'ERROR',
      category: 'COLOR',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Color-Only Status Indicator',
      description: 'A status indicator conveys meaning through color alone (e.g., red dot = error).',
      recommendation:
        'Supplement color-coded status with a text label or aria-label. ' +
        'Example: add "Error" text or role="status" with aria-label="Error status".',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    COLOR_ONLY_REQUIRED: {
      id: 'COLOR_ONLY_REQUIRED',
      severity: 'ERROR',
      category: 'COLOR',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Color-Only Required Field',
      description: 'Form fields marked as required using only color (e.g., red border) with no text indicator.',
      recommendation:
        'Use aria-required="true" and a visible text indicator such as an asterisk with a legend explaining its meaning.',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    GRAPHICAL_SYMBOL_NO_ALT: {
      id: 'GRAPHICAL_SYMBOL_NO_ALT',
      severity: 'ERROR',
      category: 'SYMBOL',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Graphical Symbol Without Text Alternative',
      description: 'An image or SVG symbol conveys meaning without a text alternative.',
      recommendation:
        'Add alt text to <img> elements or aria-label/title to SVG elements that convey meaning.',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    // ── WARNING-level rules ─────────────────────────────────────────────────

    POSSIBLE_SENSORY_INSTRUCTION: {
      id: 'POSSIBLE_SENSORY_INSTRUCTION',
      severity: 'WARNING',
      category: 'GENERAL',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Possible Sensory Reference (Manual Review)',
      description: 'Text may reference sensory characteristics. Manual review is needed to confirm.',
      recommendation:
        'Verify whether the instruction relies solely on sensory characteristics. ' +
        'If so, add a text label to make the instruction perceivable without sensing.',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    SHAPE_ONLY_LEGEND: {
      id: 'SHAPE_ONLY_LEGEND',
      severity: 'WARNING',
      category: 'SHAPE',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Shape/Color-Only Chart Legend',
      description: 'A chart or data visualisation legend uses only shape or color to distinguish data series.',
      recommendation:
        'Add text labels to all legend items in addition to shape/color indicators.',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    SYMBOL_INSTRUCTION: {
      id: 'SYMBOL_INSTRUCTION',
      severity: 'WARNING',
      category: 'SYMBOL',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Symbol/Icon Reference in Instruction',
      description: 'An instruction refers to an arrow, icon, or symbol without providing a text label.',
      recommendation:
        'Ensure all symbol references in instructions include a text label. ' +
        'Example: change "Click the arrow" to "Click the Next arrow button".',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    UNLABELED_REFERENCED_CONTROL: {
      id: 'UNLABELED_REFERENCED_CONTROL',
      severity: 'WARNING',
      category: 'GENERAL',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Referenced Control Lacks Accessible Name',
      description: 'An instruction references a control but the control itself has no accessible name.',
      recommendation:
        'Add an accessible name (aria-label, aria-labelledby, or visible label) to the referenced control.',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    },

    // ── PASS-level entries ──────────────────────────────────────────────────

    SENSORY_WITH_TEXT_ID: {
      id: 'SENSORY_WITH_TEXT_ID',
      severity: 'PASS',
      category: 'GENERAL',
      guidelineId: 'WCAG 2.1 SC 1.3.3',
      guidelineName: 'Sensory Characteristics — Sensory Reference With Textual Identification',
      description: 'Instruction uses sensory characteristic but supplements it with a text label.',
      recommendation: 'No action needed.',
      wcagLevel: 'A',
      wcagLink: 'https://www.w3.org/WAI/WCAG21/Understanding/sensory-characteristics.html'
    }
  };

  // ─── Severity colour mapping (for UI) ────────────────────────────────────────
  const SEVERITY_COLORS = {
    ERROR:   { border: '#dc2626', bg: '#fee2e2', text: '#991b1b', badge: '#dc2626', badgeText: '#ffffff' },
    WARNING: { border: '#d97706', bg: '#fef3c7', text: '#92400e', badge: '#d97706', badgeText: '#ffffff' },
    PASS:    { border: '#16a34a', bg: '#dcfce7', text: '#14532d', badge: '#16a34a', badgeText: '#ffffff' }
  };

  const SEVERITY_ICONS = {
    ERROR:   '✕',
    WARNING: '⚠',
    PASS:    '✓'
  };

  return {
    RULES,
    SEVERITY_COLORS,
    SEVERITY_ICONS,

    /**
     * Get rule metadata by ID.
     * @param {string} ruleId
     * @returns {object|null}
     */
    getRule(ruleId) {
      return RULES[ruleId] || null;
    },

    /**
     * Get severity for a rule.
     * @param {string} ruleId
     * @returns {Severity}
     */
    getSeverity(ruleId) {
      return (RULES[ruleId] || {}).severity || 'WARNING';
    },

    /**
     * Get all rules for a given category.
     * @param {string} category
     * @returns {object[]}
     */
    getRulesForCategory(category) {
      return Object.values(RULES).filter(r => r.category === category);
    },

    /**
     * Get all rules for a given severity.
     * @param {Severity} severity
     * @returns {object[]}
     */
    getRulesBySeverity(severity) {
      return Object.values(RULES).filter(r => r.severity === severity);
    },

    /**
     * Get color info for a severity level.
     * @param {Severity} severity
     */
    getColors(severity) {
      return SEVERITY_COLORS[severity] || SEVERITY_COLORS.WARNING;
    },

    /**
     * Get icon for severity.
     * @param {Severity} severity
     */
    getIcon(severity) {
      return SEVERITY_ICONS[severity] || '?';
    }
  };
})();
