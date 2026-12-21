const MARKET_BASE = {
  SPY:  { name: 'SPDR S&P 500 ETF Trust',       price: 728.41, category: 'ETF',   color: '#111827' },
  QQQ:  { name: 'Invesco QQQ Trust',            price: 679.26, category: 'ETF',   color: '#2563EB' },
  VOO:  { name: 'Vanguard S&P 500 ETF',         price: 671.88, category: 'ETF',   color: '#DC2626' },
  VTI:  { name: 'Vanguard Total Stock Market',  price: 285.00, category: 'ETF',   color: '#7C3AED' },
  AAPL: { name: 'Apple Inc.',                   price: 338.60, category: 'Stock', color: '#374151' },
  TSLA: { name: 'Tesla Inc.',                   price: 393.50, category: 'Stock', color: '#EF4444' },
};

const MARKET_STATE = new Map(
  Object.entries(MARKET_BASE).map(([ticker, info]) => [
    ticker,
    { ...info, currentPrice: info.price, changeAbs: 0, changePct: 0 },
  ])
);

const THEMATIC_PORTFOLIOS = [
  {
    id: 'beginner',
    name: "Beginner's Portfolio",
    description: 'Base diversificada de ETFs de mercado amplio.',
    returnPct: -5.54,
    icon: '🌱',
    allocations: [
      { ticker: 'VOO', weight: 0.5 },
      { ticker: 'VTI', weight: 0.3 },
      { ticker: 'QQQ', weight: 0.2 },
    ],
  },
  {
    id: 'most-bought',
    name: 'Most Bought (Simulado)',
    description: 'Los activos más practicados por usuarios.',
    returnPct: -2.75,
    icon: '🔥',
    allocations: [
      { ticker: 'VOO', weight: 0.4 },
      { ticker: 'QQQ', weight: 0.35 },
      { ticker: 'AAPL', weight: 0.25 },
    ],
  },
  {
    id: 'ai-growth',
    name: 'Artificial Intelligence',
    description: 'Enfoque de crecimiento tecnológico y ETFs.',
    returnPct: 26.05,
    icon: '🤖',
    allocations: [
      { ticker: 'QQQ', weight: 0.5 },
      { ticker: 'AAPL', weight: 0.25 },
      { ticker: 'TSLA', weight: 0.25 },
    ],
  },
];

function getMarketQuote(ticker) {
  return (
    MARKET_STATE.get(ticker) || {
      name: ticker,
      price: 100,
      currentPrice: 100,
      changeAbs: 0,
      changePct: 0,
      category: 'ETF',
      color: '#4F46E5',
    }
  );
}

function getAllQuotes() {
  return Array.from(MARKET_STATE.entries()).map(([ticker, data]) => ({ ticker, ...data }));
}

function tickMarketPrices(volatility = 0.004) {
  MARKET_STATE.forEach((item, ticker) => {
    const delta = (Math.random() * 2 - 1) * volatility;
    const nextPrice = Math.max(1, +(item.currentPrice * (1 + delta)).toFixed(2));
    const changeAbs = +(nextPrice - item.price).toFixed(2);
    const changePct = +(((nextPrice - item.price) / item.price) * 100).toFixed(2);
    MARKET_STATE.set(ticker, { ...item, currentPrice: nextPrice, changeAbs, changePct });
  });
  return getAllQuotes();
}