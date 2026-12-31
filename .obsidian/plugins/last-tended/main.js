/* Last Tended
 *
 * Watches a list of folders and stamps a frontmatter property (default
 * "last-tended") with today's date the first time a note in one of those
 * folders is edited in a session. Further edits in the same session do not
 * rewrite the property; closing the note and reopening it starts a new
 * session. If the property already holds today's value, nothing is written.
 *
 * Settings:
 *   - folders:  list of vault folders to watch (a folder includes its
 *               subfolders). Add as many as you like.
 *   - property: frontmatter key to update (default "last-tended").
 *   - format:   date format (default "YYYY-MM-DD"; also supports
 *               "YYYY-MM-DD HH:mm" and "YYYY-MM-DDTHH:mm:ss").
 */

const { Plugin, PluginSettingTab, Setting, Notice, moment } = require('obsidian');

const DEFAULT_SETTINGS = {
  folders: ['pages'],
  property: 'last-tended',
  format: 'YYYY-MM-DD',
};

class LastTendedPlugin extends Plugin {
  async onload() {
    await this.loadSettings();

    this.addSettingTab(new LastTendedSettingTab(this.app, this));

    // Files stamped in the current editing session (reset when the note closes).
    this.sessionStamped = new Set();

    this.registerEvent(
      this.app.vault.on('modify', (file) => {
        if (!this.shouldWatch(file)) return;
        if (this.sessionStamped.has(file.path)) return;
        this.stamp(file);
      })
    );

    // When a note is closed, forget that it was stamped so reopening it
    // starts a fresh session.
    this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.pruneSession()));
    this.registerEvent(this.app.workspace.on('layout-change', () => this.pruneSession()));

    this.addCommand({
      id: 'stamp-current-note',
      name: 'Stamp current note',
      editorCallback: async (editor, view) => {
        const file = view.file;
        if (!file) return;
        await this.stamp(file, true);
      },
    });
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    if (!Array.isArray(this.settings.folders)) this.settings.folders = [];
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  shouldWatch(file) {
    if (!file || file.extension !== 'md') return false;
    const folders = (this.settings.folders || []).map(normalizeFolder).filter(Boolean);
    if (!folders.length) return false;
    const path = file.path;
    return folders.some((folder) => path === `${folder}.md` || path.startsWith(`${folder}/`));
  }

  pruneSession() {
    const open = new Set();
    this.app.workspace.getLeavesOfType('markdown').forEach((leaf) => {
      const file = leaf.view && leaf.view.file;
      if (file) open.add(file.path);
    });
    for (const path of [...this.sessionStamped]) {
      if (!open.has(path)) this.sessionStamped.delete(path);
    }
  }

  async stamp(file, notify = false) {
    if (!file || file.extension !== 'md') return;
    const property = (this.settings.property || 'last-tended').trim();
    if (!property) return;
    const value = moment().format(this.settings.format || 'YYYY-MM-DD');

    // Mark this session as stamped before writing so the modify event caused
    // by the write itself is ignored.
    this.sessionStamped.add(file.path);

    // If the property already has today's value, don't rewrite the file.
    const cache = this.app.metadataCache.getFileCache(file);
    const current = cache && cache.frontmatter ? cache.frontmatter[property] : undefined;
    if (String(current) === String(value) && !notify) return;

    try {
      await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
        frontmatter[property] = value;
      });
      if (notify) new Notice(`Updated ${property}: ${value}`);
    } catch (err) {
      console.error('Last Tended:', err);
    }
  }
}

function normalizeFolder(folder) {
  return String(folder || '')
    .trim()
    .replace(/^\/+|\/+$/g, '');
}

class LastTendedSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: 'last-tended' });
    containerEl.createEl('p', {
      text:
        'Automatically updates a frontmatter property on notes in the folders you choose. ' +
        'When you start editing a note inside a watched folder, the property is set to today\'s date. ' +
        'It is written once per editing session, not on every save — closing and reopening the note ' +
        'starts a new session. A watched folder includes all of its subfolders.',
    });

    containerEl.createEl('h3', { text: 'Watched folders' });

    const folders = this.plugin.settings.folders || [];
    folders.forEach((folder, index) => {
      new Setting(containerEl)
        .setName(`Folder ${index + 1}`)
        .setDesc('Vault folder to watch, including subfolders (e.g. pages).')
        .addText((text) =>
          text
            .setPlaceholder('pages')
            .setValue(folder)
            .onChange(async (value) => {
              this.plugin.settings.folders[index] = value;
              await this.plugin.saveSettings();
            })
        )
        .addExtraButton((button) =>
          button
            .setIcon('trash')
            .setTooltip('Remove folder')
            .onClick(async () => {
              this.plugin.settings.folders.splice(index, 1);
              await this.plugin.saveSettings();
              this.display();
            })
        );
    });

    new Setting(containerEl)
      .setName('Add folder')
      .setDesc('Add another folder to watch.')
      .addButton((button) =>
        button
          .setButtonText('Add')
          .setCta()
          .onClick(async () => {
            this.plugin.settings.folders = [...(this.plugin.settings.folders || []), ''];
            await this.plugin.saveSettings();
            this.display();
          })
      );

    containerEl.createEl('h3', { text: 'Property' });

    new Setting(containerEl)
      .setName('Frontmatter property')
      .setDesc('The frontmatter key to update (default: last-tended).')
      .addText((text) =>
        text
          .setPlaceholder('last-tended')
          .setValue(this.plugin.settings.property || '')
          .onChange(async (value) => {
            this.plugin.settings.property = value.trim();
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Date format')
      .setDesc('Moment.js format. Examples: YYYY-MM-DD, YYYY-MM-DD HH:mm, YYYY-MM-DDTHH:mm:ss')
      .addText((text) =>
        text
          .setPlaceholder('YYYY-MM-DD')
          .setValue(this.plugin.settings.format || '')
          .onChange(async (value) => {
            this.plugin.settings.format = value.trim() || 'YYYY-MM-DD';
            await this.plugin.saveSettings();
          })
      );

    containerEl.createEl('h3', { text: 'How to use' });
    containerEl.createEl('ul', {}, (ul) => {
      ul.createEl('li', { text: 'Add one or more folders above (e.g. pages). Subfolders are included.' });
      ul.createEl('li', { text: 'Start editing a note in a watched folder — its last-tended property is set to today\'s date once for that session.' });
      ul.createEl('li', { text: 'Further saves in the same session do not rewrite it. Close and reopen the note to start a new session.' });
      ul.createEl('li', { text: 'Run the command "Last Tended: Stamp current note" to update the open note manually.' });
      ul.createEl('li', { text: 'Remove a folder with the trash button to stop watching it.' });
    });
  }
}

module.exports = LastTendedPlugin;
