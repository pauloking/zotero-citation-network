/**
 * Citation Network Visualizer Plugin for Zotero 7/8/9
 */

var CitationNetworkPlugin = class CitationNetworkPlugin {
  constructor() {
    this.id = null;
    this.version = null;
    this.rootURI = null;
  }

  init({ id, version, rootURI }) {
    this.id = id;
    this.version = version;
    this.rootURI = rootURI;
  }

  addToAllWindows() {
    const windows = Zotero.getMainWindows();
    for (const win of windows) {
      this.addToWindow(win);
    }
  }

  addToWindow(window) {
    const doc = window.document;
    const menuIcon = `${this.rootURI}content/icons/favicon.png`;

    const menuitem = doc.createXULElement("menuitem");
    menuitem.id = "citation-network-visualizer";
    menuitem.setAttribute("label", "Citation Network Visualizer");
    menuitem.setAttribute("image", menuIcon);
    menuitem.addEventListener("command", () => this.openVisualization());

    const popup = doc.querySelector("#menu_ToolsPopup");
    if (popup) {
      popup.appendChild(menuitem);
    }
  }

  removeFromWindow(window) {
    const menuItem = window.document.getElementById("citation-network-visualizer");
    if (menuItem) menuItem.remove();
  }

  removeFromAllWindows() {
    const windows = Zotero.getMainWindows();
    for (const win of windows) {
      this.removeFromWindow(win);
    }
  }

  async openVisualization() {
    try {
      Zotero.debug("CitationNetwork: openVisualization called");
      const items = await this.getSelectedItems();
      Zotero.debug(`CitationNetwork: Found ${items.length} items`);
      if (items.length === 0) {
        Zotero.alert(null, "Citation Network", "No items selected. Please select items in your library.");
        return;
      }
      const networkData = await this.analyzeCitations(items);
      Zotero.debug(`CitationNetwork: Got ${networkData.nodes.length} nodes, ${networkData.edges.length} edges`);
      this.openNetworkWindow(networkData);
    } catch (e) {
      Zotero.debug(`CitationNetwork ERROR: ${e.message}\n${e.stack}`);
    }
  }

  async getSelectedItems() {
    const pane = Zotero.getActiveZoteroPane();
    if (!pane) return [];
    const items = pane.getSelectedItems();
    if (items && items.length > 0) {
      return items.filter(item => item && item.isRegularItem && item.isRegularItem());
    }
    // 如果没选中任何 item，返回当前 collection 的所有 items
    const collectionTreeRow = pane.collectionTreeRow;
    if (collectionTreeRow) {
      const itemIDs = await collectionTreeRow.getItems();
      if (itemIDs && itemIDs.length > 0) {
        const allItems = await Zotero.Items.getAsync(itemIDs);
        return allItems.filter(item => item.isTopLevelItem && item.isRegularItem());
      }
    }
    return [];
  }

  async analyzeCitations(items) {
    const nodes = [];
    const edges = [];
    const doiMap = new Map();

    for (const item of items) {
      const doi = item.getField("DOI");
      const title = item.getField("title");
      const year = item.getField("date");
      const authors = item.getCreators()
        .map(c => `${c.lastName} ${c.firstName}`)
        .join(", ");

      nodes.push({
        id: item.id,
        label: title.substring(0, 50) + (title.length > 50 ? "..." : ""),
        fullTitle: title,
        authors,
        year,
        doi,
        type: "local",
      });

      if (doi) {
        doiMap.set(doi.toUpperCase(), item.id);
      }
    }

    const dois = [...doiMap.keys()];
    if (dois.length > 0) {
      const externalCitations = await this.fetchSemanticScholarData(dois);
      for (const citation of externalCitations) {
        const sourceId = doiMap.get(citation.citingDOI?.toUpperCase());
        const targetId = doiMap.get(citation.citedDOI?.toUpperCase());
        if (sourceId && targetId) {
          edges.push({
            id: `edge-${sourceId}-${targetId}`,
            source: sourceId,
            target: targetId,
            type: "citation",
          });
        }
      }
    }

    const localEdges = await this.extractLocalCitations(items, doiMap);
    edges.push(...localEdges);
    const uniqueEdges = this.deduplicateEdges(edges);
    return { nodes, edges };
  }

  async fetchSemanticScholarData(dois) {
    const citations = [];
    const batchSize = 10;
    const delay = 1000;

    for (let i = 0; i < dois.length; i += batchSize) {
      const batch = dois.slice(i, i + batchSize);
      try {
        const response = await fetch(
          `https://api.semanticscholar.org/graph/v1/paper/DOI:${batch[0]}?fields=citations.externalIds,references.externalIds`,
          { headers: { "Accept": "application/json" } }
        );
        if (response.ok) {
          const data = await response.json();
          if (data.citations) {
            for (const cited of data.citations) {
              if (cited.externalIds?.DOI) {
                citations.push({ citingDOI: batch[0], citedDOI: cited.externalIds.DOI });
              }
            }
          }
          if (data.references) {
            for (const ref of data.references) {
              if (ref.externalIds?.DOI) {
                citations.push({ citingDOI: ref.externalIds.DOI, citedDOI: batch[0] });
              }
            }
          }
        }
      } catch (error) {
        Zotero.debug(`CitationNetwork: API error: ${error.message}`);
      }
      if (i + batchSize < dois.length) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    return citations;
  }

  async extractLocalCitations(items, doiMap) {
    // Zotero.Related is not available in Zotero 9
    return [];
  }

  deduplicateEdges(edges) {
    const seen = new Set();
    return edges.filter(edge => {
      const key = `${edge.source}-${edge.target}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  openNetworkWindow(networkData) {
    const win = Zotero.getMainWindow();
    // 读取可视化 HTML 模板
    const xhr = new XMLHttpRequest();
    xhr.open("GET", this.rootURI + "content/visualizer/visualization.html", false);
    xhr.send();
    let html = xhr.responseText;
    // 替换相对路径为绝对路径
    html = html.replace("../vendor/", this.rootURI + "content/vendor/");
    // 注入数据
    const dataScript = "\nwindow._citationNetworkData = " + JSON.stringify(networkData) + ";\n";
    html = html.replace("// 从全局变量读取数据", dataScript + "    // 从全局变量读取数据");
    // 打开新窗口并写入 HTML
    const newWin = win.openDialog(
      "about:blank",
      "citation-network-viz",
      "chrome,width=1000,height=700,resizable=yes"
    );
    newWin.addEventListener("load", () => {
      newWin.document.open();
      newWin.document.write(html);
      newWin.document.close();
    });
  }
};

// 实例化并挂到 Zotero 对象上
Zotero.CitationNetwork = new CitationNetworkPlugin();
