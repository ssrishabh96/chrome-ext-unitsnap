# Privacy Policy — UnitSnap

**Last updated:** August 9, 2026

## Summary

UnitSnap is built with privacy as a core principle. All unit conversions happen locally on your device. The only external request is to fetch currency exchange rates from a free, open-source API.

## Data Collection

**UnitSnap does NOT collect:**
- Personal information
- Browsing history
- Page content or URLs
- Cookies or login data
- Analytics or telemetry

## Data Storage

All data is stored locally in your browser using `chrome.storage.local`:

- **Settings** — Your theme, decimal places, and preferred currencies
- **Conversion history** — Saved conversions (up to 50 entries)
- **Currency rate cache** — Cached exchange rates (refreshed every 4 hours)
- **Engagement data** — Local usage metrics (session count, feature discovery)

This data never leaves your browser and is automatically deleted when you uninstall the extension.

## External Requests

UnitSnap makes **one type of external request**:

| Endpoint | Purpose | Data Sent |
|----------|---------|-----------|
| `https://api.frankfurter.app/latest` | Fetch currency exchange rates | None (only the query parameter `from=USD`) |

**frankfurter.app** is an open-source API hosted by the European Central Bank. It does not track users, require authentication, or collect personal data. See their [privacy policy](https://www.frankfurter.app/) for details.

No other external requests are made. All unit conversions (length, weight, temperature, volume, area, speed, data size, time, energy, pressure, cooking) are computed entirely on your device.

## Permissions Explained

| Permission | Purpose |
|-----------|---------|
| `sidePanel` | Display the converter in Chrome's side panel |
| `storage` | Save your settings and conversion history locally |
| `contextMenus` | Add "Convert with UnitSnap" to the right-click menu |
| `activeTab` | Read selected text on the current page for conversion |
| `commands` | Register keyboard shortcuts |
| `host_permissions` for `frankfurter.app` | Fetch live currency rates |

## Third-Party Services

- **frankfurter.app** — Currency exchange rates only. Open-source, no tracking. [Source code](https://github.com/hakanensari/frankfurter)

## Children's Privacy

UnitSnap does not knowingly collect any data from children under 13.

## Changes

If we update this privacy policy, the changes will be reflected in this document with an updated date.

## Contact

For privacy questions or concerns, please open an issue on the GitHub repository.
