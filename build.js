/* Slot-based page build.
 *
 * Page HTML is hand-written and contains slots, e.g.
 *   <section class="callout sleek-border" data-slot="preamble"></section>
 *
 * Copy lives in markdown notes under pages/. Blocks are marked with
 *   ::: slot-name
 *   ...markdown...
 *   :::
 * and the rendered markdown is inserted into the matching slot's element
 * (the element is kept; only its inner HTML is replaced).
 *
 * Frontmatter is the source of truth for a page's identity:
 *   title, description, author, tags, css, js, zone, site-path,
 *   aliases (extra link names), publish (true/false)
 * A note's copy is only written into its page when publish: true.
 *
 * Wikilinks in copy: [[Page title]] / [[Page title|label]] / [[Page#anchor]]
 * are resolved through the page registry (title, aliases, site-path).
 *
 * Page shells live in templates/<zone>/<file>.html and are copied into
 * site/www-<zone>/<file>.html, with copy inserted into the data-slot elements.
 *
 * Build modes:
 *   node build.js                    production build (clean URLs, absolute
 *                                    cross-zone links) -> site/
 *   node build.js --dev              dev build (relative .html links, for local
 *                                    preview) -> site/
 *   node build.js --watch            rebuild when a page changes
 *   node build.js --page <name>      build just one page (title, site-path/slug,
 *                                    or note path)
 *   node build.js --dev --page <name>  same, dev links
 *
 * The page registry is written to page-registry.json at the project root.
 *
 * Plain Node.js, no dependencies.
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PAGES_DIR = path.join(ROOT, 'pages');
const SITE = path.join(ROOT, 'site');
const TEMPLATES = path.join(ROOT, 'templates');
const REGISTRY_FILE = path.join(ROOT, 'page-registry.json');

// zone -> site folder + deploy base URL
const ZONES = {
  portal: { dir: 'www-portal', base: 'https://portal.iridescence.institute' },
  institute: { dir: 'www-institute', base: 'https://iridescence.institute' },
};

const args = process.argv.slice(2);
const DEV = args.includes('--dev');
const WATCH = args.includes('--watch');

// --page <name> builds just one page (title, site-path/slug, or note path).
// Accepts both "--page name" and "--page=name".
let PAGE_FILTER = null;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--page' && args[i + 1] && !args[i + 1].startsWith('--')) { PAGE_FILTER = args[i + 1]; break; }
  if (a.startsWith('--page=')) { PAGE_FILTER = a.slice('--page='.length); break; }
}

/* ------------------------------------------------------------------ */
/* Frontmatter                                                        */
/* ------------------------------------------------------------------ */

function unquote(value) {
  const v = value.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  return v;
}

function parseFrontmatter(text) {
  const normalized = text.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  if (!normalized.startsWith('---\n')) return { meta: {}, body: normalized };
  const end = normalized.indexOf('\n---', 4);
  if (end === -1) return { meta: {}, body: normalized };
  const raw = normalized.slice(4, end);
  const body = normalized.slice(end + 4).replace(/^\n/, '');
  const meta = {};
  let key = null;
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    const list = line.match(/^\s*-\s+(.*)$/);
    if (list && key) {
      if (!Array.isArray(meta[key])) meta[key] = [];
      meta[key].push(unquote(list[1]));
      continue;
    }
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    key = kv[1];
    const value = kv[2].trim();
    if (value === '') meta[key] = '';
    else if (value === '[]') meta[key] = [];
    else if (value.startsWith('[') && value.endsWith(']')) {
      meta[key] = value.slice(1, -1).split(',').map((s) => unquote(s.trim())).filter(Boolean);
    } else meta[key] = unquote(value);
  }
  return { meta, body };
}

function isPublished(meta) {
  return String(meta.publish || '').toLowerCase() === 'true';
}

/* ------------------------------------------------------------------ */
/* Page registry                                                      */
/* ------------------------------------------------------------------ */

function listPages(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listPages(full));
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function slugify(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function pageInfo(source, meta) {
  const rel = path.relative(PAGES_DIR, source).split(path.sep);
  const zone = meta.zone || (rel.length > 1 ? rel[0] : 'portal');
  const zoneInfo = ZONES[zone] || { dir: `www-${zone}`, base: `https://${zone}.iridescence.institute` };
  const sitePath = meta['site-path'] || slugify(meta.title);
  const slug = slugify(sitePath) || 'index';
  const file = slug === 'index' ? 'index.html' : `${slug}.html`;
  const url = slug === 'index' ? `${zoneInfo.base}/` : `${zoneInfo.base}/${slug}`;
  const output = path.join(zoneInfo.dir, file);
  return { title: meta.title || '', zone, zoneDir: zoneInfo.dir, sitePath: slug, slug, file, output, url };
}

function buildRegistry(notes) {
  const pages = notes.map(({ source, meta }) => {
    const info = pageInfo(source, meta);
    return {
      title: info.title,
      aliases: Array.isArray(meta.aliases) ? meta.aliases : meta.aliases ? [meta.aliases] : [],
      sitePath: info.sitePath,
      slug: info.slug,
      zone: info.zone,
      output: info.output.split(path.sep).join('/'),
      url: info.url,
      publish: isPublished(meta),
      source: path.relative(ROOT, source).split(path.sep).join('/'),
    };
  });
  pages.sort((a, b) => a.source.localeCompare(b.source));

  // Lookup map: title, aliases, site-path (case-insensitive) -> page entry
  const lookup = new Map();
  for (const p of pages) {
    const keys = [p.title, p.sitePath, ...p.aliases].filter(Boolean);
    for (const k of keys) {
      const key = k.trim().toLowerCase();
      if (!lookup.has(key)) lookup.set(key, p);
    }
  }
  return { pages, lookup };
}

/* ------------------------------------------------------------------ */
/* Markdown (small subset)                                            */
/* ------------------------------------------------------------------ */

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function linkHref(target, ctx, anchor) {
  const current = ctx.current;
  let href;
  if (ctx.dev) {
    // relative path from the current output file to the target output file
    const from = path.dirname(path.join(SITE, current.output));
    const to = path.join(SITE, target.output);
    href = path.relative(from, to).split(path.sep).join('/');
  } else if (target.zone === current.zone) {
    href = target.slug === 'index' ? './' : target.slug;
  } else {
    const base = (ZONES[target.zone] && ZONES[target.zone].base) || `https://${target.zone}.iridescence.institute`;
    href = target.slug === 'index' ? `${base}/` : `${base}/${target.slug}`;
  }
  if (anchor) href += `#${anchor}`;
  return href;
}

function resolveWikilink(raw, ctx) {
  if (!ctx) return escapeHtml(`[[${raw}]]`);
  let ref = raw;
  let label = null;
  const pipe = ref.indexOf('|');
  if (pipe !== -1) {
    label = ref.slice(pipe + 1).trim();
    ref = ref.slice(0, pipe).trim();
  }
  let anchor = '';
  const hash = ref.indexOf('#');
  if (hash !== -1) {
    anchor = ref.slice(hash + 1).trim();
    ref = ref.slice(0, hash).trim();
  }
  const target = ctx.registry.lookup.get(ref.toLowerCase());
  if (!target) {
    ctx.warn(`unresolved wikilink [[${raw}]]`);
    return escapeHtml(`[[${raw}]]`);
  }
  if (!target.publish && !ctx.dev) {
    ctx.warn(`wikilink [[${raw}]] points to an unpublished page`);
  }
  const text = label || ref;
  return `<a href="${escapeHtml(linkHref(target, ctx, anchor))}">${escapeHtml(text)}</a>`;
}

function inline(text, ctx) {
  let out = escapeHtml(text);
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(?:^|\s)\*([^*]+)\*(?=\s|$|[.,;:!?])/g, (m, inner) => m.replace('*' + inner + '*', '<em>' + inner + '</em>'));
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\\\n/g, '<br>\n');
  // wikilinks: [[Target]], [[Target|label]], [[Target#anchor]]
  out = out.replace(/\[\[([^\]]+)\]\]/g, (m, raw) => resolveWikilink(raw, ctx));
  return out;
}

function renderMarkdown(markdown, ctx) {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const html = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') { i++; continue; }

    if (line.trim().startsWith('<!--') && (line.includes('-->') || lines.slice(i + 1).some((l) => l.includes('-->')))) {
      let comment = line;
      while (!comment.includes('-->') && i + 1 < lines.length) {
        i++;
        comment += '\n' + lines[i];
      }
      html.push(comment.trim());
      i++;
      continue;
    }

    // fenced code block: ``` ... ``` -> <pre><code>...</code></pre>
    const fence = line.match(/^\s*```(\S*)\s*$/);
    if (fence) {
      const lang = fence[1];
      const code = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        code.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++; // skip closing fence
      const cls = lang ? ` class="language-${escapeHtml(lang)}"` : '';
      html.push(`<pre><code${cls}>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      html.push(`<h${level}>${inline(heading[2].trim(), ctx)}</h${level}>`);
      i++;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      html.push('<ul>\n' + items.map((t) => `\t<li>${inline(t.trim(), ctx)}</li>`).join('\n') + '\n</ul>');
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      html.push('<ol>\n' + items.map((t) => `\t<li>${inline(t.trim(), ctx)}</li>`).join('\n') + '\n</ol>');
      continue;
    }

    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*```/.test(lines[i]) &&
      !lines[i].trim().startsWith('<!--')
    ) {
      para.push(lines[i]);
      i++;
    }
    html.push(`<p>${inline(para.join('\n').trim(), ctx)}</p>`);
  }

  return html.join('\n');
}

/* ------------------------------------------------------------------ */
/* ::: slot blocks                                                    */
/* ------------------------------------------------------------------ */

const MARKER = /^\s*:::(.*)$/;

function parseSlots(markdown, ctx) {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const slots = new Map();
  let current = null;
  let buffer = [];
  let unnamed = 0;

  const flush = () => {
    if (current === null) return;
    const name = current || `slot-${unnamed++}`;
    slots.set(name, renderMarkdown(buffer.join('\n'), ctx));
    buffer = [];
    current = null;
  };

  for (const line of lines) {
    const m = line.match(MARKER);
    if (m) {
      const rest = m[1].trim();
      if (rest === '') {
        flush();
      } else {
        flush();
        current = rest.toLowerCase().replace(/\s+/g, '-');
      }
      continue;
    }
    if (current !== null) buffer.push(line);
  }
  flush();
  return slots;
}

/* ------------------------------------------------------------------ */
/* Slot insertion                                                     */
/* ------------------------------------------------------------------ */

// Indent a rendered fragment to sit inside the slot element.
function indentFragment(html, indent) {
  return html.split('\n').map((l) => (l.trim() ? indent + l : l)).join('\n');
}

// Replace the inner HTML of every element carrying data-slot="name".
function fillSlots(page, slots) {
  const used = new Set();
  const openRe = /<([a-zA-Z][\w:-]*)\b[^>]*\bdata-slot="([^"]+)"[^>]*>/g;
  let out = '';
  let cursor = 0;
  let m;
  while ((m = openRe.exec(page)) !== null) {
    const tag = m[1];
    const name = m[2];
    const openEnd = m.index + m[0].length;
    // find the matching closing tag (handles nesting of the same tag)
    const tagRe = new RegExp(`<\\/?${tag}\\b[^>]*>`, 'g');
    tagRe.lastIndex = openEnd;
    let depth = 1;
    let closeStart = -1;
    let cm;
    while ((cm = tagRe.exec(page)) !== null) {
      if (cm[0].startsWith('</')) {
        depth--;
        if (depth === 0) { closeStart = cm.index; break; }
      } else if (!cm[0].endsWith('/>')) {
        depth++;
      }
    }
    if (closeStart === -1) continue;
    const closeEnd = page.indexOf('>', closeStart) + 1;

    out += page.slice(cursor, openEnd);
    if (slots.has(name)) {
      used.add(name);
      const lineStart = page.lastIndexOf('\n', m.index) + 1;
      const baseIndent = page.slice(lineStart, m.index).match(/^[ \t]*/)[0];
      const innerIndent = baseIndent + '\t';
      let body = slots.get(name);
      if (tag.toLowerCase() === 'pre') {
        // A <pre> slot is already the preformatted element: unwrap any
        // <pre><code> wrapper and insert the raw text without re-indenting
        // (whitespace is significant inside <pre>).
        body = body.replace(/^<pre><code[^>]*>([\s\S]*)<\/code><\/pre>$/, '$1');
        body = body.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        out += body;
      } else if (body.trim()) {
        out += '\n' + indentFragment(body, innerIndent) + '\n' + baseIndent;
      }
    } else {
      // No markdown block for this slot: keep whatever is already there.
      out += page.slice(openEnd, closeStart);
    }
    out += page.slice(closeStart, closeEnd);
    cursor = closeEnd;
    openRe.lastIndex = closeEnd;
  }
  out += page.slice(cursor);

  const unused = [...slots.keys()].filter((k) => !used.has(k));
  return { html: out, unused };
}

/* ------------------------------------------------------------------ */
/* Meta                                                               */
/* ------------------------------------------------------------------ */

function replaceMeta(page, meta, slug, zone) {
  const start = '<!-- META:START -->';
  const end = '<!-- META:END -->';
  const s = page.indexOf(start);
  const e = page.indexOf(end);
  if (s === -1 || e === -1 || e < s) return page;
  const lineStart = page.lastIndexOf('\n', s) + 1;
  const indent = page.slice(lineStart, s).match(/^[ \t]*/)[0];
  const css = (Array.isArray(meta.css) ? meta.css : []).map((c) => `${indent}<link rel="stylesheet" href="css/${c}">`).join('\n');
  const js = (Array.isArray(meta.js) ? meta.js : []).map((j) => `${indent}<script src="js/${j}" defer></script>`).join('\n');
  const block = [
    `${indent}<title>${escapeHtml(meta.title || 'Untitled')} ~ The Institute for Iridescence</title>`,
    `${indent}<meta name="description" content="${escapeHtml(meta.description || '')}">`,
    `${indent}<meta name="author" content="${escapeHtml(meta.author || '')}">`,
    `${indent}<meta name="keywords" content="${escapeHtml(Array.isArray(meta.tags) ? meta.tags.join(', ') : (meta.tags || ''))}">`,
    css,
    js,
  ].filter(Boolean).join('\n');
  let out = page.slice(0, s + start.length) + '\n' + block + '\n' + page.slice(e);
  out = out.replace(/\{\{zone\}\}/g, escapeHtml(zone || 'portal'));
  out = out.replace(/\{\{page\}\}/g, escapeHtml(slug || ''));
  out = out.replace(/\{\{theme\}\}/g, escapeHtml(meta.theme || 'clinical'));
  return out;
}

/* ------------------------------------------------------------------ */
/* Build                                                              */
/* ------------------------------------------------------------------ */

function readNotes() {
  const notes = [];
  for (const source of listPages(PAGES_DIR)) {
    const raw = fs.readFileSync(source, 'utf8');
    if (!raw.trim()) continue;
    const { meta, body } = parseFrontmatter(raw);
    if (!meta.title && !meta['site-path']) continue; // not a page note
    notes.push({ source, meta, body });
  }
  return notes;
}

function buildPage(note, registry) {
  const { source, meta, body } = note;
  const info = pageInfo(source, meta);
  const target = path.join(SITE, info.output);
  const shellPath = path.join(TEMPLATES, info.zone, info.file);

  if (!fs.existsSync(shellPath)) {
    console.error(`Error: ${path.relative(ROOT, source)} has no shell template at ${path.relative(ROOT, shellPath)}`);
    process.exitCode = 1;
    return;
  }

  const shell = fs.readFileSync(shellPath, 'utf8');
  const warnings = [];
  const ctx = {
    registry,
    dev: DEV,
    outRoot: SITE,
    current: info,
    warn: (msg) => warnings.push(msg),
  };

  // Always start from the shell so the output is reproducible; copy is only
  // inserted when the note is published.
  let next = replaceMeta(shell, meta, info.slug, info.zone);
  if (isPublished(meta)) {
    const slots = parseSlots(body, ctx);
    const { html, unused } = fillSlots(next, slots);
    next = html;
    for (const name of unused) {
      console.warn(`${path.relative(ROOT, source)}: slot "${name}" has no matching data-slot in ${path.relative(ROOT, shellPath)}`);
    }
  } else {
    console.log(`Unpublished: ${path.relative(ROOT, source)} (publish: false) — shell only`);
  }
  for (const msg of warnings) {
    console.warn(`${path.relative(ROOT, source)}: ${msg}`);
  }

  fs.mkdirSync(path.dirname(target), { recursive: true });
  const existing = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
  if (next !== existing) {
    fs.writeFileSync(target, next, 'utf8');
    console.log(`Built ${path.relative(ROOT, target)}`);
  } else {
    console.log(`No changes: ${path.relative(ROOT, target)}`);
  }
}

// Match a note by its frontmatter identity (title, site-path/slug, aliases,
// zone/slug) or by its exact note path (for "build current page"). The markdown
// file name is never used as an identity, except when passed as the full path.
function matchesPageFilter(note, filter) {
  if (!filter) return true;
  const { source, meta } = note;
  const info = pageInfo(source, meta);
  const needle = filter.trim().toLowerCase().replace(/\\/g, '/');
  const rel = path.relative(ROOT, source).split(path.sep).join('/').toLowerCase();
  const aliases = Array.isArray(meta.aliases) ? meta.aliases : meta.aliases ? [meta.aliases] : [];
  const exact = [
    info.title,
    info.slug,
    info.sitePath,
    `${info.zone}/${info.slug}`,
    `${info.zone}/${info.sitePath}`,
    ...aliases,
    rel,
    rel.replace(/\.md$/, ''),
  ].filter(Boolean).map((s) => String(s).toLowerCase());
  if (exact.includes(needle)) return true;
  // Also allow a partial match on the page title (not on the file name).
  return Boolean(info.title) && info.title.toLowerCase().includes(needle);
}

function build() {
  const notes = readNotes();
  const registry = buildRegistry(notes);

  // Save the registry (deploy URLs + dev paths) for reference.
  const registryJson = {
    zones: Object.fromEntries(Object.entries(ZONES).map(([k, v]) => [k, { dir: v.dir, base: v.base }])),
    pages: registry.pages,
  };
  fs.writeFileSync(REGISTRY_FILE, JSON.stringify(registryJson, null, 2) + '\n', 'utf8');

  const selected = notes.filter((note) => matchesPageFilter(note, PAGE_FILTER));
  if (PAGE_FILTER && !selected.length) {
    console.error(`Error: no page matched "${PAGE_FILTER}".`);
    process.exitCode = 1;
    return;
  }

  for (const note of selected) {
    try { buildPage(note, registry); }
    catch (err) { console.error(`${path.relative(ROOT, note.source)}: ${err.message}`); }
  }
}

build();

if (WATCH) {
  console.log(`Watching ${path.relative(ROOT, PAGES_DIR)} ...`);
  fs.watch(PAGES_DIR, { recursive: true, persistent: true }, () => {
    try { build(); } catch (err) { console.error(err.message); }
  });
}
