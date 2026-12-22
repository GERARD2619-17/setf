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
  { ticker: 'NIVF', name: 'NIVF', category: 'pharma', currentPrice: 0.0155, changeAbs: 0.00, changePct: -9.35, color: '#111827' },
  { ticker: 'HUBC', name: 'HUBC', category: 'technology', currentPrice: 0.1084, changeAbs: -0.01, changePct: -10.56, color: '#111827' },
  { ticker: 'FBLG', name: 'FBLG', category: 'crypto', currentPrice: 0.0402, changeAbs: 0.00, changePct: 2.81, color: '#111827' },
  { ticker: 'AMOD', name: 'AMOD', category: 'technology', currentPrice: 0.0813, changeAbs: 0.02, changePct: 40.90, color: '#111827' },
  { ticker: 'OMI', name: 'OMI', category: 'pharma', currentPrice: 0.121, changeAbs: -0.45, changePct: -79.00, color: '#111827' },
  { ticker: 'NVDA', name: 'NVIDIA Corp.', category: 'ai', currentPrice: 174.50, changeAbs: 3.72, changePct: 2.18, color: '#16a34a' },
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

function getAllQuotes() {
  return MARKET_ASSETS;
}

function getMarketQuote(ticker) {
  return MARKET_ASSETS.find((a) => a.ticker === ticker) || MARKET_ASSETS[0];
}

function tickMarketPrices(volatility = 0.01) {
  MARKET_ASSETS.forEach((asset) => {
    if (asset.currentPrice <= 0) return;
    const deltaPct = (Math.random() * 2 - 1) * volatility;
    const prev = asset.currentPrice;
    const decimals = prev < 1 ? 4 : 2;
    const next = Math.max(prev < 1 ? 0.0001 : 1, +(prev * (1 + deltaPct)).toFixed(decimals));
    asset.currentPrice = next;
    asset.changeAbs = +(next - prev).toFixed(decimals);
    asset.changePct = +((asset.changeAbs / prev) * 100).toFixed(2);
  });
}

function calcularDesgloseRetiro(montoBruto) {
  const comisionRed = +(montoBruto * 0.015).toFixed(2);
  const costoRetiro = 0.5;
  const montoNeto = +(montoBruto - comisionRed - costoRetiro).toFixed(2);
  return { montoBruto, comisionRed, costoRetiro, montoNeto };
}