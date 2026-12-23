const Module = require("module"), assert = require("assert");
const files = new Map();
class TFile { constructor(p) { this.path = p; this.extension = p.split(".").pop(); } }
const stub = { Plugin: class { registerView(){} registerExtensions(){} addCommand(){} registerEvent(){} },
  TextFileView: class {}, MarkdownRenderer: {}, TFile, Notice: class { constructor(m){ throw new Error(m); } }, normalizePath: p => p };
const load = Module._load; Module._load = (n, ...a) => n === "obsidian" ? stub : load(n, ...a);
const P = require("./main.js");
const handlers = {}, folders = new Set();
const vault = { on: (e, f) => handlers[e] = f, getFiles: () => [...files.keys()].map(k => files.get(k).f),
  getAbstractFileByPath: p => files.get(p)?.f || (folders.has(p) ? {} : null),
  createFolder: async p => folders.add(p), read: async f => files.get(f.path).d,
  create: async (p, d) => files.set(p, { f: new TFile(p), d }), modify: async (f, d) => files.get(f.path).d = d };
const plugin = new P();
plugin.app = { vault, workspace: { onLayoutReady: f => f() }, fileManager: { trashFile: async f => files.delete(f.path) } };
(async () => {
  await plugin.onload();
  const f = new TFile("notes/a.sri"), m = "Second Memory/notes/a.sri.md";
  files.set(f.path, { f, d: require("fs").readFileSync("sample.sri", "utf8") });
  handlers.create(f); await plugin.queue;
  const out = files.get(m).d;
  assert(out.includes("<h3>HTML card</h3>") && !out.includes(":::") && out.includes("nmap -sV"));
  files.get(f.path).d = "changed\n```\n:::html\n```"; handlers.modify(f); await plugin.queue;
  assert(files.get(m).d.includes("```\n:::html\n```"));
  handlers.delete(f); await plugin.queue; assert(!files.has(m));
  console.log("create, update, delete: OK");
})().catch(e => { console.error(e); process.exit(1); });
