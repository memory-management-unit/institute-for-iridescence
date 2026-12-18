---
tags:
  - planning
---

## Basic Info

- **Title**: *axes of interference* — digital gardening web project from *īrιd · εscΣNc3*.
- **Premise**: a *defunct research portal* hosted by the Institute for Iridescence; institutional language, scientific aesthetics, research contaminated by fiction.
- **Format**: static site, HTML/CSS/JS, desktop browsers, p5.js + three.js, hosted on own cloudflare domain, embeddable in host platform.
- **URL 1** : The Institute for Iridescence (Company Site) https://iridescence.institute
- **URL 2** : Institute Research Portal https://portal.iridescence.institute

## Experience Notes
### Institute Site
Open and explorable "commercial/corporate" side of the institute
Starting point for the user on home page

**Features :**
- slogan, mission, history, ethics product overviews, advertisements, contact, etc -> standard "website"
- staged as outdated?? - include "last-updated " notes at bottom of pages?
- access to research portal
- hints that research portal has become defunct?
- commodity counter — market value of solar energy stocks
- speculative patent directory
- simulated bio-hardware prompts
- medical-industrial chart colors — toxic chartreuse, bioluminescent green, cyan, black
- low-power web design → dither to 1-bit/4-bit palettes

### Research Portal

**Navigation Logic:** 
1. Fake login page -> enter any name + pw (not collected)
2. Entanglement agreement -> sign to continue -> researcher flag = active
3. Open Dashboard 
4. If user goes back to main site, researcher flag stays active to bypass portal login back to portal

**Contents:**
- Login page
- Loading/Transition Page
- Entanglement Agreement -> only performative, not actual gate to entry gate 
- Dashboard
- Portal Index -> `/portal/index/` = unstyled raw index ("leaked server database")
- Field Reports
- Greenhouse Live-Cam
- Solar Monitor
- Published Findings
- Product details or monitors (SOLARSKIN™, Gardeners irid_07) -> background testing research / 
- Compost -> discarded drafts, broken code, obsolete theories

**Access Levels:**
- Denied
- Partial - **redaction** — sensor bars or corrupt ascii blocks over official scientific text, requiring hover/drag lens to reveal
- Full

**Defunctory Ideas:**
- Hidden anchors = pages in build, absent from nav; found via links/hover-states, etc/directory - secret/invisible anchors** — "forage" for hidden fictional logs and scientific footnotes
- system disruption alert prompts
- status bar poetics
- idle overgrowth effect
- marginalia & conflicting annotations — handwritten scribble, contradictions, footnotes over clean graphics
- mutating definitions
- competing chronometers — clocks counting human, plant, and algorithmic time (ms capital time, solar azimuth angles, geologic epochs)
- circuit board / power grid schematics
- thermal / infrared imaging
- metadata readouts — computational cost of viewing the page
- exposed scaffolding / exposed CSS/DOM scaffolding — faint wireframe outlines, pixel ruler guides, bounding boxes
- give user clicks a physical consequence that "depletes" or decays the image
- data extraction — give UI mechanics industrial harvesting ie. [read more] → [extract data]
- solar hm — atmospheric drone that changes pitch, freq, or osc relative to cursor
- mechanical click sound on mouse
- web audio api — pure synth waves
- hover states, trailing cursor, iridescent text flicker
- x-ray/magnifying glare hover state — flashlight or microscopic lens
- draggable windows, pop-ups — cascading windows of parallel narratives or divergent fictions
- dynamic marquees & blinking tickers
- thin-film fresnel shaders — webgl
- caustic vector maps
- chromatic aberration filters
- crosshair — mouse tooltip scanning devices
- biotech diagnostic tooltip w/ [+] crosshair — typewriter effect
- intracellular liquid crystal grid that responds to mouse cursor
- micro-slicing / scrubbing — H + V slider bar, scrubbing through layers of infrastructure from macro (systems/diagrams) to micro view (photonic crystal matrix)

# Architecture

## Website Structure

-> [[Wireframe.wire]]

## Vault Structure

``` 
vault/
	_copilot/
	_automation/
		templates/
			new-institute-page.md
			new-portal-page.md
		scripts/
	garden/
		planning/*.md
		seeds/*.md
	pages/
		institute/*.md
		portal/*.md
	site/
		components/
			page/ (<!-- layout template, not a :::component -->)
			component/ (.html evoked by :::component; .css + .js can be used as example styling)
			etc...
		www-institute/
			assets/
			css/{institute,components}.css
			js/{institute,components}.js
			{home,about,research,products,contact}.html
			index.html (full-screen loading page that redirects to pages/home.html)
		www-portal/
			assets/
			css/{portal,components}.css
			js/{portal,components}.js
			{dashboard,directory,field-reports,etc...}.html
			index.html (full-screen loading page that redirects to pages/dashboard.html)
		build.js
		package.json
		package-lock.json		
	.gitignore
	.gitattributes
	README.md
```

### Obsidian Plugins

| Plugin                      | Core/Community | Role                                                                                                                                                   | Keep?                                           |
| --------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| **Bases**                   | Core           | Database views over frontmatter  for planning / tracking                                                                                               | ✅                                               |
| **Advanced Exclude**        | Community      | Exclude folders from explorer/search                                                                                                                   | ✅                                               |
| **Copilot**                 | Community      | Assistant inside Obsidian                                                                                                                              | ✅                                               |
| **Dataview**                | Community      | Query notes with frontmatter (tables/lists) — planning, stage tracking, tag indexes; richer than Bases but slower on big vaults                        | ✅                                               |
| **Git**                     | Community      | Auto-commit / pull / push the vault to GitHub - sync between Mac and Windows                                                                           | ✅ essential                                     |
| **Shell commands**          | Community      | Run terminal commands to preview the build (e.g. `node build.js`, `npx serve www-institute`)                                                           | ✅ — this is how you run the build from Obsidian |
| **Style Settings**          | Community      | Tweaks Obsidian's *own* appearance (not the site's CSS) — theme variables, fonts, colors                                                               | optional                                        |
| **Templater**               | Community      | Fills note templates on creation — pre-fills frontmatter (`page`, `title`, `stage`, `tended`, etc.) for `new-institute-page.md` / `new-portal-page.md` | ✅ essential                                     |
| **Toggle Excluded Folders** | Community      | One-click show/hide of excluded folders — handy when you need to peek at `site/` or `www-*` without changing settings                                  | ✅ nice-to-have                                  |
| **Wireframy**               | Community      | Draw website wireframes inside Obsidian                                                                                                                |                                                 |
| **Linter**                  | Community      | Auto-updates `tended:` on edit, normalizes frontmatter (keeps dates fresh without manual editing)                                                      | ✅                                               |
| **Quick Add**               | Community      | One command to create a new page from a template + add it to the nav list; pairs with Templater                                                        | ✅                                               |
| **Web Clipper**             | Community      | Clips research from the web straight into `garden/seeds/` as Markdown (plant-science / solar reading)                                                  | optional (maybe later)                          |
| **Kanban**                  | Community      | Board view of the editorial pipeline (sprout → seedling → budding → flowered → ripened → decomposed) if you prefer a board to Bases tables             | ✅                                               |
| **Attachment Management**   | Community      | Auto-names pasted images and puts them in a predictable folder — keeps `www-*/assets/` tidy                                                            | ✅                                               |
| **Note Database**           | Community      | Organize image collections for the garden                                                                                                              |                                                 |
### Excluded + `.gitignore` 
- `Advanced Exclude` -> plugin hides things from the Obsidian file explorer / search / graph (does not affect git or deployment)
- **`.gitignore`** -> controls what GitHub / Cloudflare see. 

| Path                                                | Git (`.gitignore`) | Obsidian (Excluded files) | Why                                                                                       |
| --------------------------------------------------- | ------------------ | ------------------------- | ----------------------------------------------------------------------------------------- |
| `site/www-institute/`                               | commit             | exclude                   | hand-edited CSS/JS/assets + `index.html`; generated HTML too — commit all, hide from view |
| `site/www-portal/`                                  | commit             | exclude                   | same                                                                                      |
| `site/components/`                                  | commit             | exclude                   | component HTML templates (edit in VS Code)                                                |
| `site/build.js`                                     | commit             | exclude                   | build script                                                                              |
| `site/package.json`                                 | commit             | exclude                   | npm manifest                                                                              |
| `site/package-lock.json`                            | commit             | exclude                   | lockfile                                                                                  |
| `site/node_modules/`                                | ignore             | exclude                   | npm install output                                                                        |
| `pages/`                                            | commit             | visible                   | your markdown pages — the writing surface                                                 |
| `garden/`                                           | commit             | visible                   | raw research, planning, seeds                                                             |
| `_templates/`                                       | commit             | visible                   | Templater note templates                                                                  |
| `_copilot/`, `.copilot/`, `.opencode/`              | ignore             | (auto-hidden)             | tool/agent state                                                                          |
| `.obsidian/workspace.json`, `workspace-mobile.json` | ignore             | (never indexed)           | per-machine UI state                                                                      |
| `.obsidian/cache`                                   | ignore             | (never indexed)           | Obsidian cache                                                                            |
| `.trash/`                                           | ignore             | (never indexed)           | Obsidian trash                                                                            |
| `.DS_Store`, `Thumbs.db`, `desktop.ini`             | ignore             | exclude                   | OS junk                                                                                   |

**Rules of thumb:**
- Git ignores = things that are regenerated or machine-specific (`node_modules/`, workspace state, tool folders, OS junk).
- Obsidian excludes = things you edit in VS Code, not in Obsidian (`site/` in general) — purely to keep the explorer clean.
- `site/www-*/` is the one to remember: **committed to git, excluded in Obsidian.**

#### Added to `.gitignore`
```.gitignore
# npm
node_modules/

# Obsidian per-machine state
.obsidian/workspace.json
.obsidian/workspace-mobile.json
.obsidian/cache
.trash/

# Tool / agent state
_copilot/
.copilot/
.opencode/

# OS junk
.DS_Store
Thumbs.db
desktop.ini
```

## Architecture Notes

### Core principles

#### File Types

| File / step                    | Location |                      | Role                                                                                                                                                                            |
| ------------------------------ | -------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Markdown** ()                | `pages/` | Hand-written         | Website copy — the words and structure you write; the source of truth.                                                                                                          |
| **HTML** (`www-*/`, generated) |          | Generated            | The rendered page — output of `build.js`; never edited by hand.                                                                                                                 |
| **CSS** (`www-*/css/`)         |          |                      | The look — layout, colour, type, component styling; hand-edited per site.                                                                                                       |
| **JS** (`www-*/js/`)           |          |                      | The behaviour — interactions, audio, shaders, reading `PAGE.copy`; hand-edited per site.                                                                                        |
| **`package.json`**             |          | Static once written  | Project manifest — names the build command (`npm run build` → `node build.js`) and lists npm dependencies (`gray-matter`, `marked`, `glob`).                                    |
| **`build.js`**                 |          | Statice once written | The build — converts Markdown to static HTML: parses frontmatter, splits `#` blocks, expands `:::component`, renders Markdown, injects into the `page` layout, writes `www-*/`. |
#### Git Actions

2 Branches :
- `main` -> for Cloudflare; only webpath files
- `dev` -> for Obsidian Vault back-up and site development

**Save the currents state of the vault locally :**
`git commit`

**Push commits to Github : **

| Actions      | Branch |     |                                                                                                                     |
| ------------ | ------ | --- | ------------------------------------------------------------------------------------------------------------------- |
| `git commit` | dev/   |     | Snapshot of the vault - save the current state of the vault locally (source + hand-edited CSS/JS + generated HTML). |
| `git push`   | dev/   |     | Publish trigger - sends commits to GitHub; Cloudflare detects the push and rebuilds/deploys.                        |
|              |        |     |                                                                                                                     |
|              |        |     |                                                                                                                     |
|              |        |     |                                                                                                                     |
|              |        |     |                                                                                                                     |
|              |        |     |                                                                                                                     |
|              |        |     |                                                                                                                     |
**Merge `/site` webpaths to `main` :** 
```shell
git checkout main
git pull

# bring over only the site/ folder (HTML, CSS, JS, components, build.js)
git checkout dev -- site/

git add -A
git commit -m "publish site from dev"
git push origin main
```

| Principle                     | What it means                                                                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vault = source of truth**   | Obsidian edits Markdown → `build.js` converts to static HTML → GitHub push triggers Cloudflare.                                                |
| **No real authorization**     | "Portal login" is fictional — a localStorage flag flips "researcher mode." Everything is browsable; "limited access" is staging, not security. |
| **Zones are "skins"**         | Each has its own CSS; a zone = a content folder in `pages/`, not a permission.                                                                 |
| **Two output roots**          | Separate Cloudflare projects: `site/www-institute/` → iridescence.institute, `site/www-portal/` → portal.iridescence.institute.                |
| **Build only generates HTML** | Component HTML is inlined from `site/components/`; CSS/JS/assets are hand-managed in each `www-*/` folder and never touched by the build.      |

**The three zones:**

| Zones       | Folder             | What it is               | Published? |
| ----------- | ------------------ | ------------------------ | ---------- |
| `institute` | `pages/institute/` | company website          | Y          |
| `portal`    | `pages/portal/`    | defunct research portal  | Y          |
| `garden`    | `garden/`          | private notes            | N          |
| `planning`  | `planning/`        | private project planning | N          |

### Markdown → HTML mapping
`# heading 1` → `<section class="H1" data-block="heading 1">`
`## heading 2` → `<div class="H2" data-block="heading 2">`
`### heading 3` → `<div class="H3" data-block="heading 3">`
`#### heading 4` → `<div class="H4" data-block="heading 4">`
`##### heading 5` → `<div class="H5" data-block="heading 5">`
`###### heading 6` → `<div class="H6" data-block="heading 6">`
**bold** or __bold__ → insert bold to `<style>`
*italic* or _italic_ →
***bold+italic*** →
~~strikethrough~~ →
~~**strikethrough bold**~~
~~_strikethrough italic_~~
~underline~ →
==highlight==
`inline code`

**Copy injection (`window.PAGE`):** the build emits a JS object per page, e.g. `window.PAGE = {id: "portal-login", copy: {prompt: "enter entanglement key", error: "key not recognized…"}}`. Each `# heading` block's text becomes a key in `copy`. Page scripts read `PAGE.copy.prompt` instead of hardcoding strings — so editing copy in the note changes the script's text with no JS edit. That's what "copy lives only in notes" means in practice.

### Components = directives
(`:::window`, `:::lens`, `:::audio`, `:::tooltip`, `:::ticker`, `:::terminal`) → `site/components/<name>/<name>.html` — HTML only, read by the build and inlined into the page. Any `.css` / `.js` in the component folder are **reference examples only**; real styles/scripts go in the site's `css/components.css` and `js/components.js`. See [[#Reusable Components]] for the full list.

### CSS
- **Two files per site, hand-edited, never regenerated:**
  - `site/www-institute/css/{institute,components}.css` — `institute.css` = site chrome (nav, footer, background), `components.css` = reusable component styles (`.window`, `.button`, …)
  - `site/www-portal/css/{portal,components}.css` — same split for the portal
- **Linked explicitly in the `page` layout template** — no auto-linking by filename; the template lists the `<link>` tags.
- **Block CSS** `[data-block="x"]` and **inline `<style>`** for one-offs → `build.js` reads styled markdown (bold, italics, strikethrough, highlight, etc.).
- Zone CSS styles the page frame; component/block CSS styles the content.

### Javascript
- **Two files per site, hand-edited, never regenerated:**
  - `site/www-institute/js/{institute,components}.js`
  - `site/www-portal/js/{portal,components}.js`
- **Linked explicitly in the `page` layout template** — no auto-linking.
- **Block JS / component JS** → added via `js:` frontmatter when a page needs an extra script.
- Page scripts read copy from `PAGE.copy.x` (see Copy injection) — never hardcode strings.

### Assets
- **Hand-managed per site** in `site/www-institute/assets/` and `site/www-portal/assets/` — the build never copies or touches them.
- An image used on both sites is duplicated (price of separate domains + no copying).
- Markdown references resolve to site-root paths (e.g. `![[…]]` → `/assets/…`).
- Subfolders: `/img` (`.png`), `/gif` (`.gif`), `/fonts` (referenced by CSS), `/files` (tbd — "leaked database" manifests), `/shaders` (tbd), `/3d` (tbd).

### Publishing + deployment
- **Publishing:** commit = publish.
- **Cloudflare Pages settings:** two projects, one repo. Root directory `site/`; build command `npm run build`; framework preset *None*; `package.json` in `site/` has `"build": "node build.js"`.
  - Project 1 → output `www-institute` → `iridescence.institute`
  - Project 2 → output `www-portal` → `portal.iridescence.institute`
- **Commit the `www-*/` folders** (CSS/JS/assets are hand-edited; generated HTML in diffs is acceptable). Ignore only `node_modules/`, `.obsidian/workspace*.json`, `.DS_Store`, `Thumbs.db`, `_copilot/`, `.copilot/`, `.opencode/`.
- **Sync via Git between Mac ↔ Windows:** clone repo to a normal folder (`~/projects/iridescence`, `C:\dev\iridescence`); open as Obsidian vault on both; Obsidian Git plugin (desktop only → auto-commit/pull/push; PAT or SSH auth); `.gitattributes` `* text=auto eol=lf`.
- **npm packages:** `gray-matter`, `marked`, `glob` (optional `chokidar`, `sharp`) → imported by `build.js` based on `package.json` into `node_modules/`.

## Website Copy 

### Frontmatter / Properties

```yaml
---
zone: institute | portal | index #sections of the site
page: slug #URL name
title: "Page Title" #must be same as file name
css: [custom.css] #add extra css here as needed
js: [custom.js] #add extra js here as needed
stage: #track dev progress, used by build to publish or not (flowered+ = publish)
- sprout #file exists, but barely started (default start)
- seedling #in progress
- budding # ready for review 
- flowered # newly published -> incl. main site layout
- ripened # established file -> incl. main site layout
- decomposed # no longer used -> loaded into compost output
clearance: # narrative skin only -> roughly corresponds to zones
- public #full open file -> flowered, ripened, and composted files
- restricted #behind portal login; sprout, seedling, budding notes are locked behind access pass (unviewable by)
- redacted   #behind portal login; highlights as the redacter "you only have clearance to view part of this file"
tended: YYYY-MM-DD #last date tended (ideal if auto-updates on edit)
tags: [] #relevant tages
nav: true #true = available to be found (in nav / index); false = not in nav or index (not findable by traditional nav)
hidden: false        # forage-only: built, not in nav/index, hidden from raw directory
order: 0 #sort position in nav menu
---
```

### Note Structure
#### Blocks + Headings
`# html / <html>` , `# body / <body>` , `# head / <head>` -> always made by build, not needed in note template

All other keys are placed inside the body:
- `# title` 
- `# nav` 
- `# sidebar` 
- `# intro`
- `# footer` -> `<footer>`

`#` always makes a top level block inside body
`##` and more, nest inside previous `#` block
any other `## heading` becomes `<h2 data-block="…">` for CSS/JS
-  `## heading-title` -> `<h2 data-block="heading-title">` 
- `### heading-title` -> `<h3 data-block="heading-title">` 
- and so on...
- Paragraph text -> `<p>`
Missing slot → build warning / failure

#### Reusable Components

Each = one `site/components/<name>/` containing `<name>.html` — **HTML only**. Any `.css` / `.js` beside it is a reference example; the live styles/scripts live in the site's own `css/components.css` and `js/components.js`.

```
site/components/
  window/
    window.html        ← inlined by build
    window.css         ← reference example only
    window.js          ← reference example only
  button/
    button.html
  figure/
    figure.html
```

**Component Rules:**
- Components can be placed at any nesting level inside body
- They always respect nesting level of `#`
- `#` defines html structure
- `:::component` adds functional and repetitive pieces of code that have a default "look" (the HTML in the component folder)
- Styling lives in each site's `components.css` (hand-edited, never regenerated) — same class name as the component (`.window`, `.button`)
- A component's script lives in the site's `components.js` — target it via `[data-component="window"]` or its class

##### nav + wayfinding
:::button href="" label="" class="" *clickable action / CTA — link styled as a button*
:::navbar *zone-wide top menu — logo, nav links, utility links*
:::footer *bottom bar — sitemap, legal, colophon, social*
:::sidebar *side column — related notes, section list, metadata panel*
:::TOC *table of contents auto-built from the page's `#` blocks*
:::link *inline hyperlink with hover state (wikilink / external / portal)*
:::text-field *single-line input — login prompt, search, guestbook name*

##### content blocks
:::figure *image/GIF + caption + hover state*
:::notice *highlighted callout — warning, quote, info, alert*
:::quote *pull quote with attribution*
:::badge *status* *small label — clearance, seedling/evergreen, tags*
:::meter *loading bar, meter, counter*
:::details *collapsible section*

##### interactive + overlay
:::window *draggable panes, cascading pop-ups*
:::tooltip *tooltip change on hover - crosshair, magnifying lens, type*
:::notification *notification popup*
:::pop-up *warnings, advertisements, important system notices*
:::hover *reveal hidden text*
:::magnify *magnifying reveal*
:::marquee *scrolling text*
:::audio *audio*
:::terminal *fake command-line readout — monospaced terminal window*

## Workflow + Automation

### Workflow
1. `git checkout dev && git pull`
2. New page from Templater template → fill frontmatter
3. Write Markdown copy (blocks, components & assets)
4. New component? → `site/components/<name>/<name>.html` + add .name CSS to components.css (+ JS to components.js)
5. `node build.js` → generate HTML from Markdown *(only files marked ready to publish)*
6. Serve + open in browser → style in VS Code (CSS/JS, no rebuild needed)
7. Validate look + behavior; add page to nav if it should be listed
8. `git commit` *(also along the way)*
9. `git push origin dev` → Cloudflare preview deploy
10. `git checkout main` -> `git checkout dev -- site/` -> `git add A-` -> `git commit -m "publish site from dev"` -> `git push origin main`
11. Cloudflare production webhook → site live

### Shell Commands
1. **Add Inspo Image** -> generate an image card for the Moodboard Database `make-inspo-card.py`
2. **Build Site HTML** -> `node build.js` -> Execute from Command Palette. (cwd = `site/`), alias `build`; second `npx serve www-institute`, alias `preview`. 

### Build Site HTML with `build.js` 

The build **only generates HTML**. It never copies or writes CSS, JS, or assets.

For each `<site>` -> `institute`, `portal` :
1. Glob `pages/<site>/**/*.md`, parse frontmatter
2. Omit pages marked *sprout/seedling/budding* (only `flowered` / `ripened` / `decomposed` build)
3. **Collect nav pages** — filter the built pages to those with `nav: true` and `hidden: false`, sort by `order` (ascending), and render them into the `navbar` links (each: `<a href="/<slug>.html">{title}</a>`). This list is substituted into `:::navbar` on every page of the site (one list per site — institute nav = institute pages, portal nav = portal pages). `nav: false` or `hidden: true` pages are built but never listed.
4. For each `page`:
	1. Split on `# ` headings → div blocks
	2. `##`, text, other styled text → sub divs of `#` block; div nesting accumulates according to header level (text/styled text never determines div level)
	3. Expand `:::component` via `site/components/<name>/<name>.html` — respects nesting structure
	4. Render Markdown via `npm marked`, `html: true`
	5. Resolve `![[…]]` → site-root asset path (`/assets/…`, searched in `site/www-<site>/assets/`)
	6. Generate an HTML file
	7. Inject the `site/components/page/page.html` layout template into the new file
	8. Inject `page` frontmatter into the new file's `<head>` — explicit `<link>` tags for `css/{site,components}.css`, `<script>` tags for `js/{site,components}.js`, page `<title>`, etc.
	9. Inject `page` content into the new file's `<body>`
5. ==Emit== `window.PAGE` JSON -> generate a JS object for page copy so scripts can read text w/o hardcoding
6. Write `site/www-<site>/<slug>.html` (flat: `pages/institute/about.md` → `www-institute/about.html`)

**Nav generation:** the `navbar` component (`site/components/navbar/navbar.html`) carries a placeholder (e.g. `{{nav_links}}`). The build fills it with the collected nav pages (step 3) before inlining `:::navbar` into a page. Adding a page with `nav: true` + `order: 5` makes it appear in the menu on the next build; `nav: false` / `hidden: true` pages are built but never listed. One nav list per site.

Not done by the build: 
- `www-*/css/`, `www-*/js/`, `www-*/assets/`, and the `index.html` loading pages are hand-managed and left alone
- `index.html` loading page redirects to the flat output (e.g. `/home.html`, `/dashboard.html` — not `pages/home.html`).

#### Running a local build 

1. Inside Obsidian : **Shell command** Build Site HTML `node build.js` 
2. Inside Obsidian : **Terminal plugin** for a live pane; or just a terminal open in `site/`.
3. VS Code 


