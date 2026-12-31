/* Build the portal agreement page.
 *
 * Reads  pages/portal/Index ~ Entanglement Agreement.md
 * Writes the generated markup into site/www-portal/index.html
 * between the BUILD:START / BUILD:END markers.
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
const TARGET = path.join(ROOT, 'site', 'www-portal', 'index.html');
const START = '<!-- BUILD:START -->';
const END = '<!-- BUILD:END -->';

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

function renderInline(node) {
  if (node.type === 'markdown') {
    const lines = node.text.split('\n').map((l) => l.trim()).filter(Boolean);
    return lines.map(escapeHtml).join('<br>\n');
  }
  if (node.type === 'input' && node.children.length) {
    const input = renderNode({ ...node, children: [] }, true);
    const text = node.children.map(renderInline).join(' ');
    return `${input} ${text}`;
  }
  return renderNode(node, true);
}

function renderNode(node, inlineChildren = false) {
  if (node.type === 'root') {
    const parts = [];
    let callouts = [];
    const flushCallouts = () => {
      if (!callouts.length) return;
      parts.push(`<div id="terms" tabindex="0" class="agreement">\n${callouts.map((c) => renderNode(c)).join('\n')}\n</div>`);
      callouts = [];
    };
    for (const child of node.children) {
      if (child.type === 'callout') {
        callouts.push(child);
      } else if (child.type === 'markdown' && child.text.trim() === '') {
        continue;
      } else {
        flushCallouts();
        parts.push(renderNode(child));
      }
    }
    flushCallouts();
    return parts.join('\n');
  }
  if (node.type === 'markdown') {
    return parseBlocks(node.text);
  }

  const childHtml = node.children
    .map((c) => (inlineChildren ? renderInline(c) : renderNode(c)))
    .join('\n');
  const idAttr = node.id ? ` id="${node.id}"` : '';
  const extraAttrs = Object.entries(node.attrs || {})
    .filter(([k]) => k !== 'id')
    .map(([k, v]) => ` ${k}="${v}"`)
    .join('');
  const cls = node.attrs && node.attrs.class ? node.attrs.class : node.type;

  switch (node.type) {
    case 'callout': {
      const calloutCls = node.id ? `${node.id} callout sleek-border` : 'callout sleek-border';
      return `<section class="${calloutCls}"${idAttr}>\n${childHtml}\n</section>`;
    }
    case 'form': {
      const action = node.action ? ` action="${node.action}"` : '';
      return `<form${action}>\n${childHtml}\n</form>`;
    }
    case 'label': {
      const forId = node.id ? ` for="${node.id}"` : '';
      const inner = node.children.map((c) => renderInline(c)).join(' ');
      return `<label class="accept"${forId}>${inner}</label>`;
    }
    case 'input': {
      const id = node.id ? ` id="${node.id}"` : '';
      return `<input type="checkbox"${id} required disabled>`;
    }
    case 'button': {
      const inner = node.children.map((c) => renderInline(c)).join('\n');
      return `<button class="glowing-button" type="submit"${idAttr}>${inner}</button>`;
    }
    default: {
      return `<div class="block ${cls}"${idAttr}${extraAttrs}>\n${childHtml}\n</div>`;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Assemble                                                           */
/* ------------------------------------------------------------------ */

function build() {
  const markdown = fs.readFileSync(SOURCE, 'utf8');
  const tree = parseTree(markdown);
  const body = renderNode(tree);

  const page = fs.readFileSync(TARGET, 'utf8');
  const start = page.indexOf(START);
  const end = page.indexOf(END);
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`Could not find ${START} / ${END} markers in ${TARGET}`);
  }

  const before = page.slice(0, start + START.length);
  const after = page.slice(end);
  const next = `${before}\n${body}\n${after}`;

  if (next !== page) {
    fs.writeFileSync(TARGET, next, 'utf8');
    console.log(`Built ${path.relative(ROOT, TARGET)}`);
  } else {
    console.log('No changes.');
  }
}

build();

if (process.argv.includes('--watch')) {
  console.log(`Watching ${path.relative(ROOT, SOURCE)} ...`);
  fs.watch(SOURCE, { persistent: true }, () => {
    try { build(); } catch (err) { console.error(err.message); }
  });
}
