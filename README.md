# Reddit R4R Local Filter & CRM

[![Userscript](https://img.shields.io/badge/userscript-Violentmonkey%20%7C%20Tampermonkey-blue)](https://violentmonkey.github.io/)
[![Version](https://img.shields.io/badge/version-2.1.3-informational)](./Reddit_CRM.js)

Reddit R4R Local Filter & CRM is a browser userscript for filtering Reddit Relationship / Redditor-for-Relationship feeds and keeping a private, local pipeline of posts and authors. It runs directly on Reddit, reads the visible Reddit DOM, and does not use Reddit API requests or a separate backend.

The script adds a compact floating HUD, per-post controls, configurable filters and highlight categories, an author/post CRM, private notes, preset packs, message templates, keyboard navigation, comment filtering, and JSON/Markdown exports.

For detailed procedures and worked examples, see the [User Manual](./docs/USER_MANUAL.md).

## Features

- **DOM-based filtering:** Supports both new Reddit (`shreddit-post`) and old Reddit (`#siteTable > .thing.link`).
- **R4R metadata parsing:** Extracts pairing tags such as `M4F`, `F4A`, or `MF4M`, ages, gender categories, and location hints from titles and flair.
- **Poster and seeking filters:** Choose allowed poster types and seeking codes; optionally require an X4Y pairing tag.
- **Age and location filtering:** Set an age range and local-region terms, with an option to retain unknown locations.
- **Negation-safe excludes:** Avoids matches from lines and phrases such as hard limits or negative statements where practical.
- **Highlight categories:** Assign labels, colors, and keyword lists to visually tag matching posts.
- **Lifestyle signals:** Highlights common signals such as sobriety, neurodivergence, direct communication, relationship structure, family goals, and local area.
- **Five-stage CRM pipeline:** Shortlisted, Messaged, Talking, Met IRL, and Passed.
- **Private notes:** Save per-author notes and optionally show them inline on post cards.
- **Passive post cache:** Stores visible post metadata and bodies without an API client or request loop.
- **Crosspost protection:** Detects duplicate author-and-title pairs and can hide duplicate crossposts.
- **Comment filter:** Fades low-effort comments and comments containing configurable creeper keywords on post-detail pages.
- **Preset packs:** Quickly add bundles for Poly/Sober/Neurodivergent, Sensory, or Anti-Seller/Anti-Hookup themes.
- **Outreach templates:** Copy customized message templates from post-detail pages.
- **Batch tab opener:** Open up to five uncached visible posts in staggered background tabs.
- **Keyboard navigation:** Move between posts and shortlist, pass, note, open, or change the card view.
- **Full-screen CRM modal:** Search, filter, update, and export tracked authors and posts.
- **Backups:** Export/import settings, author records, and post records as JSON.
- **CRM filters and sorting:** Filter CRM entries by poster category, age range, excludes, local status, or follow-up status; sort by recent, matches, pipeline priority, or username.
- **Custom preset packs:** Save the current highlight/exclude configuration as a named pack, export it, or import a JSON pack.
- **Template editor:** Add, edit, remove, and reset outreach templates directly in the HUD.
- **Keybind remapper:** Capture or unbind shortcuts for CRM, view cycling, navigation, shortlist, pass, note, and tab actions.
- **Chat and inbox context strip:** Open an author-aware CRM strip in supported Reddit chat/inbox URLs to update stage, notes, or insert templates.
- **Optional feed preview caching:** Cache visible feed previews while preserving the full-page body-cache behavior.
- **Expanded term matching:** Default excludes now include additional substance, alcohol, D/s, emoji, and casual-funnel terms.

## Compatibility

- **Supported sites:** `https://www.reddit.com/*` and `https://old.reddit.com/*`
- **Primary scope:** Allowed R4R subreddits and multireddit/custom feed paths
- **Userscript managers:** Violentmonkey or another userscript manager that supports `GM_getValue`, `GM_setValue`, and `GM_openInTab`
- **Browser:** A modern Chromium- or Firefox-based browser

The script initializes only in scopes it recognizes:

- Paths matching `/r/<allowed-subreddit>/`
- User or multi paths matching `/u/<name>/m/`

Configure the allowed subreddit names in the HUD.

## Installation

1. Install [Violentmonkey](https://violentmonkey.github.io/) or a compatible userscript manager.
2. Open [`Reddit_CRM.js`](https://raw.githubusercontent.com/ArchKaine/Reddit_CRM/main/Reddit_CRM.js).
3. Approve the prompt to install or add the script to your userscript manager.
4. Open Reddit and navigate to an allowed R4R subreddit or custom feed.
5. The floating **R4R** HUD should appear near the bottom-left by default.

You can also install it manually:

1. Create a new userscript in your userscript manager.
2. Copy the complete contents of `Reddit_CRM.js`.
3. Save and enable the script.
4. Confirm that the `@match` patterns and required `GM_*` grants remain present.

## Quick Start

1. Open the HUD by expanding the **R4R (visible / hidden)** button.
2. Set the allowed subreddits. Reddit names should be entered without `r/`.
3. Configure poster types and the seeking filter.
4. Optionally enable an age window, local-region filter, NSFW filter, or crosspost dedupe.
5. Add highlight categories and exclude terms, then select **Save & Apply**.
6. Use each post card's controls to shortlist, stage, pass, or add a private note.
7. Press <kbd>Alt</kbd>+<kbd>C</kbd> to open the full-screen CRM.

Version 2.1.3 also exposes template editing, keybind remapping, custom preset-pack I/O, feed-preview caching, and a chat/inbox CRM strip.

The script's default configuration includes several R4R subreddits and a preconfigured Portland/PNW local-region list. Review these defaults before use.

## HUD Controls

The floating HUD provides:

| Control | Purpose |
| --- | --- |
| **R4R (visible / hidden)** | Expands or collapses settings |
| **CRM** | Opens the full-screen CRM modal |
| **Open (n)** | Opens up to five uncached visible posts in background tabs |
| **Remove / Dimmed** | Removes hidden posts or dims them |
| **View: Full / Compact / Minimal / Off** | Changes post-bar density |
| **Filtered / Showing All** | Hides or displays posts rejected by filters |
| **Active / Paused** | Applies or temporarily disables filtering |

The HUD can be positioned in the top-left, top-right, bottom-left, or bottom-right. The bottom-left is the default to avoid covering Reddit's bottom-right chat UI.

## Post Card Controls

Each visible post gets an overlay bar with:

- A view-density toggle
- Star / unstar shortlist control
- Pipeline stage selector
- Pass/unpass author control
- Private note prompt
- Outreach template selector on post-detail pages
- Matching highlight dots and filter reasons
- Parsed pairing, age, NSFW, cache, lifestyle, and custom-rule labels

Passing an author applies that status to all of their posts. Passing a post is tracked separately, while the CRM may retain a recent author record and note.

## Filtering

The filter engine evaluates a post only after combining title, flair, and available body text.

The following criteria can reject a post:

- Poster category is disabled
- Pairing tag is missing when required
- Seeking code is not allowed
- Age is outside the configured range
- Local-region terms are absent
- Post is NSFW when the NSFW filter is enabled
- Preview/body length is below the configured minimum
- Excluded keywords match
- Crosspost is detected as a duplicate
- Author or post is explicitly passed

Shortlisted, Messaged, Talking, Met IRL authors and posts with private notes are exempt by default through the `exemptSavedAndNoted` setting.

### Negation-safe exclusions

Excluded keywords are checked against a text version that attempts to remove common negative statements and hard-limit lines. This is a heuristic, not a natural-language guarantee. Exact exclusion wording, abbreviations, and Reddit formatting can still affect results.

## Highlight Rules and Preset Packs

Each highlight category contains:

- A display label
- A color
- A comma-separated keyword list

Preset packs merge new terms and excludes into the current settings while skipping duplicate normalized terms.

The built-in packs are:

- **Poly, Sober & Neurodivergent**
- **Sensory & Sensation**
- **Anti-Seller & Anti-Hookup**

## CRM Modal

Open the CRM with <kbd>Alt</kbd>+<kbd>C</kbd> or the HUD **CRM** button.

The modal combines author and post records and supports:

- Search across username, title, subreddit, note, and cached body
- Pipeline tabs
- **Follow-Up Due** records
- Stage changes
- Private note editing
- Record deletion
- JSON export
- Markdown dossier export
- Poster-category, age-range, exclude, local-only, and follow-up filters
- Sorting by most recent, highlight matches, pipeline priority, or username
- Match and exclude pills on CRM cards

## Chat and Inbox Context

On supported `/message`, `/chat`, or inbox-style pages, the script can place a compact CRM strip for the detected conversation partner.

The strip provides:

- Pipeline stage selection
- Private note editing
- Outreach-template selection
- Template insertion into the visible composer, when a composer is detectable
- Clipboard fallback when no editable composer can be found

Enable or disable this feature with **Show CRM Bar in Chat / Inbox**. It is enabled by default.

## Custom Packs

The HUD can create and reuse custom preset packs:

1. Configure highlight categories and exclude terms.
2. Enter a name in **New pack name**.
3. Select **Save Pack** to add it to the preset selector.
4. Use **Export Pack** or **Import Pack** for pack JSON I/O.

Pack exports contain highlight rules and exclude terms. Imported custom packs are merged into the userscript settings.

## Template and Keybind Editors

The HUD includes a template editor for adding, editing, removing, or resetting message templates. Templates support `{username}` and `{overlap}` placeholders.

The keyboard section lets you enable/disable navigation and capture each supported shortcut:

- Toggle CRM
- Cycle overlay view
- Next/previous post
- Toggle post minimal
- Shortlist focused post
- Pass focused author
- Edit focused author's note
- Open focused post in a new tab

Press <kbd>Esc</kbd> while capturing a key to cancel; press <kbd>Backspace</kbd> or <kbd>Delete</kbd> to unbind.

In the pipeline, the script flags Messaged and Talking records as follow-up due once five or more days have passed since `lastContacted`.

## Keyboard Navigation

The defaults are:

| Key | Action |
| --- | --- |
| <kbd>Alt</kbd>+<kbd>C</kbd> | Open or close CRM |
| <kbd>V</kbd> | Cycle full, compact, minimal, and off card views |
| <kbd>J</kbd> | Next visible post |
| <kbd>K</kbd> | Previous visible post |
| <kbd>M</kbd> | Toggle minimal/full on the active post |
| <kbd>S</kbd> | Shortlist or clear shortlist |
| <kbd>X</kbd> | Pass author |
| <kbd>N</kbd> | Edit private note |
| <kbd>O</kbd> | Open the active post in a background tab |

Keyboard navigation does not run while a text field or editable element has focus. It is disabled while the script is paused.

## Storage and Privacy

The script stores data locally using userscript storage (`GM_getValue` / `GM_setValue`) and falls back to `localStorage` when userscript APIs are unavailable.

It uses keys prefixed with `rr4r2_`:

| Key | Data |
| --- | --- |
| `rr4r2_settings` | Filters, view modes, templates, keybinds, and HUD settings |
| `rr4r2_authors` | Pipeline stage, notes, contact dates, parsed age/category/location |
| `rr4r2_posts` | Cached title, author, subreddit, flair, body preview/full body, status, and timestamps |

The script does not call a backend or Reddit API. Opening links is handled by the browser/userscript manager. CRM and backup files are created locally in your browser.

In version 2.1.3, feed-preview caching is enabled by default. It stores previews only for non-filtered posts with an author and at least 24 characters of preview text. Full post-detail bodies are cached separately. Set **Cache Feed Previews** off in the HUD to disable preview caching.

However, this data can contain personal information, notes, Reddit usernames, and post text. It is stored in browser/userscript storage and is not end-to-end encrypted. Exported JSON and Markdown files should be handled as sensitive.

- Use **Export .json** for a full settings and CRM backup.
- Use **Prune Old** to remove untracked post cache entries older than the configured cache TTL.
- Use the CRM **Delete** action to remove an author's record and associated post IDs.
- Userscript manager profile or browser data backups may include this storage.

## Backup and Restore

From the HUD **Storage & Backups** section:

1. Select **Export .json** to download:
   - Settings
   - Author records
   - Post records
   - Export metadata
2. Select **Import .json** and choose a previously exported file.
3. Imported settings are merged with defaults.

The CRM also exports a human-readable Markdown dossier and an all-data JSON backup.

## Comment Filtering

On Reddit post-detail pages, comments can be marked when they:

- Belong to a passed author
- Match the low-effort comment pattern
- Contain configured creeper keywords

Matching comments are dimmed and grayscale rather than removed. The default match list includes phrases such as `DM me`, `hmu`, `snap`, Telegram, Kik, and OnlyFans funnels.

## Troubleshooting

### The HUD does not appear

- Confirm the userscript is enabled.
- Check that the URL starts with `https://www.reddit.com/` or `https://old.reddit.com/`.
- Confirm the current subreddit is included in **Allowed Subreddits**.
- Reload the page after installing or updating the script.
- In the userscript manager, confirm the script's `@match` and `GM_*` grants were preserved.

### Posts do not seem to filter

- Open the HUD and confirm **Active** is not paused.
- Confirm **Filtered** is selected if you expect rejected cards to be hidden/dimmed.
- Review poster category, seeking codes, age, location, NSFW, preview, and exclude settings.
- Shortlisted, Messaged, Talking, Met IRL, and noted items are exempt when exempt-saved-and-noted behavior is enabled.

### Body text or metadata is missing

- New Reddit and old Reddit expose post text through different DOM elements.
- The script caches the body when the post-detail page exposes enough text.
- A feed preview may only contain a truncated preview until the post is opened.

### Imported settings do not look correct

- Import requires a JSON object previously produced by this script.
- Invalid JSON or fields with unexpected types can fall back to or merge with defaults.
- Export a known-good backup before testing an import.

### The userscript creates duplicate bars

- Refresh once after changing the script or Reddit DOM/CSS.
- Disable conflicting userscripts or extensions that rewrite Reddit's DOM.
- Report the issue with the active Reddit layout (`www` or `old`) and the relevant browser extension configuration.

## Development

This repository currently contains a single plain JavaScript userscript:

```text
Reddit_CRM.js
```

There is no build system or package manifest. To modify the script:

1. Open `Reddit_CRM.js` in a text editor.
2. Copy the changed script into a userscript manager for testing.
3. Reload `reddit.com` and inspect the browser console for errors.
4. Test both new Reddit and old Reddit where the relevant DOM differs.
5. Test feed pages and post-detail pages separately.
6. Verify settings, CRM, import/export, and keyboard behavior after storage changes.

Useful browser console checks include the HUD counts, card counts, and the `rr4r-card-tracked` / `rr4r-bar` elements.

## Contributing

Contributions are welcome. Good pull requests should:

- Be compatible with both Reddit layouts
- Preserve existing userscript-manager storage keys
- Avoid extra network/API requests
- Avoid storing or transmitting personal data to external services
- Add a focused fix or feature rather than unrelated refactoring
- Include setup steps and test scenarios for DOM/layout changes

When reporting a bug, include:

- Script version
- Browser and userscript manager
- Reddit layout (`www` or `old`)
- Affected subreddit or feed
- Steps to reproduce
- Browser console output
- Whether the issue occurs after reloading or SPA navigation

## Safety and Responsible Use

Use the CRM only for publicly visible posts and interactions you are authorized to track. Be thoughtful about privacy, consent, and the sensitive nature of dating and relationship information.

Do not use this script to:

- Automate unsolicited outreach
- Scrape large volumes of Reddit data
- Circumvent Reddit protections or rate limits
- Expose personal information or private notes
- Operate spam or harassment workflows
