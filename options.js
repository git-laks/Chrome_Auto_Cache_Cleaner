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

function renderOptions() {
  chrome.storage.sync.get({clearOptions: getDefaultOptions()}, (data) => {
    const opts = data.clearOptions;
    const form = document.getElementById('clearOptions');
    if (!form) return;
    for (const type of ["cache","cookies","localStorage","indexedDB","history","serviceWorkers","fileSystems","webSQL"]) {
      form.elements[type].checked = opts[type];
      if (form.elements[type+"_scope"]) {
        if (opts[type+"_scope"]) {
          const radios = form.elements[type+"_scope"];
          if (radios.length) {
            for (const radio of radios) {
              radio.checked = (radio.value === opts[type+"_scope"]);
            }
          } else {
            radios.checked = true;
          }
        }
      }
    }
  });
}

function saveOptions() {
  const form = document.getElementById('clearOptions');
  const opts = {};
  for (const type of ["cache","cookies","localStorage","indexedDB","history","serviceWorkers","fileSystems","webSQL"]) {
    opts[type] = form.elements[type].checked;
    if (form.elements[type+"_scope"]) {
      const radios = form.elements[type+"_scope"];
      if (radios.length) {
        for (const radio of radios) {
          if (radio.checked) opts[type+"_scope"] = radio.value;
        }
      } else {
        opts[type+"_scope"] = radios.value;
      }
    }
  }
  chrome.storage.sync.set({clearOptions: opts});
}
// options.js
function renderSites() {
  chrome.storage.sync.get({trustedSites: []}, (data) => {
    const tbody = document.getElementById('siteList');
    tbody.innerHTML = '';
    data.trustedSites.forEach((site, idx) => {
      const tr = document.createElement('tr');
      const tdSite = document.createElement('td');
      tdSite.textContent = site;
      const tdBtn = document.createElement('td');
  const btn = document.createElement('button');
  btn.textContent = 'Remove';
  btn.className = 'removeSiteBtn';
  btn.style.marginLeft = '0.5em';
  btn.onclick = () => removeSite(idx);
      tdBtn.appendChild(btn);
      tr.appendChild(tdSite);
      tr.appendChild(tdBtn);
      tbody.appendChild(tr);
    });
  });
}

function addSite() {
  const input = document.getElementById('siteInput');
  const site = input.value.trim();
  if (!site) return;
  chrome.storage.sync.get({trustedSites: []}, (data) => {
    if (!data.trustedSites.includes(site)) {
      data.trustedSites.push(site);
      chrome.storage.sync.set({trustedSites: data.trustedSites}, renderSites);
    }
  });
  input.value = '';
}

function removeSite(idx) {
  chrome.storage.sync.get({trustedSites: []}, (data) => {
    data.trustedSites.splice(idx, 1);
    chrome.storage.sync.set({trustedSites: data.trustedSites}, renderSites);
  });
}

document.getElementById('addSite').onclick = addSite;
document.addEventListener('DOMContentLoaded', renderSites);
document.getElementById('saveOptions').onclick = saveOptions;
document.addEventListener('DOMContentLoaded', () => {
  renderSites();
  renderOptions();
});
