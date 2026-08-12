# UnitSnap — Universal Unit Converter

The ultimate unit conversion Chrome extension. Select any measurement on a webpage for instant conversions, or open the full converter in Chrome's side panel.

## ✨ Features

### 🔄 Smart Text Detection
- **Select any measurement** on any webpage — miles, dollars, Fahrenheit, cups, gigabytes
- **Instant tooltip** with converted values, no clicks required
- **Copy conversions** with one click

### 📐 11 Conversion Categories
- **Length** — km, mi, ft, m, cm, in, yd, nm, ly, au, nmi
- **Weight/Mass** — kg, lb, oz, g, mg, stone, ton
- **Temperature** — °C, °F, K, °R
- **Volume** — L, gal, cups, tbsp, tsp, fl oz, mL, pt, qt
- **Area** — m², ft², acres, hectares, mi²
- **Speed** — mph, km/h, m/s, knots, Mach
- **Data Size** — B, KB, MB, GB, TB, PB, bits
- **Time** — ns to years
- **Energy** — J, kJ, cal, kcal, kWh, BTU, eV
- **Pressure** — Pa, bar, atm, psi, mmHg
- **Cooking** — cups, tbsp, tsp, sticks, pinches

### 💱 Live Currency Conversion
- **30+ currencies** with real-time rates from frankfurter.app (free, open-source)
- Auto-refreshes every 4 hours
- Detects $, €, £, ¥, ₹ symbols and currency codes

### 🎨 Beautiful Side Panel
- Full converter with all categories
- Quick convert bar — type anything
- Conversion history with save/recall
- All conversions grid for every unit in a category
- Dark mode support (system, light, dark)

### ⚡ Power User Features
- **Keyboard shortcuts**: Ctrl+Shift+U (toggle panel), Alt+U (convert selection)
- **Right-click context menu**: "Convert with UnitSnap"
- **Swap units** with one click
- **Copy any result** by clicking on it
- **Customizable decimal places** (2, 4, 6, 8, or auto)
- **Preferred currencies** selection

## 🔒 Privacy

- All unit conversions happen **locally on your device**
- Currency rates fetched from **frankfurter.app** (open-source, no tracking)
- **No personal data** is collected or transmitted
- **No accounts** required
- Usage data stays in **chrome.storage.local** only

## 📦 Installation

### From Chrome Web Store
1. Visit the [Chrome Web Store listing](#)
2. Click "Add to Chrome"
3. Pin the extension for quick access

### Developer / Manual Install
1. Download or clone this repository
2. Open `chrome://extensions/`
3. Enable "Developer mode"
4. Click "Load unpacked" and select this folder

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+U` / `⌘+Shift+U` | Toggle UnitSnap side panel |
| `Alt+U` | Convert selected text |
| `Ctrl+K` / `⌘+K` | Focus quick search (in panel) |
| `Escape` | Close modals / dismiss tooltip |

## 🛠️ Technical Details

- **Manifest V3** — fully compliant
- **Side Panel API** — persistent converter alongside your browsing
- **Context Menus API** — right-click to convert
- **Storage API** — local settings, history, engagement data
- **Free Currency API** — frankfurter.app (ECB rates, open-source)
- **No paid APIs** — everything is free or runs locally
- **100% offline** for non-currency conversions

## 📋 Permissions

| Permission | Why |
|-----------|-----|
| `sidePanel` | Render the converter in Chrome's side panel |
| `storage` | Save settings, history, and cached currency rates |
| `contextMenus` | "Convert with UnitSnap" right-click menu |
| `activeTab` | Read selected text for conversion |
| `commands` | Keyboard shortcuts |
| `https://api.frankfurter.app/*` | Fetch live currency exchange rates |

## 📄 License

MIT License — free for personal and commercial use.

## 🔗 Links

- [Privacy Policy](PRIVACY.md)
- [Changelog](CHANGELOG.md)
