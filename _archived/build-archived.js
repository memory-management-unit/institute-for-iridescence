/* Build every page in pages/ into the site.
 *
 * For each markdown file under pages/:
 *   - reads its YAML frontmatter (title, description, author, tags, site-path,
 *     zone, css, js, ...)
 *   - renders its ::: blocks through the components in site/components/blocks/
 *   - injects header / main / footer into the shell site/components/page/page.html
 *   - writes the result to site/www-<zone>/<site-path>.html
 *   - preserves hand edits inside generated blocks (per-block markers + attr merge)
 *
 * Also syncs blocks.json to the entanglement-blocks Obsidian plugin.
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
const BLOCKS = path.join(ROOT, 'blocks.json');
const COMPONENTS = path.join(ROOT, 'site', 'components');
const SHELL = path.join(COMPONENTS, 'page', 'page.html');
const SITE = path.join(ROOT, 'site');
const PLUGIN_DATA = path.join(ROOT, '.obsidian', 'plugins', 'entanglement-blocks', 'data.json');

const REGIONS = {
  header: ['<!-- HEADER:START -->', '<!-- HEADER:END -->'],
  main: ['<!-- BUILD:START -->', '<!-- BUILD:END -->'],
  footer: ['<!-- FOOTER:START -->', '<!-- FOOTER:END -->'],
};

/* ------------------------------------------------------------------ */
/* Frontmatter                                                        */
/* ------------------------------------------------------------------ */

function parseFrontmatter(text) {
  const normalized = text.replace(/\r\n?/g, '\n');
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

function unquote(value) {
  const v = value.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  return v;
}

/* ------------------------------------------------------------------ */
/* Markdown (the small subset used by the pages)                      */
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

function parseBlocks(markdown) {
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
      html.push('<ul>\n' + items.map((t) => `  <li>${inline(t.trim())}</li>`).join('\n') + '\n</ul>');
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      html.push('<ol>\n' + items.map((t) => `  <li>${inline(t.trim())}</li>`).join('\n') + '\n</ol>');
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
/* ::: blocks                                                         */
/* ------------------------------------------------------------------ */

const MARKER = /^\s*:::(.*)$/;
const COMMENT = /<!--([\s\S]*?)-->/g;
const ATTR = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*"([^"]*)")?/g;

function parseMarker(line) {
  const m = line.match(MARKER);
  if (!m) return null;
  const rest = m[1].trim();
  if (rest === '') return { close: true };
  const attrs = {};
  let c;
  while ((c = COMMENT.exec(rest)) !== null) {
    let a;
    while ((a = ATTR.exec(c[1])) !== null) attrs[a[1]] = a[2] === undefined ? '' : a[2];
  }
  COMMENT.lastIndex = 0;
  const typeText = rest.replace(COMMENT, '').trim().toLowerCase().replace(/\s+/g, '-');
  const typeMatch = typeText.match(/^([a-z][\w-]*)/);
  const type = typeMatch ? typeMatch[1] : '';
  return { close: false, type, attrs, id: attrs.id || null, action: attrs.action || null };
}

function parseTree(markdown) {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const root = { type: 'root', children: [] };
  const stack = [root];
  let text = [];

  const flushText = () => {
    if (text.length) {
      const node = stack[stack.length - 1];
      node.children.push({ type: 'markdown', text: text.join('\n') });
      text = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const marker = parseMarker(lines[i]);
    if (!marker) { text.push(lines[i]); continue; }

    if (marker.close) {
      flushText();
      if (stack.length > 1) stack.pop();
      else throw new Error(`Unexpected closing marker on line ${i + 1}`);
      continue;
    }

    flushText();
    const node = { type: marker.type, attrs: marker.attrs, id: marker.id, action: marker.action, children: [] };
    stack[stack.length - 1].children.push(node);
    stack.push(node);
  }

  flushText();
  if (stack.length > 1) throw new Error(`Unclosed block: ${stack[stack.length - 1].type}`);
  return root;
}

/* ------------------------------------------------------------------ */
/* Attribute merge (keeps user edits to generated elements)           */
/* ------------------------------------------------------------------ */

function parseAttrString(str) {
  const map = new Map();
  const re = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*"([^"]*)")?/g;
  let m;
  while ((m = re.exec(str)) !== null) map.set(m[1], m[2] === undefined ? '' : m[2]);
  return map;
}

function serializeAttrs(map) {
  let out = '';
  for (const [k, v] of map) out += v === '' ? ` ${k}` : ` ${k}="${v}"`;
  return out;
}

function mergeTagAttrs(newAttrs, oldAttrs) {
  const merged = parseAttrString(newAttrs);
  const old = parseAttrString(oldAttrs);
  for (const [k, v] of old) {
    if (k === 'class') {
      const have = new Set((merged.get('class') || '').split(/\s+/).filter(Boolean));
      const extra = v.split(/\s+/).filter((c) => c && !have.has(c));
      if (extra.length) merged.set('class', [merged.get('class'), ...extra].filter(Boolean).join(' '));
    } else if (!merged.has(k)) {
      merged.set(k, v);
    } else if (merged.get(k) !== v && k !== 'id') {
      merged.set(k, v);
    }
  }
  return serializeAttrs(merged);
}

function openingTags(html) {
  const tags = [];
  const re = /<([a-zA-Z][\w-]*)((?:\s+[^<>]*?)?)\s*(\/?)>/g;
  let m;
  while ((m = re.exec(html)) !== null) tags.push({ tag: m[1], attrs: m[2], index: m.index, length: m[0].length });
  return tags;
}

function mergeBlockHtml(oldHtml, newHtml) {
  if (!oldHtml) return newHtml;
  const oldTags = openingTags(oldHtml);
  const newTags = openingTags(newHtml);
  let out = '';
  let cursor = 0;
  for (let i = 0; i < newTags.length && i < oldTags.length; i++) {
    const nt = newTags[i];
    const ot = oldTags[i];
    if (nt.tag.toLowerCase() !== ot.tag.toLowerCase()) continue;
    const merged = mergeTagAttrs(nt.attrs, ot.attrs);
    out += newHtml.slice(cursor, nt.index);
    out += `<${nt.tag}${merged}>`;
    cursor = nt.index + nt.length;
  }
  out += newHtml.slice(cursor);
  return out;
}

/* ------------------------------------------------------------------ */
/* Render                                                             */
/* ------------------------------------------------------------------ */

let blockDefs = new Map();
let componentCache = new Map();

function loadBlocks() {
  const json = JSON.parse(fs.readFileSync(BLOCKS, 'utf8'));
  blockDefs = new Map();
  for (const b of json.blocks || []) blockDefs.set(b.type, b);
  componentCache = new Map();
  return json;
}

function componentHtml(def) {
  if (!def || !def.component) return null;
  if (!componentCache.has(def.component)) {
    const file = path.join(COMPONENTS, def.component);
    componentCache.set(def.component, fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').trim());
  }
  return componentCache.get(def.component);
}

/* ------------------------------------------------------------------ */
/* HTML pretty-printer (keeps generated markup readable)              */
/* ------------------------------------------------------------------ */

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const INLINE_TAGS = new Set(['a', 'abbr', 'b', 'bdi', 'bdo', 'br', 'button', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'i', 'img', 'input', 'ins', 'kbd', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'wbr']);

function parseHtmlTree(html) {
  const root = { name: null, children: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const token = m[0];
    if (token.startsWith('<!--')) {
      stack[stack.length - 1].children.push({ type: 'comment', raw: token });
    } else if (token.startsWith('</')) {
      const name = token.slice(2, -1).trim().toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].name === name) { stack.length = i; break; }
      }
    } else if (token.startsWith('<')) {
      const nameMatch = token.match(/^<([a-zA-Z][\w:-]*)/);
      const name = nameMatch ? nameMatch[1].toLowerCase() : '';
      const selfClosing = /\/>$/.test(token) || VOID_TAGS.has(name);
      const node = { type: 'element', name, open: token, selfClosing, children: [] };
      stack[stack.length - 1].children.push(node);
      if (!selfClosing) stack.push(node);
    } else {
      stack[stack.length - 1].children.push({ type: 'text', raw: token });
    }
  }
  return root;
}

function isInlineNode(node) {
  if (node.type === 'text' || node.type === 'comment') return true;
  return INLINE_TAGS.has(node.name);
}

function inlineHtml(node) {
  if (node.type === 'text') return node.raw.replace(/\s+/g, ' ');
  if (node.type === 'comment') return node.raw;
  if (node.selfClosing) return node.open;
  return node.open + node.children.map(inlineHtml).join('') + `</${node.name}>`;
}

function formatHtml(html, baseIndent = '', unit = '\t') {
  const root = parseHtmlTree(html);
  const lines = [];

  const emit = (node, depth) => {
    const indent = baseIndent + unit.repeat(depth);
    if (node.type === 'text') {
      const text = node.raw.replace(/\s+/g, ' ').trim();
      if (text) lines.push(indent + text);
      return;
    }
    if (node.type === 'comment') {
      lines.push(indent + node.raw);
      return;
    }
    if (node.selfClosing) {
      lines.push(indent + node.open);
      return;
    }
    const children = node.children.filter((c) => !(c.type === 'text' && c.raw.trim() === ''));
    if (children.every(isInlineNode)) {
      let inner = children.map(inlineHtml).join('').replace(/\s+/g, ' ').trim();
      if (/<br\s*\/?>/i.test(inner)) {
        const parts = inner.split(/<br\s*\/?>/i);
        lines.push(indent + node.open + parts[0] + '<br>');
        for (let i = 1; i < parts.length; i++) {
          const last = i === parts.length - 1;
          lines.push(indent + unit + parts[i].replace(/^\s+/, '') + (last ? `</${node.name}>` : '<br>'));
        }
      } else {
        lines.push(indent + node.open + inner + `</${node.name}>`);
      }
      return;
    }
    lines.push(indent + node.open);
    for (const child of children) emit(child, depth + 1);
    lines.push(indent + `</${node.name}>`);
  };

  for (const child of root.children) emit(child, 0);
  return lines.join('\n');
}

function leadingIndentAt(text, index) {
  const lineStart = text.lastIndexOf('\n', index - 1) + 1;
  return text.slice(lineStart, index).match(/^[ \t]*/)[0];
}

function renderInline(node) {
  if (node.type === 'markdown') {
    const lines = node.text.split('\n').map((l) => l.trim()).filter(Boolean);
    return lines.map(escapeHtml).join('<br>\n');
  }
  if (node.type === 'input' && node.children.length) {
    // void element: its text content belongs after the input
    const input = renderNode({ ...node, children: [] }, true);
    const text = node.children.map(renderInline).join(' ');
    return `${input} ${text}`;
  }
  return renderNode(node, true);
}

function renderNode(node, inlineChildren = false) {
  if (node.type === 'markdown') return parseBlocks(node.text);

  const def = blockDefs.get(node.type);
  const template = componentHtml(def);
  const useInline = inlineChildren || (def && def.inline);

  const childHtml = node.children
    .map((c) => (useInline ? renderInline(c) : renderNode(c)))
    .join(useInline ? ' ' : '\n');

  if (template) {
    const content = useInline ? childHtml.replace(/\n/g, ' ') : childHtml;
    const attrs = Object.entries(node.attrs || {})
      .map(([k, v]) => (v === '' ? ` ${k}` : ` ${k}="${v}"`))
      .join('');
    return template
      .replace(/\{\{content\}\}/g, content)
      .replace(/\{\{attrs\}\}/g, attrs)
      .replace(/\{\{class\}\}/g, (node.attrs && node.attrs.class) || '')
      .replace(/\{\{id\}\}/g, node.id || '')
      .replace(/\{\{action\}\}/g, node.action || '')
      .replace(/class="\s+/g, 'class="')
      .replace(/\s+id=""/g, '')
      .replace(/\s+for=""/g, '');
  }

  if (['page-main', 'header', 'footer', 'site-header', 'site-footer'].includes(node.type)) return childHtml;

  const idAttr = node.id ? ` id="${node.id}"` : '';
  return `<div class="block ${node.type}"${idAttr}>\n${childHtml}\n</div>`;
}

/* ------------------------------------------------------------------ */
/* Per-block markers                                                  */
/* ------------------------------------------------------------------ */

function blockKey(region, node, counters) {
  const base = node.id ? `${node.type}:${node.id}` : (() => {
    const n = counters.get(node.type) || 0;
    counters.set(node.type, n + 1);
    return `${node.type}:${n}`;
  })();
  return `${region}:${base}`;
}

function renderRegion(region, children, existing) {
  const counters = new Map();
  const parts = [];

  const emit = (node) => {
    const key = blockKey(region, node, counters);
    const html = renderNode(node);
    const prev = existing.get(key);
    const merged = mergeBlockHtml(prev, html);
    const formatted = formatHtml(merged);
    return { key, html: `<!-- block:start ${key} -->\n${formatted}\n<!-- block:end -->` };
  };

  for (const child of children) {
    if (child.type === 'markdown' && child.text.trim() === '') continue;
    parts.push(emit(child));
  }
  return parts;
}

// Reconcile a region: replace only the generated block spans, keep any
// hand-written HTML between them. Block spans may nest (e.g. callouts
// inside an agreement wrapper), so spans are matched with a depth counter.
function reconcileRegion(regionHtml, blocks) {
  const byKey = new Map(blocks.map((b) => [b.key, b.html]));
  const used = new Set();

  const tokenRe = /<!-- block:(start|end)(?: ([^>\n]*))? -->/g;
  const tokens = [];
  let m;
  while ((m = tokenRe.exec(regionHtml)) !== null) {
    tokens.push({ kind: m[1], key: (m[2] || '').trim(), index: m.index, length: m[0].length });
  }

  let out = '';
  let cursor = 0;
  let depth = 0;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.kind === 'start') {
      if (depth > 0) { depth++; continue; }
      // find the matching end at this level
      let d = 1;
      let j = i + 1;
      for (; j < tokens.length; j++) {
        if (tokens[j].kind === 'start') d++;
        else if (tokens[j].kind === 'end' && --d === 0) break;
      }
      const endToken = tokens[j];
      const spanEnd = endToken ? endToken.index + endToken.length : regionHtml.length;
      out += regionHtml.slice(cursor, t.index);
      if (byKey.has(t.key)) {
        out += byKey.get(t.key);
        used.add(t.key);
      }
      cursor = spanEnd;
      i = j;
      continue;
    }
  }
  out += regionHtml.slice(cursor);

  // Insert blocks that don't exist yet, in markdown order, at the end of the region.
  const missing = blocks.filter((b) => !used.has(b.key)).map((b) => b.html);
  if (missing.length) {
    const trimmed = out.replace(/\s+$/, '');
    out = trimmed + (trimmed ? '\n' : '') + missing.join('\n') + '\n';
  }
  return out;
}

function readExistingBlocks(page) {
  const map = new Map();
  const re = /<!-- block:start ([\s\S]*?) -->\n?([\s\S]*?)\n?<!-- block:end -->/g;
  let m;
  while ((m = re.exec(page)) !== null) map.set(m[1].trim(), m[2]);
  return map;
}

/* ------------------------------------------------------------------ */
/* Shell + page assembly                                              */
/* ------------------------------------------------------------------ */

function replaceRegion(page, name, blocks, existing) {
  const [start, end] = REGIONS[name];
  const s = page.indexOf(start);
  const e = page.indexOf(end);
  if (s === -1 || e === -1 || e < s) {
    throw new Error(`Could not find ${start} / ${end} in page`);
  }
  // Strip any existing indentation so the region is always rebuilt from a
  // clean base; this keeps rebuilds idempotent.
  const regionHtml = page.slice(s + start.length, e).replace(/^[ \t]+/gm, '');
  let body = reconcileRegion(regionHtml, blocks);
  if (body.trim()) {
    const indent = leadingIndentAt(page, s) + '\t';
    const lines = body.replace(/^\n+/, '').replace(/\n+$/, '').split('\n');
    body = '\n' + lines.map((l) => (l.trim() ? indent + l : l)).join('\n') + '\n';
  }
  return page.slice(0, s + start.length) + body + page.slice(e);
}

function replaceMeta(page, meta, slug, zone) {
  const start = '<!-- META:START -->';
  const end = '<!-- META:END -->';
  const s = page.indexOf(start);
  const e = page.indexOf(end);
  if (s === -1 || e === -1 || e < s) {
    throw new Error(`Could not find ${start} / ${end} in shell`);
  }
  const indent = leadingIndentAt(page, s);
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

function renderPage(markdown, shell, existing) {
  const tree = parseTree(markdown);
  const isHeader = (c) => c.type === 'site-header' || c.type === 'header';
  const isFooter = (c) => c.type === 'site-footer' || c.type === 'footer';
  const headerNodes = tree.children.filter(isHeader);
  const footerNodes = tree.children.filter(isFooter);
  const mainNodes = tree.children.filter((c) => !isHeader(c) && !isFooter(c));

  let out = shell;
  out = replaceRegion(out, 'header', renderRegion('header', headerNodes, existing), existing);
  out = replaceRegion(out, 'main', renderRegion('main', mainNodes, existing), existing);
  out = replaceRegion(out, 'footer', renderRegion('footer', footerNodes, existing), existing);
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
  // Fall back to the folder under pages/ (e.g. pages/portal -> portal).
  const rel = path.relative(PAGES_DIR, source).split(path.sep);
  const zone = meta.zone || (rel.length > 1 ? rel[0] : 'portal');
  const slug = meta['site-path'] || path.basename(source, '.md').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  // An index page writes to the zone's index.html; other pages use their slug.
  const name = slug === 'index' ? 'index.html' : `${slug}.html`;
  return { file: path.join(SITE, `www-${zone}`, name), zone, slug };
}

function syncPlugin(blocksJson) {
  try {
    const blocks = (blocksJson.blocks || []).map((b) => ({
      type: b.type,
      description: b.description || '',
      template: b.template,
    }));
    fs.mkdirSync(path.dirname(PLUGIN_DATA), { recursive: true });
    fs.writeFileSync(PLUGIN_DATA, JSON.stringify({ blocks }, null, 2) + '\n', 'utf8');
  } catch (err) {
    console.warn(`Could not sync plugin data: ${err.message}`);
  }
}

function buildPage(source, shell, blocksJson) {
  const raw = fs.readFileSync(source, 'utf8');
  if (!raw.trim()) return; // empty placeholder page
  const { meta, body } = parseFrontmatter(raw);
  const { file: target, zone, slug } = outputPath(meta, source);
  const existingPage = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const existing = readExistingBlocks(existingPage);

  // If the page already exists, edit it in place (so hand-written HTML
  // anywhere outside the generated regions survives). Otherwise start
  // from the shell template.
  let page = existingPage || shell;
  page = replaceMeta(page, meta, slug, zone);
  page = renderPage(body, page, existing);

  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (page !== existingPage) {
    fs.writeFileSync(target, page, 'utf8');
    console.log(`Built ${path.relative(ROOT, target)}`);
  } else {
    console.log(`No changes: ${path.relative(ROOT, target)}`);
  }
}

function build() {
  const blocksJson = loadBlocks();
  const shell = fs.readFileSync(SHELL, 'utf8');
  const pages = listPages(PAGES_DIR);
  for (const source of pages) {
    try { buildPage(source, shell, blocksJson); }
    catch (err) { console.error(`${path.relative(ROOT, source)}: ${err.message}`); }
  }
  syncPlugin(blocksJson);
}

build();

if (process.argv.includes('--watch')) {
  console.log(`Watching ${path.relative(ROOT, PAGES_DIR)} ...`);
  fs.watch(PAGES_DIR, { recursive: true, persistent: true }, () => {
    try { build(); } catch (err) { console.error(err.message); }
  });
}
