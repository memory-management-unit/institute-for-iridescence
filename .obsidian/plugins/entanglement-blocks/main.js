/* Entanglement Blocks
 *
 * Autocomplete for the ": : :" block markers used by build.js.
 * Typing ": : : " at the start of a line opens a suggestion list of block
 * types. Choosing one inserts its template and puts the cursor where
 * {{CURSOR}} was.
 *
 * Block types and templates live in data.json so they can be changed
 * without editing this file.
 */

const { Plugin, EditorSuggest, SuggestModal, Notice } = require('obsidian');

const DEFAULT_BLOCKS = [
  {
    type: 'callout',
    description: 'Callout section (renders as <section class="… callout sleek-border">)',
    template: ': : : callout <!-- id="section" -->\n## Section\n\n{{CURSOR}}\n: : :',
  },
  {
    type: 'form',
    description: 'Form with accept checkbox and continue button',
    template:
      ': : : form <!-- action="dashboard.html" -->\n' +
      '\t: : : label <!-- id="accept" -->\n' +
      '\t\t: : : input <!-- id="accept" -->\n' +
      '\t\tI accept\n' +
      '\t\t: : :\n' +
      '\t: : :\n' +
      '\t: : : button <!-- id="continue" -->\n' +
      '\tContinue\n' +
      '\t: : :\n' +
      ': : :',
  },
  {
    type: 'label',
    description: 'Label wrapping an input',
    template: ': : : label <!-- id="accept" -->\n\t{{CURSOR}}\n: : :',
  },
  {
    type: 'input',
    description: 'Checkbox input (void element)',
    template: ': : : input <!-- id="accept" -->\n{{CURSOR}}\n: : :',
  },
  {
    type: 'button',
    description: 'Submit button',
    template: ': : : button <!-- id="continue" -->\nContinue\n: : :',
  },
];

const TRIGGER = /^(\s*)(?::\s*){3}\s*([a-zA-Z-]*)$/;

class BlockSuggest extends EditorSuggest {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
  }

  onTrigger(cursor, editor) {
    const line = editor.getLine(cursor.line);
    const before = line.slice(0, cursor.ch);
    const match = before.match(TRIGGER);
    if (!match) return null;
    return {
      start: { line: cursor.line, ch: 0 },
      end: cursor,
      query: match[2].toLowerCase(),
      indent: match[1],
    };
  }

  getSuggestions(context) {
    const q = context.query;
    return this.plugin.blocks.filter((b) => !q || b.type.toLowerCase().startsWith(q));
  }

  renderSuggestion(block, el) {
    const wrap = el.createDiv({ cls: 'entanglement-block-suggestion' });
    wrap.createSpan({ cls: 'eb-type', text: block.type });
    if (block.description) wrap.createSpan({ cls: 'eb-desc', text: block.description });
  }

  selectSuggestion(block) {
    const ctx = this.context;
    if (!ctx) return;
    const editor = this.editor;
    const indent = ctx.indent || '';
    const text = block.template
      .split('\n')
      .map((line) => (line ? indent + line : line))
      .join('\n');
    const cursorOffset = text.indexOf('{{CURSOR}}');
    const clean = text.replace('{{CURSOR}}', '');

    editor.replaceRange(clean, ctx.start, ctx.end);

    // Put the cursor where {{CURSOR}} was, or at the end of the inserted text.
    const pos = cursorOffset === -1 ? clean.length : cursorOffset;
    const inserted = clean.slice(0, pos).split('\n');
    const line = ctx.start.line + inserted.length - 1;
    const ch = inserted[inserted.length - 1].length;
    editor.setCursor({ line, ch });
  }
}

class BlockPickerModal extends SuggestModal {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
    this.setPlaceholder('Pick a block type…');
  }

  getSuggestions(query) {
    const q = query.toLowerCase();
    return this.plugin.blocks.filter((b) => !q || b.type.toLowerCase().includes(q));
  }

  renderSuggestion(block, el) {
    el.createDiv({ text: block.type });
    if (block.description) el.createDiv({ cls: 'eb-desc', text: block.description });
  }

  onChooseSuggestion(block) {
    const editor = this.plugin.app.workspace.activeEditor?.editor;
    if (!editor) {
      new Notice('No active editor');
      return;
    }
    const cursor = editor.getCursor();
    const indent = (editor.getLine(cursor.line).match(/^\s*/) || [''])[0];
    const text = block.template
      .split('\n')
      .map((line) => (line ? indent + line : line))
      .join('\n');
    const cursorOffset = text.indexOf('{{CURSOR}}');
    const clean = text.replace('{{CURSOR}}', '');
    editor.replaceRange(clean, cursor);
    const pos = cursorOffset === -1 ? clean.length : cursorOffset;
    const inserted = clean.slice(0, pos).split('\n');
    editor.setCursor({
      line: cursor.line + inserted.length - 1,
      ch: inserted[inserted.length - 1].length,
    });
  }
}

class EntanglementBlocksPlugin extends Plugin {
  async onload() {
    const saved = (await this.loadData()) || {};
    this.blocks = Array.isArray(saved.blocks) && saved.blocks.length ? saved.blocks : DEFAULT_BLOCKS;

    this.registerEditorSuggest(new BlockSuggest(this));

    this.addCommand({
      id: 'insert-block',
      name: 'Insert block',
      editorCallback: () => {
        new BlockPickerModal(this).open();
      },
    });
  }
}

module.exports = EntanglementBlocksPlugin;
