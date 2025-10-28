# Auto Cache Cleaner Chrome Extension

This extension automatically clears selected types of browsing data when Chrome starts, with support for trusted sites and fine-grained control.

## Features
- Clear cache, cookies, local storage, IndexedDB, history, service workers, file systems, and WebSQL on Chrome startup
- Let users choose which data types to clear and whether to clear globally or only for non-trusted sites
- Trusted sites can be specified using exact domains or wildcard patterns (e.g., `*.example.com`)
- Options page with detailed explanations for each data type and possible effects

## How It Works
- On Chrome startup, the extension clears the selected data types according to your preferences
- For data types that support it, clearing can be limited to non-trusted sites
- Trusted sites are preserved based on your patterns (e.g., `*.amazon.ca` matches all subdomains of `amazon.ca`)

## How to Use
1. Load the extension as unpacked in Chrome via `chrome://extensions`
2. Click the extension icon and open the options page
3. Add trusted sites (domains or wildcard patterns)
4. Select which data types to clear and the scope for each
5. Click "Save Options"
6. On next Chrome startup, your selected data will be cleared as configured

## Data Type Explanations
- **Cache**: Removes stored web resources (images, scripts, etc). May slow down site loading after clearing.
- **Cookies**: Removes login/session and preference data. May log you out of sites and reset preferences.
- **Local Storage**: Removes site-specific saved data. May reset site settings or offline data.
- **IndexedDB**: Removes advanced site data (e.g., offline apps, large storage). May break offline features or reset app data.
- **History**: Deletes your browsing history. May affect autocomplete and visited link coloring.
- **Service Workers**: Removes background scripts for sites. May break offline or push notification features.
- **File Systems**: Removes files saved by sites. May break advanced web apps or file storage features.
- **WebSQL**: Removes legacy site databases. Rarely used, but may break old web apps.

## Notes
- Some data types (like history, cache, service workers) can only be cleared globally due to Chrome API limitations
- Clearing some data types globally may log you out of sites, reset settings, or break offline features—even for trusted sites
- Wildcard trusted site patterns must be in the form `*.example.com` or `https://*.example.com`

## License
MIT
