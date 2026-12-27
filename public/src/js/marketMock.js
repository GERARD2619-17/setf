const MARKET_CATEGORIES = [
  { id: 'all', label: 'Todos', icon: '✦' },
  { id: 'ai', label: 'Artificial Intelligence', icon: '🤖' },
  { id: 'ethereum', label: 'Ethereum Family', icon: '🐳' },
  { id: 'altcoins', label: 'Altcoins', icon: '🪙' },
  { id: 'popular', label: 'Most popular', icon: '😎' },
  { id: 'dividends', label: 'Dividendos', icon: '👑' },
  { id: 'technology', label: 'Technology', icon: '💻' },
  { id: 'crypto', label: 'Crypto ETFs', icon: '💎' },
  { id: 'pharma', label: 'Pharma', icon: '💊' },
  { id: 'energy', label: 'Energy', icon: '🔋' },
  { id: 'software', label: 'Software', icon: '🪟' },
  { id: 'nichos', label: 'Nichos', icon: '🧭' },
];

const MARKET_ASSETS = [
  { ticker: 'SPY', name: 'SPDR S&P 500 ETF', category: 'popular', tier: 'inicial', currentPrice: 731.35, changeAbs: 3.96, changePct: 0.54, dividendYieldPct: 1.15, dividendFrequency: 'Trimestral', color: '#111827' },
  { ticker: 'QQQ', name: 'Invesco QQQ Trust', category: 'ai', categories: ['ai', 'technology'], tier: 'crecimiento', currentPrice: 677.19, changeAbs: 0.48, changePct: 0.07, dividendYieldPct: 0.55, dividendFrequency: 'Trimestral', color: '#2563eb' },
  { ticker: 'VOO', name: 'Vanguard S&P 500 ETF', category: 'dividends', tier: 'inicial', currentPrice: 672.45, changeAbs: 3.79, changePct: 0.56, dividendYieldPct: 1.25, dividendFrequency: 'Trimestral', color: '#b91c1c' },
  { ticker: 'AAPL', name: 'Apple Inc.', category: 'ai', categories: ['ai', 'technology'], tier: 'inversionistas', currentPrice: 342.43, changeAbs: 4.67, changePct: 1.38, dividendYieldPct: 0.40, dividendFrequency: 'Trimestral', color: '#111827' },
  { ticker: 'TSLA', name: 'Tesla Inc.', category: 'energy', categories: ['ai', 'energy'], tier: 'crecimiento', currentPrice: 392.10, changeAbs: -1.22, changePct: -0.31, dividendYieldPct: 0, dividendFrequency: 'Sin dividendos estimados', color: '#dc2626' },
  { ticker: 'AMZN', name: 'Amazon.com Inc.', category: 'technology', categories: ['ai', 'technology'], tier: 'crecimiento', currentPrice: 232.00, changeAbs: -1.12, changePct: -0.48, dividendYieldPct: 0, dividendFrequency: 'Sin dividendos estimados', color: '#f59e0b' },
  { ticker: 'GOOG', name: 'Alphabet Inc. (Google)', category: 'technology', categories: ['ai', 'technology'], tier: 'crecimiento', currentPrice: 312.00, changeAbs: 1.45, changePct: 0.47, dividendYieldPct: 0.25, dividendFrequency: 'Trimestral', color: '#4285f4' },
  { ticker: 'PLTR', name: 'Palantir Technologies Inc.', category: 'technology', categories: ['ai', 'technology'], tier: 'crecimiento', currentPrice: 174.00, changeAbs: -2.35, changePct: -1.33, dividendYieldPct: 0, dividendFrequency: 'Sin dividendos estimados', color: '#111827' },
  { ticker: 'VTI', name: 'Vanguard Total Stock Market', category: 'nichos', tier: 'inicial', currentPrice: 289.10, changeAbs: 1.25, changePct: 0.43, dividendYieldPct: 1.30, dividendFrequency: 'Trimestral', color: '#059669' },
  { ticker: 'KO', name: 'Coca-Cola', category: 'dividends', tier: 'dividendos', currentPrice: 70.20, changeAbs: 0.35, changePct: 0.50, dividendYieldPct: 2.90, dividendFrequency: 'Trimestral', color: '#dc2626' },
  { ticker: 'SCHD', name: 'Schwab U.S. Dividend Equity ETF', category: 'dividends', tier: 'dividendos', currentPrice: 27.80, changeAbs: 0.11, changePct: 0.40, dividendYieldPct: 3.45, dividendFrequency: 'Trimestral', color: '#1d4ed8' },
  { ticker: 'PG', name: 'Procter & Gamble', category: 'dividends', tier: 'dividendos', currentPrice: 158.50, changeAbs: 0.55, changePct: 0.35, dividendYieldPct: 2.45, dividendFrequency: 'Trimestral', color: '#2563eb' },
  { ticker: 'PEP', name: 'PepsiCo', category: 'dividends', tier: 'dividendos', currentPrice: 150.30, changeAbs: 0.42, changePct: 0.28, dividendYieldPct: 3.35, dividendFrequency: 'Trimestral', color: '#4f46e5' },
  { ticker: 'BUYO', name: 'BUYO', category: 'popular', tier: 'inicial', currentPrice: 0.00, changeAbs: 0.00, changePct: 0.00, dividendYieldPct: 0, dividendFrequency: 'No estimado', color: '#111827' },
  { ticker: 'KF', name: 'KF', category: 'energy', tier: 'crecimiento', currentPrice: 55.00, changeAbs: 2.21, changePct: 4.18, dividendYieldPct: 0, dividendFrequency: 'No estimado', color: '#111827' },
  { ticker: 'NIVF', name: 'NIVF', category: 'pharma', tier: 'crecimiento', currentPrice: 0.0155, changeAbs: -0.00, changePct: -9.35, dividendYieldPct: 0, dividendFrequency: 'No estimado', color: '#111827' },
  { ticker: 'HUBC', name: 'HUBC', category: 'technology', tier: 'crecimiento', currentPrice: 0.1084, changeAbs: -0.01, changePct: -10.56, dividendYieldPct: 0, dividendFrequency: 'No estimado', color: '#111827' },
  { ticker: 'FBLG', name: 'FBLG', category: 'crypto', tier: 'crecimiento', currentPrice: 0.0402, changeAbs: 0.00, changePct: 2.81, dividendYieldPct: 0, dividendFrequency: 'No estimado', color: '#111827' },
  { ticker: 'AMOD', name: 'AMOD', category: 'technology', tier: 'crecimiento', currentPrice: 0.0813, changeAbs: 0.02, changePct: 40.90, dividendYieldPct: 0, dividendFrequency: 'No estimado', color: '#111827' },
  { ticker: 'OMI', name: 'OMI', category: 'pharma', tier: 'crecimiento', currentPrice: 0.121, changeAbs: -0.45, changePct: -79.00, dividendYieldPct: 0, dividendFrequency: 'No estimado', color: '#111827' },
  { ticker: 'NVDA', name: 'NVIDIA Corp.', category: 'ai', categories: ['ai', 'technology'], tier: 'crecimiento', currentPrice: 141.00, changeAbs: -0.22, changePct: -0.15, dividendYieldPct: 0.03, dividendFrequency: 'Trimestral', color: '#16a34a' },
  { ticker: 'SOXL', name: 'Direxion Daily Semiconductor Bull 3X', category: 'technology', tier: 'crecimiento', currentPrice: 43.04, changeAbs: -2.22, changePct: -4.90, dividendYieldPct: 0.70, dividendFrequency: 'Variable', color: '#2563eb' },
  { ticker: 'SOXS', name: 'Direxion Daily Semiconductor Bear 3X', category: 'technology', tier: 'crecimiento', currentPrice: 34.10, changeAbs: 1.63, changePct: 5.02, dividendYieldPct: 0.50, dividendFrequency: 'Variable', color: '#0284c7' },
  { ticker: 'MU', name: 'Micron Technology Inc.', category: 'technology', tier: 'crecimiento', currentPrice: 794.94, changeAbs: -11.42, changePct: -1.41, dividendYieldPct: 0.45, dividendFrequency: 'Trimestral', color: '#1d4ed8' },
  { ticker: 'MSFT', name: 'Microsoft Corp.', category: 'technology', categories: ['ai', 'technology'], tier: 'inversionistas', currentPrice: 510.20, changeAbs: 2.40, changePct: 0.47, dividendYieldPct: 0.70, dividendFrequency: 'Trimestral', color: '#2563eb' },
];

const THEMATIC_PORTFOLIOS = [
  {
    id: 'empezar-aqui', name: 'Empezar aquí', category: 'iconicos', author: 'Aprendizaje gradual', description: 'Un núcleo sencillo y diversificado diseñado para montos pequeños.', returnPct: 10.2, icon: '🌱', startHere: true, suggestedMinimum: 25,
    allocations: [{ ticker: 'VTI', weight: 0.60 }, { ticker: 'SCHD', weight: 0.25 }, { ticker: 'VOO', weight: 0.15 }],
  },
  {
    id: 'buffett-core', name: 'Berkshire / Valor', category: 'iconicos', author: 'Inspirado en Warren Buffett', description: 'Sesgo a calidad, flujo de caja y gran capitalización.', returnPct: 14.2, icon: '🏛️', startHere: true, suggestedMinimum: 50,
    allocations: [{ ticker: 'AAPL', weight: 0.40 }, { ticker: 'VOO', weight: 0.35 }, { ticker: 'KO', weight: 0.25 }],
  },
  {
    id: 'bogle-three-fund', name: 'Three-Fund de Bogle', category: 'iconicos', author: 'Inspirado en Jack Bogle', description: 'Base amplia de mercado con bajo costo y rebalanceo simple.', returnPct: 11.8, icon: '📐', startHere: true, suggestedMinimum: 25,
    allocations: [{ ticker: 'VTI', weight: 0.50 }, { ticker: 'VOO', weight: 0.30 }, { ticker: 'QQQ', weight: 0.20 }],
  },
  {
    id: 'dalio-all-weather', name: 'All-Weather Adaptado', category: 'iconicos', author: 'Inspirado en Ray Dalio', description: 'Mezcla defensiva y crecimiento para distintos regímenes.', returnPct: 8.4, icon: '🌤️', startHere: false, suggestedMinimum: 100,
    allocations: [{ ticker: 'VTI', weight: 0.35 }, { ticker: 'SPY', weight: 0.35 }, { ticker: 'QQQ', weight: 0.15 }, { ticker: 'SCHD', weight: 0.15 }],
  },
  {
    id: 'lynch-growth', name: 'Crecimiento de Lynch', category: 'iconicos', author: 'Inspirado en Peter Lynch', description: 'Empresas conocidas, crecimiento razonable y disciplina.', returnPct: 17.1, icon: '🚀', startHere: true, suggestedMinimum: 50,
    allocations: [{ ticker: 'AAPL', weight: 0.30 }, { ticker: 'MSFT', weight: 0.25 }, { ticker: 'NVDA', weight: 0.25 }, { ticker: 'KO', weight: 0.20 }],
  },
  {
    id: 'income-dividendos', name: 'Ingresos por Dividendos', category: 'iconicos', author: 'Enfoque en ingresos', description: 'Consumo estable y ETF enfocado en calidad que paga dividendos.', returnPct: 7.6, icon: '👑', startHere: true, suggestedMinimum: 25,
    allocations: [{ ticker: 'SCHD', weight: 0.40 }, { ticker: 'KO', weight: 0.20 }, { ticker: 'PG', weight: 0.20 }, { ticker: 'PEP', weight: 0.20 }],
  },
  {
    id: 'permanent-sim', name: 'Cartera Permanente (Sim)', category: 'nichos', author: 'Harry Browne (adaptación)', description: 'Variante educativa para supervivencia entre ciclos.', returnPct: 6.9, icon: '🪨', startHere: false, suggestedMinimum: 100,
    allocations: [{ ticker: 'VOO', weight: 0.40 }, { ticker: 'VTI', weight: 0.40 }, { ticker: 'AAPL', weight: 0.20 }],
  },
  {
    id: 'golden-butterfly-sim', name: 'Golden Butterfly (Sim)', category: 'nichos', author: 'Nicho cuantitativo', description: 'Variante de bloques enfocada en suavizar caídas.', returnPct: 9.7, icon: '🦋', startHere: false, suggestedMinimum: 100,
    allocations: [{ ticker: 'VTI', weight: 0.30 }, { ticker: 'QQQ', weight: 0.25 }, { ticker: 'SPY', weight: 0.25 }, { ticker: 'TSLA', weight: 0.20 }],
  },
];

// Endpoint serverless en Vercel conectado a Finnhub via FINNHUB_API_KEY.
const LIVE_QUOTES_ENDPOINT = '/api/quotes';

function getAllQuotes() {
  return MARKET_ASSETS;
}

function getMarketQuote(ticker) {
  return MARKET_ASSETS.find((a) => a.ticker === ticker) || MARKET_ASSETS[0];
}

function formatQuotePrice(price) {
  const num = Number(price || 0);
  if (num > 0 && num < 1) return num.toFixed(4);
  return num.toFixed(2);
}

function tickMarketPrices(volatility = 0.01) {
  MARKET_ASSETS.forEach((asset) => {
    if (asset.currentPrice <= 0 || asset.quoteSource === 'api' || asset.quoteSource === 'finnhub') return;
    const deltaPct = (Math.random() * 2 - 1) * volatility;
    const prev = asset.currentPrice;
    const decimals = prev < 1 ? 4 : 2;
    const next = Math.max(prev < 1 ? 0.0001 : 1, +(prev * (1 + deltaPct)).toFixed(decimals));
    asset.currentPrice = next;
    asset.changeAbs = +(next - prev).toFixed(decimals);
    asset.changePct = +((asset.changeAbs / prev) * 100).toFixed(2);
  });
}

async function syncMarketQuotesFromAdapter(endpoint = LIVE_QUOTES_ENDPOINT) {
  if (!endpoint || typeof fetch !== 'function') {
    return { source: 'mock_fallback', updated: 0, updatedAt: null };
  }

  try {
    const tickers = MARKET_ASSETS.map((a) => a.ticker).join(',');
    const res = await fetch(`${endpoint}?symbols=${tickers}`, {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    const quotesMap = data?.quotes || {};
    let updated = 0;

    MARKET_ASSETS.forEach((asset) => {
      const q = quotesMap[asset.ticker];
      const currentPrice = Number(q?.currentPrice);
      const changeAbs = Number(q?.changeAbs);
      const changePct = Number(q?.changePct);
      if (!q || ![currentPrice, changeAbs, changePct].every(Number.isFinite) || currentPrice <= 0) return;
      asset.currentPrice = currentPrice;
      asset.changeAbs = changeAbs;
      asset.changePct = changePct;
      asset.quoteSource = data?.source === 'finnhub' ? 'finnhub' : 'api';
      updated += 1;
    });

    return { source: 'live_adapter', updated, updatedAt: data?.updatedAt || null };
  } catch (err) {
    console.warn('Adaptador de cotizaciones no disponible; se mantiene MARKET_ASSETS:', err);
    return { source: 'mock_fallback', updated: 0, updatedAt: null };
  }
}

function calcularTarifaDepositoHapi(monto, metodo = 'card') {
  const amount = Number(monto);
  if (!Number.isFinite(amount) || amount < 0) throw new Error('El monto del depósito debe ser válido.');

  const rates = {
    card: Math.max(2.99, amount * 0.0385),
    airtm: Math.max(2.99, amount * 0.0065),
    ach: 2.99,
    wire: 0,
  };
  if (!Object.prototype.hasOwnProperty.call(rates, metodo)) throw new Error('Método de depósito no válido.');
  return Number(rates[metodo].toFixed(2));
}

function calcularTarifaRetiroHapi(monto, metodo = 'airtm', plan = 'standard') {
  const amount = Number(monto);
  if (!Number.isFinite(amount) || amount < 0) throw new Error('El monto del retiro debe ser válido.');
  const rates = {
    airtm: Math.max(4.99, amount * 0.01),
    ach: 5.99,
    wire: 20,
  };
  if (!Object.prototype.hasOwnProperty.call(rates, metodo)) throw new Error('Método de retiro no válido.');
  return Number(rates[metodo].toFixed(2));
}

function calcularComisionOrdenHapi({
  tipo = 'buy',
  esFraccion = false,
  es24x5 = false,
  plan = 'standard',
  acciones = 1,
  montoTotal = 0,
  fechaISO = new Date().toISOString(),
} = {}) {
  const clearing = plan === 'prime' ? 0.05 : es24x5 ? 2.99 : esFraccion ? 0.15 : 0.10;
  let sec = 0;
  let finraTaf = 0;

  if (tipo === 'sell') {
    sec = Math.ceil(Number(montoTotal) * 0.0000206 * 100) / 100;
    const date = String(fechaISO).slice(0, 10);
    const isFinraWaivedPeriod = date >= '2026-10-01' && date <= '2026-12-31';
    if (!isFinraWaivedPeriod) {
      finraTaf = Math.min(9.79, Math.ceil(Number(acciones) * 0.000195 * 100) / 100);
    }
  }

  const total = Number((clearing + sec + finraTaf).toFixed(2));
  return { clearing, sec, finraTaf, total };
}