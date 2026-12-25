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
  { ticker: 'SPY', name: 'SPDR S&P 500 ETF', category: 'popular', currentPrice: 731.35, changeAbs: 3.96, changePct: 0.54, color: '#111827' },
  { ticker: 'QQQ', name: 'Invesco QQQ Trust', category: 'ai', currentPrice: 677.19, changeAbs: 0.48, changePct: 0.07, color: '#2563eb' },
  { ticker: 'VOO', name: 'Vanguard S&P 500 ETF', category: 'dividends', currentPrice: 672.45, changeAbs: 3.79, changePct: 0.56, color: '#b91c1c' },
  { ticker: 'AAPL', name: 'Apple Inc.', category: 'ai', currentPrice: 342.43, changeAbs: 4.67, changePct: 1.38, color: '#111827' },
  { ticker: 'TSLA', name: 'Tesla Inc.', category: 'energy', currentPrice: 392.10, changeAbs: -1.22, changePct: -0.31, color: '#dc2626' },
  { ticker: 'VTI', name: 'Vanguard Total Stock Market', category: 'nichos', currentPrice: 289.10, changeAbs: 1.25, changePct: 0.43, color: '#059669' },
  { ticker: 'BUYO', name: 'BUYO', category: 'popular', currentPrice: 0.00, changeAbs: 0.00, changePct: 0.00, color: '#111827' },
  { ticker: 'KF', name: 'KF', category: 'energy', currentPrice: 55.00, changeAbs: 2.21, changePct: 4.18, color: '#111827' },
  { ticker: 'NIVF', name: 'NIVF', category: 'pharma', currentPrice: 0.0155, changeAbs: -0.00, changePct: -9.35, color: '#111827' },
  { ticker: 'HUBC', name: 'HUBC', category: 'technology', currentPrice: 0.1084, changeAbs: -0.01, changePct: -10.56, color: '#111827' },
  { ticker: 'FBLG', name: 'FBLG', category: 'crypto', currentPrice: 0.0402, changeAbs: 0.00, changePct: 2.81, color: '#111827' },
  { ticker: 'AMOD', name: 'AMOD', category: 'technology', currentPrice: 0.0813, changeAbs: 0.02, changePct: 40.90, color: '#111827' },
  { ticker: 'OMI', name: 'OMI', category: 'pharma', currentPrice: 0.121, changeAbs: -0.45, changePct: -79.00, color: '#111827' },
  { ticker: 'NVDA', name: 'NVIDIA Corp.', category: 'ai', currentPrice: 141.00, changeAbs: -0.22, changePct: -0.15, color: '#16a34a' },
  { ticker: 'SOXL', name: 'Direxion Daily Semiconductor Bull 3X', category: 'technology', currentPrice: 43.04, changeAbs: -2.22, changePct: -4.90, color: '#2563eb' },
  { ticker: 'SOXS', name: 'Direxion Daily Semiconductor Bear 3X', category: 'technology', currentPrice: 34.10, changeAbs: 1.63, changePct: 5.02, color: '#0284c7' },
  { ticker: 'MU', name: 'Micron Technology Inc.', category: 'technology', currentPrice: 794.94, changeAbs: -11.42, changePct: -1.41, color: '#1d4ed8' },
  { ticker: 'MSFT', name: 'Microsoft Corp.', category: 'technology', currentPrice: 510.20, changeAbs: 2.40, changePct: 0.47, color: '#2563eb' },
];

const THEMATIC_PORTFOLIOS = [
  {
    id: 'buffett-core',
    name: 'Berkshire / Value Concentrado',
    category: 'iconicos',
    author: 'Inspirado en Warren Buffett',
    description: 'Sesgo a calidad, flujo de caja y gran capitalización.',
    returnPct: 14.2,
    icon: '🏛️',
    allocations: [
      { ticker: 'AAPL', weight: 0.40 },
      { ticker: 'VOO', weight: 0.35 },
      { ticker: 'SPY', weight: 0.25 },
    ],
  },
  {
    id: 'bogle-three-fund',
    name: 'Three-Fund Clásico',
    category: 'iconicos',
    author: 'Inspirado en Jack Bogle',
    description: 'Base amplia de mercado con bajo costo y rebalanceo simple.',
    returnPct: 11.8,
    icon: '📐',
    allocations: [
      { ticker: 'VTI', weight: 0.50 },
      { ticker: 'VOO', weight: 0.30 },
      { ticker: 'QQQ', weight: 0.20 },
    ],
  },
  {
    id: 'dalio-all-weather',
    name: 'All-Weather Adaptado',
    category: 'iconicos',
    author: 'Inspirado en Ray Dalio',
    description: 'Mezcla defensiva/crecimiento pensada para distintos regímenes.',
    returnPct: 8.4,
    icon: '🌤️',
    allocations: [
      { ticker: 'VTI', weight: 0.35 },
      { ticker: 'SPY', weight: 0.35 },
      { ticker: 'QQQ', weight: 0.15 },
      { ticker: 'AAPL', weight: 0.15 },
    ],
  },
  {
    id: 'growth-momentum',
    name: 'High-Beta Tech Tilt',
    category: 'iconicos',
    author: 'Crecimiento agresivo',
    description: 'Alta exposición a tecnología y volatilidad.',
    returnPct: 21.5,
    icon: '⚡',
    allocations: [
      { ticker: 'QQQ', weight: 0.55 },
      { ticker: 'TSLA', weight: 0.25 },
      { ticker: 'AAPL', weight: 0.20 },
    ],
  },
  {
    id: 'permanent-sim',
    name: 'Cartera Permanente (Sim)',
    category: 'nichos',
    author: 'Harry Browne (adaptación)',
    description: 'Estrategia poco usada en retail; prioriza supervivencia entre ciclos.',
    returnPct: 6.9,
    icon: '🪨',
    allocations: [
      { ticker: 'VOO', weight: 0.40 },
      { ticker: 'VTI', weight: 0.40 },
      { ticker: 'AAPL', weight: 0.20 },
    ],
  },
  {
    id: 'golden-butterfly-sim',
    name: 'Golden Butterfly (Sim)',
    category: 'nichos',
    author: 'Nicho cuantitativo',
    description: 'Variante de bloques enfocada en suavizar caídas.',
    returnPct: 9.7,
    icon: '🦋',
    allocations: [
      { ticker: 'VTI', weight: 0.30 },
      { ticker: 'QQQ', weight: 0.25 },
      { ticker: 'SPY', weight: 0.25 },
      { ticker: 'TSLA', weight: 0.20 },
    ],
  },
  {
    id: 'dogs-mega-sim',
    name: 'Contrarian Mega-Cap',
    category: 'nichos',
    author: 'Estrategia contraria',
    description: 'Busca rebotes en nombres grandes castigados del índice.',
    returnPct: -2.4,
    icon: '🐕',
    allocations: [
      { ticker: 'TSLA', weight: 0.45 },
      { ticker: 'AAPL', weight: 0.35 },
      { ticker: 'SPY', weight: 0.20 },
    ],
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