const { Plugin, TextFileView, MarkdownRenderer, TFile, Notice, normalizePath } = require("obsidian");

const VIEW = "sri-view";
const FOLDER = "Second Memory";

// .sri = Markdown + ":::html ... :::" blocks
function sriToMarkdown(src) {
  const out = [];
  let inHtml = false, fence = null;
  for (const line of src.split(/\r?\n/)) {
    const f = line.match(/^\s*(`{3,}|~{3,})/);
    if (!inHtml && f) {
      if (!fence) fence = f[1];
      else if (f[1][0] === fence[0] && f[1].length >= fence.length) fence = null;
    }
    if (!fence && !inHtml && line.trim() === ":::html") { inHtml = true; out.push(""); continue; }
    if (inHtml && line.trim() === ":::") { inHtml = false; out.push(""); continue; }
    // a blank line would end an HTML block in Markdown, so drop it
    if (inHtml && !line.trim()) continue;
    out.push(line);
  }
  return out.join("\n");
}

class SriView extends TextFileView {
  constructor(leaf) {
    super(leaf);
    this.editing = false;
    this.data = "";
    this.button = this.addAction("pencil", "Edit / Preview", () => {
      this.editing = !this.editing;
      this.draw();
    });
  }
  getViewType() { return VIEW; }
  getDisplayText() { return this.file ? this.file.basename : "SRI"; }
  getViewData() { return this.data; }
  setViewData(data) { this.data = data; this.draw(); }
  clear() { this.data = ""; this.contentEl.empty(); }
  draw() {
    this.contentEl.empty();
    if (this.editing) {
      const box = this.contentEl.createEl("textarea", { cls: "sri-editor" });
      box.value = this.data;
      box.addEventListener("input", () => { this.data = box.value; this.requestSave(); });
    } else {
      const el = this.contentEl.createDiv({ cls: "markdown-rendered sri-preview" });
      MarkdownRenderer.render(this.app, sriToMarkdown(this.data), el, this.file ? this.file.path : "", this);
    }
  }
}

module.exports = class SriPlugin extends Plugin {
  async onload() {
    this.queue = Promise.resolve();
    this.registerView(VIEW, (leaf) => new SriView(leaf));
    this.registerExtensions(["sri"], VIEW);
    this.addCommand({ id: "sync-all", name: "Sync all .sri files", callback: () => this.syncAll() });

    this.app.workspace.onLayoutReady(() => {
      const isSri = (f) => f instanceof TFile && f.extension === "sri";
      this.registerEvent(this.app.vault.on("create", (f) => isSri(f) && this.run(() => this.sync(f))));
      this.registerEvent(this.app.vault.on("modify", (f) => isSri(f) && this.run(() => this.sync(f))));
      this.registerEvent(this.app.vault.on("delete", (f) => isSri(f) && this.run(() => this.remove(f.path))));
      this.registerEvent(this.app.vault.on("rename", (f, old) => {
        if (old.endsWith(".sri")) this.run(() => this.remove(old));
        if (isSri(f)) this.run(() => this.sync(f));
      }));
      this.syncAll();
    });
  }

  // one job at a time, so fast saves do not collide
  run(job) {
    this.queue = this.queue.then(job).catch((e) => { console.error(e); new Notice("SRI sync failed: " + e.message); });
    return this.queue;
  }

  syncAll() {
    for (const f of this.app.vault.getFiles()) if (f.extension === "sri") this.run(() => this.sync(f));
  }

  mirrorPath(sriPath) { return normalizePath(`${FOLDER}/${sriPath}.md`); }

  async ensureFolder(path) {
    const parts = path.split("/").slice(0, -1);
    for (let i = 1; i <= parts.length; i++) {
      const dir = parts.slice(0, i).join("/");
      if (!this.app.vault.getAbstractFileByPath(dir)) await this.app.vault.createFolder(dir);
    }
  }

  async sync(file) {
    const body = sriToMarkdown(await this.app.vault.read(file));
    const note = `---\nsri_source: ${JSON.stringify(file.path)}\n---\n\n${body}\n`;
    const path = this.mirrorPath(file.path);
    const old = this.app.vault.getAbstractFileByPath(path);
    if (!old) {
      await this.ensureFolder(path);
      await this.app.vault.create(path, note);
      return;
    }
    const current = await this.app.vault.read(old);
    // never overwrite a note this plugin did not create
    if (!current.startsWith("---\nsri_source:")) throw new Error(path + " already exists");
    if (current !== note) await this.app.vault.modify(old, note);
  }

  async remove(sriPath) {
    const note = this.app.vault.getAbstractFileByPath(this.mirrorPath(sriPath));
    if (note && (await this.app.vault.read(note)).startsWith("---\nsri_source:")) {
      await this.app.fileManager.trashFile(note);
    }
  }
};
