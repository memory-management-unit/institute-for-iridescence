# new-site-page

|Property|Values|Effect|
|---|---|---|
|`zone`|`institute` `garden` `portal` `raw`|picks template + zone CSS + output root (`dist/` or `dist-portal/`)|
|`page`|slug|output path `/{zone}/{page}/index.html`; defaults to filename|
|`title`|string|`<title>` and fallback for the `# title` slot|
|`css`|list|extra `<link>` tags after the zone CSS|
|`js`|list|extra `<script>` tags at end of body|
|`stage`|`seedling` → `published`|routing: garden only / news / publications; drafts excluded if `seedling` and `hidden`|
|`clearance`|`public` `restricted` `redacted`|adds `data-clearance` on `<body>`; CSS skins it. **Never hides the page**|
|`tended`|date|"last tended" readout; staleness check|
|`tags`|list|garden metadata / search facets|
|`nav`|bool|include in zone nav|
|`hidden`|bool|forage-only: built, but not in nav or directory index|
|`order`|int|nav sort|
|`portal_link`|url|cross-zone absolute link (institute ↔ portal)|