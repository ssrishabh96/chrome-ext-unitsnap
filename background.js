/* ============================================================
   UnitSnap — Background Service Worker
   Handles side panel, context menus, commands, and currency
   rate caching. Zero paid APIs.
   ============================================================ */

'use strict';

// ── Constants ──────────────────────────────────────────────
const CURRENCY_CACHE_KEY = 'unitsnap_currency_cache';
const CURRENCY_CACHE_TTL = 4 * 60 * 60 * 1000; // 4 hours
const FRANKFURTER_BASE = 'https://api.frankfurter.app';
const ONBOARDING_SHOWN_KEY = 'unitsnap_onboarding_shown';

// ── Install & Startup ──────────────────────────────────────
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    // Show onboarding
    const shown = await chrome.storage.local.get(ONBOARDING_SHOWN_KEY);
    if (!shown[ONBOARDING_SHOWN_KEY]) {
      chrome.tabs.create({ url: 'onboarding.html' });
      await chrome.storage.local.set({ [ONBOARDING_SHOWN_KEY]: true });
    }
  }

  // Set up context menu
  setupContextMenus();

  // Pre-fetch currency rates
  fetchCurrencyRates();

  // Configure side panel behavior
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (e) {
    console.warn('UnitSnap: sidePanel.setPanelBehavior not available', e);
  }
});

chrome.runtime.onStartup.addListener(() => {
  setupContextMenus();
  fetchCurrencyRates();
});

// ── Context Menus ──────────────────────────────────────────
function setupContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'unitsnap-convert',
      title: 'Convert "%s" with UnitSnap',
      contexts: ['selection']
    });

    chrome.contextMenus.create({
      id: 'unitsnap-open',
      title: 'Open UnitSnap Converter',
      contexts: ['page']
    });
  });
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'unitsnap-convert') {
    // Open side panel and send the selected text
    try {
      await chrome.sidePanel.open({ tabId: tab.id });
      // Small delay to let panel initialize
      setTimeout(() => {
        chrome.runtime.sendMessage({
          type: 'CONVERT_TEXT',
          text: info.selectionText
        }).catch(() => {});
      }, 500);
    } catch (e) {
      console.warn('UnitSnap: Could not open side panel', e);
    }
  } else if (info.menuItemId === 'unitsnap-open') {
    try {
      await chrome.sidePanel.open({ tabId: tab.id });
    } catch (e) {
      console.warn('UnitSnap: Could not open side panel', e);
    }
  }
});

// ── Commands ───────────────────────────────────────────────
chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command === 'convert-selection') {
    try {
      // Get selected text from the active tab
      const [result] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => window.getSelection().toString().trim()
      });
      if (result?.result) {
        await chrome.sidePanel.open({ tabId: tab.id });
        setTimeout(() => {
          chrome.runtime.sendMessage({
            type: 'CONVERT_TEXT',
            text: result.result
          }).catch(() => {});
        }, 500);
      }
    } catch (e) {
      console.warn('UnitSnap: Command error', e);
    }
  }
});

// ── Currency Rates ─────────────────────────────────────────
async function fetchCurrencyRates() {
  try {
    const cached = await chrome.storage.local.get(CURRENCY_CACHE_KEY);
    const cache = cached[CURRENCY_CACHE_KEY];

    if (cache && cache.timestamp && (Date.now() - cache.timestamp < CURRENCY_CACHE_TTL)) {
      return cache.rates;
    }

    const response = await fetch(`${FRANKFURTER_BASE}/latest?from=USD`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const rates = { USD: 1, ...data.rates };

    await chrome.storage.local.set({
      [CURRENCY_CACHE_KEY]: {
        rates,
        base: 'USD',
        timestamp: Date.now(),
        date: data.date
      }
    });

    return rates;
  } catch (e) {
    console.warn('UnitSnap: Currency fetch failed', e);
    // Return cached rates if available, even if stale
    const cached = await chrome.storage.local.get(CURRENCY_CACHE_KEY);
    return cached[CURRENCY_CACHE_KEY]?.rates || null;
  }
}

// ── Message Handling ───────────────────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_CURRENCY_RATES') {
    fetchCurrencyRates().then(rates => {
      sendResponse({ rates });
    }).catch(() => {
      sendResponse({ rates: null });
    });
    return true; // async response
  }

  if (message.type === 'REFRESH_CURRENCY_RATES') {
    // Force refresh by clearing cache
    chrome.storage.local.remove(CURRENCY_CACHE_KEY).then(() => {
      return fetchCurrencyRates();
    }).then(rates => {
      sendResponse({ rates });
    }).catch(() => {
      sendResponse({ rates: null });
    });
    return true;
  }

  if (message.type === 'CONVERT_FROM_CONTENT') {
    // Relay to side panel
    chrome.runtime.sendMessage({
      type: 'CONVERT_TEXT',
      text: message.text
    }).catch(() => {});
  }
});

// ── Alarm for Currency Refresh ─────────────────────────────
chrome.alarms.create('unitsnap-currency-refresh', { periodInMinutes: 240 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'unitsnap-currency-refresh') {
    chrome.storage.local.remove(CURRENCY_CACHE_KEY).then(() => {
      fetchCurrencyRates();
    });
  }
});
