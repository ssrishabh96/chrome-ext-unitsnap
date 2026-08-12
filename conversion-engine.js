/* ============================================================
   UnitSnap — Conversion Engine
   Pure conversion logic. No DOM, no Chrome APIs.
   Imported by both sidepanel.js and content.js.
   ============================================================ */

'use strict';

const UnitSnapEngine = (() => {

  // ── Unit Definitions ──────────────────────────────────────
  // Each category has units with: name, symbol(s), factor (to base unit)
  // For temperature, special convert functions are used.

  const CATEGORIES = {
    length: {
      label: 'Length',
      icon: '📏',
      baseUnit: 'm',
      units: {
        km:   { name: 'Kilometer',    symbols: ['km', 'kilometers', 'kilometre', 'kilometres'], factor: 1000 },
        m:    { name: 'Meter',        symbols: ['m', 'meters', 'metre', 'metres'], factor: 1 },
        cm:   { name: 'Centimeter',   symbols: ['cm', 'centimeters', 'centimetre', 'centimetres'], factor: 0.01 },
        mm:   { name: 'Millimeter',   symbols: ['mm', 'millimeters', 'millimetre', 'millimetres'], factor: 0.001 },
        um:   { name: 'Micrometer',   symbols: ['μm', 'um', 'micron', 'microns', 'micrometers', 'micrometres'], factor: 1e-6 },
        nm:   { name: 'Nanometer',    symbols: ['nm', 'nanometers', 'nanometre', 'nanometres'], factor: 1e-9 },
        mi:   { name: 'Mile',         symbols: ['mi', 'mile', 'miles'], factor: 1609.344 },
        yd:   { name: 'Yard',         symbols: ['yd', 'yard', 'yards'], factor: 0.9144 },
        ft:   { name: 'Foot',         symbols: ['ft', 'foot', 'feet', "'"], factor: 0.3048 },
        in:   { name: 'Inch',         symbols: ['in', 'inch', 'inches', '"'], factor: 0.0254 },
        nmi:  { name: 'Nautical Mile',symbols: ['nmi', 'nautical mile', 'nautical miles'], factor: 1852 },
        ly:   { name: 'Light Year',   symbols: ['ly', 'light year', 'light years', 'light-year', 'light-years'], factor: 9.461e15 },
        au:   { name: 'Astronomical Unit', symbols: ['au', 'AU'], factor: 1.496e11 }
      }
    },

    weight: {
      label: 'Weight / Mass',
      icon: '⚖️',
      baseUnit: 'kg',
      units: {
        t:    { name: 'Metric Ton',   symbols: ['t', 'tonne', 'tonnes', 'metric ton', 'metric tons'], factor: 1000 },
        kg:   { name: 'Kilogram',     symbols: ['kg', 'kilogram', 'kilograms', 'kilo', 'kilos'], factor: 1 },
        g:    { name: 'Gram',         symbols: ['g', 'gram', 'grams'], factor: 0.001 },
        mg:   { name: 'Milligram',    symbols: ['mg', 'milligram', 'milligrams'], factor: 1e-6 },
        ug:   { name: 'Microgram',    symbols: ['μg', 'ug', 'mcg', 'microgram', 'micrograms'], factor: 1e-9 },
        lb:   { name: 'Pound',        symbols: ['lb', 'lbs', 'pound', 'pounds'], factor: 0.45359237 },
        oz:   { name: 'Ounce',        symbols: ['oz', 'ounce', 'ounces'], factor: 0.028349523 },
        st:   { name: 'Stone',        symbols: ['st', 'stone', 'stones'], factor: 6.35029318 },
        ton:  { name: 'US Ton',       symbols: ['ton', 'tons', 'short ton', 'short tons'], factor: 907.18474 }
      }
    },

    temperature: {
      label: 'Temperature',
      icon: '🌡️',
      baseUnit: 'C',
      isSpecial: true,
      units: {
        C:    { name: 'Celsius',      symbols: ['°C', '°c', 'C', 'celsius', 'centigrade'] },
        F:    { name: 'Fahrenheit',   symbols: ['°F', '°f', 'F', 'fahrenheit'] },
        K:    { name: 'Kelvin',       symbols: ['K', 'kelvin'] },
        R:    { name: 'Rankine',      symbols: ['°R', 'R', 'rankine'] }
      }
    },

    volume: {
      label: 'Volume',
      icon: '🧪',
      baseUnit: 'L',
      units: {
        m3:   { name: 'Cubic Meter',  symbols: ['m³', 'm3', 'cubic meter', 'cubic meters', 'cubic metre', 'cubic metres'], factor: 1000 },
        L:    { name: 'Liter',        symbols: ['L', 'l', 'liter', 'liters', 'litre', 'litres'], factor: 1 },
        mL:   { name: 'Milliliter',   symbols: ['mL', 'ml', 'milliliter', 'milliliters', 'millilitre', 'millilitres'], factor: 0.001 },
        gal:  { name: 'US Gallon',    symbols: ['gal', 'gallon', 'gallons'], factor: 3.78541 },
        qt:   { name: 'US Quart',     symbols: ['qt', 'quart', 'quarts'], factor: 0.946353 },
        pt:   { name: 'US Pint',      symbols: ['pt', 'pint', 'pints'], factor: 0.473176 },
        cup:  { name: 'US Cup',       symbols: ['cup', 'cups'], factor: 0.236588 },
        floz: { name: 'US Fluid Oz',  symbols: ['fl oz', 'fl. oz', 'fluid ounce', 'fluid ounces', 'floz'], factor: 0.0295735 },
        tbsp: { name: 'Tablespoon',   symbols: ['tbsp', 'tablespoon', 'tablespoons', 'Tbsp'], factor: 0.0147868 },
        tsp:  { name: 'Teaspoon',     symbols: ['tsp', 'teaspoon', 'teaspoons'], factor: 0.00492892 },
        igal: { name: 'Imperial Gal', symbols: ['imp gal', 'imperial gallon', 'imperial gallons'], factor: 4.54609 }
      }
    },

    area: {
      label: 'Area',
      icon: '📐',
      baseUnit: 'sqm',
      units: {
        sqkm: { name: 'Square Km',    symbols: ['km²', 'km2', 'sq km', 'square km', 'square kilometer', 'square kilometers'], factor: 1e6 },
        sqm:  { name: 'Square Meter', symbols: ['m²', 'm2', 'sq m', 'square meter', 'square meters', 'square metre', 'square metres'], factor: 1 },
        sqcm: { name: 'Square Cm',    symbols: ['cm²', 'cm2', 'sq cm'], factor: 1e-4 },
        ha:   { name: 'Hectare',      symbols: ['ha', 'hectare', 'hectares'], factor: 10000 },
        acre: { name: 'Acre',         symbols: ['acre', 'acres', 'ac'], factor: 4046.8564 },
        sqmi: { name: 'Square Mile',  symbols: ['mi²', 'mi2', 'sq mi', 'square mile', 'square miles'], factor: 2.59e6 },
        sqft: { name: 'Square Foot',  symbols: ['ft²', 'ft2', 'sq ft', 'square foot', 'square feet'], factor: 0.092903 },
        sqyd: { name: 'Square Yard',  symbols: ['yd²', 'yd2', 'sq yd', 'square yard', 'square yards'], factor: 0.836127 },
        sqin: { name: 'Square Inch',  symbols: ['in²', 'in2', 'sq in', 'square inch', 'square inches'], factor: 6.4516e-4 }
      }
    },

    speed: {
      label: 'Speed',
      icon: '🏎️',
      baseUnit: 'mps',
      units: {
        mps:  { name: 'Meters/sec',   symbols: ['m/s', 'mps', 'meters per second', 'metres per second'], factor: 1 },
        kmh:  { name: 'Km/hour',      symbols: ['km/h', 'kmh', 'kph', 'kilometers per hour', 'kilometres per hour'], factor: 0.277778 },
        mph:  { name: 'Miles/hour',   symbols: ['mph', 'miles per hour', 'mi/h'], factor: 0.44704 },
        kn:   { name: 'Knot',         symbols: ['kn', 'kt', 'knot', 'knots'], factor: 0.514444 },
        fps:  { name: 'Feet/sec',     symbols: ['ft/s', 'fps', 'feet per second'], factor: 0.3048 },
        mach: { name: 'Mach',         symbols: ['mach', 'Ma'], factor: 343 },
        c:    { name: 'Speed of Light',symbols: ['c'], factor: 299792458 }
      }
    },

    datasize: {
      label: 'Data Size',
      icon: '💾',
      baseUnit: 'B',
      units: {
        bit:  { name: 'Bit',          symbols: ['bit', 'bits', 'b'], factor: 0.125 },
        B:    { name: 'Byte',         symbols: ['B', 'byte', 'bytes'], factor: 1 },
        KB:   { name: 'Kilobyte',     symbols: ['KB', 'kB', 'kilobyte', 'kilobytes'], factor: 1024 },
        MB:   { name: 'Megabyte',     symbols: ['MB', 'megabyte', 'megabytes'], factor: 1048576 },
        GB:   { name: 'Gigabyte',     symbols: ['GB', 'gigabyte', 'gigabytes'], factor: 1073741824 },
        TB:   { name: 'Terabyte',     symbols: ['TB', 'terabyte', 'terabytes'], factor: 1099511627776 },
        PB:   { name: 'Petabyte',     symbols: ['PB', 'petabyte', 'petabytes'], factor: 1125899906842624 },
        Kbit: { name: 'Kilobit',      symbols: ['Kbit', 'kbit', 'Kb', 'kilobit', 'kilobits'], factor: 128 },
        Mbit: { name: 'Megabit',      symbols: ['Mbit', 'mbit', 'Mb', 'megabit', 'megabits'], factor: 131072 },
        Gbit: { name: 'Gigabit',      symbols: ['Gbit', 'gbit', 'Gb', 'gigabit', 'gigabits'], factor: 134217728 }
      }
    },

    time: {
      label: 'Time',
      icon: '⏱️',
      baseUnit: 's',
      units: {
        ns:   { name: 'Nanosecond',   symbols: ['ns', 'nanosecond', 'nanoseconds'], factor: 1e-9 },
        us:   { name: 'Microsecond',  symbols: ['μs', 'us', 'microsecond', 'microseconds'], factor: 1e-6 },
        ms:   { name: 'Millisecond',  symbols: ['ms', 'millisecond', 'milliseconds'], factor: 0.001 },
        s:    { name: 'Second',       symbols: ['s', 'sec', 'second', 'seconds'], factor: 1 },
        min:  { name: 'Minute',       symbols: ['min', 'minute', 'minutes'], factor: 60 },
        hr:   { name: 'Hour',         symbols: ['hr', 'hour', 'hours', 'h'], factor: 3600 },
        day:  { name: 'Day',          symbols: ['day', 'days', 'd'], factor: 86400 },
        wk:   { name: 'Week',         symbols: ['wk', 'week', 'weeks'], factor: 604800 },
        mo:   { name: 'Month (avg)',  symbols: ['mo', 'month', 'months'], factor: 2629746 },
        yr:   { name: 'Year',         symbols: ['yr', 'year', 'years'], factor: 31556952 }
      }
    },

    energy: {
      label: 'Energy',
      icon: '⚡',
      baseUnit: 'J',
      units: {
        J:    { name: 'Joule',        symbols: ['J', 'joule', 'joules'], factor: 1 },
        kJ:   { name: 'Kilojoule',    symbols: ['kJ', 'kilojoule', 'kilojoules'], factor: 1000 },
        cal:  { name: 'Calorie',      symbols: ['cal', 'calorie', 'calories'], factor: 4.184 },
        kcal: { name: 'Kilocalorie',  symbols: ['kcal', 'kilocalorie', 'kilocalories', 'Cal', 'food calorie'], factor: 4184 },
        Wh:   { name: 'Watt-hour',    symbols: ['Wh', 'watt-hour', 'watt hour'], factor: 3600 },
        kWh:  { name: 'Kilowatt-hour',symbols: ['kWh', 'kilowatt-hour', 'kilowatt hour'], factor: 3600000 },
        BTU:  { name: 'BTU',          symbols: ['BTU', 'btu', 'British thermal unit'], factor: 1055.06 },
        eV:   { name: 'Electron Volt',symbols: ['eV', 'electron volt'], factor: 1.602e-19 }
      }
    },

    pressure: {
      label: 'Pressure',
      icon: '🎈',
      baseUnit: 'Pa',
      units: {
        Pa:   { name: 'Pascal',       symbols: ['Pa', 'pascal', 'pascals'], factor: 1 },
        kPa:  { name: 'Kilopascal',   symbols: ['kPa', 'kilopascal', 'kilopascals'], factor: 1000 },
        bar:  { name: 'Bar',          symbols: ['bar', 'bars'], factor: 100000 },
        atm:  { name: 'Atmosphere',   symbols: ['atm', 'atmosphere', 'atmospheres'], factor: 101325 },
        psi:  { name: 'PSI',          symbols: ['psi', 'PSI', 'pounds per square inch'], factor: 6894.76 },
        mmHg: { name: 'mmHg',         symbols: ['mmHg', 'mm Hg', 'torr', 'Torr'], factor: 133.322 },
        inHg: { name: 'inHg',         symbols: ['inHg', 'in Hg', 'inches of mercury'], factor: 3386.39 }
      }
    },

    cooking: {
      label: 'Cooking',
      icon: '🍳',
      baseUnit: 'mL_cook',
      units: {
        cup_cook:  { name: 'Cup',         symbols: ['cup', 'cups'], factor: 236.588 },
        tbsp_cook: { name: 'Tablespoon',  symbols: ['tbsp', 'tablespoon', 'tablespoons', 'Tbsp'], factor: 14.7868 },
        tsp_cook:  { name: 'Teaspoon',    symbols: ['tsp', 'teaspoon', 'teaspoons'], factor: 4.92892 },
        floz_cook: { name: 'Fluid Oz',    symbols: ['fl oz', 'fluid ounce', 'fluid ounces'], factor: 29.5735 },
        mL_cook:   { name: 'Milliliter',  symbols: ['mL', 'ml', 'milliliter', 'milliliters'], factor: 1 },
        L_cook:    { name: 'Liter',       symbols: ['L', 'l', 'liter', 'liters'], factor: 1000 },
        pt_cook:   { name: 'Pint',        symbols: ['pt', 'pint', 'pints'], factor: 473.176 },
        qt_cook:   { name: 'Quart',       symbols: ['qt', 'quart', 'quarts'], factor: 946.353 },
        gal_cook:  { name: 'Gallon',      symbols: ['gal', 'gallon', 'gallons'], factor: 3785.41 },
        stick:     { name: 'Stick (butter)', symbols: ['stick', 'sticks'], factor: 118.294 },
        pinch:     { name: 'Pinch',       symbols: ['pinch', 'pinches'], factor: 0.616 },
        dash:      { name: 'Dash',        symbols: ['dash', 'dashes'], factor: 0.616 }
      }
    }
  };

  // ── Temperature Special Conversions ───────────────────────
  function tempConvert(value, from, to) {
    // Convert to Celsius first
    let celsius;
    switch (from) {
      case 'C': celsius = value; break;
      case 'F': celsius = (value - 32) * 5 / 9; break;
      case 'K': celsius = value - 273.15; break;
      case 'R': celsius = (value - 491.67) * 5 / 9; break;
      default: return NaN;
    }

    // Convert from Celsius to target
    switch (to) {
      case 'C': return celsius;
      case 'F': return celsius * 9 / 5 + 32;
      case 'K': return celsius + 273.15;
      case 'R': return (celsius + 273.15) * 9 / 5;
      default: return NaN;
    }
  }

  // ── Core Conversion ───────────────────────────────────────
  function convert(value, fromUnit, toUnit, category) {
    const cat = CATEGORIES[category];
    if (!cat) return NaN;

    if (cat.isSpecial && category === 'temperature') {
      return tempConvert(value, fromUnit, toUnit);
    }

    const from = cat.units[fromUnit];
    const to = cat.units[toUnit];
    if (!from || !to) return NaN;

    // value * fromFactor = base units → divide by toFactor
    return (value * from.factor) / to.factor;
  }

  // ── Convert to All Units in Category ──────────────────────
  function convertAll(value, fromUnit, category) {
    const cat = CATEGORIES[category];
    if (!cat) return [];

    const results = [];
    for (const [unitKey, unitDef] of Object.entries(cat.units)) {
      if (unitKey === fromUnit) continue;

      const converted = convert(value, fromUnit, unitKey, category);
      if (isNaN(converted)) continue;

      results.push({
        unit: unitKey,
        name: unitDef.name,
        symbol: unitDef.symbols[0],
        value: converted
      });
    }

    return results;
  }

  // ── Currency Conversion ───────────────────────────────────
  function convertCurrency(value, fromCode, toCode, rates) {
    if (!rates || !rates[fromCode] || !rates[toCode]) return NaN;
    // Both rates are relative to USD
    const inUSD = value / rates[fromCode];
    return inUSD * rates[toCode];
  }

  function convertCurrencyAll(value, fromCode, rates) {
    if (!rates || !rates[fromCode]) return [];

    const results = [];
    for (const [code, rate] of Object.entries(rates)) {
      if (code === fromCode) continue;
      const converted = convertCurrency(value, fromCode, code, rates);
      if (isNaN(converted)) continue;
      results.push({
        unit: code,
        name: CURRENCY_NAMES[code] || code,
        symbol: code,
        value: converted
      });
    }

    return results;
  }

  // ── Popular Currency Names ────────────────────────────────
  const CURRENCY_NAMES = {
    USD: 'US Dollar', EUR: 'Euro', GBP: 'British Pound', JPY: 'Japanese Yen',
    AUD: 'Australian Dollar', CAD: 'Canadian Dollar', CHF: 'Swiss Franc',
    CNY: 'Chinese Yuan', INR: 'Indian Rupee', MXN: 'Mexican Peso',
    BRL: 'Brazilian Real', KRW: 'South Korean Won', SGD: 'Singapore Dollar',
    HKD: 'Hong Kong Dollar', NOK: 'Norwegian Krone', SEK: 'Swedish Krona',
    DKK: 'Danish Krone', NZD: 'New Zealand Dollar', ZAR: 'South African Rand',
    TRY: 'Turkish Lira', THB: 'Thai Baht', TWD: 'Taiwan Dollar',
    PLN: 'Polish Złoty', CZK: 'Czech Koruna', HUF: 'Hungarian Forint',
    ILS: 'Israeli Shekel', MYR: 'Malaysian Ringgit', PHP: 'Philippine Peso',
    IDR: 'Indonesian Rupiah', ISK: 'Icelandic Króna', BGN: 'Bulgarian Lev',
    RON: 'Romanian Leu', HRK: 'Croatian Kuna'
  };

  const CURRENCY_SYMBOLS = {
    USD: '$', EUR: '€', GBP: '£', JPY: '¥', INR: '₹', KRW: '₩',
    CNY: '¥', BRL: 'R$', TRY: '₺', THB: '฿', PLN: 'zł', ILS: '₪',
    CHF: 'CHF', AUD: 'A$', CAD: 'C$', HKD: 'HK$', SGD: 'S$',
    NZD: 'NZ$', MXN: 'MX$', ZAR: 'R', SEK: 'kr', NOK: 'kr', DKK: 'kr'
  };

  // ── Text Parsing ──────────────────────────────────────────
  // Detect numbers + unit patterns in free text
  function parseText(text) {
    if (!text || typeof text !== 'string') return [];

    const cleanedText = text.trim();
    const results = [];

    // Build a comprehensive symbol-to-unit map
    const symbolMap = [];
    for (const [catKey, cat] of Object.entries(CATEGORIES)) {
      for (const [unitKey, unitDef] of Object.entries(cat.units)) {
        for (const sym of unitDef.symbols) {
          symbolMap.push({
            symbol: sym,
            unit: unitKey,
            category: catKey,
            priority: sym.length // longer matches are more specific
          });
        }
      }
    }

    // Sort by symbol length descending for greedy matching
    symbolMap.sort((a, b) => b.priority - a.priority);

    // Currency detection patterns
    const currencyPatterns = [
      { regex: /\$\s*([\d,]+\.?\d*)/g, code: 'USD' },
      { regex: /€\s*([\d,]+\.?\d*)/g, code: 'EUR' },
      { regex: /£\s*([\d,]+\.?\d*)/g, code: 'GBP' },
      { regex: /¥\s*([\d,]+\.?\d*)/g, code: 'JPY' },
      { regex: /₹\s*([\d,]+\.?\d*)/g, code: 'INR' },
      { regex: /([\d,]+\.?\d*)\s*(?:USD|usd)/g, code: 'USD' },
      { regex: /([\d,]+\.?\d*)\s*(?:EUR|eur)/g, code: 'EUR' },
      { regex: /([\d,]+\.?\d*)\s*(?:GBP|gbp)/g, code: 'GBP' },
      { regex: /([\d,]+\.?\d*)\s*(?:JPY|jpy)/g, code: 'JPY' },
      { regex: /([\d,]+\.?\d*)\s*(?:INR|inr)/g, code: 'INR' },
      { regex: /([\d,]+\.?\d*)\s*(?:CAD|cad)/g, code: 'CAD' },
      { regex: /([\d,]+\.?\d*)\s*(?:AUD|aud)/g, code: 'AUD' },
      { regex: /([\d,]+\.?\d*)\s*(?:CHF|chf)/g, code: 'CHF' }
    ];

    // Check currencies first (symbol-prefixed like $100)
    for (const cp of currencyPatterns) {
      cp.regex.lastIndex = 0;
      let match;
      while ((match = cp.regex.exec(cleanedText)) !== null) {
        const numStr = match[1] || match[0].replace(/[^\d.,]/g, '');
        const value = parseFloat(numStr.replace(/,/g, ''));
        if (!isNaN(value) && value !== 0) {
          results.push({
            value,
            unit: cp.code,
            category: 'currency',
            original: match[0].trim()
          });
        }
      }
    }

    // Match number + unit patterns
    // Pattern: optional negative, digits, optional decimals, optional space, unit symbol
    for (const entry of symbolMap) {
      const escapedSym = entry.symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Word boundary variations: allow degree sign, allow start-of-word
      const regex = new RegExp(
        `(-?[\\d,]+\\.?\\d*)\\s*${escapedSym}(?:\\b|$|[\\s,;.!?)]|(?=[A-Z]))`,
        'gi'
      );

      let match;
      while ((match = regex.exec(cleanedText)) !== null) {
        const value = parseFloat(match[1].replace(/,/g, ''));
        if (isNaN(value)) continue;

        // Avoid duplicates
        const isDup = results.some(r =>
          Math.abs(r.value - value) < 0.0001 &&
          r.category === entry.category
        );
        if (!isDup) {
          results.push({
            value,
            unit: entry.unit,
            category: entry.category,
            original: match[0].trim()
          });
        }
      }
    }

    return results;
  }

  // ── Smart Format ──────────────────────────────────────────
  function formatValue(value) {
    if (value === 0) return '0';
    const abs = Math.abs(value);

    if (abs >= 1e15) return value.toExponential(2);
    if (abs >= 1e6) return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
    if (abs >= 1000) return value.toLocaleString('en-US', { maximumFractionDigits: 4 });
    if (abs >= 1) return value.toLocaleString('en-US', { maximumFractionDigits: 6 });
    if (abs >= 0.001) return value.toLocaleString('en-US', { maximumFractionDigits: 8 });
    return value.toExponential(4);
  }

  // ── Public API ────────────────────────────────────────────
  return {
    CATEGORIES,
    CURRENCY_NAMES,
    CURRENCY_SYMBOLS,
    convert,
    convertAll,
    convertCurrency,
    convertCurrencyAll,
    parseText,
    formatValue,
    tempConvert
  };
})();

// Export for different contexts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = UnitSnapEngine;
}
