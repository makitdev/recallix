# Recallix: Mirroring a Custom Note Format into a Markdown Knowledge Vault

**Author:** Sriram, BE Cybersecurity, Loyola Institute of Technology, Chennai
**Status:** Draft technical report (not peer reviewed)

## Abstract
Obsidian works mainly with Markdown, so content kept in a custom file type is not part of its note graph or text search by default. This report describes Recallix, a prototype plugin that renders `.sri` files and keeps a Markdown copy of each in the vault.

## 1. Problem
A custom format can add its own syntax, but risks locking notes into one tool. The goal is to allow a custom extension while keeping every note readable as plain Markdown.

## 2. Design
A `.sri` file is Markdown with one added construct, the `:::html` block. The plugin:
1. registers a view for the `.sri` extension;
2. converts `.sri` text to Markdown, removing HTML markers and blank lines inside HTML blocks;
3. listens for create, modify, rename and delete events;
4. writes the result to `Second Memory/<source path>.md`, recording the source in front matter.

Sync jobs run one at a time. A note lacking the plugin's front matter is never overwritten.

## 3. Testing
An automated script with a simulated vault checks that a note is created, updated and removed, and that a `:::html` line inside a code fence is left unchanged. Behaviour inside the Obsidian application, performance and usability have not been evaluated.

## 4. Security considerations
Imported files are untrusted input. HTML and remote resources can carry risk, including tracking through remote images. The prototype relies on Obsidian's renderer for HTML filtering.

## 5. Limitations and future work
Synchronisation is one-way. Future work: sanitising HTML in the plugin, an option to block remote resources, importing from folders outside the vault, and testing with large vaults.

## References
- Obsidian developer documentation: https://docs.obsidian.md
