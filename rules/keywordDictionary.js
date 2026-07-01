/**
 * keywordDictionary.js — Configurable sensory keyword dictionaries
 * WCAG 2.1 SC 1.3.3 Sensory Characteristics Auditor
 *
 * Each category holds:
 *   - keywords: exact words / short phrases triggering detection
 *   - patterns: RegExp patterns for compound detection
 */

/* global SC133_DICT */
var SC133_DICT = (function () {
  'use strict';

  // ─── Color Keywords ─────────────────────────────────────────────────────────
  const COLOR = {
    keywords: [
      'red','green','blue','yellow','orange','purple','pink','violet',
      'indigo','cyan','magenta','grey','gray','white','black','brown',
      'gold','silver','teal','maroon','navy','olive','coral','salmon',
      'turquoise','beige','ivory','dark','light','bright','pale','deep',
      'highlighted','colored','colour','color'
    ],
    // Matches "the <color> button/icon/field/link/area/box/item/text/label"
    patterns: [
      /\b(red|green|blue|yellow|orange|purple|pink|violet|indigo|cyan|magenta|gr[ae]y|white|black|brown|gold|silver|teal|maroon|navy|olive|coral|turquoise|beige|ivory|dark|light|bright|pale|deep)\s+(button|icon|field|link|area|box|item|text|label|indicator|badge|dot|circle|square|symbol|section|panel|tab|option|checkbox|radio|toggle|switch|bar|stripe|highlight|marker|arrow|star|diamond|triangle|shape|image|img|figure)\b/gi,
      /\bclick\s+the\s+(red|green|blue|yellow|orange|purple|pink|gr[ae]y|black|white|dark|light)\b/gi,
      /\bpress\s+the\s+(red|green|blue|yellow|orange|purple|pink|gr[ae]y|black|white|dark|light)\b/gi,
      /\bselect\s+the\s+(red|green|blue|yellow|orange|purple|pink|gr[ae]y|black|white|dark|light)\b/gi,
      /\bchoose\s+the\s+(red|green|blue|yellow|orange|purple|pink|gr[ae]y|black|white|dark|light)\b/gi,
      /\bmarked\s+in\s+(red|green|blue|yellow|orange|purple|pink|gr[ae]y|black|white|dark|light)\b/gi,
      /\bshown\s+in\s+(red|green|blue|yellow|orange|purple|pink|gr[ae]y|black|white|dark|light)\b/gi,
      /\bindicated\s+(by|with|in)\s+(red|green|blue|yellow|orange|purple|pink|gr[ae]y|black|white)\b/gi
    ]
  };

  // ─── Shape Keywords ──────────────────────────────────────────────────────────
  const SHAPE = {
    keywords: [
      'round','circular','square','rectangular','rectangle','diamond',
      'triangular','triangle','oval','hexagonal','hexagon','star','arrow',
      'pointed','curved','angular','pentagonal','octagonal','cross','plus',
      'checkmark','check mark','tick','x-shape','x shape'
    ],
    patterns: [
      /\b(round|circular|square|rectangular|diamond|triangular|oval|hexagonal|star|pointed|curved|cross)\s+(button|icon|badge|symbol|shape|indicator|marker|image|logo|label)\b/gi,
      /\bpress\s+the\s+(round|circular|square|diamond|oval|triangular)\b/gi,
      /\bclick\s+the\s+(round|circular|square|diamond|star|arrow)\b/gi,
      /\b(arrow|checkmark|check mark|tick)\s+(button|icon|next\s+to|beside|above|below|on\s+the)\b/gi
    ]
  };

  // ─── Size Keywords ───────────────────────────────────────────────────────────
  const SIZE = {
    keywords: [
      'large','small','big','tiny','huge','little','narrow','wide',
      'tall','short','thick','thin','bigger','smaller','larger','smallest',
      'largest','medium','mini','giant','massive'
    ],
    patterns: [
      /\b(large|small|big|tiny|huge|little|narrow|wide|tall|short|bigger|smaller|larger|medium|mini|giant)\s+(button|icon|box|section|panel|area|field|link|image|text|label|bar)\b/gi,
      /\bclick\s+the\s+(large|small|big|tiny|huge|little|bigger|smaller)\b/gi,
      /\bpress\s+the\s+(large|small|big|tiny|huge|little|bigger|smaller)\b/gi,
      /\bthe\s+(larger|smaller|biggest|smallest|largest)\s+(of\s+the|button|option|item)\b/gi
    ]
  };

  // ─── Location / Visual Position Keywords ────────────────────────────────────
  const LOCATION = {
    keywords: [
      'right','left','top','bottom','upper','lower','above','below',
      'beside','next to','corner','middle','center','centre','side',
      'far right','far left','top right','top left','bottom right','bottom left',
      'rightmost','leftmost','topmost','bottommost','adjacent','nearby',
      'alongside','opposite','diagonal','horizontal','vertical'
    ],
    patterns: [
      /\b(button|icon|link|option|field|item|tab|section|panel|menu|control|checkbox|radio|toggle)\s+(on\s+the\s+)?(right|left|top|bottom|upper|lower|corner|middle|center|centre|side)\b/gi,
      /\b(on\s+the|at\s+the|in\s+the)\s+(right|left|top|bottom|upper|lower|corner|middle|center)\b/gi,
      /\b(upper|lower|top|bottom)[\s-](right|left|corner|section|panel|area)\b/gi,
      /\b(rightmost|leftmost|topmost|bottommost)\s+(button|icon|option|item|tab)\b/gi,
      /\bnext\s+to\s+the\s+(icon|button|image|symbol|shape|arrow|checkmark)\b/gi,
      /\bbesides?\s+the\s+(icon|button|image|symbol|shape|arrow)\b/gi
    ]
  };

  // ─── Orientation Keywords ────────────────────────────────────────────────────
  const ORIENTATION = {
    keywords: [
      'horizontal','vertical','landscape','portrait','diagonal','rotated',
      'upside','sideways','clockwise','counterclockwise','tilted','angled',
      'upright','inverted','flipped'
    ],
    patterns: [
      /\b(horizontal|vertical|diagonal|rotated|sideways|upside.down|tilted|angled)\s+(bar|menu|list|panel|section|line|divider|separator|scroll|slider|orientation|layout)\b/gi,
      /\b(top|upper)\s+(menu|bar|navigation|nav|panel|section|toolbar)\b/gi,
      /\b(bottom|lower)\s+(menu|bar|navigation|nav|panel|section|toolbar)\b/gi,
      /\b(left|right)\s+(panel|sidebar|column|rail|navigation|nav)\b/gi
    ]
  };

  // ─── Sound Keywords ──────────────────────────────────────────────────────────
  const SOUND = {
    keywords: [
      'beep','tone','chime','ding','buzz','ping','alert sound','audio signal',
      'sound','noise','ring','ringtone','alarm','jingle','audio cue',
      'when you hear','after the beep','after the tone','after the chime',
      'audio alert','sound alert','notification sound'
    ],
    patterns: [
      /\b(after|when|upon)\s+(the\s+)?(beep|tone|chime|ding|buzz|ping|sound|noise|alarm|ring|jingle)\b/gi,
      /\b(wait\s+for|listen\s+for)\s+(the\s+)?(beep|tone|chime|ding|sound|alarm|signal)\b/gi,
      /\b(audio|sound)\s+(signal|cue|alert|indicator|notification|prompt)\b/gi,
      /\bwhen\s+you\s+hear\b/gi,
      /\bafter\s+the\s+(beep|tone|chime|ding|sound)\b/gi
    ]
  };

  // ─── Symbol / Icon Keywords ──────────────────────────────────────────────────
  const SYMBOL = {
    keywords: [
      'icon','symbol','asterisk','asterix','star','bullet','arrow','checkmark',
      'check mark','tick','cross','x mark','hash','hashtag','at sign','ampersand',
      'exclamation','question mark','ellipsis','three dots','kebab','hamburger',
      'gear','cog','settings icon','pencil icon','edit icon','delete icon',
      'trash icon','download icon','upload icon','search icon','magnifier',
      'bell icon','notification icon','warning icon','info icon','help icon',
      'plus icon','minus icon','add icon','remove icon','close icon'
    ],
    patterns: [
      /\b(click|press|tap|select|choose)\s+(the\s+)?(icon|symbol|asterisk|star|arrow|checkmark|gear|cog|bell|hamburger|kebab)\b/gi,
      /\b(icon|symbol)\s+(on\s+the|at\s+the|in\s+the|next\s+to|beside|above|below)\b/gi,
      /\bthe\s+(pencil|edit|trash|delete|download|upload|search|magnifier|bell|gear|cog|settings|warning|info|help|plus|minus|add|remove|close)\s+icon\b/gi,
      /\bindicated\s+by\s+(an?\s+)?(asterisk|star|icon|symbol|arrow|checkmark|cross)\b/gi,
      /\bdenoted\s+by\s+(an?\s+)?(asterisk|star|icon|symbol|arrow|checkmark|cross)\b/gi,
      /\bmarked\s+(with|by)\s+(an?\s+)?(asterisk|star|icon|symbol|arrow|checkmark|cross)\b/gi
    ]
  };

  // ─── Instruction verb patterns ────────────────────────────────────────────────
  // Instruction-starting verbs that indicate an instruction is being given
  const INSTRUCTION_VERBS = [
    'click','press','tap','select','choose','hover','focus','navigate to',
    'go to','scroll to','look at','find','locate','use','activate',
    'refer to','see the','check the','fill in the','complete the',
    'submit the','open the','close the','expand the','collapse the'
  ];

  const INSTRUCTION_VERB_PATTERN = new RegExp(
    `\\b(${INSTRUCTION_VERBS.join('|').replace(/ /g, '\\s+')})\\s+`,
    'gi'
  );

  // ─── Textual identification patterns (what makes a PASS) ────────────────────
  // Quoted labels, aria-labels, or button text immediately adjacent
  const TEXTUAL_ID_PATTERNS = [
    // Quoted string in the instruction: "Submit", 'Continue', "Go"
    /["'"\u201c\u201d\u2018\u2019][^"'\u201c\u201d\u2018\u201910]{1,60}["'"\u201c\u201d\u2018\u2019]/,
    // Labeled: "labeled X", "labelled X", "called X", "named X"
    /\b(label(?:l?ed)?|called|named)\s+["']?[\w\s]{1,40}["']?/i,
    // "the Submit button", "the Continue link" (proper noun-like, starts with capital)
    /\bthe\s+[A-Z][a-zA-Z\s]{0,30}(button|link|icon|field|option|tab|checkbox|radio|toggle)\b/
  ];

  // ─── Public API ───────────────────────────────────────────────────────────────
  return {
    COLOR,
    SHAPE,
    SIZE,
    LOCATION,
    ORIENTATION,
    SOUND,
    SYMBOL,
    INSTRUCTION_VERB_PATTERN,
    TEXTUAL_ID_PATTERNS,

    /**
     * Get all keyword arrays from all categories as a flat list.
     * Useful for quick containment checks.
     */
    getAllKeywords() {
      return [
        ...COLOR.keywords,
        ...SHAPE.keywords,
        ...SIZE.keywords,
        ...LOCATION.keywords,
        ...ORIENTATION.keywords,
        ...SOUND.keywords,
        ...SYMBOL.keywords
      ];
    },

    /**
     * Get all RegExp patterns from a given category.
     * @param {'COLOR'|'SHAPE'|'SIZE'|'LOCATION'|'ORIENTATION'|'SOUND'|'SYMBOL'} category
     */
    getPatternsFor(category) {
      const cat = this[category];
      return cat ? cat.patterns : [];
    },

    /**
     * Check whether a text string contains a textual identification
     * that upgrades a potential violation to a PASS.
     * @param {string} text
     * @returns {boolean}
     */
    hasTextualIdentification(text) {
      return TEXTUAL_ID_PATTERNS.some(p => p.test(text));
    },

    /**
     * Add custom keywords to a category at runtime.
     * @param {'COLOR'|'SHAPE'|'SIZE'|'LOCATION'|'ORIENTATION'|'SOUND'|'SYMBOL'} category
     * @param {string[]} newKeywords
     */
    extendCategory(category, newKeywords) {
      if (this[category] && Array.isArray(this[category].keywords)) {
        this[category].keywords.push(...newKeywords);
      }
    }
  };
})();
