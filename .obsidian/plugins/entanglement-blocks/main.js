/* Entanglement Blocks
 *
 * Slot blocks for the portal copy decks.
 *
 * 1. Autocomplete: typing ":::" at the start of a line offers one generic
 *    block template (": : :\n\n:::" with the cursor on the name line).
 *    Type the slot name yourself — the build matches it to data-slot="name"
 *    in the page HTML.
 *
 * 2. Folding: every ::: name ... ::: pair can be collapsed from the editor
 *    gutter like a heading. Nested blocks fold independently.
 *
 * 3. Command "Insert slot block" inserts the generic block at the cursor.
 */

const { Plugin, EditorSuggest, Editor, Notice } = require('obsidian');
const { foldService } = require('@codemirror/language');

const TRIGGER = /^(\s*):::\s*([a-zA-Z0-9_-]*)$/;

/* ------------------------------------------------------------------ */
/* Autocomplete: generic block                                         */
/* ------------------------------------------------------------------ */

class SlotSuggest extends EditorSuggest {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
    this.storedContext = null;
    this.suppressLine = null;
  }

  onTrigger(cursor, editor) {
    // Don't reopen the popup on the line we just inserted into.
    if (this.suppressLine !== null && cursor.line === this.suppressLine) return null;
    this.suppressLine = null;

    const line = editor.getLine(cursor.line);
    const before = line.slice(0, cursor.ch);
    const match = before.match(TRIGGER);
    if (!match) return null;

    const context = {
      start: { line: cursor.line, ch: 0 },
      end: cursor,
      query: match[2],
      indent: match[1],
      editor,
    };
    this.storedContext = context;
    return context;
  }

  getSuggestions() {
    return [{ type: 'block', description: 'Insert a ::: slot block' }];
  }

  renderSuggestion(item, el) {
    el.createDiv({ text: '::: slot block' });
    el.createDiv({ cls: 'eb-desc', text: 'Opens and closes a ::: block; type the slot name on the first line.' });
  }

  selectSuggestion() {
    const ctx = this.context || this.storedContext;
    if (!ctx) return;
    const editor = ctx.editor || this.editor;
    if (!editor) return;
    const indent = ctx.indent || '';
    const text = `${indent}::: \n\n${indent}:::`;
    editor.replaceRange(text, ctx.start, ctx.end);
    // Put the cursor on the first line, after the opening ::: and its space.
    editor.setCursor({ line: ctx.start.line, ch: indent.length + 4 });
    // Keep the popup from immediately reopening on the line we just inserted.
    this.suppressLine = ctx.start.line;
    this.storedContext = null;
  }
}

/* ------------------------------------------------------------------ */
/* Folding: ::: name ... :::                                          */
/* ------------------------------------------------------------------ */

function makeFoldExtension() {
  return foldService.of((state, lineStart, lineEnd) => {
    const doc = state.doc;
    const line = doc.lineAt(lineStart);
    const text = line.text;
    const open = text.match(/^\s*:::\s*([A-Za-z0-9_-]+)?\s*$/);
    if (!open) return null;
    const openerName = open[1] || '';

    // Walk forward, tracking nesting by marker type.
    let depth = 1;
    for (let n = line.number + 1; n <= doc.lines; n++) {
      const t = doc.line(n).text;
      const m = t.match(/^\s*:::\s*([A-Za-z0-9_-]*)\s*$/);
      if (!m) continue;
      if (m[1] === '') {
        depth--;
        if (depth === 0) {
          // Fold from the end of the opener line to the end of the closer.
          return { from: line.to, to: doc.line(n).to };
        }
      } else {
        depth++;
      }
    }
    return null;
  });
}

/* ------------------------------------------------------------------ */
/* Plugin                                                              */
/* ------------------------------------------------------------------ */

class EntanglementBlocksPlugin extends Plugin {
  async onload() {
    this.registerEditorSuggest(new SlotSuggest(this));

    this.registerEditorExtension([makeFoldExtension()]);

    this.addCommand({
      id: 'insert-slot-block',
      name: 'Insert slot block',
      editorCallback: (editor) => {
        const cursor = editor.getCursor();
        const line = editor.getLine(cursor.line);
        const indent = (line.match(/^\s*/) || [''])[0];
        const text = `${indent}:::\n\n${indent}:::`;
        editor.replaceRange(text, cursor);
        editor.setCursor({ line: cursor.line, ch: indent.length + 3 });
      },
    });
  }
}

module.exports = EntanglementBlocksPlugin;
