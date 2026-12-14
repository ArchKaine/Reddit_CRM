// ==UserScript==
// @name         Reddit R4R Local Filter & CRM
// @namespace    local.reddit.r4r.filter
// @version      2.0.2
// @description  Passive, zero-request DOM filter & local CRM for Reddit R4R subreddits and custom feeds. Includes negation-safe excludes, flair/title/body parsing, passive post caching, lifestyle signals, 5-stage pipeline, preset packs, outreach templates, batch tab opener, keybinds, comment creeper filter, crosspost/duplicate-bar protection, movable HUD (clear of Reddit chat), and full-screen CRM modal.
// @match        https://www.reddit.com/*
// @match        https://old.reddit.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_openInTab
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';

  // =========================================================================
  // 1. PIPELINE STAGES, LEXICON, PRESET PACKS, TEMPLATES & DEFAULTS
  // =========================================================================
  const PIPELINE_STAGES = [
    { id: 'shortlist', label: 'Shortlisted', short: '★ Shortlist', color: '#c9a227', bg: 'rgba(201,162,39,0.18)', border: '#8a7019' },
    { id: 'messaged',  label: 'Messaged',    short: '✉ Messaged',  color: '#a3a3a3', bg: 'rgba(163,163,163,0.15)', border: '#737373' },
    { id: 'talking',   label: 'Talking',     short: '💬 Talking',   color: '#d4d4d4', bg: 'rgba(212,212,212,0.12)', border: '#a3a3a3' },
    { id: 'met',       label: 'Met IRL',     short: '☕ Met IRL',   color: '#b91c1c', bg: 'rgba(185,28,28,0.18)', border: '#7f1d1d' },
    { id: 'hidden',    label: 'Passed',      short: '✕ Pass',      color: '#737373', bg: 'rgba(115,115,115,0.18)', border: '#525252' }
  ];
  const STAGE_MAP = Object.fromEntries(PIPELINE_STAGES.map(s => [s.id, s]));

  const VIEW_MODES = ['full', 'compact', 'minimal'];
  const VIEW_MODE_LABELS = { full: 'View: Full', compact: 'View: Compact', minimal: 'View: Minimal', off: 'View: Off' };

  const LIFESTYLE_SIGNALS = [
    { id: 'sober', label: 'sober', re: /\b(?:sober|straight\s*edge|alcohol-?free|no\s+alcohol|drug-?free)\b/i },
    { id: 'neurodivergent', label: 'neurodivergent', re: /\b(?:neurodivergent|autism|autistic|low-?masking|\bASD\b|\bADHD\b)\b/i },
    { id: 'direct', label: 'direct / literal', re: /\b(?:low-?masking|literal|no\s+subtext|plain\s+english|direct\s+communication|blunt)\b/i },
    { id: 'polyfidelity', label: 'polyfidelity / closed', re: /\b(?:polyfidelity|closed\s+vee|closed\s+poly|strictly\s+closed)\b/i },
    { id: 'poly', label: 'poly / ENM', re: /\b(?:polyamory|polyamorous|ethical\s+non-?monogamy|\bENM\b|open\s+relationship)\b/i },
    { id: 'nesting', label: 'nesting / LTR', re: /\b(?:nesting|cohabit|live\s+together|long-?term|\bLTR\b|committed|loyal)\b/i },
    { id: 'coparent', label: 'family / kids', re: /\b(?:co-?parent|want\s+(?:a\s+)?(?:kid|child|baby)|start\s+a\s+family|parenting)\b/i },
    { id: 'nonds', label: 'non-D/s', re: /\b(?:non-?D\/?s|not\s+a\s+(?:dom|sub|dominant|submissive)|no\s+power\s+exchange|no\s+protocol)\b/i },
    { id: 'sensation', label: 'sensation / sensory', re: /\b(?:sensation|sensory|violet\s+wand|edging|tactile)\b/i },
    { id: 'local_pdx', label: 'Portland area', re: /\b(?:portland|\bpdx\b|oregon|beaverton|hillsboro|vancouver,?\s*wa)\b/i }
  ];

  const PRESET_PACKS = {
    poly_sober_nd: {
      id: 'poly_sober_nd',
      name: 'Poly, Sober & Neurodivergent Pack',
      description: 'Highlights relationship structure, sobriety, direct communication, and LTR terms; excludes sellers & casual noise.',
      highlightRules: [
        { id: 'pack_rel', label: 'Relationship / Family', color: '#c9a227', keywords: ['polyamorous', 'polyfidelity', 'closed vee', 'co-parenting', 'nesting', 'long-term', 'ltr', 'committed', 'loyal', 'family'] },
        { id: 'pack_sober_nd', label: 'Sober / Neurotype', color: '#4ade80', keywords: ['sober', 'straight edge', 'alcohol-free', 'drug-free', 'neurodivergent', 'autistic', 'low-masking', 'direct'] }
      ],
      excludeKeywords: [
        'onlyfans', 'seller', 'tribute', 'findom', 'paypig', 'cashapp', 'venmo',
        'look at my profile', 'check my profile', 'exhibitionist', 'hotwife', 'cuckold',
        'stag', 'bull', 'unicorn', 'third', '420', 'stoner', 'hookup', 'fwb', 'ons', 'nsa', 'can host'
      ]
    },
    sensory_play: {
      id: 'sensory_play',
      name: 'Sensory & Sensation Pack',
      description: 'Highlights tactile/sensory terms and excludes heavy restraint, impact, and D/s protocol terms.',
      highlightRules: [
        { id: 'pack_sensory', label: 'Sensory Play', color: '#38bdf8', keywords: ['sensation', 'edging', 'violet wand', 'estim', 'e-stim', 'leather', 'massage', 'tactile'] }
      ],
      excludeKeywords: [
        'restraint', 'ropes', 'shibari', 'blindfold', 'impact play', 'flogger',
        'paddle', 'masochism', 'watersports', 'scat', 'ddlg', 'daddy', 'master', 'submissive', 'dominant', 'tpe', 'protocols'
      ]
    },
    anti_funnel: {
      id: 'anti_funnel',
      name: 'Anti-Seller & Anti-Hookup Pack',
      description: 'Blocks OnlyFans funnels, off-platform redirects, and drive-by hookup ads.',
      highlightRules: [],
      excludeKeywords: [
        'onlyfans', 'fansly', 'seller', 'menu', 'rates', 'tribute', 'findom', 'paypig',
        'cashapp', 'venmo', 'telegram', 'snapchat', 'kik', 'whatsapp', 'look at my profile',
        'check my profile', 'exhibitionist', 'tonight', 'right now', 'can host', 'car play',
        'nsa', 'fwb', 'ons', 'hookup', 'generous', 'sugar'
      ]
    }
  };

  const DEFAULT_MESSAGE_TEMPLATES = [
    {
      id: 'tpl_hello',
      title: 'Plain local introduction',
      body: "Hello u/{username}. I live in the Portland area and read your post carefully. It was one of the few that felt coherent rather than performative, which is why I am writing. I am not good in loud group settings, so if you are open to a simple conversation over hot cocoa somewhere quiet, I would genuinely welcome that. There is no agenda beyond seeing whether we make sense to each other as people."
    },
    {
      id: 'tpl_overlap',
      title: 'Shared ground, stated plainly',
      body: "Hello u/{username}. While reading your post I noticed several points of overlap with my own priorities, including {overlap}. I am not trying to force a match on paper; I simply prefer to start from something concrete. If you would like to talk about any of that, or about what a workable partnership looks like from your side, I am easy to reach and I answer honestly."
    },
    {
      id: 'tpl_direct',
      title: 'Direct and complete',
      body: "Hello u/{username}. I communicate literally and I prefer the same in return, so here is the complete version rather than a teaser. I am fifty-six, partnered with Michele for sixteen years in a loving and non-sexual relationship, and I am looking for one committed romantic and sexual partner — not casual rotation, and not a scene hierarchy. I am local, sober, and serious about becoming a hands-on father if that becomes possible with the right person. If any of that is a hard stop for you, I understand completely. If it is not, I would like to hear what you are actually looking for."
    }
  ];

  const DEFAULT_KEYBINDS = {
    navEnabled: true,
    toggleCrm: 'Alt+C',
    cycleView: 'v',
    nextCard: 'j',
    prevCard: 'k',
    toggleMinimal: 'm',
    shortlist: 's',
    pass: 'x',
    note: 'n',
    openTab: 'o'
  };

  const DEFAULT_SETTINGS = {
    paused: false,
    hudPosition: 'bottom-left', // 'bottom-left' | 'top-left' | 'top-right' | 'bottom-right'
    allowedSubs: ['r4rportland', 'pnwr4r', 'polyamoryr4r', 'r4r30plus', 'r4r40plus'],
    hideMode: 'remove', // 'remove' | 'dim'
    dimOpacity: 0.16,
    showFiltered: false,
    cardViewMode: 'full', // 'full' | 'compact' | 'minimal' | 'off'
    exemptSavedAndNoted: true,
    dedupeCrossposts: true,
    allowedPosters: {
      female: true,
      male: false,
      couple: false,
      other: false,
      unknown: true
    },
    allowedSeeking: ['m', 'a', 'r'],
    requirePairingTag: false,
    hideNsfw: false,
    minPreviewChars: 0,
    filterByAge: false,
    minAge: 30,
    maxAge: 60,
    localOnly: false,
    allowUnknownLocation: true,
    localRegions: ['portland', 'pdx', 'oregon', 'or', 'pnw', 'vancouver, wa', 'beaverton', 'hillsboro', 'lake oswego', 'tigard', 'milwaukie', 'gresham', 'salem', 'eugene'],
    highlightRules: [
      { id: 'rel_ltr', label: 'Relationship / LTR', color: '#c9a227', keywords: ['polyfidelity', 'closed vee', 'poly', 'long-term', 'ltr', 'committed', 'loyal', 'family', 'kids', 'nesting'] },
      { id: 'sober_nd', label: 'Sober / Direct', color: '#4ade80', keywords: ['sober', 'alcohol-free', 'drug-free', 'neurodivergent', 'autistic', 'direct', 'low-masking'] }
    ],
    excludeKeywords: [
      'onlyfans', 'fansly', 'seller', 'tribute', 'findom', 'paypig', 'cashapp', 'venmo',
      'snapchat', 'telegram', 'kik', 'whatsapp', 'look at my profile', 'check my profile',
      'exhibitionist', 'cuckold', 'hotwife', 'bull', 'unicorn', 'third', 'ddlg', 'daddy',
      'master', 'submissive', 'dominant', '420', 'stoner', 'hookup', 'fwb', 'ons', 'nsa', 'can host'
    ],
    customPacks: [],
    messageTemplates: DEFAULT_MESSAGE_TEMPLATES,
    keybinds: DEFAULT_KEYBINDS,
    filterComments: true,
    creeperKeywords: ['dm me', 'hmu', 'snap', 'telegram', 'kik', 'onlyfans', 'tribute', 'daddy', 'master', 'send pics', 'check my profile'],
    cacheTtlDays: 30,
    showNotesInline: true
  };

  // =========================================================================
  // 2. TERM SANITIZER, NEGATION STRIPPER & STORAGE (IN-MEMORY MIRROR)
  // =========================================================================
  function normalizeTermKey(term) {
    return String(term || '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9\s/-]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function deduplicateTerms(incoming, existingSet = new Set()) {
    const seen = new Set(existingSet);
    const unique = [];
    const duplicates = [];
    for (const raw of (incoming || [])) {
      const cleaned = String(raw || '').replace(/\s+/g, ' ').trim();
      if (cleaned.length < 2 || cleaned.length > 48) continue;
      const key = normalizeTermKey(cleaned);
      if (!key) continue;
      if (seen.has(key)) duplicates.push(cleaned);
      else { seen.add(key); unique.push(cleaned); }
    }
    return { unique, duplicates };
  }

  function stripNegatedAndLimitProse(text) {
    if (!text) return '';
    const INLINE_LIMIT_RE = /^(?:my\s+)?(?:hard\s+limits?|soft\s+limits?|limits?|deal\s*breakers?|turn\s*offs?|not\s+into|hard\s+nos?|no\s+thanks)\s*(?::|-|–|—)/i;
    const kept = [];
    for (const rawLine of String(text).split(/\n+/)) {
      const line = rawLine.trim();
      if (!line) continue;
      if (INLINE_LIMIT_RE.test(line)) continue;
      const scrubbed = line.replace(/\b(?:no|not\s+looking\s+for|not\s+into|zero|never|don'?t\s+want|strictly\s+no|hard\s+pass\s+on)\s+[^.!?\n;]{2,80}/gi, ' ');
      kept.push(scrubbed);
    }
    return kept.join(' ');
  }

  function normalizeValidAge(val) {
    if (val === null || val === undefined || val === '') return null;
    const n = typeof val === 'number' ? Math.floor(val) : parseInt(String(val).trim(), 10);
    return (!Number.isNaN(n) && n >= 18 && n <= 99) ? n : null;
  }

  function daysSinceIsoDate(iso) {
    if (!iso) return null;
    const ts = Date.parse(iso);
    return Number.isNaN(ts) ? null : Math.max(0, Math.floor((Date.now() - ts) / 86400000));
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || '#a3a3a3').replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return `rgba(163,163,163,${alpha})`;
    return `rgba(${(num >> 16) & 255},${(num >> 8) & 255},${num & 255},${alpha})`;
  }

  function openInBackgroundTab(url) {
    try {
      if (typeof GM_openInTab === 'function') {
        GM_openInTab(url, { active: false, insert: true });
        return;
      }
    } catch {}
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  const Store = {
    _settings: null,
    _authors: null,
    _posts: null,

    _read(key, fallback) {
      try {
        if (typeof GM_getValue === 'function') {
          const v = GM_getValue(`rr4r2_${key}`, null);
          if (v !== null && v !== undefined) return v;
        }
      } catch {}
      try {
        const raw = localStorage.getItem(`rr4r2_${key}`);
        if (raw) return JSON.parse(raw);
      } catch {}
      return fallback;
    },

    _write(key, val) {
      try {
        if (typeof GM_setValue === 'function') {
          GM_setValue(`rr4r2_${key}`, val);
          return;
        }
      } catch {}
      try {
        localStorage.setItem(`rr4r2_${key}`, JSON.stringify(val));
      } catch {}
    },

    getSettings() {
      if (!this._settings) {
        const saved = this._read('settings', {});
        const merged = Object.assign({}, DEFAULT_SETTINGS, saved);
        merged.allowedPosters = Object.assign({}, DEFAULT_SETTINGS.allowedPosters, saved.allowedPosters || {});
        merged.keybinds = Object.assign({}, DEFAULT_KEYBINDS, saved.keybinds || {});
        if (!Array.isArray(merged.allowedSubs) || merged.allowedSubs.length === 0) merged.allowedSubs = [...DEFAULT_SETTINGS.allowedSubs];
        if (!Array.isArray(merged.highlightRules)) merged.highlightRules = [];
        if (!Array.isArray(merged.excludeKeywords)) merged.excludeKeywords = [];
        if (!Array.isArray(merged.messageTemplates) || merged.messageTemplates.length === 0) {
          merged.messageTemplates = JSON.parse(JSON.stringify(DEFAULT_MESSAGE_TEMPLATES));
        }
        this._settings = merged;
      }
      return this._settings;
    },

    saveSettings(patch) {
      this._settings = Object.assign({}, this.getSettings(), patch);
      this._write('settings', this._settings);
      return this._settings;
    },

    getAuthors() {
      if (!this._authors) this._authors = this._read('authors', {});
      return this._authors;
    },

    getAuthor(author) {
      if (!author) return null;
      return this.getAuthors()[author.toLowerCase()] || null;
    },

    setAuthor(author, patch) {
      if (!author) return null;
      const key = author.toLowerCase();
      const map = this.getAuthors();
      const prev = map[key] || { username: author, status: null, note: '', lastSeen: null, lastContacted: null, age: null, posterCat: null, location: null };
      const next = Object.assign({}, prev, patch, { username: author });

      if (patch.status && ['messaged', 'talking', 'met'].includes(patch.status) && patch.status !== prev.status && !patch.lastContacted) {
        next.lastContacted = new Date().toISOString().slice(0, 10);
      }

      if (!next.status && !next.note && !next.lastContacted) {
        delete map[key];
      } else {
        map[key] = next;
      }
      this._write('authors', map);
      return map[key] || null;
    },

    getPosts() {
      if (!this._posts) this._posts = this._read('posts', {});
      return this._posts;
    },

    getPost(postId) {
      if (!postId) return null;
      return this.getPosts()[postId] || null;
    },

    setPost(postId, patch) {
      if (!postId) return null;
      const map = this.getPosts();
      const prev = map[postId] || {};
      const next = Object.assign({}, prev, patch, { updatedAt: Date.now() });

      if (next.status === 'hidden') {
        map[postId] = {
          status: 'hidden',
          author: next.author || '',
          sub: next.sub || '',
          updatedAt: Date.now()
        };
      } else {
        map[postId] = next;
      }
      this._write('posts', map);
      return map[postId];
    },

    deleteRecord(authorKey, postIds = []) {
      const authors = this.getAuthors();
      if (authorKey) delete authors[authorKey.toLowerCase()];
      this._write('authors', authors);
      const posts = this.getPosts();
      for (const pid of postIds) delete posts[pid];
      this._write('posts', posts);
    },

    pruneExpired() {
      const ttlMs = Math.max(1, Number(this.getSettings().cacheTtlDays) || 30) * 86400000;
      const now = Date.now();
      const posts = this.getPosts();
      const authors = this.getAuthors();
      let pruned = 0;

      for (const [id, rec] of Object.entries(posts)) {
        if (now - (rec.updatedAt || 0) <= ttlMs) continue;
        const a = rec.author ? authors[rec.author.toLowerCase()] : null;
        const isTracked = Boolean(
          (rec.status && rec.status !== 'hidden') ||
          (a && ((a.status && a.status !== 'hidden') || (a.note && a.note.trim())))
        );
        if (!isTracked) {
          delete posts[id];
          pruned++;
        }
      }
      if (pruned > 0) this._write('posts', posts);
      return pruned;
    },

    applyPresetPack(packId) {
      const allPacks = Object.assign({}, PRESET_PACKS, Object.fromEntries((this.getSettings().customPacks || []).map(p => [p.id, p])));
      const pack = allPacks[packId];
      if (!pack) return { rulesAdded: 0, excludesAdded: 0, dupes: 0 };
      const s = this.getSettings();
      const seen = new Set();
      let dupes = 0;

      for (const ex of s.excludeKeywords) { const k = normalizeTermKey(ex); if (k) seen.add(k); }
      const nextRules = s.highlightRules.map(r => {
        const { unique, duplicates } = deduplicateTerms(r.keywords, seen);
        dupes += duplicates.length;
        return Object.assign({}, r, { keywords: unique });
      });

      let rulesAdded = 0;
      for (const pr of (pack.highlightRules || [])) {
        const { unique, duplicates } = deduplicateTerms(pr.keywords, seen);
        dupes += duplicates.length;
        if (unique.length > 0) {
          const idx = nextRules.findIndex(r => normalizeTermKey(r.label) === normalizeTermKey(pr.label));
          if (idx >= 0) nextRules[idx].keywords = [...nextRules[idx].keywords, ...unique];
          else nextRules.push({ id: pr.id || `pack_${Date.now()}_${rulesAdded}`, label: pr.label, color: pr.color || '#a3a3a3', keywords: unique });
          rulesAdded += unique.length;
        }
      }

      const { unique: newEx, duplicates: exDupes } = deduplicateTerms(pack.excludeKeywords || [], seen);
      dupes += exDupes.length;
      this.saveSettings({ highlightRules: nextRules, excludeKeywords: [...s.excludeKeywords, ...newEx] });
      return { rulesAdded, excludesAdded: newEx.length, dupes };
    },

    getStats() {
      const bytes = JSON.stringify(this.getSettings()).length + JSON.stringify(this.getAuthors()).length + JSON.stringify(this.getPosts()).length;
      return {
        kb: (bytes / 1024).toFixed(1),
        authors: Object.keys(this.getAuthors()).length,
        posts: Object.keys(this.getPosts()).length
      };
    },

    exportAll() {
      return JSON.stringify({
        version: '2.0.2',
        exportedAt: new Date().toISOString(),
        settings: this.getSettings(),
        authors: this.getAuthors(),
        posts: this.getPosts()
      }, null, 2);
    },

    importAll(raw) {
      const data = JSON.parse(raw);
      if (data.settings) { this._settings = null; this._write('settings', Object.assign({}, DEFAULT_SETTINGS, data.settings)); }
      if (data.authors) { this._authors = data.authors; this._write('authors', this._authors); }
      if (data.posts) { this._posts = data.posts; this._write('posts', this._posts); }
    }
  };

  // =========================================================================
  // 3. R4R PARSER (TITLE + FLAIR + BODY) & FILTER ENGINE
  // =========================================================================
  const PAIRING_RE = /[\[(]?\b(mf|fm|mm|ff|c|cpl|couple|t4|mtf|ftm|nb|enby|m|f|w|t)\s*4\s*(mf|fm|mm|ff|c|m|f|w|a|r|t|nb)\b[\])]?/i;
  const AGE_GENDER_RE = /(?:^|[\s\[(\-])([1-9]\d)\s*\/?\s*(f|w|female|woman|m|male|man|mf|fm|couple|nb|mtf|ftm|t)\b/i;
  const GENDER_AGE_RE = /(?:^|[\s\[(\-])(f|m|mf|fm|nb)\s*\/?\s*([1-9]\d)\b/i;
  const AGE_STANDALONE_RE = /\b([1-9]\d)\s*(?:yo|y\/o|yrs?|years?\s*old)\b/i;

  function isR4RScope() {
    const p = window.location.pathname.toLowerCase();
    if (/^\/(?:user|u)\/[^/]+\/m\//.test(p)) return true;
    const m = p.match(/^\/r\/([^/]+)/);
    if (!m) return false;
    const allowed = new Set((Store.getSettings().allowedSubs || []).map(s => s.toLowerCase()));
    return allowed.has(m[1]);
  }

  function classifyPosterToken(tok) {
    const t = (tok || '').toLowerCase();
    if (!t) return null;
    if (/^(?:mf|fm|mm|ff|c|cpl|couple)$/.test(t)) return 'couple';
    if (/^(?:nb|enby|mtf|ftm|t|t4)$/.test(t)) return 'other';
    if (/^(?:f|w|female|woman)$/.test(t)) return 'female';
    if (/^(?:m|male|man)$/.test(t)) return 'male';
    return null;
  }

  function parseR4RMetadata(title, flair = '') {
    const combined = `${flair ? `[${flair}] ` : ''}${title || ''}`.trim();
    let pairing = null;
    let posterCat = null;
    let seekingToken = null;

    const pm = combined.match(PAIRING_RE);
    if (pm) {
      const p1 = pm[1].toLowerCase();
      const p2 = pm[2].toLowerCase();
      pairing = `${p1}4${p2}`;
      posterCat = classifyPosterToken(p1);
      seekingToken = p2;
    }

    let age = null;
    const agm = combined.match(AGE_GENDER_RE);
    if (agm) {
      const n = normalizeValidAge(agm[1]);
      if (n !== null) age = n;
      if (!posterCat) posterCat = classifyPosterToken(agm[2]);
    }
    if (age === null) {
      const gam = combined.match(GENDER_AGE_RE);
      if (gam) {
        const n = normalizeValidAge(gam[2]);
        if (n !== null) age = n;
        if (!posterCat) posterCat = classifyPosterToken(gam[1]);
      }
    }
    if (age === null) {
      const sam = combined.match(AGE_STANDALONE_RE);
      if (sam) age = normalizeValidAge(sam[1]);
    }

    if (!posterCat && /\bcouple\b/i.test(combined)) posterCat = 'couple';

    const locTags = [];
    for (const m of combined.matchAll(/#([a-zA-Z][a-zA-Z0-9_-]{1,24})/g)) locTags.push(m[1]);
    for (const m of combined.matchAll(/\[([^\]]{2,32})\]/g)) {
      const inner = m[1].trim();
      if (!PAIRING_RE.test(inner) && !/^\d{2}$/.test(inner)) locTags.push(inner);
    }

    return { pairing, posterCat, seekingToken, age, locHint: locTags.join(', ') };
  }

  function matchKeywords(text, keywords) {
    if (!text || !keywords || keywords.length === 0) return [];
    const lower = text.toLowerCase();
    const seen = new Set();
    const hits = [];
    for (const kw of keywords) {
      const k = String(kw || '').trim().toLowerCase();
      if (k.length < 2) continue;
      const norm = normalizeTermKey(k);
      if (!norm || seen.has(norm)) continue;
      let matched = false;
      if (k.length <= 3) {
        const re = new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        matched = re.test(lower);
      } else {
        matched = lower.includes(k);
      }
      if (matched) {
        seen.add(norm);
        hits.push(kw.trim());
      }
    }
    return hits;
  }

  function findRuleMatches(text, rules) {
    if (!text || !rules || rules.length === 0) return [];
    const hits = [];
    for (const rule of rules) {
      if (!rule || !Array.isArray(rule.keywords)) continue;
      const matched = matchKeywords(text, rule.keywords);
      if (matched.length > 0) {
        hits.push({ id: rule.id || rule.label, label: rule.label || 'Match', color: rule.color || '#4ade80', keyword: matched[0], all: matched });
      }
    }
    return hits;
  }

  function extractLifestyleSignals(text) {
    const src = String(text || '');
    return LIFESTYLE_SIGNALS.filter(s => s.re.test(src));
  }

  function evaluatePost(post, settings, isDuplicateCrosspost = false) {
    const authorRec = Store.getAuthor(post.author);
    const postRec = Store.getPost(post.id);
    const parsed = parseR4RMetadata(post.title, post.flair);
    const bodyText = post.body || postRec?.body || post.preview || '';
    const fullText = `${post.title} ${post.flair || ''} ${bodyText}`;

    const effectiveStatus = authorRec?.status || postRec?.status || null;
    const isExempt = Boolean(
      settings.exemptSavedAndNoted &&
      effectiveStatus !== 'hidden' &&
      (
        ['shortlist', 'messaged', 'talking', 'met'].includes(effectiveStatus) ||
        (authorRec?.note && authorRec.note.trim().length > 0)
      )
    );

    const reasons = [];
    if (isDuplicateCrosspost) reasons.push('Duplicate Crosspost');
    if (authorRec?.status === 'hidden') reasons.push('Passed Author');
    if (postRec?.status === 'hidden') reasons.push('Passed Post');

    if (!isExempt) {
      const ap = settings.allowedPosters || DEFAULT_SETTINGS.allowedPosters;
      const cat = parsed.posterCat || 'unknown';
      if (ap[cat] === false) {
        reasons.push(`Poster: ${cat.toUpperCase()}`);
      }

      if (settings.requirePairingTag && !parsed.pairing) {
        reasons.push('No Pairing Tag');
      }

      if (parsed.seekingToken && Array.isArray(settings.allowedSeeking) && settings.allowedSeeking.length > 0) {
        const seeksAllowed = settings.allowedSeeking.some(tok => parsed.seekingToken === tok || parsed.seekingToken.includes(tok));
        if (!seeksAllowed) {
          reasons.push(`Seeks: ${parsed.seekingToken.toUpperCase()}`);
        }
      }

      if (settings.hideNsfw && post.nsfw) {
        reasons.push('NSFW');
      }

      if (settings.filterByAge && parsed.age !== null) {
        if (parsed.age < settings.minAge || parsed.age > settings.maxAge) {
          reasons.push(`Age: ${parsed.age}`);
        }
      }

      if (settings.localOnly && settings.localRegions.length > 0) {
        const locHits = matchKeywords(fullText, settings.localRegions);
        if (locHits.length === 0) {
          if (!settings.allowUnknownLocation || parsed.locHint.length > 0) {
            reasons.push('Non-Local');
          }
        }
      }

      if (settings.minPreviewChars > 0 && bodyText.length > 0 && bodyText.length < settings.minPreviewChars) {
        reasons.push(`Short (${bodyText.length}c)`);
      }

      const excludeSafeText = stripNegatedAndLimitProse(fullText);
      const excludes = matchKeywords(excludeSafeText, settings.excludeKeywords);
      if (excludes.length > 0) {
        reasons.push(`-${excludes.slice(0, 3).join(', -')}`);
      }
    }

    const ruleHits = findRuleMatches(fullText, settings.highlightRules);
    const lifestyleHits = extractLifestyleSignals(fullText);

    return {
      parsed,
      authorRec,
      postRec,
      effectiveStatus,
      isExempt,
      ruleHits,
      lifestyleHits,
      reasons,
      bodyText,
      isFiltered: reasons.length > 0
    };
  }

  // =========================================================================
  // 4. DOM EXTRACTION (SHREDDIT + OLD REDDIT), PASSIVE CACHE & OVERLAYS
  // =========================================================================
  const isOldReddit = window.location.hostname === 'old.reddit.com';
  const cardViewOverrides = new Map();

  function isPostDetailPage() {
    return /\/comments\/[a-z0-9]+/i.test(window.location.pathname);
  }

  function extractPostsFromDom() {
    const results = [];
    const seenIds = new Set();
    const seenWraps = new Set();

    if (isOldReddit) {
      const things = document.querySelectorAll('#siteTable > .thing.link');
      for (const el of things) {
        const id = el.getAttribute('data-fullname') || '';
        if (!id || seenIds.has(id)) continue;
        const author = el.getAttribute('data-author') || '';
        const titleEl = el.querySelector('a.title');
        const title = titleEl ? titleEl.textContent.trim() : '';
        const url = titleEl ? titleEl.href : '';
        const sub = el.getAttribute('data-subreddit') || '';
        const flairEl = el.querySelector('.linkflairlabel');
        const flair = flairEl ? flairEl.textContent.trim() : '';
        const nsfw = el.getAttribute('data-nsfw') === 'true' || el.classList.contains('over18');
        const bodyEl = el.querySelector('.expando .usertext-body .md');
        const body = bodyEl ? bodyEl.textContent.replace(/\s+/g, ' ').trim() : '';
        if (!title) continue;
        seenIds.add(id);
        results.push({ el, wrapEl: el, id, author, title, flair, nsfw, preview: body.slice(0, 600), body, url, sub, isOld: true });
      }
      return results;
    }

    // New Reddit (Shreddit)
    const nodes = document.querySelectorAll('shreddit-post');
    for (const el of nodes) {
      if (el.parentElement?.closest('shreddit-post')) continue;

      const id = el.getAttribute('id') || el.getAttribute('post-id') || '';
      const title = el.getAttribute('post-title') || '';
      if (!id || !title || seenIds.has(id)) continue;

      const wrapEl = (!isPostDetailPage() && el.closest('article')) ? el.closest('article') : el;
      if (seenWraps.has(wrapEl)) continue;

      const author = el.getAttribute('author') || '';
      const permalink = el.getAttribute('permalink') || '';
      const sub = (el.getAttribute('subreddit-prefixed-name') || '').replace(/^r\//i, '');
      const nsfw = el.hasAttribute('nsfw') && el.getAttribute('nsfw') !== 'false';

      const flairEl = el.querySelector('shreddit-post-flair, [slot="post-flair"], a[href*="flair_name"]');
      const flair = flairEl ? flairEl.textContent.replace(/\s+/g, ' ').trim() : '';

      const bodyEl = el.querySelector('[id$="-post-rtjson-content"], [slot="text-body"], .feed-card-text-preview');
      const rawBody = bodyEl ? bodyEl.textContent.replace(/\s+/g, ' ').trim() : '';

      seenIds.add(id);
      seenWraps.add(wrapEl);
      results.push({
        el,
        wrapEl,
        id,
        author,
        title,
        flair,
        nsfw,
        preview: rawBody.slice(0, 600),
        body: isPostDetailPage() ? rawBody : '',
        url: permalink ? `${window.location.origin}${permalink}` : window.location.href,
        sub,
        isOld: false
      });
    }
    return results;
  }

  function applyLayoutSafeVisibility(wrapEl, bar, isFiltered, evalRes, settings) {
    const hide = isFiltered && !settings.showFiltered && !isPostDetailPage();
    const targets = [wrapEl, bar].filter(Boolean);

    for (const t of targets) {
      t.style.height = '';
      t.style.minHeight = '';
      t.style.maxHeight = '';
      t.style.overflow = '';
      t.style.margin = '';
      t.style.padding = '';
      t.style.border = '';
      t.style.opacity = '';
      t.style.visibility = '';
      t.style.pointerEvents = '';

      if (hide && settings.hideMode === 'remove') {
        t.style.height = '0px';
        t.style.minHeight = '0px';
        t.style.maxHeight = '0px';
        t.style.overflow = 'hidden';
        t.style.margin = '0px';
        t.style.padding = '0px';
        t.style.border = 'none';
        t.style.opacity = '0';
        t.style.visibility = 'hidden';
        t.style.pointerEvents = 'none';
      } else if (hide && settings.hideMode === 'dim') {
        t.style.opacity = String(settings.dimOpacity);
      }
    }
  }

  function createMatchDots(ruleHits) {
    if (!ruleHits || ruleHits.length === 0) return null;
    const wrap = document.createElement('span');
    wrap.style.cssText = 'display:inline-flex;align-items:center;gap:4px;padding:1px 6px;border-radius:999px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);';
    wrap.title = ruleHits.map(h => `${h.label}: ${h.all.join(', ')}`).join(' • ');
    for (const h of ruleHits) {
      const d = document.createElement('span');
      d.style.cssText = `width:7px;height:7px;border-radius:50%;background:${h.color};box-shadow:0 0 5px ${h.color};display:inline-block;`;
      wrap.appendChild(d);
    }
    return wrap;
  }

  function buildPostBar(post, evalRes, viewMode, settings) {
    const isMinimal = viewMode === 'minimal';
    const isCompact = viewMode === 'compact';
    const compactControls = isMinimal || isCompact;

    const bar = document.createElement('div');
    bar.className = 'rr4r-bar';
    bar.dataset.rr4rFor = post.id;
    bar.style.cssText = isMinimal
      ? 'display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:2px 6px;margin:2px 0;background:rgba(20,20,25,0.88);border:1px solid #2e2e38;border-radius:5px;font-family:system-ui,-apple-system,sans-serif;font-size:10px;color:#d4d4d8;'
      : 'display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:4px 8px;margin:3px 0 4px 0;background:rgba(20,20,25,0.94);border:1px solid #2e2e38;border-radius:6px;font-family:system-ui,-apple-system,sans-serif;font-size:11px;color:#d4d4d8;';

    const stageObj = evalRes.effectiveStatus ? STAGE_MAP[evalRes.effectiveStatus] : null;
    if (stageObj && evalRes.effectiveStatus !== 'hidden') bar.style.borderLeft = `3px solid ${stageObj.color}`;
    else if (evalRes.ruleHits.length > 0 && !evalRes.isFiltered) bar.style.borderLeft = `3px solid ${evalRes.ruleHits[0].color}`;
    else if (evalRes.isFiltered) bar.style.borderLeft = '3px solid #b91c1c';

    const btnCss = isMinimal
      ? 'background:#202026;color:#d4d4d8;border:1px solid #3f3f46;border-radius:4px;padding:1px 5px;cursor:pointer;font-size:10px;'
      : 'background:#202026;color:#d4d4d8;border:1px solid #3f3f46;border-radius:4px;padding:1px 6px;cursor:pointer;font-size:11px;';

    const stop = (e) => { e.preventDefault(); e.stopPropagation(); };

    const vBtn = document.createElement('button');
    vBtn.type = 'button';
    vBtn.style.cssText = `${btnCss}color:#9ca3af;`;
    vBtn.textContent = isMinimal ? '▸' : '▾';
    vBtn.title = 'Toggle Minimal / Full (M)';
    vBtn.addEventListener('click', (e) => {
      stop(e);
      cardViewOverrides.set(post.id, isMinimal ? 'full' : 'minimal');
      runAll();
    });
    bar.appendChild(vBtn);

    const isStarred = evalRes.effectiveStatus === 'shortlist';
    const starBtn = document.createElement('button');
    starBtn.type = 'button';
    starBtn.style.cssText = isStarred ? `${btnCss}background:rgba(201,162,39,0.2);border-color:#8a7019;color:#c9a227;font-weight:600;` : btnCss;
    starBtn.textContent = compactControls ? (isStarred ? '★' : '☆') : (isStarred ? '★ Shortlisted' : '☆ Shortlist');
    starBtn.addEventListener('click', (e) => {
      stop(e);
      const next = isStarred ? null : 'shortlist';
      Store.setAuthor(post.author, { status: next, age: evalRes.parsed.age, posterCat: evalRes.parsed.posterCat, lastSeen: new Date().toISOString().slice(0, 10) });
      Store.setPost(post.id, { status: next, author: post.author, title: post.title, url: post.url, sub: post.sub, flair: post.flair, body: evalRes.bodyText });
      runAll();
    });

    const stageSel = document.createElement('select');
    stageSel.style.cssText = stageObj
      ? `background:${stageObj.bg};color:${stageObj.color};border:1px solid ${stageObj.border};border-radius:4px;padding:1px 4px;font-size:10px;cursor:pointer;font-weight:600;`
      : 'background:#202026;color:#a1a1aa;border:1px solid #3f3f46;border-radius:4px;padding:1px 4px;font-size:10px;cursor:pointer;';
    const noneOpt = document.createElement('option');
    noneOpt.value = '';
    noneOpt.textContent = compactControls ? 'Stage…' : 'Stage: None';
    stageSel.appendChild(noneOpt);
    for (const st of PIPELINE_STAGES) {
      const o = document.createElement('option');
      o.value = st.id;
      o.textContent = st.short;
      o.style.background = '#18181b';
      o.style.color = st.color;
      if (evalRes.effectiveStatus === st.id) o.selected = true;
      stageSel.appendChild(o);
    }
    stageSel.addEventListener('click', stop);
    stageSel.addEventListener('change', (e) => {
      stop(e);
      const val = e.target.value || null;
      Store.setAuthor(post.author, { status: val, age: evalRes.parsed.age, posterCat: evalRes.parsed.posterCat, lastSeen: new Date().toISOString().slice(0, 10) });
      Store.setPost(post.id, { status: val, author: post.author, title: post.title, url: post.url, sub: post.sub, flair: post.flair, body: evalRes.bodyText });
      runAll();
    });

    const isPassedAuthor = evalRes.authorRec?.status === 'hidden';
    const passBtn = document.createElement('button');
    passBtn.type = 'button';
    passBtn.style.cssText = isPassedAuthor ? `${btnCss}background:rgba(185,28,28,0.2);border-color:#7f1d1d;color:#fca5a5;` : btnCss;
    passBtn.textContent = compactControls ? '✕' : (isPassedAuthor ? `↺ Unpass u/${post.author}` : `✕ Pass u/${post.author}`);
    passBtn.title = `Pass author u/${post.author} across all posts (X)`;
    passBtn.addEventListener('click', (e) => {
      stop(e);
      const next = isPassedAuthor ? null : 'hidden';
      Store.setAuthor(post.author, { status: next });
      Store.setPost(post.id, { status: next, author: post.author, sub: post.sub });
      runAll();
    });

    const hasNote = Boolean(evalRes.authorRec?.note);
    const noteBtn = document.createElement('button');
    noteBtn.type = 'button';
    noteBtn.style.cssText = hasNote ? `${btnCss}background:rgba(201,162,39,0.16);border-color:#8a7019;color:#fde68a;` : btnCss;
    noteBtn.textContent = compactControls ? '✎' : (hasNote ? '✎ Note ✓' : '✎ Note');
    noteBtn.title = hasNote ? evalRes.authorRec.note : 'Add private note (N)';
    noteBtn.addEventListener('click', (e) => {
      stop(e);
      const next = window.prompt(`Private note for u/${post.author}:`, evalRes.authorRec?.note || '');
      if (next !== null) {
        Store.setAuthor(post.author, { note: next.trim(), lastSeen: new Date().toISOString().slice(0, 10) });
        Store.setPost(post.id, { author: post.author, title: post.title, url: post.url, sub: post.sub, flair: post.flair, body: evalRes.bodyText });
        runAll();
      }
    });

    if (isMinimal) bar.append(starBtn, passBtn, noteBtn);
    else bar.append(starBtn, stageSel, passBtn, noteBtn);

    if (isPostDetailPage() && !isMinimal) {
      const tplSel = document.createElement('select');
      tplSel.style.cssText = 'background:#202026;color:#d4d4d8;border:1px solid #3f3f46;border-radius:4px;padding:1px 5px;font-size:10px;cursor:pointer;max-width:140px;';
      const dOpt = document.createElement('option');
      dOpt.value = '';
      dOpt.textContent = 'Copy Template ▾';
      tplSel.appendChild(dOpt);
      for (const tpl of settings.messageTemplates) {
        const o = document.createElement('option');
        o.value = tpl.id;
        o.textContent = tpl.title;
        tplSel.appendChild(o);
      }
      tplSel.addEventListener('click', stop);
      tplSel.addEventListener('change', (e) => {
        stop(e);
        const tpl = settings.messageTemplates.find(t => t.id === e.target.value);
        tplSel.value = '';
        if (!tpl) return;
        const overlapBits = [
          ...evalRes.ruleHits.map(r => r.keyword),
          ...evalRes.lifestyleHits.map(l => l.label)
        ].slice(0, 4);
        const rendered = tpl.body
          .replace(/\{username\}/g, post.author || 'there')
          .replace(/\{overlap\}/g, overlapBits.length ? overlapBits.join(', ') : 'a few shared details');
        if (navigator.clipboard) {
          navigator.clipboard.writeText(rendered).then(() => CardNavigator.showToast(`✓ Copied "${tpl.title}" for u/${post.author}`));
        }
      });
      bar.appendChild(tplSel);
    }

    const dots = createMatchDots(evalRes.ruleHits);
    if (dots) bar.appendChild(dots);

    if (viewMode === 'full') {
      const addPill = (text, css) => {
        const s = document.createElement('span');
        s.style.cssText = `font-size:10px;padding:1px 6px;border-radius:4px;${css}`;
        s.textContent = text;
        bar.appendChild(s);
      };

      if (evalRes.parsed.pairing) addPill(evalRes.parsed.pairing.toUpperCase(), 'background:#24242b;color:#d4d4d8;border:1px solid #3f3f46;font-weight:600;');
      if (evalRes.parsed.age) addPill(`${evalRes.parsed.age}y`, 'background:#24242b;color:#a1a1aa;border:1px solid #3f3f46;');
      if (post.nsfw) addPill('NSFW', 'background:rgba(185,28,28,0.14);color:#fca5a5;border:1px solid #7f1d1d;');
      if (evalRes.postRec?.body) addPill('Cached ✓', 'background:#1e1e24;color:#9ca3af;border:1px solid #333;');

      for (const hit of evalRes.ruleHits) {
        addPill(`${hit.label}: ${hit.keyword}`, `background:${hexToRgba(hit.color, 0.16)};color:${hit.color};border:1px solid ${hexToRgba(hit.color, 0.6)};font-weight:500;`);
      }
      for (const ls of evalRes.lifestyleHits.slice(0, 3)) {
        addPill(ls.label, 'background:rgba(167,139,250,0.14);color:#c4b5fd;border:1px solid #7c3aed;font-weight:500;');
      }
      for (const r of evalRes.reasons) {
        addPill(r, 'background:rgba(185,28,28,0.18);color:#fca5a5;border:1px solid #7f1d1d;');
      }
      if (hasNote && settings.showNotesInline) {
        const noteBox = document.createElement('div');
        noteBox.style.cssText = 'width:100%;flex:0 0 100%;margin-top:2px;padding:3px 7px;background:#131317;border-left:2px solid #c9a227;color:#fde68a;font-size:11px;white-space:pre-wrap;border-radius:3px;';
        noteBox.textContent = evalRes.authorRec.note;
        bar.appendChild(noteBox);
      }
    }

    return bar;
  }

  // =========================================================================
  // 5. COMMENT CREEPER FILTER (ON POST DETAIL PAGES)
  // =========================================================================
  const LOW_EFFORT_RE = /^(?:hey+|hi+|hello|dm\s*me|hmu|interested|check\s*dm|sent\s*(?:a\s*)?(?:dm|pm|chat)|cute|hot|sexy|wow|damn)[\s.!?❤️🔥😈]*$/i;

  function enhanceComments(settings) {
    if (!settings.filterComments || !isPostDetailPage()) return;
    const nodes = isOldReddit
      ? document.querySelectorAll('.commentarea .thing.comment')
      : document.querySelectorAll('shreddit-comment');

    for (const el of nodes) {
      if (el.dataset.rr4rCommentDone === '1') continue;
      el.dataset.rr4rCommentDone = '1';

      const author = isOldReddit ? (el.getAttribute('data-author') || '') : (el.getAttribute('author') || '');
      const textEl = isOldReddit ? el.querySelector('.usertext-body .md') : el.querySelector('[slot="comment"]');
      const txt = textEl ? textEl.textContent.replace(/\s+/g, ' ').trim() : '';

      const aRec = Store.getAuthor(author);
      let flag = null;
      if (aRec?.status === 'hidden') flag = 'Passed Author';
      else if (txt && LOW_EFFORT_RE.test(txt)) flag = 'Low-Effort';
      else if (txt && matchKeywords(txt, settings.creeperKeywords).length > 0) flag = 'Creeper Keyword';

      if (flag) {
        el.style.opacity = '0.22';
        el.style.filter = 'grayscale(0.8)';
        el.title = `R4R Comment Filter: ${flag}`;
      }
    }
  }

  // =========================================================================
  // 6. BATCH TAB OPENER & KEYBOARD NAVIGATOR (WITH TOAST)
  // =========================================================================
  const BatchOpener = {
    timer: null,
    remaining: [],

    getCandidates() {
      const cards = Array.from(document.getElementsByClassName('rr4r-card-tracked'));
      const seen = new Set();
      const out = [];
      for (const el of cards) {
        if (!el.isConnected || el.dataset.rr4rFiltered === '1') continue;
        const pid = el.dataset.rr4rId;
        const url = el.dataset.rr4rUrl;
        if (!pid || !url || seen.has(pid)) continue;
        const rec = Store.getPost(pid);
        if (rec && rec.body) continue;
        seen.add(pid);
        out.push({ id: pid, author: el.dataset.rr4rAuthor || pid, url });
      }
      return out;
    },

    isRunning() { return this.timer !== null || this.remaining.length > 0; },

    cancel() {
      if (this.timer) { clearTimeout(this.timer); this.timer = null; }
      this.remaining = [];
      Hud.syncQuick();
    },

    start(maxBatch = 5, intervalMs = 2500) {
      if (this.isRunning()) {
        this.cancel();
        CardNavigator.showToast('Batch tab opener cancelled');
        return;
      }
      const list = this.getCandidates().slice(0, maxBatch);
      if (list.length === 0) {
        CardNavigator.showToast('No visible uncached posts to open');
        return;
      }
      this.remaining = list;
      const next = () => {
        if (this.remaining.length === 0) {
          this.timer = null;
          Hud.syncQuick();
          CardNavigator.showToast('✓ Finished opening batch tabs');
          return;
        }
        const item = this.remaining.shift();
        openInBackgroundTab(item.url);
        Hud.syncQuick();
        CardNavigator.showToast(`Opened u/${item.author} (${this.remaining.length} left)…`);
        if (this.remaining.length > 0) this.timer = setTimeout(next, intervalMs);
        else { this.timer = null; Hud.syncQuick(); }
      };
      next();
    }
  };

  const CardNavigator = {
    activeIndex: -1,
    toastEl: null,
    toastTimer: null,

    getVisibleCards() {
      return Array.from(document.getElementsByClassName('rr4r-card-tracked'))
        .filter(el => el.isConnected && el.dataset.rr4rFiltered !== '1');
    },

    clearFocus() {
      for (const el of Array.from(document.getElementsByClassName('rr4r-kbd-focus'))) {
        el.classList.remove('rr4r-kbd-focus');
        el.style.outline = '';
      }
    },

    focus(idx) {
      const cards = this.getVisibleCards();
      if (cards.length === 0) { this.showToast('No visible posts'); return null; }
      const clamped = ((idx % cards.length) + cards.length) % cards.length;
      this.activeIndex = clamped;
      this.clearFocus();
      const target = cards[clamped];
      target.classList.add('rr4r-kbd-focus');
      target.style.outline = '2px solid #c9a227';
      target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      this.showToast(`Post ${clamped + 1}/${cards.length}: u/${target.dataset.rr4rAuthor} • [S] Shortlist [X] Pass [N] Note [O] Open [M] View`);
      return target;
    },

    step(delta) {
      const cards = this.getVisibleCards();
      if (cards.length === 0) return;
      if (this.activeIndex < 0 || this.activeIndex >= cards.length) this.focus(delta > 0 ? 0 : cards.length - 1);
      else this.focus(this.activeIndex + delta);
    },

    act(action) {
      const cards = this.getVisibleCards();
      if (cards.length === 0) return;
      const card = cards[this.activeIndex] || this.focus(0);
      if (!card) return;
      const pid = card.dataset.rr4rId;
      const author = card.dataset.rr4rAuthor;
      const url = card.dataset.rr4rUrl;

      if (action === 'openTab') {
        openInBackgroundTab(url);
        this.showToast(`Opened u/${author} in background tab`);
      } else if (action === 'toggleMinimal') {
        const cur = cardViewOverrides.get(pid) || Store.getSettings().cardViewMode;
        cardViewOverrides.set(pid, cur === 'minimal' ? 'full' : 'minimal');
        runAll();
        this.focus(this.activeIndex);
      } else if (action === 'shortlist') {
        const cur = Store.getAuthor(author);
        const next = cur?.status === 'shortlist' ? null : 'shortlist';
        Store.setAuthor(author, { status: next });
        Store.setPost(pid, { status: next, author, title: card.dataset.rr4rTitle, url, sub: card.dataset.rr4rSub });
        runAll();
        this.focus(this.activeIndex);
        this.showToast(next ? `★ Shortlisted u/${author}` : `Cleared stage on u/${author}`);
      } else if (action === 'pass') {
        Store.setAuthor(author, { status: 'hidden' });
        Store.setPost(pid, { status: 'hidden', author, sub: card.dataset.rr4rSub });
        runAll();
        const rem = this.getVisibleCards();
        if (rem.length > 0) this.focus(Math.min(this.activeIndex, rem.length - 1));
        this.showToast(`✕ Passed u/${author}`);
      } else if (action === 'note') {
        const cur = Store.getAuthor(author);
        const next = window.prompt(`Private note for u/${author}:`, cur?.note || '');
        if (next !== null) {
          Store.setAuthor(author, { note: next.trim() });
          runAll();
          this.focus(this.activeIndex);
          this.showToast(`✎ Saved note for u/${author}`);
        }
      }
    },

    showToast(msg) {
      if (!this.toastEl) {
        this.toastEl = document.createElement('div');
        this.toastEl.id = 'rr4r-toast';
        this.toastEl.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:2147483647;background:rgba(20,20,25,0.95);color:#f4f4f5;border:1px solid #3f3f48;border-radius:999px;padding:5px 14px;font-size:11px;font-family:system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,0.65);pointer-events:none;transition:opacity 0.2s;';
        document.documentElement.appendChild(this.toastEl);
      }
      this.toastEl.textContent = msg;
      this.toastEl.style.opacity = '1';
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => { if (this.toastEl) this.toastEl.style.opacity = '0'; }, 2600);
    }
  };

  // =========================================================================
  // 7. FULL-SCREEN LOCAL CRM MODAL (ALT+C)
  // =========================================================================
  function downloadText(filename, content, mime = 'application/json') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function isEditableEl(el) {
    if (!el || el.nodeType !== 1) return false;
    const t = el.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || el.isContentEditable) return true;
    const r = el.getAttribute?.('role');
    return r === 'textbox' || r === 'searchbox';
  }

  function isEditableEvent(e) {
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
    for (const n of path) if (isEditableEl(n)) return true;
    return isEditableEl(document.activeElement);
  }

  function shieldShadow(shadowRoot, onEsc = null) {
    for (const evt of ['keydown', 'keypress', 'keyup']) {
      shadowRoot.addEventListener(evt, (e) => {
        if (evt === 'keydown' && e.key === 'Escape' && onEsc) { e.stopPropagation(); onEsc(); return; }
        if (isEditableEvent(e)) e.stopPropagation();
      }, false);
    }
  }

  const CrmModal = {
    host: null,
    shadow: null,
    isOpen: false,
    filterStatus: 'all',
    searchQuery: '',
    followUpOnly: false,
    lastEntries: [],

    buildEntries() {
      const authors = Store.getAuthors();
      const posts = Store.getPosts();
      const byAuthor = new Map();

      for (const [key, a] of Object.entries(authors)) {
        byAuthor.set(key, { key, username: a.username || key, author: a, posts: [] });
      }
      for (const [pid, p] of Object.entries(posts)) {
        const key = (p.author || pid).toLowerCase();
        if (!byAuthor.has(key)) {
          byAuthor.set(key, { key, username: p.author || pid, author: { username: p.author || pid, status: p.status || null, note: '' }, posts: [] });
        }
        byAuthor.get(key).posts.push(Object.assign({ id: pid }, p));
      }

      const entries = [];
      for (const item of byAuthor.values()) {
        item.posts.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        const latest = item.posts[0] || {};
        const status = item.author.status || latest.status || null;
        const days = daysSinceIsoDate(item.author.lastContacted);
        const followUpDue = Boolean((status === 'messaged' || status === 'talking') && typeof days === 'number' && days >= 5);
        entries.push({
          key: item.key,
          username: item.username,
          status,
          note: item.author.note || '',
          age: item.author.age || null,
          posterCat: item.author.posterCat || null,
          lastSeen: item.author.lastSeen || null,
          lastContacted: item.author.lastContacted || null,
          daysSinceContact: days,
          followUpDue,
          posts: item.posts,
          latestTitle: latest.title || '',
          latestUrl: latest.url || `https://www.reddit.com/user/${item.username}`,
          latestSub: latest.sub || '',
          latestBody: latest.body || '',
          updatedAt: latest.updatedAt || 0
        });
      }
      return entries;
    },

    open() {
      if (this.isOpen) return;
      this.isOpen = true;
      this.render();
    },

    close() {
      this.isOpen = false;
      if (this.host) { this.host.remove(); this.host = null; this.shadow = null; }
      runAll();
    },

    render() {
      this.host = document.createElement('div');
      this.host.id = 'rr4r-crm-host';
      this.host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;';
      this.shadow = this.host.attachShadow({ mode: 'open' });
      shieldShadow(this.shadow, () => this.close());

      this.shadow.innerHTML = `
        <style>
          :host { all: initial; font-family: system-ui,-apple-system,sans-serif; font-size: 13px; color: #e4e4e7; }
          * { box-sizing: border-box; }
          .backdrop { position: fixed; inset: 0; background: rgba(6,6,9,0.82); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; padding: 16px; }
          .modal { background: #141418; border: 1px solid #303038; border-radius: 12px; width: min(1020px, 96vw); height: min(86vh, 880px); display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.9); }
          .header { padding: 12px 16px; background: #1a1a20; border-bottom: 1px solid #2b2b33; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
          .controls { padding: 10px 16px; background: #17171c; border-bottom: 1px solid #282830; display: flex; flex-direction: column; gap: 8px; }
          .row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
          input, textarea { background: #202026; color: #f4f4f5; border: 1px solid #3a3a44; border-radius: 6px; padding: 5px 8px; font-size: 12px; font-family: inherit; }
          button { background: #222228; color: #d4d4d8; border: 1px solid #3a3a44; border-radius: 6px; padding: 4px 9px; cursor: pointer; font-size: 12px; }
          button:hover { background: #2e2e36; color: #fff; }
          button.on { background: rgba(201,162,39,0.18); border-color: #8a7019; color: #c9a227; font-weight: 600; }
          .list { flex: 1; overflow-y: auto; padding: 12px 16px; display: flex; flex-direction: column; gap: 10px; }
          .card { background: #1a1a20; border: 1px solid #2d2d36; border-radius: 8px; padding: 11px 13px; display: flex; flex-direction: column; gap: 7px; }
          a { color: #e4e4e7; font-weight: 700; text-decoration: none; }
          a:hover { text-decoration: underline; }
          .pill { font-size: 11px; padding: 1px 6px; border-radius: 4px; background: #24242b; color: #a1a1aa; border: 1px solid #363640; }
          .body-box { background: #131317; border: 1px solid #272730; border-radius: 6px; padding: 7px 9px; font-size: 12px; color: #d4d4d8; max-height: 150px; overflow-y: auto; white-space: pre-wrap; }
        </style>
        <div class="backdrop" id="bg">
          <div class="modal">
            <div class="header">
              <div class="row">
                <strong style="font-size:15px;">Reddit R4R Local CRM</strong>
                <span id="crm-sum" style="color:#a1a1aa;font-size:12px;"></span>
              </div>
              <div class="row">
                <button type="button" id="crm-md">Download .md</button>
                <button type="button" id="crm-json">Download .json</button>
                <button type="button" id="crm-close">✕ Close (Esc)</button>
              </div>
            </div>
            <div class="controls">
              <div class="row">
                <input type="text" id="crm-q" placeholder="Search handle, title, subreddit, notes, or cached post body..." style="flex:1;min-width:220px;">
                <button type="button" id="crm-fu">⏰ Follow-Up Due</button>
              </div>
              <div class="row" id="crm-tabs"></div>
            </div>
            <div class="list" id="crm-list"></div>
          </div>
        </div>
      `;

      const $ = (id) => this.shadow.getElementById(id);
      $('bg').addEventListener('click', (e) => { if (e.target === $('bg')) this.close(); });
      $('crm-close').addEventListener('click', () => this.close());
      $('crm-q').value = this.searchQuery;
      $('crm-q').addEventListener('input', (e) => { this.searchQuery = e.target.value; this.refresh(); });
      $('crm-fu').addEventListener('click', () => {
        this.followUpOnly = !this.followUpOnly;
        $('crm-fu').classList.toggle('on', this.followUpOnly);
        this.refresh();
      });
      $('crm-json').addEventListener('click', () => {
        downloadText(`Reddit-R4R-CRM-${new Date().toISOString().slice(0, 10)}.json`, Store.exportAll());
      });
      $('crm-md').addEventListener('click', () => {
        const lines = [`# Reddit R4R CRM Dossier (${new Date().toISOString().slice(0, 10)})\n`];
        for (const e of this.lastEntries) {
          const st = e.status && STAGE_MAP[e.status] ? STAGE_MAP[e.status].label : 'Unstaged';
          lines.push(`## [u/${e.username}](${e.latestUrl}) — ${st}`);
          if (e.latestTitle) lines.push(`* **Post:** ${e.latestTitle} (r/${e.latestSub})`);
          if (e.lastContacted) lines.push(`* **Last Contacted:** ${e.lastContacted}`);
          if (e.note) lines.push(`> **Note:** ${e.note}`);
          if (e.latestBody) lines.push(`\n${e.latestBody.slice(0, 600)}${e.latestBody.length > 600 ? '…' : ''}`);
          lines.push('\n---\n');
        }
        downloadText(`Reddit-R4R-Dossier-${new Date().toISOString().slice(0, 10)}.md`, lines.join('\n'), 'text/markdown');
      });

      document.documentElement.appendChild(this.host);
      this.refresh();
      setTimeout(() => $('crm-q').focus(), 20);
    },

    refresh() {
      const $ = (id) => this.shadow.getElementById(id);
      const all = this.buildEntries();

      const tabDefs = [
        { id: 'all', label: `All (${all.length})` },
        { id: 'shortlist', label: `★ Shortlist (${all.filter(e => e.status === 'shortlist').length})` },
        { id: 'messaged', label: `✉ Messaged (${all.filter(e => e.status === 'messaged').length})` },
        { id: 'talking', label: `💬 Talking (${all.filter(e => e.status === 'talking').length})` },
        { id: 'met', label: `☕ Met IRL (${all.filter(e => e.status === 'met').length})` },
        { id: 'noted', label: `✎ Noted (${all.filter(e => e.note.trim()).length})` },
        { id: 'hidden', label: `✕ Passed (${all.filter(e => e.status === 'hidden').length})` }
      ];

      const tabsEl = $('crm-tabs');
      tabsEl.innerHTML = '';
      for (const t of tabDefs) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = this.filterStatus === t.id ? 'on' : '';
        b.textContent = t.label;
        b.addEventListener('click', () => { this.filterStatus = t.id; this.refresh(); });
        tabsEl.appendChild(b);
      }

      const q = this.searchQuery.trim().toLowerCase();
      const filtered = all.filter(e => {
        if (this.filterStatus === 'noted' && !e.note.trim()) return false;
        else if (this.filterStatus !== 'all' && this.filterStatus !== 'noted' && e.status !== this.filterStatus) return false;
        if (this.followUpOnly && !e.followUpDue) return false;
        if (q) {
          const hay = `${e.username} ${e.latestTitle} ${e.latestSub} ${e.note} ${e.latestBody}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      filtered.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      this.lastEntries = filtered;
      $('crm-sum').textContent = `Showing ${filtered.length} of ${all.length}`;

      const list = $('crm-list');
      list.innerHTML = '';
      if (filtered.length === 0) {
        list.innerHTML = '<div style="text-align:center;color:#71717a;padding:40px;">No tracked authors or posts match these filters.</div>';
        return;
      }

      for (const e of filtered) {
        const card = document.createElement('div');
        card.className = 'card';
        const st = e.status ? STAGE_MAP[e.status] : null;
        if (st) card.style.borderLeft = `4px solid ${st.color}`;

        const top = document.createElement('div');
        top.className = 'row';
        top.style.justifyContent = 'space-between';

        const left = document.createElement('div');
        left.className = 'row';
        const a = document.createElement('a');
        a.href = e.latestUrl;
        a.target = '_blank';
        a.textContent = `u/${e.username}`;
        left.appendChild(a);
        if (e.latestSub) { const p = document.createElement('span'); p.className = 'pill'; p.textContent = `r/${e.latestSub}`; left.appendChild(p); }
        if (e.age) { const p = document.createElement('span'); p.className = 'pill'; p.textContent = `${e.age}y`; left.appendChild(p); }
        if (e.lastContacted) {
          const p = document.createElement('span');
          p.className = 'pill';
          p.style.color = e.followUpDue ? '#c9a227' : '#d4d4d8';
          p.textContent = e.followUpDue ? `⏰ Contacted ${e.lastContacted} (${e.daysSinceContact}d)` : `Contacted ${e.lastContacted}`;
          left.appendChild(p);
        }

        const right = document.createElement('div');
        right.className = 'row';
        for (const s of PIPELINE_STAGES) {
          const sb = document.createElement('button');
          sb.type = 'button';
          sb.textContent = s.short;
          if (e.status === s.id) { sb.style.background = s.bg; sb.style.borderColor = s.border; sb.style.color = s.color; sb.style.fontWeight = '600'; }
          sb.addEventListener('click', () => {
            Store.setAuthor(e.username, { status: e.status === s.id ? null : s.id });
            this.refresh();
          });
          right.appendChild(sb);
        }
        const del = document.createElement('button');
        del.type = 'button';
        del.style.color = '#fca5a5';
        del.textContent = 'Delete';
        del.addEventListener('click', () => {
          Store.deleteRecord(e.key, e.posts.map(p => p.id));
          this.refresh();
        });
        right.appendChild(del);

        top.append(left, right);
        card.appendChild(top);

        if (e.latestTitle) {
          const tDiv = document.createElement('div');
          tDiv.style.cssText = 'font-size:12px;color:#d4d4d8;font-weight:500;';
          tDiv.textContent = e.latestTitle;
          card.appendChild(tDiv);
        }

        const noteArea = document.createElement('textarea');
        noteArea.rows = 2;
        noteArea.style.width = '100%';
        noteArea.placeholder = `Private note for u/${e.username}...`;
        noteArea.value = e.note;
        noteArea.addEventListener('blur', () => {
          if (noteArea.value.trim() !== e.note) {
            Store.setAuthor(e.username, { note: noteArea.value.trim() });
            e.note = noteArea.value.trim();
          }
        });
        card.appendChild(noteArea);

        if (e.latestBody) {
          const b = document.createElement('div');
          b.className = 'body-box';
          b.textContent = e.latestBody;
          card.appendChild(b);
        }

        list.appendChild(card);
      }
    }
  };

  // =========================================================================
  // 8. SHADOW DOM FLOATING HUD (MOVABLE — DEFAULT BOTTOM-LEFT TO CLEAR CHAT)
  // =========================================================================
  const Hud = {
    host: null,
    shadow: null,
    expanded: false,

    hide() { if (this.host) this.host.style.display = 'none'; },

    applyPosition(pos) {
      if (!this.host) return;
      this.host.style.top = '';
      this.host.style.bottom = '';
      this.host.style.left = '';
      this.host.style.right = '';
      if (pos === 'top-left') {
        this.host.style.top = '64px';
        this.host.style.left = '16px';
      } else if (pos === 'top-right') {
        this.host.style.top = '64px';
        this.host.style.right = '16px';
      } else if (pos === 'bottom-right') {
        this.host.style.bottom = '16px';
        this.host.style.right = '16px';
      } else {
        // Default: bottom-left (stays clear of Reddit's bottom-right chat window)
        this.host.style.bottom = '16px';
        this.host.style.left = '16px';
      }
    },

    init() {
      if (this.host && this.host.isConnected) {
        this.host.style.display = '';
        this.applyPosition(Store.getSettings().hudPosition);
        return;
      }
      this.host = document.createElement('div');
      this.host.id = 'rr4r-hud-host';
      this.host.style.cssText = 'position:fixed;z-index:2147483646;';
      this.applyPosition(Store.getSettings().hudPosition);
      this.shadow = this.host.attachShadow({ mode: 'open' });
      shieldShadow(this.shadow);

      this.shadow.innerHTML = `
        <style>
          :host { all: initial; font-family: system-ui,-apple-system,sans-serif; font-size: 12px; color: #e4e4e7; }
          * { box-sizing: border-box; }
          .box { background: rgba(20,20,24,0.96); backdrop-filter: blur(10px); border: 1px solid #383842; border-radius: 10px; padding: 8px 10px; box-shadow: 0 8px 28px rgba(0,0,0,0.75); width: min(470px, calc(100vw - 32px)); max-height: 82vh; overflow-y: auto; }
          .box.collapsed { width: auto; }
          .row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
          .sec { background: #17171c; border: 1px solid #2b2b34; border-radius: 7px; padding: 7px 9px; display: flex; flex-direction: column; gap: 6px; }
          button { background: #232329; color: #e4e4e7; border: 1px solid #3f3f48; border-radius: 5px; padding: 4px 8px; cursor: pointer; font-size: 11px; }
          button:hover { background: #303038; }
          button.on { background: rgba(201,162,39,0.2); border-color: #8a7019; color: #c9a227; font-weight: 600; }
          button.sky { background: rgba(163,163,163,0.16); border-color: #737373; color: #e4e4e7; font-weight: 600; }
          button.danger { background: rgba(185,28,28,0.2); border-color: #7f1d1d; color: #fca5a5; }
          .panel { margin-top: 8px; padding-top: 8px; border-top: 1px solid #2c2c34; display: flex; flex-direction: column; gap: 8px; }
          label { display: flex; flex-direction: column; gap: 3px; color: #a1a1aa; font-size: 11px; }
          .inline { flex-direction: row; align-items: center; gap: 6px; color: #d4d4d8; cursor: pointer; }
          .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
          input[type="text"], input[type="number"], select, textarea { background: #1d1d23; color: #f4f4f5; border: 1px solid #3e3e48; border-radius: 5px; padding: 4px 6px; font-size: 11px; width: 100%; font-family: inherit; }
          input[type="color"] { width: 24px; height: 22px; padding: 0; border: 1px solid #52525b; border-radius: 4px; background: transparent; cursor: pointer; }
          .rule-row { display: flex; align-items: center; gap: 4px; margin-top: 4px; }
        </style>
        <div class="box collapsed" id="box">
          <div class="row">
            <button type="button" id="btn-toggle">R4R (<span id="cnt-vis">0</span> / <span id="cnt-hid">0</span>) ▲</button>
            <button type="button" class="on" id="btn-crm">CRM</button>
            <button type="button" id="btn-batch">Open Uncached</button>
            <button type="button" id="btn-mode">Remove</button>
            <button type="button" id="btn-view">View: Full</button>
            <button type="button" id="btn-show">Filtered</button>
            <button type="button" id="btn-pause">Active</button>
          </div>
          <div class="panel" id="panel" style="display:none;">
            <div class="sec">
              <div class="grid2">
                <label>HUD Position
                  <select id="in-pos">
                    <option value="bottom-left">Bottom Left (Clear Chat)</option>
                    <option value="top-left">Top Left</option>
                    <option value="top-right">Top Right</option>
                    <option value="bottom-right">Bottom Right</option>
                  </select>
                </label>
                <label>Preset Packs
                  <div class="row">
                    <select id="in-pack" style="flex:1;"></select>
                    <button type="button" class="sky" id="btn-load-pack">Load</button>
                  </div>
                </label>
              </div>
            </div>

            <div class="sec">
              <strong style="font-size:11px;">Show Poster Types</strong>
              <div class="grid2">
                <label class="inline"><input type="checkbox" id="in-p-f"> ♀ Female (F4*)</label>
                <label class="inline"><input type="checkbox" id="in-p-m"> ♂ Male (M4*)</label>
                <label class="inline"><input type="checkbox" id="in-p-c"> ⚤ Couple (MF4*)</label>
                <label class="inline"><input type="checkbox" id="in-p-o"> ⚧ Trans / NB / Other</label>
                <label class="inline"><input type="checkbox" id="in-p-u"> ❓ No Tag / Unknown</label>
                <label class="inline"><input type="checkbox" id="in-req-tag"> Require X4Y Tag</label>
              </div>
              <label>Seeking Filter (comma-separated, e.g. m, a, r)
                <input type="text" id="in-seeking">
              </label>
            </div>

            <div class="sec">
              <div class="grid2">
                <label class="inline"><input type="checkbox" id="in-age"> Age Window</label>
                <div class="row">
                  <input type="number" id="in-min-age" style="width:65px;" min="18" max="99">
                  <span>–</span>
                  <input type="number" id="in-max-age" style="width:65px;" min="18" max="99">
                </div>
              </div>
              <div class="grid2">
                <label class="inline"><input type="checkbox" id="in-local"> Local Region Filter</label>
                <label class="inline"><input type="checkbox" id="in-unk-loc"> Keep Unknown Loc</label>
              </div>
              <label>Local Regions
                <input type="text" id="in-regions">
              </label>
              <div class="grid2">
                <label class="inline"><input type="checkbox" id="in-nsfw"> Hide NSFW Posts</label>
                <label class="inline"><input type="checkbox" id="in-comments"> Filter Comments</label>
              </div>
              <label class="inline"><input type="checkbox" id="in-dedupe"> Hide Duplicate Crossposts (same author + title)</label>
              <div class="grid2">
                <label>Min Preview Chars (0 = off)
                  <input type="number" id="in-min-chars" min="0" max="1000">
                </label>
                <label>Allowed Subreddits
                  <input type="text" id="in-subs">
                </label>
              </div>
            </div>

            <div class="sec">
              <div class="row" style="justify-content:space-between;">
                <strong style="font-size:11px;">Highlight Categories</strong>
                <button type="button" id="btn-add-rule">+ Category</button>
              </div>
              <div id="rules-list"></div>
              <label style="margin-top:4px;">Excludes (negation-safe: "no findom" won't trigger)
                <textarea id="in-excludes" rows="2"></textarea>
              </label>
            </div>

            <div class="sec">
              <div class="row" style="justify-content:space-between;">
                <strong style="font-size:11px;">Storage &amp; Backups</strong>
                <span id="store-stats" style="font-size:10px;color:#9ca3af;"></span>
              </div>
              <div class="row">
                <button type="button" class="on" id="btn-save" style="flex:1;">Save &amp; Apply</button>
                <button type="button" id="btn-prune">Prune Old</button>
                <button type="button" id="btn-export">Export .json</button>
                <button type="button" id="btn-import">Import .json</button>
              </div>
            </div>
            <div id="hud-msg" style="font-size:11px;color:#4ade80;min-height:14px;"></div>
          </div>
        </div>
      `;

      const $ = (id) => this.shadow.getElementById(id);

      const addRuleRow = (rule = { label: 'Tag', color: '#4ade80', keywords: [] }) => {
        const row = document.createElement('div');
        row.className = 'rule-row';
        row.dataset.ruleId = rule.id || `rule_${Date.now()}`;
        const c = document.createElement('input'); c.type = 'color'; c.value = rule.color || '#4ade80';
        const l = document.createElement('input'); l.type = 'text'; l.value = rule.label || ''; l.style.width = '105px'; l.placeholder = 'Label';
        const k = document.createElement('input'); k.type = 'text'; k.value = (rule.keywords || []).join(', '); k.style.flex = '1'; k.placeholder = 'term1, term2';
        const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.style.color = '#fca5a5';
        x.addEventListener('click', () => row.remove());
        row.append(c, l, k, x);
        $('rules-list').appendChild(row);
      };

      const syncForm = () => {
        const s = Store.getSettings();
        $('in-pos').value = s.hudPosition || 'bottom-left';
        const sel = $('in-pack');
        sel.innerHTML = '';
        for (const p of Object.values(PRESET_PACKS)) {
          const o = document.createElement('option');
          o.value = p.id; o.textContent = p.name; o.title = p.description;
          sel.appendChild(o);
        }
        $('in-p-f').checked = s.allowedPosters.female !== false;
        $('in-p-m').checked = Boolean(s.allowedPosters.male);
        $('in-p-c').checked = Boolean(s.allowedPosters.couple);
        $('in-p-o').checked = Boolean(s.allowedPosters.other);
        $('in-p-u').checked = s.allowedPosters.unknown !== false;
        $('in-req-tag').checked = Boolean(s.requirePairingTag);
        $('in-seeking').value = (s.allowedSeeking || []).join(', ');
        $('in-age').checked = Boolean(s.filterByAge);
        $('in-min-age').value = s.minAge;
        $('in-max-age').value = s.maxAge;
        $('in-local').checked = Boolean(s.localOnly);
        $('in-unk-loc').checked = s.allowUnknownLocation !== false;
        $('in-regions').value = (s.localRegions || []).join(', ');
        $('in-nsfw').checked = Boolean(s.hideNsfw);
        $('in-comments').checked = s.filterComments !== false;
        $('in-dedupe').checked = s.dedupeCrossposts !== false;
        $('in-min-chars').value = s.minPreviewChars || 0;
        $('in-subs').value = (s.allowedSubs || []).join(', ');
        $('in-excludes').value = (s.excludeKeywords || []).join(', ');

        $('rules-list').innerHTML = '';
        for (const r of s.highlightRules) addRuleRow(r);

        const st = Store.getStats();
        $('store-stats').textContent = `${st.kb} KB (${st.authors} authors, ${st.posts} posts)`;
      };

      $('in-pos').addEventListener('change', (e) => {
        Store.saveSettings({ hudPosition: e.target.value });
        this.applyPosition(e.target.value);
      });

      $('btn-toggle').addEventListener('click', () => {
        this.expanded = !this.expanded;
        $('panel').style.display = this.expanded ? 'flex' : 'none';
        $('box').classList.toggle('collapsed', !this.expanded);
        if (this.expanded) syncForm();
      });

      $('btn-crm').addEventListener('click', () => CrmModal.isOpen ? CrmModal.close() : CrmModal.open());
      $('btn-batch').addEventListener('click', () => BatchOpener.start(5, 2500));
      $('btn-mode').addEventListener('click', () => {
        const s = Store.getSettings();
        Store.saveSettings({ hideMode: s.hideMode === 'remove' ? 'dim' : 'remove' });
        this.syncQuick();
        runAll();
      });
      $('btn-view').addEventListener('click', () => {
        const cur = Store.getSettings().cardViewMode || 'full';
        const next = VIEW_MODES[(VIEW_MODES.indexOf(cur) + 1) % VIEW_MODES.length];
        cardViewOverrides.clear();
        Store.saveSettings({ cardViewMode: next });
        this.syncQuick();
        runAll();
      });
      $('btn-show').addEventListener('click', () => {
        Store.saveSettings({ showFiltered: !Store.getSettings().showFiltered });
        this.syncQuick();
        runAll();
      });
      $('btn-pause').addEventListener('click', () => {
        Store.saveSettings({ paused: !Store.getSettings().paused });
        this.syncQuick();
        runAll();
      });
      $('btn-add-rule').addEventListener('click', () => addRuleRow());

      $('btn-load-pack').addEventListener('click', () => {
        const res = Store.applyPresetPack($('in-pack').value);
        syncForm();
        runAll();
        $('hud-msg').textContent = `✓ Loaded +${res.rulesAdded} terms, +${res.excludesAdded} excludes (${res.dupes} dupes skipped)`;
        setTimeout(() => { $('hud-msg').textContent = ''; }, 3000);
      });

      const parseCsv = (v) => v.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);

      $('btn-save').addEventListener('click', () => {
        const seen = new Set();
        const rules = [];
        $('rules-list').querySelectorAll('.rule-row').forEach((row, i) => {
          const inputs = row.querySelectorAll('input');
          const { unique } = deduplicateTerms(inputs[2].value.split(','), seen);
          if (unique.length > 0) {
            rules.push({ id: row.dataset.ruleId || `r_${i}`, color: inputs[0].value, label: inputs[1].value.trim() || `Tag ${i + 1}`, keywords: unique });
          }
        });
        const { unique: cleanEx } = deduplicateTerms($('in-excludes').value.split(','), seen);
        const minA = normalizeValidAge($('in-min-age').value) ?? 18;
        const maxA = normalizeValidAge($('in-max-age').value) ?? 99;

        const next = Store.saveSettings({
          hudPosition: $('in-pos').value,
          allowedPosters: {
            female: $('in-p-f').checked,
            male: $('in-p-m').checked,
            couple: $('in-p-c').checked,
            other: $('in-p-o').checked,
            unknown: $('in-p-u').checked
          },
          requirePairingTag: $('in-req-tag').checked,
          allowedSeeking: parseCsv($('in-seeking').value),
          filterByAge: $('in-age').checked,
          minAge: Math.min(minA, maxA),
          maxAge: Math.max(minA, maxA),
          localOnly: $('in-local').checked,
          allowUnknownLocation: $('in-unk-loc').checked,
          localRegions: parseCsv($('in-regions').value),
          hideNsfw: $('in-nsfw').checked,
          filterComments: $('in-comments').checked,
          dedupeCrossposts: $('in-dedupe').checked,
          minPreviewChars: Math.max(0, parseInt($('in-min-chars').value, 10) || 0),
          allowedSubs: parseCsv($('in-subs').value),
          highlightRules: rules,
          excludeKeywords: cleanEx
        });
        this.applyPosition(next.hudPosition);
        syncForm();
        runAll();
        $('hud-msg').textContent = '✓ Settings saved & applied';
        setTimeout(() => { $('hud-msg').textContent = ''; }, 2500);
      });

      $('btn-prune').addEventListener('click', () => {
        const n = Store.pruneExpired();
        syncForm();
        $('hud-msg').textContent = `✓ Pruned ${n} expired posts`;
        setTimeout(() => { $('hud-msg').textContent = ''; }, 2500);
      });

      $('btn-export').addEventListener('click', () => {
        downloadText(`Reddit-R4R-Backup-${new Date().toISOString().slice(0, 10)}.json`, Store.exportAll());
      });

      $('btn-import').addEventListener('click', () => {
        const inp = document.createElement('input');
        inp.type = 'file'; inp.accept = '.json';
        inp.addEventListener('change', () => {
          const f = inp.files?.[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            try {
              Store.importAll(String(r.result || ''));
              this.applyPosition(Store.getSettings().hudPosition);
              syncForm(); this.syncQuick(); runAll();
              $('hud-msg').textContent = '✓ Backup restored';
            } catch (err) { $('hud-msg').textContent = `✕ ${err.message}`; }
          };
          r.readAsText(f);
        });
        inp.click();
      });

      this.syncQuick();
      document.documentElement.appendChild(this.host);
    },

    syncQuick() {
      if (!this.shadow) return;
      const $ = (id) => this.shadow.getElementById(id);
      const s = Store.getSettings();
      $('btn-mode').textContent = s.hideMode === 'remove' ? 'Removed' : 'Dimmed';
      $('btn-mode').className = s.hideMode === 'remove' ? 'on' : '';
      $('btn-view').textContent = VIEW_MODE_LABELS[s.cardViewMode] || 'View: Full';
      $('btn-show').textContent = s.showFiltered ? 'Showing All' : 'Filtered';
      $('btn-show').className = s.showFiltered ? 'on' : '';
      $('btn-pause').textContent = s.paused ? 'Paused' : 'Active';
      $('btn-pause').className = s.paused ? 'danger' : '';

      const bBtn = $('btn-batch');
      if (BatchOpener.isRunning()) {
        bBtn.className = 'danger';
        bBtn.textContent = `Stop (${BatchOpener.remaining.length})`;
      } else {
        const n = BatchOpener.getCandidates().length;
        bBtn.className = n > 0 ? 'sky' : '';
        bBtn.textContent = `Open (${Math.min(5, n)}/${n})`;
      }
    },

    updateCounts(vis, hid) {
      if (!this.shadow) return;
      const v = this.shadow.getElementById('cnt-vis');
      const h = this.shadow.getElementById('cnt-hid');
      if (v) v.textContent = String(vis);
      if (h) h.textContent = String(hid);
    }
  };

  // =========================================================================
  // 9. MAIN RUN LOOP, SPA NAVIGATION HOOKS & KEYBIND LISTENER
  // =========================================================================
  function runAll() {
    if (!isR4RScope()) {
      Hud.hide();
      return;
    }

    Hud.init();
    const settings = Store.getSettings();
    const posts = extractPostsFromDom();
    const seenAuthorTitles = new Set();
    let vis = 0;
    let hid = 0;

    for (const post of posts) {
      if (isPostDetailPage() && post.body && post.body.length > 20) {
        const prev = Store.getPost(post.id);
        if (!prev || prev.body !== post.body) {
          const parsed = parseR4RMetadata(post.title, post.flair);
          Store.setPost(post.id, { author: post.author, title: post.title, url: post.url, sub: post.sub, flair: post.flair, body: post.body });
          const a = Store.getAuthor(post.author);
          if (a) Store.setAuthor(post.author, { lastSeen: new Date().toISOString().slice(0, 10), age: a.age ?? parsed.age, posterCat: a.posterCat ?? parsed.posterCat });
        }
      }

      let isDupCrosspost = false;
      if (settings.dedupeCrossposts && !isPostDetailPage() && post.author) {
        const fp = `${post.author.toLowerCase()}::${normalizeTermKey(post.title)}`;
        if (seenAuthorTitles.has(fp)) isDupCrosspost = true;
        else seenAuthorTitles.add(fp);
      }

      const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(post.id) : post.id.replace(/"/g, '\\"');
      const existingBars = Array.from(document.querySelectorAll(`.rr4r-bar[data-rr4r-for="${safeId}"]`));

      if (settings.paused) {
        existingBars.forEach(b => b.remove());
        applyLayoutSafeVisibility(post.wrapEl, null, false, null, settings);
        vis++;
        continue;
      }

      const evalRes = evaluatePost(post, settings, isDupCrosspost);
      const effView = settings.cardViewMode === 'off' ? 'off' : (cardViewOverrides.get(post.id) || settings.cardViewMode || 'full');

      const sig = JSON.stringify({
        id: post.id, st: evalRes.effectiveStatus, note: evalRes.authorRec?.note,
        r: evalRes.reasons, h: evalRes.ruleHits.map(x => x.keyword),
        v: effView, m: settings.hideMode, sf: settings.showFiltered, op: settings.dimOpacity,
        hasBody: Boolean(evalRes.postRec?.body), dup: isDupCrosspost
      });

      post.wrapEl.classList.add('rr4r-card-tracked');
      post.wrapEl.dataset.rr4rId = post.id;
      post.wrapEl.dataset.rr4rAuthor = post.author;
      post.wrapEl.dataset.rr4rTitle = post.title;
      post.wrapEl.dataset.rr4rSub = post.sub;
      post.wrapEl.dataset.rr4rUrl = post.url;
      post.wrapEl.dataset.rr4rFiltered = evalRes.isFiltered ? '1' : '0';

      if (post.wrapEl.dataset.rr4rSig === sig && (effView === 'off' || existingBars.length === 1)) {
        if (evalRes.isFiltered) hid++; else vis++;
        continue;
      }

      existingBars.forEach(b => b.remove());
      let bar = null;
      if (effView !== 'off') {
        bar = buildPostBar(post, evalRes, effView, settings);
        if (post.isOld) {
          const entry = post.el.querySelector('.entry') || post.el;
          entry.appendChild(bar);
        } else {
          post.wrapEl.insertAdjacentElement('beforebegin', bar);
        }
      }

      applyLayoutSafeVisibility(post.wrapEl, bar, evalRes.isFiltered, evalRes, settings);
      post.wrapEl.dataset.rr4rSig = sig;
      if (evalRes.isFiltered) hid++; else vis++;
    }

    enhanceComments(settings);
    Hud.updateCounts(vis, hid);
    Hud.syncQuick();
  }

  let timer = null;
  let lastHref = window.location.href;

  function schedule() {
    if (timer) return;
    timer = setTimeout(() => { timer = null; runAll(); }, 220);
  }

  const origPush = history.pushState;
  const origReplace = history.replaceState;
  history.pushState = function (...args) { origPush.apply(this, args); schedule(); };
  history.replaceState = function (...args) { origReplace.apply(this, args); schedule(); };
  window.addEventListener('popstate', schedule);

  const observer = new MutationObserver((mutations) => {
    if (window.location.href !== lastHref) { lastHref = window.location.href; schedule(); return; }
    for (const m of mutations) {
      for (const n of m.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (n.id === 'rr4r-hud-host' || n.id === 'rr4r-crm-host' || n.id === 'rr4r-toast') continue;
        if (typeof n.className === 'string' && n.className.includes('rr4r-')) continue;
        schedule();
        return;
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!isR4RScope()) return;
    const editing = isEditableEvent(e);
    const hasMod = e.altKey || e.ctrlKey || e.metaKey;
    if (editing && !hasMod) return;

    const kb = Store.getSettings().keybinds || DEFAULT_KEYBINDS;
    if (e.altKey && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      CrmModal.isOpen ? CrmModal.close() : CrmModal.open();
      return;
    }
    if (Store.getSettings().paused || CrmModal.isOpen || editing || !kb.navEnabled) return;

    const k = e.key.toLowerCase();
    if (k === kb.nextCard) { e.preventDefault(); CardNavigator.step(1); }
    else if (k === kb.prevCard) { e.preventDefault(); CardNavigator.step(-1); }
    else if (k === kb.shortlist) { e.preventDefault(); CardNavigator.act('shortlist'); }
    else if (k === kb.pass) { e.preventDefault(); CardNavigator.act('pass'); }
    else if (k === kb.note) { e.preventDefault(); CardNavigator.act('note'); }
    else if (k === kb.openTab) { e.preventDefault(); CardNavigator.act('openTab'); }
    else if (k === kb.toggleMinimal) { e.preventDefault(); CardNavigator.act('toggleMinimal'); }
    else if (k === kb.cycleView) {
      e.preventDefault();
      const cur = Store.getSettings().cardViewMode || 'full';
      Store.saveSettings({ cardViewMode: VIEW_MODES[(VIEW_MODES.indexOf(cur) + 1) % VIEW_MODES.length] });
      cardViewOverrides.clear();
      runAll();
    }
  });

  Store.pruneExpired();
  runAll();
  observer.observe(document.body, { childList: true, subtree: true });
})();
