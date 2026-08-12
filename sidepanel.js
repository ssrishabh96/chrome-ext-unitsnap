/* ============================================================
   UnitSnap — Side Panel Controller
   Handles all UI interactions, conversion logic, settings,
   history, and messaging. Zero external dependencies.
   ============================================================ */

'use strict';

(() => {
  // ── State ──────────────────────────────────────────────
  const state = {
    currentCategory: 'length',
    currencyRates: null,
    history: [],
    settings: {
      theme: 'auto',
      decimalPlaces: 'auto',
      autoDetect: true,
      preferredCurrencies: ['USD', 'EUR', 'GBP', 'JPY', 'INR', 'CAD', 'AUD', 'CHF']
    }
  };

  const HISTORY_KEY = 'unitsnap_history';
  const SETTINGS_KEY = 'unitsnap_settings';
  const MAX_HISTORY = 50;

  // ── DOM References ─────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const dom = {
    quickInput: $('#quick-input'),
    quickResults: $('#quick-results'),
    btnQuickConvert: $('#btn-quick-convert'),
    categorySelect: $('#category-select'),
    fromValue: $('#from-value'),
    fromUnit: $('#from-unit'),
    toValue: $('#to-value'),
    toUnit: $('#to-unit'),
    btnSwap: $('#btn-swap'),
    btnCopyResult: $('#btn-copy-result'),
    btnSaveConversion: $('#btn-save-conversion'),
    conversionsGrid: $('#conversions-grid'),
    categoriesGrid: $('#categories-grid'),
    historyList: $('#history-list'),
    btnClearHistory: $('#btn-clear-history'),
    settingsModal: $('#settings-modal'),
    btnSettings: $('#btn-settings'),
    btnCloseSettings: $('#btn-close-settings'),
    btnHistory: $('#btn-history'),
    decimalPlaces: $('#decimal-places'),
    autoDetect: $('#auto-detect'),
    currencyCheckboxes: $('#currency-checkboxes'),
    btnRefreshRates: $('#btn-refresh-rates'),
    ratesStatus: $('#rates-status'),
    toast: $('#toast')
  };

  // ── Init ───────────────────────────────────────────────
  async function init() {
    await loadSettings();
    await loadHistory();
    await loadCurrencyRates();

    setupCategorySelector();
    setupCategoriesGrid();
    setupEventListeners();
    applyTheme();
    updateUnitSelectors();
    renderHistory();

    // Track engagement
    if (window.EngagementTracker) {
      window.EngagementTracker.init();
    }
  }

  // ── Settings ───────────────────────────────────────────
  async function loadSettings() {
    try {
      const result = await chrome.storage.local.get(SETTINGS_KEY);
      if (result[SETTINGS_KEY]) {
        Object.assign(state.settings, result[SETTINGS_KEY]);
      }
    } catch (e) {
      console.warn('UnitSnap: Failed to load settings', e);
    }
  }

  async function saveSettings() {
    try {
      await chrome.storage.local.set({ [SETTINGS_KEY]: state.settings });
    } catch (e) {
      console.warn('UnitSnap: Failed to save settings', e);
    }
  }

  function applyTheme() {
    const { theme } = state.settings;
    if (theme === 'auto') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }

  // ── Currency ───────────────────────────────────────────
  async function loadCurrencyRates() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_CURRENCY_RATES' });
      if (response?.rates) {
        state.currencyRates = response.rates;
        updateRatesStatus('Updated');
      } else {
        updateRatesStatus('Unavailable');
      }
    } catch (e) {
      console.warn('UnitSnap: Failed to load currency rates', e);
      updateRatesStatus('Error');
    }
  }

  function updateRatesStatus(status) {
    if (dom.ratesStatus) {
      dom.ratesStatus.textContent = status === 'Updated'
        ? `✅ Rates loaded`
        : status === 'Unavailable'
          ? '⚠️ Rates unavailable'
          : '❌ Error loading rates';
    }
  }

  // ── Category Selector ──────────────────────────────────
  function setupCategorySelector() {
    const cats = UnitSnapEngine.CATEGORIES;
    let html = '';

    // Add currency as special category
    html += `<option value="currency">💱 Currency</option>`;

    for (const [key, cat] of Object.entries(cats)) {
      html += `<option value="${key}">${cat.icon} ${cat.label}</option>`;
    }

    dom.categorySelect.innerHTML = html;
    dom.categorySelect.value = state.currentCategory;
  }

  // ── Unit Selectors ─────────────────────────────────────
  function updateUnitSelectors() {
    const category = state.currentCategory;

    if (category === 'currency') {
      updateCurrencySelectors();
      return;
    }

    const cat = UnitSnapEngine.CATEGORIES[category];
    if (!cat) return;

    let html = '';
    for (const [key, unit] of Object.entries(cat.units)) {
      html += `<option value="${key}">${unit.symbols[0]} — ${unit.name}</option>`;
    }

    dom.fromUnit.innerHTML = html;
    dom.toUnit.innerHTML = html;

    // Set sensible defaults
    const keys = Object.keys(cat.units);
    if (keys.length >= 2) {
      // Try to pick common pairs
      const pairs = {
        length: ['km', 'mi'],
        weight: ['kg', 'lb'],
        temperature: ['C', 'F'],
        volume: ['L', 'gal'],
        area: ['sqm', 'sqft'],
        speed: ['kmh', 'mph'],
        datasize: ['MB', 'GB'],
        time: ['hr', 'min'],
        energy: ['kcal', 'kJ'],
        pressure: ['bar', 'psi'],
        cooking: ['cup_cook', 'mL_cook']
      };

      const pair = pairs[category] || [keys[0], keys[1]];
      dom.fromUnit.value = pair[0];
      dom.toUnit.value = pair[1];
    }

    // Clear previous values
    dom.fromValue.value = '';
    dom.toValue.value = '—';
    dom.conversionsGrid.innerHTML = '';
  }

  function updateCurrencySelectors() {
    if (!state.currencyRates) {
      dom.fromUnit.innerHTML = '<option>Loading...</option>';
      dom.toUnit.innerHTML = '<option>Loading...</option>';
      return;
    }

    const codes = Object.keys(state.currencyRates).sort();
    let html = '';
    for (const code of codes) {
      const name = UnitSnapEngine.CURRENCY_NAMES[code] || code;
      const symbol = UnitSnapEngine.CURRENCY_SYMBOLS[code] || '';
      html += `<option value="${code}">${code} ${symbol ? '(' + symbol + ')' : ''} — ${name}</option>`;
    }

    dom.fromUnit.innerHTML = html;
    dom.toUnit.innerHTML = html;
    dom.fromUnit.value = 'USD';
    dom.toUnit.value = 'EUR';
    dom.fromValue.value = '';
    dom.toValue.value = '—';
    dom.conversionsGrid.innerHTML = '';
  }

  // ── Categories Grid ────────────────────────────────────
  function setupCategoriesGrid() {
    let html = '';

    // Currency card
    html += `
      <div class="category-card" data-category="currency" tabindex="0" role="button" aria-label="Currency converter">
        <span class="category-card-icon">💱</span>
        <span class="category-card-label">Currency</span>
        <span class="category-card-count">${state.currencyRates ? Object.keys(state.currencyRates).length : '30+'} currencies</span>
      </div>
    `;

    for (const [key, cat] of Object.entries(UnitSnapEngine.CATEGORIES)) {
      const unitCount = Object.keys(cat.units).length;
      html += `
        <div class="category-card" data-category="${key}" tabindex="0" role="button" aria-label="${cat.label} converter">
          <span class="category-card-icon">${cat.icon}</span>
          <span class="category-card-label">${cat.label}</span>
          <span class="category-card-count">${unitCount} units</span>
        </div>
      `;
    }

    dom.categoriesGrid.innerHTML = html;
  }

  // ── Conversion Logic ───────────────────────────────────
  function performConversion() {
    const value = parseFloat(dom.fromValue.value);
    if (isNaN(value)) {
      dom.toValue.value = '—';
      dom.conversionsGrid.innerHTML = '';
      return;
    }

    const category = state.currentCategory;
    const fromUnit = dom.fromUnit.value;
    const toUnit = dom.toUnit.value;

    let result;
    let allResults;

    if (category === 'currency') {
      if (!state.currencyRates) {
        dom.toValue.value = 'No rates';
        return;
      }
      result = UnitSnapEngine.convertCurrency(value, fromUnit, toUnit, state.currencyRates);
      allResults = UnitSnapEngine.convertCurrencyAll(value, fromUnit, state.currencyRates)
        .filter(r => state.settings.preferredCurrencies.includes(r.unit) || r.unit === toUnit)
        .sort((a, b) => {
          const aIdx = state.settings.preferredCurrencies.indexOf(a.unit);
          const bIdx = state.settings.preferredCurrencies.indexOf(b.unit);
          return (aIdx === -1 ? 999 : aIdx) - (bIdx === -1 ? 999 : bIdx);
        })
        .slice(0, 12);
    } else {
      result = UnitSnapEngine.convert(value, fromUnit, toUnit, category);
      allResults = UnitSnapEngine.convertAll(value, fromUnit, category);
    }

    // Display result
    dom.toValue.value = isNaN(result) ? 'Error' : formatDisplay(result);

    // Display all conversions
    renderAllConversions(allResults, toUnit);

    // Track engagement
    if (window.EngagementTracker) {
      window.EngagementTracker.trackEvent('conversion', { category, fromUnit, toUnit });
    }
  }

  function formatDisplay(value) {
    if (state.settings.decimalPlaces === 'auto') {
      return UnitSnapEngine.formatValue(value);
    }
    const dp = parseInt(state.settings.decimalPlaces, 10);
    return value.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: dp
    });
  }

  function renderAllConversions(results, highlightUnit) {
    if (!results || results.length === 0) {
      dom.conversionsGrid.innerHTML = '<p style="color: var(--color-text-tertiary); font-size: 12px; grid-column: 1/-1;">Enter a value to see all conversions</p>';
      return;
    }

    let html = '';
    for (const r of results) {
      const isHighlight = r.unit === highlightUnit;
      html += `
        <div class="conversion-cell ${isHighlight ? 'highlighted' : ''}" data-value="${r.value}" data-unit="${r.symbol}" title="Click to copy">
          <div class="conversion-cell-value">${formatDisplay(r.value)}</div>
          <div class="conversion-cell-unit">${r.symbol} — ${r.name}</div>
        </div>
      `;
    }

    dom.conversionsGrid.innerHTML = html;

    // Add click-to-copy
    dom.conversionsGrid.querySelectorAll('.conversion-cell').forEach(cell => {
      cell.addEventListener('click', () => {
        const val = cell.dataset.value;
        const unit = cell.dataset.unit;
        navigator.clipboard.writeText(`${formatDisplay(parseFloat(val))} ${unit}`).then(() => {
          showToast('Copied!');
        });
      });
    });
  }

  // ── Quick Convert ──────────────────────────────────────
  function quickConvert(text) {
    if (!text || !text.trim()) {
      dom.quickResults.innerHTML = '';
      return;
    }

    const parsed = UnitSnapEngine.parseText(text);
    if (parsed.length === 0) {
      dom.quickResults.innerHTML = `
        <div class="quick-result-card" style="border-color: var(--color-warning);">
          <span class="quick-result-icon">🤔</span>
          <div class="quick-result-body">
            <div class="quick-result-from" style="color: var(--color-warning);">No units detected</div>
            <div class="quick-result-to" style="font-size: 12px; color: var(--color-text-secondary); font-weight: 400;">Try something like "5 miles", "$100", "72°F", "2 cups"</div>
          </div>
        </div>
      `;
      return;
    }

    let html = '';
    for (const p of parsed) {
      let conversions;
      let categoryIcon;

      if (p.category === 'currency') {
        if (!state.currencyRates) continue;
        const topCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'INR'].filter(c => c !== p.unit);
        conversions = topCurrencies.slice(0, 3).map(code => {
          const val = UnitSnapEngine.convertCurrency(p.value, p.unit, code, state.currencyRates);
          const symbol = UnitSnapEngine.CURRENCY_SYMBOLS[code] || code;
          return `${symbol}${formatDisplay(val)} ${code}`;
        });
        categoryIcon = '💱';
      } else {
        const cat = UnitSnapEngine.CATEGORIES[p.category];
        if (!cat) continue;
        categoryIcon = cat.icon;

        // Get top 3 most useful conversions
        const allConv = UnitSnapEngine.convertAll(p.value, p.unit, p.category);
        conversions = allConv.slice(0, 3).map(c => `${formatDisplay(c.value)} ${c.symbol}`);
      }

      if (conversions.length === 0) continue;

      const unitInfo = p.category === 'currency'
        ? `${(UnitSnapEngine.CURRENCY_SYMBOLS[p.unit] || '')}${formatDisplay(p.value)} ${p.unit}`
        : `${formatDisplay(p.value)} ${p.unit}`;

      html += `
        <div class="quick-result-card" data-category="${p.category}" data-unit="${p.unit}" data-value="${p.value}">
          <span class="quick-result-icon">${categoryIcon}</span>
          <div class="quick-result-body">
            <div class="quick-result-from">${unitInfo}</div>
            <div class="quick-result-to">${conversions.join(' · ')}</div>
          </div>
          <button class="quick-result-copy icon-btn" title="Copy" aria-label="Copy conversion">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
            </svg>
          </button>
        </div>
      `;
    }

    dom.quickResults.innerHTML = html || '';

    // Click handlers for quick result cards
    dom.quickResults.querySelectorAll('.quick-result-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.quick-result-copy')) {
          const toText = card.querySelector('.quick-result-to').textContent;
          navigator.clipboard.writeText(toText).then(() => showToast('Copied!'));
          return;
        }

        // Navigate to full converter
        const cat = card.dataset.category;
        const unit = card.dataset.unit;
        const value = card.dataset.value;

        state.currentCategory = cat;
        dom.categorySelect.value = cat;
        updateUnitSelectors();
        dom.fromUnit.value = unit;
        dom.fromValue.value = value;
        performConversion();
        switchTab('converter');
      });
    });
  }

  // ── History ────────────────────────────────────────────
  async function loadHistory() {
    try {
      const result = await chrome.storage.local.get(HISTORY_KEY);
      state.history = result[HISTORY_KEY] || [];
    } catch (e) {
      state.history = [];
    }
  }

  async function saveHistory() {
    try {
      await chrome.storage.local.set({ [HISTORY_KEY]: state.history });
    } catch (e) {
      console.warn('UnitSnap: Failed to save history', e);
    }
  }

  function addToHistory(fromValue, fromUnit, toValue, toUnit, category) {
    const entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      fromValue,
      fromUnit,
      toValue,
      toUnit,
      category,
      timestamp: Date.now()
    };

    state.history.unshift(entry);
    if (state.history.length > MAX_HISTORY) {
      state.history = state.history.slice(0, MAX_HISTORY);
    }

    saveHistory();
    renderHistory();
  }

  function renderHistory() {
    if (state.history.length === 0) {
      dom.historyList.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">📭</span>
          <p>No conversions yet</p>
          <p class="empty-hint">Save conversions to see them here</p>
        </div>
      `;
      return;
    }

    let html = '';
    for (const entry of state.history) {
      const cat = entry.category === 'currency' ? { icon: '💱', label: 'Currency' } : (UnitSnapEngine.CATEGORIES[entry.category] || { icon: '🔄', label: entry.category });
      const timeAgo = getTimeAgo(entry.timestamp);

      html += `
        <div class="history-item" data-id="${entry.id}" tabindex="0" role="button">
          <span class="history-item-icon">${cat.icon}</span>
          <div class="history-item-body">
            <div class="history-item-conversion">${formatDisplay(entry.fromValue)} ${entry.fromUnit} → ${formatDisplay(entry.toValue)} ${entry.toUnit}</div>
            <div class="history-item-meta">${cat.label} · ${timeAgo}</div>
          </div>
          <button class="history-item-delete icon-btn" data-id="${entry.id}" title="Delete" aria-label="Delete this conversion">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      `;
    }

    dom.historyList.innerHTML = html;

    // Click to re-use
    dom.historyList.querySelectorAll('.history-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('.history-item-delete')) {
          const id = e.target.closest('.history-item-delete').dataset.id;
          state.history = state.history.filter(h => h.id !== id);
          saveHistory();
          renderHistory();
          showToast('Removed');
          return;
        }

        const entry = state.history.find(h => h.id === item.dataset.id);
        if (!entry) return;

        state.currentCategory = entry.category;
        dom.categorySelect.value = entry.category;
        updateUnitSelectors();
        dom.fromUnit.value = entry.fromUnit;
        dom.toUnit.value = entry.toUnit;
        dom.fromValue.value = entry.fromValue;
        performConversion();
        switchTab('converter');
      });
    });
  }

  function getTimeAgo(timestamp) {
    const diff = Date.now() - timestamp;
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString();
  }

  // ── Tab Switching ──────────────────────────────────────
  function switchTab(tabName) {
    $$('.tab').forEach(t => {
      t.classList.toggle('active', t.dataset.tab === tabName);
      t.setAttribute('aria-selected', t.dataset.tab === tabName);
    });

    $$('.panel').forEach(p => {
      const isActive = p.id === `panel-${tabName}`;
      p.classList.toggle('active', isActive);
      p.hidden = !isActive;
    });
  }

  // ── Toast ──────────────────────────────────────────────
  function showToast(message, duration = 2000) {
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    clearTimeout(showToast._timeout);
    showToast._timeout = setTimeout(() => {
      dom.toast.hidden = true;
    }, duration);
  }

  // ── Settings UI ────────────────────────────────────────
  function setupSettingsUI() {
    // Theme radios
    $$('input[name="theme"]').forEach(radio => {
      radio.checked = radio.value === state.settings.theme;
    });

    // Decimal places
    dom.decimalPlaces.value = state.settings.decimalPlaces;

    // Auto-detect
    dom.autoDetect.checked = state.settings.autoDetect;

    // Currency checkboxes
    setupCurrencyCheckboxes();
  }

  function setupCurrencyCheckboxes() {
    if (!state.currencyRates) return;

    const codes = Object.keys(state.currencyRates).sort();
    let html = '';
    for (const code of codes) {
      const name = UnitSnapEngine.CURRENCY_NAMES[code] || code;
      const checked = state.settings.preferredCurrencies.includes(code) ? 'checked' : '';
      html += `
        <label>
          <input type="checkbox" value="${code}" ${checked}>
          ${code} (${name})
        </label>
      `;
    }
    dom.currencyCheckboxes.innerHTML = html;
  }

  // ── Event Listeners ────────────────────────────────────
  function setupEventListeners() {
    // Quick convert
    dom.quickInput.addEventListener('input', (e) => {
      quickConvert(e.target.value);
    });

    dom.quickInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        quickConvert(dom.quickInput.value);
      }
    });

    dom.btnQuickConvert.addEventListener('click', () => {
      quickConvert(dom.quickInput.value);
    });

    // Category change
    dom.categorySelect.addEventListener('change', (e) => {
      state.currentCategory = e.target.value;
      updateUnitSelectors();
    });

    // From value change
    dom.fromValue.addEventListener('input', performConversion);

    // Unit changes
    dom.fromUnit.addEventListener('change', performConversion);
    dom.toUnit.addEventListener('change', performConversion);

    // Swap
    dom.btnSwap.addEventListener('click', () => {
      const tmpUnit = dom.fromUnit.value;
      const tmpValue = dom.fromValue.value;

      dom.fromUnit.value = dom.toUnit.value;
      dom.toUnit.value = tmpUnit;

      if (dom.toValue.value && dom.toValue.value !== '—' && dom.toValue.value !== 'Error') {
        dom.fromValue.value = dom.toValue.value.replace(/,/g, '');
      }

      performConversion();

      if (window.EngagementTracker) {
        window.EngagementTracker.trackEvent('swap_units');
      }
    });

    // Copy result
    dom.btnCopyResult.addEventListener('click', () => {
      const val = dom.toValue.value;
      if (val && val !== '—' && val !== 'Error') {
        const unit = dom.toUnit.options[dom.toUnit.selectedIndex]?.text || '';
        navigator.clipboard.writeText(`${val} ${unit.split(' — ')[0]}`).then(() => {
          showToast('Copied!');
        });
      }
    });

    // Save conversion
    dom.btnSaveConversion.addEventListener('click', () => {
      const fromVal = parseFloat(dom.fromValue.value);
      const toVal = parseFloat(dom.toValue.value.replace(/,/g, ''));
      if (isNaN(fromVal) || isNaN(toVal)) return;

      const fromUnitSym = dom.fromUnit.options[dom.fromUnit.selectedIndex]?.text?.split(' — ')[0] || dom.fromUnit.value;
      const toUnitSym = dom.toUnit.options[dom.toUnit.selectedIndex]?.text?.split(' — ')[0] || dom.toUnit.value;

      addToHistory(fromVal, fromUnitSym, toVal, toUnitSym, state.currentCategory);
      showToast('Saved to history');

      if (window.EngagementTracker) {
        window.EngagementTracker.trackEvent('save_conversion');
      }
    });

    // Tabs
    $$('.tab').forEach(tab => {
      tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    // Categories grid
    dom.categoriesGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.category-card');
      if (!card) return;

      state.currentCategory = card.dataset.category;
      dom.categorySelect.value = card.dataset.category;
      updateUnitSelectors();
      switchTab('converter');

      if (window.EngagementTracker) {
        window.EngagementTracker.trackEvent('category_select', { category: card.dataset.category });
      }
    });

    // History
    dom.btnHistory.addEventListener('click', () => switchTab('history'));
    dom.btnClearHistory.addEventListener('click', () => {
      state.history = [];
      saveHistory();
      renderHistory();
      showToast('History cleared');
    });

    // Settings
    dom.btnSettings.addEventListener('click', () => {
      setupSettingsUI();
      dom.settingsModal.hidden = false;
    });

    dom.btnCloseSettings.addEventListener('click', () => {
      dom.settingsModal.hidden = true;
    });

    dom.settingsModal.addEventListener('click', (e) => {
      if (e.target === dom.settingsModal) {
        dom.settingsModal.hidden = true;
      }
    });

    // Settings changes
    $$('input[name="theme"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        state.settings.theme = e.target.value;
        applyTheme();
        saveSettings();
      });
    });

    dom.decimalPlaces.addEventListener('change', (e) => {
      state.settings.decimalPlaces = e.target.value;
      saveSettings();
      performConversion();
    });

    dom.autoDetect.addEventListener('change', (e) => {
      state.settings.autoDetect = e.target.checked;
      saveSettings();
      // Notify content scripts
      chrome.storage.local.set({ unitsnap_auto_detect: e.target.checked });
    });

    // Currency checkboxes
    dom.currencyCheckboxes.addEventListener('change', (e) => {
      if (e.target.type === 'checkbox') {
        const code = e.target.value;
        if (e.target.checked) {
          if (!state.settings.preferredCurrencies.includes(code)) {
            state.settings.preferredCurrencies.push(code);
          }
        } else {
          state.settings.preferredCurrencies = state.settings.preferredCurrencies.filter(c => c !== code);
        }
        saveSettings();
      }
    });

    // Refresh rates
    dom.btnRefreshRates.addEventListener('click', async () => {
      dom.ratesStatus.textContent = '⏳ Refreshing...';
      try {
        const response = await chrome.runtime.sendMessage({ type: 'REFRESH_CURRENCY_RATES' });
        if (response?.rates) {
          state.currencyRates = response.rates;
          updateRatesStatus('Updated');
          showToast('Currency rates updated');
          setupCurrencyCheckboxes();
          if (state.currentCategory === 'currency') {
            performConversion();
          }
        } else {
          updateRatesStatus('Error');
        }
      } catch (e) {
        updateRatesStatus('Error');
      }
    });

    // Listen for messages from background/content scripts
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === 'CONVERT_TEXT') {
        dom.quickInput.value = message.text;
        quickConvert(message.text);
        switchTab('converter');
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // Escape closes modals
      if (e.key === 'Escape') {
        if (!dom.settingsModal.hidden) {
          dom.settingsModal.hidden = true;
          e.preventDefault();
        }
      }

      // Ctrl/Cmd + K focuses quick search
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        dom.quickInput.focus();
        dom.quickInput.select();
      }
    });
  }

  // ── Bootstrap ──────────────────────────────────────────
  init().catch(console.error);
})();
