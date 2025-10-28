// Handle on-demand cleaning from popup
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.action === 'cleanNow') {
    performCacheClean().then(() => {
      sendResponse({success: true});
    }).catch(() => {
      sendResponse({success: false});
    });
    return true; // keep the message channel open for async
  }
});

// Utility: pattern matching for trusted sites (moved to top-level for reuse)
function matchesTrustedPattern(origin, pattern) {
  let regexStr = pattern.trim();
  // If pattern does not start with protocol, prepend protocol regex
  if (!/^https?:\/\//.test(regexStr)) {
    regexStr = '^https?:\/\/';
    // Handle leading wildcard subdomain
    if (pattern.startsWith('*.')) {
      regexStr += '([^.]+\.)?'; // single backslash for JS regex
      regexStr += pattern.slice(2);
    } else {
      regexStr += pattern;
    }
  } else {
    regexStr = '^' + regexStr;
  }
  // Escape dots and replace remaining * with .*
  regexStr = regexStr.replace(/\./g, '\.').replace(/\*/g, '.*');
  regexStr += '$';
  try {
    const regex = new RegExp(regexStr);
    return regex.test(origin);
  } catch {
    // fallback to substring match if regex fails
    return origin.includes(pattern);
  }
}

async function performCacheClean() {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.get({trustedSites: [], clearOptions: getDefaultOptions()}, async (data) => {
      const trustedSites = data.trustedSites || [];
      const opts = data.clearOptions || getDefaultOptions();
      if (!trustedSites || trustedSites.length === 0) {
        const globalTypes = getTypesToClear(opts, true);
        if (Object.keys(globalTypes).length > 0) {
          chrome.browsingData.remove({}, globalTypes, resolve);
        } else {
          resolve();
        }
        return;
      }
      const allOrigins = await getAllOrigins();
      const historyOrigins = await getOriginsFromHistory();
      const allPossibleOrigins = Array.from(new Set([...allOrigins, ...historyOrigins]));
      const originsToClear = allPossibleOrigins.filter(origin =>
        !trustedSites.some(site => matchesTrustedPattern(origin, site))
      );
      const filterableTypes = getTypesToClear(opts, false, true);
      const globalTypes = getTypesToClear(opts, false, false);
      let pending = 0;
      let finished = false;
      function done() { if (!finished) { finished = true; resolve(); } }
      if (Object.keys(filterableTypes).length > 0 && originsToClear.length > 0) {
        pending++;
        chrome.browsingData.remove({origins: originsToClear}, filterableTypes, () => {
          if (--pending === 0) done();
        });
      }
      if (Object.keys(globalTypes).length > 0) {
        pending++;
        chrome.browsingData.remove({}, globalTypes, () => {
          if (--pending === 0) done();
        });
      }
      if (pending === 0) done();
    });
  });
}
// background.js
// background.js
// On all windows closed, clear browsing data for all sites except trusted ones

chrome.runtime.onStartup.addListener(() => {
  // console.log('[Auto Cache Cleaner] Chrome startup detected. Attempting to clear browsing data...');
  chrome.storage.sync.get({trustedSites: [], clearOptions: getDefaultOptions()}, async (data) => {
    const trustedSites = data.trustedSites || [];
    const opts = data.clearOptions || getDefaultOptions();
  // console.log('[Auto Cache Cleaner] Trusted sites:', trustedSites);
  // console.log('[Auto Cache Cleaner] Clear options:', opts);

    // If no trusted sites, clear everything as per user options
    if (!trustedSites || trustedSites.length === 0) {
      const globalTypes = getTypesToClear(opts, true);
      if (Object.keys(globalTypes).length > 0) {
        chrome.browsingData.remove({}, globalTypes, () => {
          // console.log('[Auto Cache Cleaner] All browsing data cleared globally:', globalTypes);
        });
      }
      return;
    }

    // Otherwise, clear as per user options and scope
    // Get all origins from open tabs and history
    const allOrigins = await getAllOrigins();
    const historyOrigins = await getOriginsFromHistory();
    const allPossibleOrigins = Array.from(new Set([...allOrigins, ...historyOrigins]));
    // Enhanced debug: log which trusted pattern matches each origin
    allPossibleOrigins.forEach(origin => {
      let matched = null;
      for (const site of trustedSites) {
        if (matchesTrustedPattern(origin, site)) {
          matched = site;
          break;
        }
      }
      // if (matched) {
      //   console.log(`[Auto Cache Cleaner] Origin '${origin}' matched trusted pattern '${matched}'`);
      // } else {
      //   console.log(`[Auto Cache Cleaner] Origin '${origin}' did NOT match any trusted pattern`);
      // }
    });
    const originsToClear = allPossibleOrigins.filter(origin =>
      !trustedSites.some(site => matchesTrustedPattern(origin, site))
    );
    
  // console.log('[Auto Cache Cleaner] Origins to clear:', originsToClear);

    // Data types that support origin filtering
    const filterableTypes = getTypesToClear(opts, false, true);
    // console.log('[Auto Cache Cleaner] Filterable types (non-trusted only):', filterableTypes);
    if (Object.keys(filterableTypes).length > 0 && originsToClear.length > 0) {
      // console.log('[Auto Cache Cleaner] Removing for non-trusted origins:', originsToClear);
      chrome.browsingData.remove({origins: originsToClear}, filterableTypes, () => {
        // console.log('[Auto Cache Cleaner] Cleared for non-trusted origins:', filterableTypes);
      });
    }

    // Data types that must be cleared globally
    const globalTypes = getTypesToClear(opts, false, false);
    // Only clear globally if there is at least one type set to global
    if (Object.keys(globalTypes).length > 0) {
      // console.log('[Auto Cache Cleaner] Will clear globally for types:', globalTypes);
      chrome.browsingData.remove({}, globalTypes, () => {
        // console.log('[Auto Cache Cleaner] Cleared globally:', globalTypes);
      });
    } else {
      // console.log('[Auto Cache Cleaner] No global data types selected for clearing.');
    }

    // Log trusted patterns and all origins for debugging
  // console.log('[Auto Cache Cleaner] Trusted patterns:', trustedSites);
  // console.log('[Auto Cache Cleaner] All possible origins:', allPossibleOrigins);
  });
});

// Helper: get default options
function getDefaultOptions() {
  return {
    cache: true, cache_scope: "nontrusted",
    cookies: true, cookies_scope: "nontrusted",
    localStorage: true, localStorage_scope: "nontrusted",
    indexedDB: true, indexedDB_scope: "nontrusted",
    history: true, history_scope: "global",
    serviceWorkers: true, serviceWorkers_scope: "global",
    fileSystems: true, fileSystems_scope: "global",
    webSQL: true, webSQL_scope: "global"
  };
}

// Helper: get which types to clear
// If globalOnly=true, return all enabled types
// If filterableOnly=true, return only types that support origins and are set to nontrusted
// If neither, return only types set to global
function getTypesToClear(opts, globalOnly = false, filterableOnly = false) {
  // Chrome supports origins for: cookies, localStorage, indexedDB
  const filterable = ["cookies","localStorage","indexedDB"];
  const allTypes = ["cache","cookies","localStorage","indexedDB","history","serviceWorkers","fileSystems","webSQL"];
  const result = {};
  for (const type of allTypes) {
    if (!opts[type]) continue;
    if (globalOnly) {
      result[type] = true;
    } else if (filterableOnly) {
      if (filterable.includes(type) && opts[type+"_scope"] === "nontrusted") {
        result[type] = true;
      }
    } else {
      if ((!filterable.includes(type) && opts[type+"_scope"] === "global") ||
          (filterable.includes(type) && opts[type+"_scope"] === "global")) {
        result[type] = true;
      }
    }
  }
  return result;
}

// Helper: get all origins from open tabs
async function getAllOrigins() {
  return new Promise((resolve) => {
    chrome.tabs.query({}, (tabs) => {
      const origins = tabs.map(tab => {
        try {
          return new URL(tab.url).origin;
        } catch {
          return null;
        }
      }).filter(Boolean);
      resolve(origins);
    });
  });
}

// Helper: get all origins from history (last 1000 entries)
async function getOriginsFromHistory() {
  return new Promise((resolve) => {
    chrome.history.search({text: '', maxResults: 1000}, (results) => {
      const origins = results.map(item => {
        try {
          return new URL(item.url).origin;
        } catch {
          return null;
        }
      }).filter(Boolean);
      resolve(origins);
    });
  });
}
