const CACHE_TTL_MS = 20_000;
const quoteCache = new Map();

async function fetchFinnhubQuote(symbol, apiKey) {
  const url = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`Finnhub ${symbol}: HTTP ${res.status}`);
  }

  const data = await res.json();
  const currentPrice = Number(data?.c);
  const prevClose = Number(data?.pc);

  if (!Number.isFinite(currentPrice) || currentPrice <= 0) {
    return null;
  }

  const changeAbs = Number.isFinite(data?.d)
    ? Number(data.d)
    : Number.isFinite(prevClose) && prevClose > 0
      ? currentPrice - prevClose
      : 0;

  const changePct = Number.isFinite(data?.dp)
    ? Number(data.dp)
    : Number.isFinite(prevClose) && prevClose > 0
      ? (changeAbs / prevClose) * 100
      : 0;

  return {
    currentPrice,
    changeAbs: Number(changeAbs.toFixed(currentPrice < 1 ? 4 : 2)),
    changePct: Number(changePct.toFixed(2)),
    timestamp: Number(data?.t || Math.floor(Date.now() / 1000)),
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing FINNHUB_API_KEY env var' });
  }

  const rawSymbols = String(req.query?.symbols || '')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  const uniqueSymbols = [...new Set(rawSymbols)].slice(0, 25);
  if (!uniqueSymbols.length) {
    return res.status(400).json({ error: 'Missing symbols query param' });
  }

  const now = Date.now();
  const quotes = {};
  const toFetch = [];

  for (const symbol of uniqueSymbols) {
    const cached = quoteCache.get(symbol);
    if (cached && now - cached.savedAt < CACHE_TTL_MS) {
      quotes[symbol] = cached.value;
    } else {
      toFetch.push(symbol);
    }
  }

  if (toFetch.length) {
    const results = await Promise.allSettled(
      toFetch.map(async (symbol) => {
        const value = await fetchFinnhubQuote(symbol, apiKey);
        return { symbol, value };
      })
    );

    for (const r of results) {
      if (r.status === 'fulfilled' && r.value.value) {
        quotes[r.value.symbol] = r.value.value;
        quoteCache.set(r.value.symbol, { value: r.value.value, savedAt: now });
      }
    }
  }

  return res.status(200).json({
    source: 'finnhub',
    updatedAt: new Date(now).toISOString(),
    quotes,
  });
};