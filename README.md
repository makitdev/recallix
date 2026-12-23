# Recallix

An early prototype Obsidian plugin that opens `.sri` files and mirrors each one into a Markdown note under `Second Memory/`.

## Format
A `.sri` file is Markdown, plus rendered HTML between a `:::html` line and a `:::` line. See `sample.sri`.

## Install
1. Copy `main.js`, `manifest.json` and `styles.css` into `<vault>/.obsidian/plugins/recallix/`.
2. Restart Obsidian and enable **Recallix** under Community plugins.
3. Copy `sample.sri` into your vault.

## Test
    node test.js

The test uses a simulated vault. It does not replace testing inside Obsidian.

## Security
Only open `.sri` files you trust. HTML is passed to Obsidian's renderer; this plugin adds no sanitising of its own. Remote images load from their servers, which can reveal your IP address.

## Limitations
- Only files inside the vault are synced.
- Edits to mirrored notes are overwritten at the next sync.
- A `.sri` file deleted while the plugin is off leaves its mirrored note behind.

## License
MIT
