/* ============================================================
   UnitSnap — Content Script
   Detects unit measurements in selected text and shows a
   conversion tooltip. Respects user settings for auto-detect.
   ============================================================ */

'use strict';

(() => {
  let tooltipEl = null;
  let autoDetect = true;
  let debounceTimer = null;
  let currencyRates = null;

  // ── Load Settings ──────────────────────────────────────
  chrome.storage.local.get(['unitsnap_auto_detect'], (result) => {
    if (result.unitsnap_auto_detect !== undefined) {
      autoDetect = result.unitsnap_auto_detect;
    }
  });

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.unitsnap_auto_detect) {
      autoDetect = changes.unitsnap_auto_detect.newValue;
    }
  });

  // ── Load Currency Rates ────────────────────────────────
  chrome.storage.local.get(['unitsnap_currency_cache'], (result) => {
    if (result.unitsnap_currency_cache?.rates) {
      currencyRates = result.unitsnap_currency_cache.rates;
    }
  });

  // ── Conversion Engine (inline subset) ──────────────────
  // Minimal parsing and conversion for tooltip display
  // Full engine lives in conversion-engine.js (side panel)

  const QUICK_UNITS = {
    // Length
    km: { name: 'km', target: 'mi', targetName: 'miles', factor: 0.621371 },
    mi: { name: 'mi', target: 'km', targetName: 'km', factor: 1.60934 },
    miles: { name: 'miles', target: 'km', targetName: 'km', factor: 1.60934 },
    ft: { name: 'ft', target: 'm', targetName: 'meters', factor: 0.3048 },
    feet: { name: 'feet', target: 'm', targetName: 'meters', factor: 0.3048 },
    m: { name: 'm', target: 'ft', targetName: 'feet', factor: 3.28084 },
    meters: { name: 'meters', target: 'ft', targetName: 'feet', factor: 3.28084 },
    cm: { name: 'cm', target: 'in', targetName: 'inches', factor: 0.393701 },
    mm: { name: 'mm', target: 'in', targetName: 'inches', factor: 0.0393701 },
    in: { name: 'in', target: 'cm', targetName: 'cm', factor: 2.54 },
    inches: { name: 'inches', target: 'cm', targetName: 'cm', factor: 2.54 },
    inch: { name: 'inch', target: 'cm', targetName: 'cm', factor: 2.54 },
    yd: { name: 'yd', target: 'm', targetName: 'meters', factor: 0.9144 },
    yards: { name: 'yards', target: 'm', targetName: 'meters', factor: 0.9144 },

    // Weight
    kg: { name: 'kg', target: 'lbs', targetName: 'lbs', factor: 2.20462 },
    kilograms: { name: 'kilograms', target: 'lbs', targetName: 'lbs', factor: 2.20462 },
    lb: { name: 'lb', target: 'kg', targetName: 'kg', factor: 0.453592 },
    lbs: { name: 'lbs', target: 'kg', targetName: 'kg', factor: 0.453592 },
    pounds: { name: 'pounds', target: 'kg', targetName: 'kg', factor: 0.453592 },
    oz: { name: 'oz', target: 'g', targetName: 'grams', factor: 28.3495 },
    ounces: { name: 'ounces', target: 'g', targetName: 'grams', factor: 28.3495 },
    g: { name: 'g', target: 'oz', targetName: 'oz', factor: 0.035274 },
    grams: { name: 'grams', target: 'oz', targetName: 'oz', factor: 0.035274 },
    stone: { name: 'stone', target: 'kg', targetName: 'kg', factor: 6.35029 },
    st: { name: 'st', target: 'kg', targetName: 'kg', factor: 6.35029 },

    // Volume
    gal: { name: 'gal', target: 'L', targetName: 'liters', factor: 3.78541 },
    gallon: { name: 'gallon', target: 'L', targetName: 'liters', factor: 3.78541 },
    gallons: { name: 'gallons', target: 'L', targetName: 'liters', factor: 3.78541 },
    L: { name: 'L', target: 'gal', targetName: 'gallons', factor: 0.264172 },
    liters: { name: 'liters', target: 'gal', targetName: 'gallons', factor: 0.264172 },
    ml: { name: 'ml', target: 'fl oz', targetName: 'fl oz', factor: 0.033814 },
    cup: { name: 'cup', target: 'ml', targetName: 'ml', factor: 236.588 },
    cups: { name: 'cups', target: 'ml', targetName: 'ml', factor: 236.588 },
    tbsp: { name: 'tbsp', target: 'ml', targetName: 'ml', factor: 14.787 },
    tsp: { name: 'tsp', target: 'ml', targetName: 'ml', factor: 4.929 },
    pt: { name: 'pt', target: 'ml', targetName: 'ml', factor: 473.176 },
    qt: { name: 'qt', target: 'L', targetName: 'liters', factor: 0.946353 },

    // Speed
    mph: { name: 'mph', target: 'km/h', targetName: 'km/h', factor: 1.60934 },
    'km/h': { name: 'km/h', target: 'mph', targetName: 'mph', factor: 0.621371 },
    kph: { name: 'kph', target: 'mph', targetName: 'mph', factor: 0.621371 },
    kmh: { name: 'kmh', target: 'mph', targetName: 'mph', factor: 0.621371 },

    // Data
    KB: { name: 'KB', target: 'MB', targetName: 'MB', factor: 0.000976563 },
    MB: { name: 'MB', target: 'GB', targetName: 'GB', factor: 0.000976563 },
    GB: { name: 'GB', target: 'TB', targetName: 'TB', factor: 0.000976563 },
    TB: { name: 'TB', target: 'GB', targetName: 'GB', factor: 1024 },

    // Energy
    kcal: { name: 'kcal', target: 'kJ', targetName: 'kJ', factor: 4.184 },
    cal: { name: 'cal', target: 'J', targetName: 'J', factor: 4.184 },
    kJ: { name: 'kJ', target: 'kcal', targetName: 'kcal', factor: 0.239006 },
  };

  // ── Temperature Detection ──────────────────────────────
  function parseTemperature(text) {
    const patterns = [
      { regex: /(-?\d+\.?\d*)\s*°?[Ff](?:ahrenheit)?/g, from: 'F' },
      { regex: /(-?\d+\.?\d*)\s*°[Cc](?:elsius)?/g, from: 'C' },
      { regex: /(-?\d+\.?\d*)\s*[Kk](?:elvin)?/g, from: 'K' }
    ];

    for (const p of patterns) {
      p.regex.lastIndex = 0;
      const match = p.regex.exec(text);
      if (match) {
        const value = parseFloat(match[1]);
        if (isNaN(value)) continue;

        let conversions = [];
        if (p.from === 'F') {
          const c = (value - 32) * 5 / 9;
          conversions.push(`${c.toFixed(1)}°C`);
          conversions.push(`${(c + 273.15).toFixed(1)}K`);
        } else if (p.from === 'C') {
          const f = value * 9 / 5 + 32;
          conversions.push(`${f.toFixed(1)}°F`);
          conversions.push(`${(value + 273.15).toFixed(1)}K`);
        } else if (p.from === 'K') {
          const c = value - 273.15;
          conversions.push(`${c.toFixed(1)}°C`);
          conversions.push(`${(c * 9 / 5 + 32).toFixed(1)}°F`);
        }

        return { value, unit: p.from, conversions };
      }
    }
    return null;
  }

  // ── Currency Detection ─────────────────────────────────
  function parseCurrency(text) {
    const patterns = [
      { regex: /\$\s*([\d,]+\.?\d*)/, code: 'USD', symbol: '$' },
      { regex: /€\s*([\d,]+\.?\d*)/, code: 'EUR', symbol: '€' },
      { regex: /£\s*([\d,]+\.?\d*)/, code: 'GBP', symbol: '£' },
      { regex: /¥\s*([\d,]+\.?\d*)/, code: 'JPY', symbol: '¥' },
      { regex: /₹\s*([\d,]+\.?\d*)/, code: 'INR', symbol: '₹' },
      { regex: /([\d,]+\.?\d*)\s*USD/i, code: 'USD', symbol: '$' },
      { regex: /([\d,]+\.?\d*)\s*EUR/i, code: 'EUR', symbol: '€' },
      { regex: /([\d,]+\.?\d*)\s*GBP/i, code: 'GBP', symbol: '£' },
      { regex: /([\d,]+\.?\d*)\s*INR/i, code: 'INR', symbol: '₹' },
    ];

    for (const p of patterns) {
      const match = text.match(p.regex);
      if (match) {
        const value = parseFloat((match[1] || match[0].replace(/[^\d.,]/g, '')).replace(/,/g, ''));
        if (isNaN(value) || !currencyRates) return null;

        const targets = ['USD', 'EUR', 'GBP', 'INR', 'JPY'].filter(c => c !== p.code);
        const conversions = targets.slice(0, 3).map(code => {
          const rate = currencyRates[code] / currencyRates[p.code];
          const converted = value * rate;
          const sym = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', INR: '₹' }[code] || code;
          return `${sym}${converted.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
        });

        return { value, unit: p.code, conversions };
      }
    }
    return null;
  }

  // ── Parse Selected Text ────────────────────────────────
  function parseSelection(text) {
    if (!text || text.length > 200) return null;

    // Try currency first
    const currency = parseCurrency(text);
    if (currency) return currency;

    // Try temperature
    const temp = parseTemperature(text);
    if (temp) return temp;

    // Try unit patterns
    const regex = /(-?\d[\d,]*\.?\d*)\s*([a-zA-Zμ°/²³]+(?:\s*\/\s*[a-zA-Z]+)?)/;
    const match = text.match(regex);
    if (!match) return null;

    const value = parseFloat(match[1].replace(/,/g, ''));
    const unitStr = match[2].trim().toLowerCase();

    if (isNaN(value)) return null;

    // Find matching unit
    const unitKey = Object.keys(QUICK_UNITS).find(k => k.toLowerCase() === unitStr);
    if (!unitKey) return null;

    const unitDef = QUICK_UNITS[unitKey];
    const converted = value * unitDef.factor;

    return {
      value,
      unit: unitDef.name,
      conversions: [`${converted.toLocaleString('en-US', { maximumFractionDigits: 4 })} ${unitDef.targetName}`]
    };
  }

  // ── Tooltip ────────────────────────────────────────────
  function createTooltip() {
    if (tooltipEl) return tooltipEl;

    tooltipEl = document.createElement('div');
    tooltipEl.id = 'unitsnap-tooltip';
    tooltipEl.setAttribute('role', 'tooltip');
    tooltipEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(tooltipEl);

    return tooltipEl;
  }

  function showTooltip(x, y, result) {
    const tooltip = createTooltip();

    const originalText = `${result.value.toLocaleString('en-US')} ${result.unit}`;
    const conversionsHTML = result.conversions.map(c =>
      `<span class="unitsnap-conversion">${c}</span>`
    ).join('');

    tooltip.innerHTML = `
      <div class="unitsnap-tooltip-header">
        <span class="unitsnap-tooltip-icon">🔄</span>
        <span class="unitsnap-tooltip-original">${originalText}</span>
      </div>
      <div class="unitsnap-tooltip-conversions">${conversionsHTML}</div>
      <div class="unitsnap-tooltip-footer">
        <button class="unitsnap-tooltip-copy" title="Copy conversions">📋 Copy</button>
        <button class="unitsnap-tooltip-more" title="Open in UnitSnap">🔄 More</button>
      </div>
    `;

    // Position
    const rect = tooltip.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;

    let left = x;
    let top = y + 10;

    // Ensure tooltip stays in viewport
    tooltip.style.display = 'block';
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;

    const tooltipRect = tooltip.getBoundingClientRect();
    if (tooltipRect.right > viewportW - 10) {
      left = viewportW - tooltipRect.width - 10;
    }
    if (tooltipRect.bottom > viewportH - 10) {
      top = y - tooltipRect.height - 10;
    }
    if (left < 10) left = 10;
    if (top < 10) top = 10;

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.classList.add('unitsnap-tooltip-visible');

    // Copy button
    tooltip.querySelector('.unitsnap-tooltip-copy')?.addEventListener('click', (e) => {
      e.stopPropagation();
      navigator.clipboard.writeText(result.conversions.join(' · ')).then(() => {
        const btn = tooltip.querySelector('.unitsnap-tooltip-copy');
        if (btn) btn.textContent = '✅ Copied!';
        setTimeout(() => hideTooltip(), 1000);
      });
    });

    // More button - open side panel with text
    tooltip.querySelector('.unitsnap-tooltip-more')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const selectedText = window.getSelection().toString().trim();
      chrome.runtime.sendMessage({
        type: 'CONVERT_FROM_CONTENT',
        text: selectedText || `${result.value} ${result.unit}`
      });
      hideTooltip();
    });
  }

  function hideTooltip() {
    if (tooltipEl) {
      tooltipEl.classList.remove('unitsnap-tooltip-visible');
      tooltipEl.style.display = 'none';
    }
  }

  // ── Selection Handler ──────────────────────────────────
  function handleSelection(e) {
    if (!autoDetect) return;

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const selection = window.getSelection();
      const text = selection?.toString().trim();

      if (!text || text.length < 2 || text.length > 200) {
        return;
      }

      // Don't show tooltip on our own tooltip
      if (e.target.closest('#unitsnap-tooltip')) return;

      const result = parseSelection(text);
      if (result && result.conversions.length > 0) {
        // Get position from selection range
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        showTooltip(
          rect.left + window.scrollX,
          rect.bottom + window.scrollY,
          result
        );
      }
    }, 300);
  }

  // ── Event Binding ──────────────────────────────────────
  document.addEventListener('mouseup', handleSelection);

  document.addEventListener('mousedown', (e) => {
    if (!e.target.closest('#unitsnap-tooltip')) {
      hideTooltip();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      hideTooltip();
    }
  });

  // Scroll hides tooltip
  window.addEventListener('scroll', hideTooltip, { passive: true });
})();
