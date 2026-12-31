/* Slot-based page build.
 *
 * Page HTML is hand-written and contains slots, e.g.
 *   <section class="callout sleek-border" data-slot="preamble"></section>
 *   <div data-slot="terms"></div>
 *
 * Copy lives in markdown notes under pages/. Blocks are marked with
 *   ::: slot-name
 *   ...markdown...
 *   :::
 * and the rendered markdown is inserted into the matching slot's element
 * (the element is kept; only its inner HTML is replaced).
 *
 * Frontmatter keys (title, description, author, tags, css, js, zone,
 * site-path) are written into the page's <!-- META:START/END --> block.
 *
 * Plain Node.js, no dependencies.
 *
 * Usage:
 *   node build.js            build once
 *   node build.js --watch    rebuild when a page changes
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PAGES_DIR = path.join(ROOT, 'pages');
const SITE = path.join(ROOT, 'site');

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

/* ------------------------------------------------------------------ */
/* Markdown (small subset)                                            */
/* ------------------------------------------------------------------ */

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inline(text) {
  let out = escapeHtml(text);
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(?:^|\s)\*([^*]+)\*(?=\s|$|[.,;:!?])/g, (m, inner) => m.replace('*' + inner + '*', '<em>' + inner + '</em>'));
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\\\n/g, '<br>\n');
  return out;
}

function renderMarkdown(markdown) {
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

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      html.push(`<h${level}>${inline(heading[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      html.push('<ul>\n' + items.map((t) => `\t<li>${inline(t.trim())}</li>`).join('\n') + '\n</ul>');
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      html.push('<ol>\n' + items.map((t) => `\t<li>${inline(t.trim())}</li>`).join('\n') + '\n</ol>');
      continue;
    }

    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith('<!--')
    ) {
      para.push(lines[i]);
      i++;
    }
    html.push(`<p>${inline(para.join('\n').trim())}</p>`);
  }

  return html.join('\n');
}

/* ------------------------------------------------------------------ */
/* ::: slot blocks                                                    */
/* ------------------------------------------------------------------ */

const MARKER = /^\s*:::(.*)$/;

function parseSlots(markdown) {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const slots = new Map();
  let current = null;
  let buffer = [];
  let unnamed = 0;

  const flush = () => {
    if (current === null) return;
    const name = current || `slot-${unnamed++}`;
    slots.set(name, renderMarkdown(buffer.join('\n')));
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
      const body = slots.get(name);
      if (body.trim()) {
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
  return out;
}

/* ------------------------------------------------------------------ */
/* Build                                                              */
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

function outputPath(meta, source) {
  const rel = path.relative(PAGES_DIR, source).split(path.sep);
  const zone = meta.zone || (rel.length > 1 ? rel[0] : 'portal');
  const slug = meta['site-path'] || path.basename(source, '.md').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const name = slug === 'index' ? 'index.html' : `${slug}.html`;
  return { file: path.join(SITE, `www-${zone}`, name), zone, slug };
}

function buildPage(source) {
  const raw = fs.readFileSync(source, 'utf8');
  if (!raw.trim()) return;
  const { meta, body } = parseFrontmatter(raw);
  const { file: target, zone, slug } = outputPath(meta, source);
  if (!fs.existsSync(target)) {
    console.warn(`Skipping ${path.relative(ROOT, source)}: no page at ${path.relative(ROOT, target)}`);
    return;
  }
  const page = fs.readFileSync(target, 'utf8');
  const slots = parseSlots(body);

  let next = replaceMeta(page, meta, slug, zone);
  const { html, unused } = fillSlots(next, slots);
  next = html;

  for (const name of unused) {
    console.warn(`${path.relative(ROOT, source)}: slot "${name}" has no matching data-slot in ${path.relative(ROOT, target)}`);
  }

  if (next !== page) {
    fs.writeFileSync(target, next, 'utf8');
    console.log(`Built ${path.relative(ROOT, target)}`);
  } else {
    console.log(`No changes: ${path.relative(ROOT, target)}`);
  }
}

function build() {
  for (const source of listPages(PAGES_DIR)) {
    try { buildPage(source); }
    catch (err) { console.error(`${path.relative(ROOT, source)}: ${err.message}`); }
  }
}

build();

if (process.argv.includes('--watch')) {
  console.log(`Watching ${path.relative(ROOT, PAGES_DIR)} ...`);
  fs.watch(PAGES_DIR, { recursive: true, persistent: true }, () => {
    try { build(); } catch (err) { console.error(err.message); }
  });
}
