# Reddit R4R Local Filter & CRM - User Manual

**Documented script version:** 2.1.3

This manual explains how to install, configure, and operate the Reddit R4R Local Filter & CRM userscript.

## Contents

1. [Installation](#installation)
2. [First-Run Checklist](#first-run-checklist)
3. [Interface Overview](#interface-overview)
4. [Configuring Filters](#configuring-filters)
5. [Worked Configuration Examples](#worked-configuration-examples)
6. [Working a Post](#working-a-post)
7. [CRM Pipeline](#crm-pipeline)
8. [CRM Modal](#crm-modal)
9. [Presets and Templates](#presets-and-templates)
10. [Keyboard Reference](#keyboard-reference)
11. [Storage and Backups](#storage-and-backups)
12. [Privacy and Safety](#privacy-and-safety)
13. [Troubleshooting](#troubleshooting)
14. [Glossary](#glossary)

## Installation

### Install a userscript manager

Install [Violentmonkey](https://violentmonkey.github.io/) or another manager that supports `GM_getValue`, `GM_setValue`, and `GM_openInTab`.

### Install the script

Open the raw [`Reddit_CRM.js`](https://raw.githubusercontent.com/ArchKaine/Reddit_CRM/main/Reddit_CRM.js) file and approve the userscript-manager installation.

For manual installation:

1. Create a new userscript.
2. Replace its contents with `Reddit_CRM.js`.
3. Save and enable it.
4. Confirm the script has the Reddit `@match` entries and `GM_*` grants.

### Verify activation

Open a subreddit in `Allowed Subreddits`, such as:

```text
https://www.reddit.com/r/r4rportland/
https://old.reddit.com/r/pnwr4r/
```

The floating **R4R** HUD should appear.

## First-Run Checklist

1. Expand the HUD.
2. Export a backup before making substantial changes.
3. Enter subreddit names without `r/`.
4. Configure poster types and the seeking filter.
5. Review age, location, NSFW, duplicate, and preview settings.
6. Add highlight categories and exclude terms.
7. Select **Save & Apply**.
8. Use **Showing All** first so rejected reasons remain visible.
9. Open a post-detail page and test a message template.
10. Press <kbd>Alt</kbd>+<kbd>C</kbd> to open the CRM.

## Interface Overview

### Floating HUD

| Button | Purpose |
| --- | --- |
| **R4R (visible / hidden)** | Expand settings and show current post counts |
| **CRM** | Open or close the full-screen CRM |
| **Open (n)** | Open up to five uncached visible posts |
| **Removed / Dimmed** | Collapse or reduce the opacity of rejected posts |
| **View mode** | Cycle Full, Compact, Minimal, or Off |
| **Filtered / Showing All** | Hide/dim rejected posts or leave them visible |
| **Active / Paused** | Apply or suspend filtering |

The HUD can be placed bottom-left, top-left, top-right, or bottom-right. Bottom-left is the default.

### Post card

Each post can show:

- View-density toggle
- Shortlist control
- Pipeline stage selector
- Pass/unpass author control
- Private note control
- Match dots and category pills
- Pairing, age, NSFW, cache, lifestyle, and filter labels
- Message-template selector on post-detail pages

### CRM modal

Press <kbd>Alt</kbd>+<kbd>C</kbd> or select **CRM** in the HUD to open:

- Status tabs
- Free-text search
- Follow-up due filtering
- Per-author stage controls
- Private-note editing
- JSON and Markdown downloads
- Record deletion

### Version 2.1.3 additions

The current release also provides:

- CRM poster, age, exclude, local, and follow-up filters
- CRM sorting by recent activity, highlight matches, pipeline priority, or username
- Custom pack creation and JSON import/export
- Direct template editing in the HUD
- A shortcut recorder and keybind remapping
- Optional feed-preview caching
- An author-aware chat/inbox CRM strip
- Expanded substance, alcohol, D/s, and emoji excludes

## Configuring Filters

Expand the HUD and save all changes from **Save & Apply**.

### Allowed Subreddits

Enter subreddit names without `r/`:

```text
r4rportland, pnwr4r, polyamoryr4r
```

The script normalizes entries to lowercase.

### Poster Types

| Label | Parsed category | Typical tags |
| --- | --- | --- |
| Female | `female` | F, W, Female, Woman |
| Male | `male` | M, Male, Man |
| Couple | `couple` | C, Cpl, Couple, MF, FM |
| Trans/NB/Other | `other` | NB, Enby, MTF, FTM, T |
| Unknown | `unknown` | No recognized tag |

Enable only the categories you want to keep.

### Require X4Y Tag

Enable this to reject posts that do not contain a recognizable pairing tag such as `M4F`, `F4A`, or `MF4M`.

Use it on broad feeds where missing tags make posts hard to classify.

### Seeking Filter

Enter comma-separated seeking tokens:

```text
m, a, r
```

For a specific example, `F4M` can parse as seeking `m`. Adjust the allowed list if a post is unexpectedly hidden.

### Age Window

Example:

```text
Minimum: 30
Maximum: 60
```

This only rejects posts with a readable age outside the range. Unknown ages are not automatically rejected by this rule.

### Local Region Filter

Example:

```text
portland, pdx, oregon, beaverton, hillsboro, vancouver, wa
```

Enable **Keep Unknown Loc** to retain posts with no location match. Disable it to reject unknown locations under this rule.

This is text-based matching, not verified geolocation.

### Hide NSFW and Filter Comments

- **Hide NSFW Posts** rejects posts Reddit marks NSFW.
- **Filter Comments** dimms passed-author, low-effort, and creeper-keyword comments on post-detail pages.

### Dedupe Crossposts

Enable **Hide Duplicate Crossposts** to detect repeated author-and-title pairs on the current feed.

### Feed Preview Caching

Enable **Cache Feed Previews** to store previews for visible feed posts.

The script caches a preview only when:

- The post is not already rejected by the active filters
- The preview is more than 24 characters
- The post has an author

Full post-detail bodies are cached separately when at least 20 characters are available. Disable this option if you prefer to cache only post-detail bodies.

### Chat / Inbox CRM Strip

Enable **Show CRM Bar in Chat / Inbox** to show a compact CRM strip on supported chat, DM, compose, or inbox paths.

The strip detects the conversation partner, then supports stage changes, notes, and template selection. Selecting a template tries to insert it into a visible composer. If no composer is found, the script falls back to the clipboard.

### Minimum Preview Characters

Use `0` to disable this check.

Example:

```text
150
```

The script rejects a visible post only when available text is present and shorter than the configured limit.

### Highlight Categories

Create a row for each category:

```text
Label: Sober / Direct
Color: #4ade80
Keywords: sober, alcohol-free, direct, low-masking
```

Highlight rules add colored dots and pills but do not hide posts by themselves.

### Exclude Terms

Enter comma-separated terms:

```text
onlyfans, seller, tribute, findom, telegram, kik, hookup, fwb
```

Version 2.1.3 also defaults to broader substance, alcohol, D/s, and emoji terms, including `weed`, `marijuana`, `booze`, `beer`, `dom`, `submissive`, `onlyfans`, `🍃`, `🍁`, `🍄`, `🍺`, and `🍷`.

The script removes common negative phrases and hard-limit lines before matching excludes. This is a heuristic, not guaranteed natural-language parsing.

## Worked Configuration Examples

### Example 1: Conservative local feed

**Allowed subreddits**

```text
r4rportland, pnwr4r
```

**Poster types**

```text
Female: enabled
Male: disabled
Couple: disabled
Other: disabled
Unknown: enabled
```

**Seeking**

```text
r, a
```

**Age**

```text
30 - 60
```

**Regions**

```text
portland, pdx, oregon, beaverton, hillsboro, vancouver, wa
```

**Highlights**

```text
Local / Sober: portland, sober, pdx, direct
Relationship: nesting, committed, ltr, family
```

**Excludes**

```text
onlyfans, seller, tribute, telegram, kik, snap, hookup, fwb, ons
```

Enable Hide NSFW and duplicate crosspost protection if they match your browsing needs.

### Example 2: Poly and sober

Load the **Poly, Sober & Neurodivergent** preset, then add:

```text
Sensory: sensory, tactile, sensation, violet wand
Local: portland, pdx, beaverton, hillsboro
```

Review and remove excludes that are too broad for your exact use case.

### Example 3: Strict profile quality

This configuration can hide many valid posts.

```text
Require X4Y Tag: enabled
Female: enabled
Other poster types: disabled
Seeking: m
Age: 30 - 50
Local only: enabled
Unknown locations: disabled
Hide NSFW: enabled
Minimum preview: 200
Hide duplicate crossposts: enabled
```

Start with **Showing All** so you can verify each red rejection reason before switching to remove/dim behavior.

## Working a Post

### Inspect a post

In Full view, inspect:

- Parsed pairing and age
- NSFW status
- Cache status
- Highlight categories
- Lifestyle signals
- Red filter reasons

Red reasons explain rejection. A highlight or lifestyle pill does not reject a post.

### Shortlist

Select **Shortlist** or press <kbd>S</kbd>.

This stores:

- Author stage `shortlist`
- Post stage `shortlist`
- Parsed age and poster category
- Current seen date

Select the star again or press <kbd>S</kbd> while that author is active to clear the status.

### Change the stage

Use the stage selector on a card or the stage buttons in the CRM.

| Stage | Meaning |
| --- | --- |
| Shortlisted | Worth closer review |
| Messaged | Initial message sent |
| Talking | An active conversation exists |
| Met IRL | A meeting has occurred |
| Passed | Author has been passed |

Messaged and Talking can set `lastContacted` to today's date when no contact date exists.

### Add a private note

Select **Note** or press <kbd>N</kbd>, then enter text such as:

```text
Mentioned Portland and direct communication.
Follow up after the class project next week.
Prefers a quiet first meeting.
```

Notes are saved with the author and searched by the CRM.

### Pass a post or author

Select **Pass u/<username>** to mark the author passed across posts.

Select **Unpass u/<username>** to clear that author status.

These are different outcomes:

- **Passed author:** explicit author-wide decision
- **Passed post:** status for a specific post
- **Rejected post:** active filter result
- **Duplicate:** automatic author/title dedupe

### Copy a message template

Open a post-detail page and choose a template.

Available placeholders are:

```text
{username}
{overlap}
```

Example custom template:

```text
Hello u/{username}.

I noticed shared ground around {overlap}. I prefer clear, respectful
communication and would like to hear what you are looking for.
```

The script copies the rendered text to the clipboard. It does not send the message.

## CRM Pipeline

Open the CRM with <kbd>Alt</kbd>+<kbd>C</kbd>.

### Status tabs

- All
- Shortlist
- Messaged
- Talking
- Met IRL
- Noted
- Passed

Each tab includes a live count.

### Follow-Up Due

Messaged or Talking records become due for follow-up five or more days after `lastContacted`.

Example:

```text
Last contact: 2026-12-01
Today:        2026-12-08
Status:       Talking
Result:       Follow-Up Due
```

### Search

CRM search checks username, latest title, subreddit, private note, and cached body. Search is case-insensitive substring matching.

Examples:

```text
portland
quiet meeting
poly
u/example
```

### CRM filters and sorting

The CRM control row adds:

| Control | Effect |
| --- | --- |
| Poster | Filters female, male, couple, other, or unknown poster category |
| Min age / Max age | Filters entries to a readable age range |
| Most Recent | Sorts by latest post/cache update |
| Most Matches | Sorts by the number of highlight-rule matches |
| Pipeline & Notes | Prioritizes pipeline stage and notes, then highlight matches |
| Username | Sorts alphabetically |
| Hide Excludes | Removes entries whose title, flair, body, or note matches configured excludes |
| Local Only | Keeps entries whose text matches configured local regions |
| Follow-Up Due | Keeps only Messaged or Talking entries at least five days overdue |

Filters combine with status tabs and free-text search.

### Edit, delete, and export

- Editing a note and leaving the textarea saves it.
- **Delete** removes the author record and its associated post IDs.
- **Download .md** exports the currently filtered CRM entries.
- **Download .json** exports all settings, authors, and posts.

## Presets and Templates

### Preset packs

Preset packs merge new terms into existing settings and skip duplicate normalized terms.

| Pack | Use |
| --- | --- |
| Poly, Sober & Neurodivergent | Relationship structure, sobriety, direct communication |
| Sensory & Sensation | Sensory/tactile terms and reduced D/s/protocol noise |
| Anti-Seller & Anti-Hookup | Commercial funnels and off-platform redirects |

### Create a custom pack

1. Configure the highlight categories and excludes you want to save.
2. Enter a name under **New pack name**.
3. Select **Save Pack**.

The pack is added to the preset selector for the current userscript settings.

Use **Export Pack** to download the current highlight/exclude configuration as JSON. Use **Import Pack** to load a valid pack JSON file. Imported packs are stored in `settings.customPacks`.

Example pack structure:

```json
{
  "name": "My Local Sober Pack",
  "description": "Local, sober, and low-drama profile terms.",
  "highlightRules": [
    {
      "label": "Local / Sober",
      "color": "#4ade80",
      "keywords": ["portland", "pdx", "sober"]
    }
  ],
  "excludeKeywords": ["onlyfans", "hookup", "telegram"]
}
```

### Edit templates

The HUD template section can add, edit, remove, or reset templates. A template can contain:

```text
{username}
{overlap}
```

The template editor saves changes only after **Save & Apply**. Select **Reset** to restore the built-in 2.1.3 templates.

### Remap keyboard shortcuts

Select a keybind button in the HUD and press the desired key or key combination. Supported modifiers include Ctrl, Alt, Shift, and Meta when applicable.

- <kbd>Esc</kbd> cancels capture
- <kbd>Backspace</kbd> or <kbd>Delete</kbd> unbinds the action
- **Reset Keys** restores the 2.1.3 defaults
- **Enable keyboard post navigation** controls navigation and focused-post actions

The dedicated Toggle CRM binding remains available while the CRM or post navigation is open, subject to editable-field protection.

### Batch tab opener

Selecting **Open**:

1. Finds uncached visible post cards
2. Excludes filtered cards
3. Removes duplicate IDs
4. Opens at most five posts
5. Staggers tab opening

Selecting **Open** while it is running cancels the batch.

Use this feature in moderation and follow Reddit's rules and rate limits.

### Comment filtering

Post-detail comments can be dimmed when they:

- Belong to a passed author
- Match the low-effort comment pattern
- Contain a configured creeper keyword

Default examples include `dm me`, `hmu`, `snap`, `telegram`, `kik`, `onlyfans`, and `tribute`.

Comment filtering is a visual aid; it does not alter Reddit's comment state.

## Keyboard Reference

| Key | Action |
| --- | --- |
| <kbd>Alt</kbd>+<kbd>C</kbd> | Open or close CRM |
| <kbd>V</kbd> | Cycle card view |
| <kbd>J</kbd> | Next visible post |
| <kbd>K</kbd> | Previous visible post |
| <kbd>M</kbd> | Toggle minimal/full |
| <kbd>S</kbd> | Shortlist or clear shortlist |
| <kbd>X</kbd> | Pass author |
| <kbd>N</kbd> | Edit private note |
| <kbd>O</kbd> | Open active post |

Navigation keys are ignored in text fields and editable elements. They are disabled when paused.

All nine shortcuts are remappable in the HUD, including the CRM toggle and navigation controls.

## Chat and Inbox Usage

When **Show CRM Bar in Chat / Inbox** is enabled, the script looks for a username in supported message/chat paths or nearby user links.

The bar can:

- Set or clear the partner's CRM stage
- Add or edit a private note
- Select a template
- Insert the template into a visible text area or contenteditable composer
- Copy the template when no editable composer is found

Template overlap text uses `shared values` on the chat-strip path because no post highlight data is attached to the conversation.

## Storage and Backups

### Local storage keys

| Key | Contents |
| --- | --- |
| `rr4r2_settings` | Filters, views, templates, keybinds, HUD |
| `rr4r2_authors` | Stage, note, contact dates, age/category |
| `rr4r2_posts` | Title, body, URL, subreddit, status, timestamp |

The script uses userscript storage and falls back to `localStorage`.

### Export

Open **Storage & Backups** and select **Export .json**.

Example structure:

```json
{
  "version": "2.1.3",
  "exportedAt": "2026-12-14T00:00:00.000Z",
  "settings": {},
  "authors": {},
  "posts": {}
}
```

### Import

1. Select **Import .json**.
2. Choose a valid JSON export generated by this script.
3. Wait for **Backup restored**.
4. Verify the allowed subreddits and HUD position.

Imported settings are merged with defaults. Author and post collections replace their corresponding local collections.

### Markdown dossier

The CRM Markdown export includes:

- Username and local stage
- Latest title and subreddit
- Last-contacted date
- Private note
- First 600 characters of the latest cached body

## Privacy and Safety

CRM exports can contain Reddit usernames, post text, ages, location hints, and private notes.

- Confirm you have a legitimate need for tracked information
- Export and store files securely
- Do not share exports unnecessarily
- Do not add discriminatory or threatening content
- Do not send automated outreach
- Follow Reddit rules and community guidelines
- Treat text-based location and lifestyle matches as unverified signals

The script does not encrypt browser storage or exported files.

## Troubleshooting

### The HUD does not appear

1. Confirm the userscript is enabled.
2. Confirm the hostname is `www.reddit.com` or `old.reddit.com`.
3. Add the current subreddit to **Allowed Subreddits**.
4. Reload after changing subreddit scope.

### A post is unexpectedly hidden

1. Select **Showing All**.
2. Inspect its red filter reasons.
3. Adjust the specific poster, seeking, age, location, NSFW, preview, duplicate, or exclude rule.
4. Export a backup before major setting changes.

### Cached body text is missing

Open the post-detail page. Feed previews may expose only limited text. The script caches more complete body text when the Reddit DOM provides it.

### Navigation or posts do not update

1. Wait a few seconds for the SPA observer.
2. Reload the page.
3. Check the browser console for script errors.
4. Disable conflicting userscripts or extensions that rewrite Reddit's DOM.

### Import fails

Use an export generated by this script. Confirm the file is valid JSON and contains at least `settings`, `authors`, and `posts`.

Malformed JSON or unexpected top-level types can cause an import error.

### Backup data is missing

Check the browser profile and userscript-manager storage scope. Script storage is not automatically synchronized unless the manager provides synchronization.

## Glossary

| Term | Meaning |
| --- | --- |
| Author | Reddit username attached to a post |
| Card | DOM wrapper containing a post |
| Cache | Locally stored post metadata and body text |
| CRM | Local pipeline and note interface |
| Crosspost | Duplicate author/title pair |
| Exempt | Saved or noted item skipped by normal rejection filters |
| Highlight | Colored label that does not hide a post |
| HUD | Floating settings and action panel |
| Lifestyle signal | Text pattern for a common relationship/lifestyle term |
| Passed | Explicitly hidden author status |
| Pipeline | CRM stages from Shortlisted through Passed |
| Post bar | Script-generated overlay controls |
