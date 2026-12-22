const MARKET_ASSETS = [
  { ticker: 'SPY', name: 'SPDR S&P 500 ETF', currentPrice: 582.40, changeAbs: 3.15, changePct: 0.54, color: '#4f46e5' },
  { ticker: 'VOO', name: 'Vanguard S&P 500 ETF', currentPrice: 534.80, changeAbs: 2.90, changePct: 0.55, color: '#2563eb' },
  { ticker: 'QQQ', name: 'Invesco QQQ Trust', currentPrice: 512.25, changeAbs: 5.40, changePct: 1.07, color: '#7c3aed' },
  { ticker: 'VTI', name: 'Vanguard Total Stock Market', currentPrice: 289.10, changeAbs: 1.25, changePct: 0.43, color: '#059669' },
  { ticker: 'AAPL', name: 'Apple Inc.', currentPrice: 234.60, changeAbs: -1.10, changePct: -0.47, color: '#334155' },
  { ticker: 'TSLA', name: 'Tesla Inc.', currentPrice: 258.90, changeAbs: 6.80, changePct: 2.70, color: '#dc2626' },
];

const THEMATIC_PORTFOLIOS = [
  {
    id: 'buffett-core',
    name: 'Berkshire / Value Concentrado',
    category: 'iconicos',
    author: 'Inspirado en Warren Buffett',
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
    const deltaPct = (Math.random() * 2 - 1) * volatility;
    const prev = asset.currentPrice;
    const next = Math.max(1, +(prev * (1 + deltaPct)).toFixed(2));
    asset.currentPrice = next;
    asset.changeAbs = +(next - prev).toFixed(2);
    asset.changePct = +((asset.changeAbs / prev) * 100).toFixed(2);
  });
}

function calcularDesgloseRetiro(montoBruto) {
  const comisionRed = +(montoBruto * 0.015).toFixed(2);
  const costoRetiro = 0.5;
  const montoNeto = +(montoBruto - comisionRed - costoRetiro).toFixed(2);
  return { montoBruto, comisionRed, costoRetiro, montoNeto };
}