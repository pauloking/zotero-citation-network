var chromeHandle;

function install(data, reason) {}

async function startup({ id, version, resourceURI, rootURI }, reason) {
  var aomStartup = Components.classes[
    "@mozilla.org/addons/addon-manager-startup;1"
  ].getService(Components.interfaces.amIAddonManagerStartup);
  var manifestURI = Services.io.newURI(rootURI + "manifest.json");
  chromeHandle = aomStartup.registerChrome(manifestURI, [
    ["content", "citation-network", rootURI + "content/"],
  ]);

  const ctx = { rootURI };
  ctx._globalThis = ctx;

  Services.scriptloader.loadSubScript(
    `${rootURI}/content/scripts/zoterotag.js`,
    ctx,
  );

  Zotero.CitationNetwork.init({ id, version, rootURI });
  Zotero.CitationNetwork.addToAllWindows();
}

async function onMainWindowLoad({ window }, reason) {
  Zotero.CitationNetwork?.addToWindow(window);
}

async function onMainWindowUnload({ window }, reason) {
  Zotero.CitationNetwork?.removeFromWindow(window);
}

async function shutdown({ id, version, resourceURI, rootURI }, reason) {
  if (reason === APP_SHUTDOWN) {
    return;
  }

  Zotero.CitationNetwork?.removeFromAllWindows();
  Zotero.CitationNetwork = undefined;

  if (chromeHandle) {
    chromeHandle.destruct();
    chromeHandle = null;
  }
}

async function uninstall(data, reason) {}
