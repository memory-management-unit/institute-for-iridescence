/* Build the portal agreement page.
 *
 * Reads  pages/portal/Index ~ Entanglement Agreement.md
 *        blocks.json  (block type -> component template)
 * Writes the generated markup into site/www-portal/index.html
 *        between the HEADER / BUILD / FOOTER markers,
 *        and syncs the block list to the entanglement-blocks plugin.
 *
 * Plain Node.js, no dependencies.
 *
 * Usage:
 *   node build.js            build once
 *   node build.js --watch    rebuild when the markdown changes
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const SOURCE = path.join(ROOT, 'pages', 'portal', 'Index ~ Entanglement Agreement.md');
const BLOCKS = path.join(ROOT, 'blocks.json');
const COMPONENTS = path.join(ROOT, 'site', 'components');
const TARGET = path.join(ROOT, 'site', 'www-portal', 'index.html');
const PLUGIN_DATA = path.join(ROOT, '.obsidian', 'plugins', 'entanglement-blocks', 'data.json');

const REGIONS = {
  header: ['<!-- HEADER:START -->', '<!-- HEADER:END -->'],
  main: ['<!-- BUILD:START -->', '<!-- BUILD:END -->'],
  footer: ['<!-- FOOTER:START -->', '<!-- FOOTER:END -->'],
};

/* ------------------------------------------------------------------ */
/* Markdown (the small subset used by the agreement)                  */
/* ------------------------------------------------------------------ */

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function inline(text) {
  let out = escapeHtml(text);
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(?:^|\s)\*([^*]+)\*(?=\s|$|[.,;:!?])/g, (m, inner) => m.replace('*' + inner + '*', '<em>' + inner + '</em>'));
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  // hard line breaks: a line ending in a backslash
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

    // HTML comment (including multi-line); a lone "<!--" with no closing
    // marker is treated as content, not as the start of a comment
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

    // ATX heading
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      html.push(`<h${level}>${inline(heading[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    // unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      html.push('<ul>\n' + items.map((t) => `  <li>${inline(t.trim())}</li>`).join('\n') + '\n</ul>');
      continue;
    }

    // ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      html.push('<ol>\n' + items.map((t) => `  <li>${inline(t.trim())}</li>`).join('\n') + '\n</ol>');
      continue;
    }

    // paragraph: runs until a blank line or another block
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
const ATTR = /<!--\s*([a-zA-Z][\w-]*)="([^"]*)"\s*-->/g;

function parseMarker(line) {
  const m = line.match(MARKER);
  if (!m) return null;
  const rest = m[1].trim();
  if (rest === '') return { close: true };
  const attrs = {};
  let a;
  while ((a = ATTR.exec(rest)) !== null) attrs[a[1]] = a[2];
  ATTR.lastIndex = 0;
  const typeText = rest.replace(ATTR, '').trim().toLowerCase().replace(/\s+/g, '-');
  const typeMatch = typeText.match(/^([a-z][\w-]*)/);
  const type = typeMatch ? typeMatch[1] : '';
  return {
    close: false,
    type,
    attrs,
    id: attrs.id || null,
    action: attrs.action || null,
  };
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
  if (stack.length > 1) {
    throw new Error(`Unclosed block: ${stack[stack.length - 1].type}`);
  }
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
      // user edited an existing attribute value: keep theirs
      merged.set(k, v);
    }
  }
  return serializeAttrs(merged);
}

function openingTags(html) {
  const tags = [];
  const re = /<([a-zA-Z][\w-]*)((?:\s+[^<>]*?)?)\s*(\/?)>/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m[1].toLowerCase() === 'input' || m[3] === '/') {
      tags.push({ tag: m[1], attrs: m[2], index: m.index, length: m[0].length });
    } else {
      tags.push({ tag: m[1], attrs: m[2], index: m.index, length: m[0].length });
    }
  }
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
    const raw = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').trim();
    componentCache.set(def.component, raw);
  }
  return componentCache.get(def.component);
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
  if (node.type === 'markdown') {
    return parseBlocks(node.text);
  }

  const def = blockDefs.get(node.type);
  const template = componentHtml(def);
  const useInline = inlineChildren || (def && def.inline);

  const childHtml = node.children
    .map((c) => (useInline ? renderInline(c) : renderNode(c)))
    .join(useInline ? ' ' : '\n');

  if (template) {
    // Inline blocks (label, button) keep their text on one line, including
    // the text that follows a void input inside a label.
    const content = useInline ? childHtml.replace(/\n/g, ' ') : childHtml;
    return template
      .replace(/\{\{content\}\}/g, content)
      .replace(/\{\{id\}\}/g, node.id || '')
      .replace(/\{\{action\}\}/g, node.action || '')
      .replace(/class="\s+/g, 'class="')
      .replace(/\s+id=""/g, '')
      .replace(/\s+for=""/g, '');
  }

  // No component: transparent wrapper (page-main) or generic fallback.
  if (node.type === 'page-main') return childHtml;

  const idAttr = node.id ? ` id="${node.id}"` : '';
  return `<div class="block ${node.type}"${idAttr}>\n${childHtml}\n</div>`;
}

/* ------------------------------------------------------------------ */
/* Per-block markers                                                  */
/* ------------------------------------------------------------------ */

function blockKey(node, counters) {
  if (node.id) return `${node.type}:${node.id}`;
  const n = counters.get(node.type) || 0;
  counters.set(node.type, n + 1);
  return `${node.type}:${n}`;
}

function renderRegion(children, existing) {
  const counters = new Map();
  const parts = [];

  let callouts = [];
  const flushCallouts = () => {
    if (!callouts.length) return;
    const inner = callouts.map((c) => c.html).join('\n');
    const key = 'terms';
    const prev = existing.get(key);
    const html = mergeBlockHtml(prev, `<div id="terms" tabindex="0" class="agreement">\n${inner}\n</div>`);
    parts.push(`<!-- block:start ${key} -->\n${html}\n<!-- block:end -->`);
    callouts = [];
  };

  const emit = (node) => {
    const key = blockKey(node, counters);
    const html = renderNode(node);
    const prev = existing.get(key);
    const merged = mergeBlockHtml(prev, html);
    return `<!-- block:start ${key} -->\n${merged}\n<!-- block:end -->`;
  };

  for (const child of children) {
    if (child.type === 'markdown' && child.text.trim() === '') continue;
    if (child.type === 'callout') {
      callouts.push({ ...child, html: emit(child) });
    } else {
      flushCallouts();
      parts.push(emit(child));
    }
  }
  flushCallouts();
  return parts.join('\n');
}

function readExistingBlocks(page) {
  const map = new Map();
  const re = /<!-- block:start ([\s\S]*?) -->\n?([\s\S]*?)\n?<!-- block:end -->/g;
  let m;
  while ((m = re.exec(page)) !== null) map.set(m[1].trim(), m[2]);
  return map;
}

/* ------------------------------------------------------------------ */
/* Assemble                                                           */
/* ------------------------------------------------------------------ */

function replaceRegion(page, name, body) {
  const [start, end] = REGIONS[name];
  const s = page.indexOf(start);
  const e = page.indexOf(end);
  if (s === -1 || e === -1 || e < s) {
    throw new Error(`Could not find ${start} / ${end} in ${TARGET}`);
  }
  return page.slice(0, s + start.length) + '\n' + body + '\n' + page.slice(e);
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

function build() {
  const blocksJson = loadBlocks();
  const markdown = fs.readFileSync(SOURCE, 'utf8');
  const tree = parseTree(markdown);

  const page = fs.readFileSync(TARGET, 'utf8');
  const existing = readExistingBlocks(page);

  const headerNodes = tree.children.filter((c) => c.type === 'site-header');
  const footerNodes = tree.children.filter((c) => c.type === 'site-footer');
  const mainNodes = tree.children.filter((c) => c.type !== 'site-header' && c.type !== 'site-footer');

  const header = renderRegion(headerNodes, existing);
  const main = renderRegion(mainNodes, existing);
  const footer = renderRegion(footerNodes, existing);

  let next = page;
  next = replaceRegion(next, 'header', header);
  next = replaceRegion(next, 'main', main);
  next = replaceRegion(next, 'footer', footer);

  if (next !== page) {
    fs.writeFileSync(TARGET, next, 'utf8');
    console.log(`Built ${path.relative(ROOT, TARGET)}`);
  } else {
    console.log('No changes.');
  }

  syncPlugin(blocksJson);
}

build();

if (process.argv.includes('--watch')) {
  console.log(`Watching ${path.relative(ROOT, SOURCE)} ...`);
  fs.watch(SOURCE, { persistent: true }, () => {
    try { build(); } catch (err) { console.error(err.message); }
  });
}
