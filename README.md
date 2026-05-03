# Citation Network Visualizer for Zotero

A Zotero plugin that visualizes citation relationships between papers in your library using Semantic Scholar API and Cytoscape.js.

## Features

- Analyze citation relationships between papers in your Zotero library
- Fetch external citation data from Semantic Scholar API
- Interactive network visualization with Cytoscape.js
- Multiple layout options (Force Directed, Circle, Concentric, Hierarchical)
- Click nodes to see paper details (title, authors, year, DOI)
- Export network data as JSON

## Compatibility

- Zotero 7.0 - 9.x
- Tested on Zotero 9.0.2 (macOS ARM64)

## Installation

1. Download the latest `.xpi` file from [Releases](../../releases)
2. In Zotero: Tools → Add-ons → ⚙️ → Install Add-on From File
3. Select the downloaded `.xpi` file
4. Restart Zotero

## Usage

1. Select one or more papers in your Zotero library
2. Go to Tools → Citation Network Visualizer
3. Wait for the analysis (Semantic Scholar API queries)
4. A new window will open showing the citation network graph

## How It Works

### Local Analysis
The plugin extracts metadata (title, authors, year, DOI) from selected papers.

### External Data (Semantic Scholar)
For papers with DOIs, the plugin queries the Semantic Scholar API to find:
- Papers that cite your papers
- Papers that your papers cite

### Visualization
The network is rendered using Cytoscape.js with:
- Red nodes: papers in your library
- Edges: citation relationships
- Click any node to see details in the sidebar

## Development

### Project Structure

```
zotero-citation-network/
├── manifest.json              # Plugin metadata
├── bootstrap.js               # Plugin lifecycle (startup/shutdown)
├── src/
│   ├── plugin.js              # Main plugin logic
│   └── visualization.html     # Network visualization UI
├── content/
│   ├── vendor/
│   │   ├── cytoscape.min.js
│   │   └── cytoscape-cose-bilkent.js
│   ├── icons/
│   └── scripts/
├── locale/
│   └── en-US/
│       └── citationNetwork.ftl
└── skin/
```

### Building

```bash
cd /tmp/build
cp ~/zotero-citation-network/src/plugin.js content/scripts/zoterotag.js
cp ~/zotero-citation-network/src/visualization.html content/visualizer/visualization.html
cp ~/zotero-citation-network/bootstrap.js .
zip -r citation-network.xpi manifest.json bootstrap.js content/ locale/
```

### Key Zotero 9 Plugin Notes

- `ChromeUtils.import()` is removed — use `Services` directly
- `Zotero.getActiveCollection()` is removed — use `Zotero.getActiveZoteroPane().getSelectedItems()`
- `Zotero.Related` is removed
- Menu popup ID is `#menu_ToolsPopup` (not `#menu_Tools`)
- `loadSubScript` with context creates a sandbox — register on `Zotero` global

See [SKILL.md](https://github.com/pauloking/zotero-citation-network/blob/main/SKILL.md) for detailed development notes.

## API Rate Limits

Semantic Scholar API:
- 100 requests per 5 minutes (unauthenticated)
- 1 request per second recommended

## License

MIT License
