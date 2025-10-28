// popup.js

document.getElementById('cleanNowBtn').addEventListener('click', async function() {
  const status = document.getElementById('cleanStatus');
  status.textContent = 'Cleaning...';
  // Ask background to perform cleaning using current options
  chrome.runtime.sendMessage({action: 'cleanNow'}, function(response) {
    if (response && response.success) {
      status.textContent = 'Cache and selected data cleared!';
    } else {
      status.textContent = 'Failed to clear cache/data.';
    }
    setTimeout(() => { status.textContent = ''; }, 2500);
  });
});

// Gear icon event handler to open options page
document.getElementById('gearBtn').addEventListener('click', function() {
  // Open options page in a new tab (CSP-compliant)
  if (chrome.runtime.openOptionsPage) {
    chrome.runtime.openOptionsPage();
  } else {
    window.open('options.html');
  }
});
