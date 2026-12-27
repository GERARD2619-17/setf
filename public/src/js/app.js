if ('serviceWorker' in navigator) {
  const isLocalDev = location.hostname === '127.0.0.1' || location.hostname === 'localhost';

  if (isLocalDev) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((reg) => reg.unregister())))
      .catch(console.error);
  } else {
    navigator.serviceWorker.register('./sw.js', { scope: '/' }).catch(console.error);
  }
}

const THEME_KEY = 'sim_etf_theme';
const WATCHLIST_KEY = 'sim_etf_watchlist';
const DONUT_COLORS = ['#4F46E5', '#22D3EE', '#8B5CF6', '#10B981', '#F59E0B', '#EC4899'];

let portfolioTab = 'portfolio';
let cachedOrders = [];
let cachedTransfers = [];
let deferredInstallPrompt = null;
let showAllPortfolios = false;
let activePortfolioFilter = 'all';
let activeCategory = 'all';
let activeTrend = 'winners';
let selectedPortfolioId = null;
let showAllWatchlist = false;
let addingWatchlistAsset = false;
let cachedBalance = 0;
let toastTimeout = null;
let lastQuotesUpdatedAt = null;
let watchlistTickers = loadWatchlist();

function loadWatchlist() {
  try {
    const saved = JSON.parse(localStorage.getItem(WATCHLIST_KEY) || 'null');
    return Array.isArray(saved) ? saved : ['SPY', 'QQQ', 'VOO', 'AAPL', 'TSLA', 'VTI'];
  } catch {
    return ['SPY', 'QQQ', 'VOO', 'AAPL', 'TSLA', 'VTI'];
  }
}

function isIosSafari() {
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return isIos && !isStandalone;
}

function setupPwaInstall() {
  const btnInstall = document.getElementById('btn-install-pwa');
  const hint = document.getElementById('pwa-install-hint');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (btnInstall) btnInstall.hidden = false;
  });

  btnInstall?.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    btnInstall.hidden = true;
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    if (btnInstall) btnInstall.hidden = true;
    if (hint) hint.hidden = true;
  });

  if (isIosSafari() && hint) {
    hint.hidden = false;
    hint.textContent = 'En iPhone/Safari: toca Compartir y luego "Agregar a inicio".';
  }
}

function hideSplashScreen() {
  const splash = document.getElementById('splash-screen');
  if (!splash) return;
  setTimeout(() => {
    splash.classList.add('hide');
    setTimeout(() => splash.remove(), 500);
  }, 1100);
}

function applyTheme(theme) {
  const btnTheme = document.getElementById('btn-theme');
  if (theme === 'light') {
    document.documentElement.dataset.theme = 'light';
    if (btnTheme) btnTheme.textContent = 'Modo oscuro';
  } else {
    delete document.documentElement.dataset.theme;
    if (btnTheme) btnTheme.textContent = 'Modo claro';
  }
}

function activarVista(targetId) {
  if (!targetId) return;
  document.querySelectorAll('.side-nav button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.target === targetId);
  });
  document.querySelectorAll('.view').forEach((view) => {
    view.classList.toggle('active', view.id === targetId);
  });
  if (targetId === 'view-search') setDiscoverTab('browse');
  if (targetId === 'view-portfolio') renderPortafolio(cachedOrders);
  if (targetId === 'view-history') renderHistorial();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setDiscoverTab(tab) {
  document.querySelectorAll('[data-discover-tab]').forEach((b) => {
    const active = b.dataset.discoverTab === tab;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
  document.getElementById('discover-portfolios')?.classList.toggle('active', tab === 'portfolios');
  document.getElementById('discover-browse')?.classList.toggle('active', tab === 'browse');
}

function formatPriceText(price) {
  if (typeof formatQuotePrice === 'function') return formatQuotePrice(price);
  const num = Number(price || 0);
  return num > 0 && num < 1 ? num.toFixed(4) : num.toFixed(2);
}

function refreshMarketUi() {
  renderWatchlist();
  renderBrowse(getSearchQuery());
  renderActiveVolume();
  renderPortafolio(cachedOrders);
  updateOrderFeePreview();
}

function renderWatchlist() {
  const ul = document.getElementById('watchlist-items');
  const countEl = document.getElementById('watchlist-count');
  const updatedAtEl = document.getElementById('watchlist-updated-at');
  if (!ul || typeof getAllQuotes !== 'function') return;

  if (updatedAtEl) {
    updatedAtEl.textContent = lastQuotesUpdatedAt
      ? `Actualizado ${new Date(lastQuotesUpdatedAt).toLocaleTimeString('es-MX', { hour12: false })}`
      : 'Cotizaciones en espera';
  }

  const quotes = watchlistTickers
    .map((ticker) => getAllQuotes().find((quote) => quote.ticker === ticker))
    .filter(Boolean);
  if (countEl) countEl.textContent = `${quotes.length} Assets`;
  const toggleButton = document.getElementById('btn-toggle-watchlist');
  if (toggleButton) {
    toggleButton.hidden = quotes.length <= 5;
    toggleButton.textContent = showAllWatchlist ? 'Ver menos' : 'Ver más';
  }

  ul.innerHTML = quotes
    .slice(0, showAllWatchlist ? quotes.length : 5)
    .map((q) => {
      const isUp = q.changePct >= 0;
      return `
        <li data-select-ticker="${q.ticker}">
          <div class="wl-left">
            <span class="ticker-dot" style="background:${q.color}">${q.ticker}</span>
            <strong>${q.ticker}</strong>
          </div>
          <div class="wl-right">
            <strong>$${formatPriceText(q.currentPrice)}</strong>
            <span class="${isUp ? 'pct-up' : 'pct-down'}">${formatChangeAbs(q.changeAbs, q.currentPrice)} (${isUp ? '+' : ''}${q.changePct.toFixed(2)}%)</span>
          </div>
        </li>
      `;
    })
    .join('');

  ul.querySelectorAll('[data-select-ticker]').forEach((li) => {
    li.addEventListener('click', () => {
      const ticker = li.dataset.selectTicker;
      if (addingWatchlistAsset) {
        if (!watchlistTickers.includes(ticker)) {
          watchlistTickers.push(ticker);
          try {
            localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlistTickers));
          } catch (error) {
            console.warn('No se pudo guardar la watchlist:', error);
          }
          showToast(`${ticker} se agregó a Watchlists.`);
        } else {
          showToast(`${ticker} ya está en Watchlists.`);
        }
        addingWatchlistAsset = false;
        renderWatchlist();
        renderBrowse(getSearchQuery());
        return;
      }
      const select = document.getElementById('select-etf');
      if (select) select.value = ticker;
      activarVista('view-orden');
    });
  });
}

function renderCategories() {
  const wrap = document.getElementById('category-chips');
  if (!wrap || typeof MARKET_CATEGORIES === 'undefined') return;

  wrap.innerHTML = MARKET_CATEGORIES.map(
    (cat) => `
      <button type="button" class="category-chip ${activeCategory === cat.id ? 'active' : ''}" data-category="${cat.id}">
        <span>${cat.icon}</span>
        <span>${cat.label}</span>
      </button>
    `
  ).join('');

  wrap.querySelectorAll('[data-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.category;
      renderCategories();
      renderBrowse(getSearchQuery());
    });
  });
}

function getSearchQuery() {
  const topVal = document.getElementById('buscador-etf')?.value || '';
  const innerVal = document.getElementById('buscador-interno')?.value || '';
  return (innerVal || topVal).trim();
}

function renderBrowse(filterText = '') {
  const ul = document.getElementById('browse-assets-list');
  if (!ul || typeof getAllQuotes !== 'function') return;

  const q = filterText.trim().toUpperCase();
  const category = MARKET_CATEGORIES.find((item) => item.id === activeCategory);
  const categoryHeading = document.getElementById('selected-category-heading');
  const categoryTitle = categoryHeading?.querySelector('h3');
  const trendToggle = document.querySelector('.pill-toggle');
  if (categoryHeading) categoryHeading.hidden = activeCategory === 'all';
  if (categoryTitle && category) categoryTitle.textContent = `${category.icon} ${category.label} · Todos los activos`;
  if (trendToggle) trendToggle.hidden = activeCategory !== 'all';

  const items = getAllQuotes()
    .filter((item) => {
      const primaryCategories = Array.isArray(item.category) ? item.category : [item.category];
      const categories = new Set([...primaryCategories, ...(Array.isArray(item.categories) ? item.categories : [])]);
      return activeCategory === 'all' || categories.has(activeCategory);
    })
    .filter((item) => !q || item.ticker.includes(q) || item.name.toUpperCase().includes(q))
    .filter((item) => activeCategory !== 'all' || q || addingWatchlistAsset || (activeTrend === 'winners' ? item.changePct >= 0 : item.changePct < 0));

  ul.innerHTML = items.length
    ? items
        .map((item) => {
          const isUp = item.changePct >= 0;
          return `
            <li data-select-ticker="${item.ticker}">
              <div class="wl-left">
                <span class="ticker-dot" style="background:${item.color}">${item.ticker}</span>
                <div>
                  <strong>${item.ticker}</strong>
                  <div class="muted">${item.name}</div>
                  <div class="asset-tier-label">${escapeHtml(item.tier || 'inicial')} · ${escapeHtml(item.dividendFrequency || 'Sin dato')}</div>
                </div>
              </div>
              <div class="thematic-right">
                <strong>$${formatPriceText(item.currentPrice)}</strong>
                <span class="${isUp ? 'pct-up' : 'pct-down'}">${isUp ? '+' : ''}${item.changePct.toFixed(2)}%</span>
                ${addingWatchlistAsset ? '<span class="muted">Agregar a Watchlists</span>' : ''}
              </div>
            </li>
          `;
        })
        .join('')
    : '<li class="muted">Sin activos coincidentes.</li>';

  ul.querySelectorAll('[data-select-ticker]').forEach((li) => {
    li.addEventListener('click', () => {
      const ticker = li.dataset.selectTicker;
      if (addingWatchlistAsset) {
        if (!watchlistTickers.includes(ticker)) {
          watchlistTickers.push(ticker);
          try { localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlistTickers)); } catch (error) { console.warn('No se pudo guardar la watchlist:', error); }
          showToast(`${ticker} se agregó a Watchlists.`);
        } else {
          showToast(`${ticker} ya está en Watchlists.`);
        }
        addingWatchlistAsset = false;
        renderWatchlist();
        renderBrowse(getSearchQuery());
        return;
      }
      const select = document.getElementById('select-etf');
      if (select) select.value = ticker;
      activarVista('view-orden');
    });
  });
}

function openPortfolioModal(portfolioId) {
  const portfolio = THEMATIC_PORTFOLIOS.find((p) => p.id === portfolioId);
  const dialog = document.getElementById('modal-portfolio-sim');
  if (!portfolio || !dialog) return;

  selectedPortfolioId = portfolio.id;
  const title = document.getElementById('modal-portfolio-title');
  const desc = document.getElementById('modal-portfolio-desc');
  const input = document.getElementById('input-portfolio-monto');

  if (title) title.textContent = `${portfolio.icon} ${portfolio.name}`;
  if (desc) {
    const allocs = portfolio.allocations.map((a) => `${a.ticker} ${Math.round(a.weight * 100)}%`).join(' · ');
    desc.textContent = `${portfolio.description || portfolio.author} (${allocs})`;
  }
  if (input) {
    const suggestedMinimum = Number(portfolio.suggestedMinimum || 25);
    input.min = String(suggestedMinimum);
    input.value = String(suggestedMinimum);
  }

  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  }
}

function renderThematicPortfolios() {
  const container = document.getElementById('thematic-list');
  const btnMore = document.getElementById('btn-toggle-all-portfolios');
  if (!container || typeof THEMATIC_PORTFOLIOS === 'undefined') return;

  const filtered = THEMATIC_PORTFOLIOS.filter((p) =>
    activePortfolioFilter === 'all' ? true : p.category === activePortfolioFilter
  );
  const visible = showAllPortfolios ? filtered : filtered.slice(0, 3);

  container.innerHTML = visible
    .map((p) => {
      const isUp = p.returnPct >= 0;
      const sign = isUp ? '+' : '';
      const tickersText = p.allocations.map((a) => `${a.ticker} ${Math.round(a.weight * 100)}%`).join(' · ');
      const tag = p.startHere ? 'Empezar aquí' : (p.category === 'nichos' ? 'Nicho' : 'Clásico');
      return `
        <button type="button" class="thematic-item clickable" data-open-portfolio="${p.id}">
          <div class="thematic-left">
            <div class="thematic-icon">${p.icon}</div>
            <div>
              <strong>${p.name}</strong> <span class="badge-sim">${tag}</span>
              <div class="muted">${p.author} · ${tickersText}</div>
            </div>
          </div>
          <div class="thematic-right">
            <span class="${isUp ? 'pct-up' : 'pct-down'}">${sign}${p.returnPct.toFixed(2)}%</span>
            <span class="muted">Configurar ›</span>
          </div>
        </button>
      `;
    })
    .join('');

  if (btnMore) {
    btnMore.hidden = filtered.length <= 3;
    btnMore.textContent = showAllPortfolios ? 'Ver menos' : `Ver más (${filtered.length})`;
  }

  container.querySelectorAll('[data-open-portfolio]').forEach((btn) => {
    btn.addEventListener('click', () => openPortfolioModal(btn.dataset.openPortfolio));
  });
}

function renderInvestorPortfolios() {
  const grid = document.getElementById('investor-portfolio-grid');
  if (!grid || typeof THEMATIC_PORTFOLIOS === 'undefined') return;

  const investorNames = {
    'buffett-core': 'Warren Buffett',
    'bogle-three-fund': 'Jack Bogle',
    'dalio-all-weather': 'Ray Dalio',
    'growth-momentum': 'Peter Lynch',
    'empezar-aqui': 'Aprendizaje gradual',
    'lynch-growth': 'Peter Lynch',
    'income-dividendos': 'Ingresos y calidad',
  };

  grid.innerHTML = THEMATIC_PORTFOLIOS
    .filter((p) => p.category === 'iconicos')
    .slice(0, 4)
    .map((p) => {
      const isUp = p.returnPct >= 0;
      return `
        <button type="button" class="investor-card" data-open-portfolio="${p.id}">
          <div class="investor-card-left">
            <span class="investor-avatar">${p.icon}</span>
            <div>
              <strong>${p.name}</strong>
              <small>${investorNames[p.id] || p.author}</small>
            </div>
          </div>
          <strong class="${isUp ? 'pct-up' : 'pct-down'}">${isUp ? '+' : ''}${p.returnPct.toFixed(1)}%</strong>
        </button>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-open-portfolio]').forEach((btn) => {
    btn.addEventListener('click', () => openPortfolioModal(btn.dataset.openPortfolio));
  });
}

async function simularPortafolio(portfolioId, montoTotal) {
  const portfolio = THEMATIC_PORTFOLIOS.find((p) => p.id === portfolioId);
  if (!portfolio || !Number.isFinite(montoTotal) || montoTotal <= 0) return;

  const buyingPower = await getSimulatorBalance();
  if (buyingPower < montoTotal) {
    const missing = Number((montoTotal - buyingPower).toFixed(2));
    throw new Error(`Fondos insuficientes: faltan ${formatUsd(missing)} USD para simular el portafolio.`);
  }

  const orders = portfolio.allocations.map((alloc) => {
    const monto = +(montoTotal * alloc.weight).toFixed(2);
    const quote = getMarketQuote(alloc.ticker);
    const shares = +(monto / quote.currentPrice).toFixed(6);
    return {
      etf: alloc.ticker,
      monto,
      precioUnitario: quote.currentPrice,
      shares,
    };
  });

  const result = await executeSimulatedPortfolio({ portfolioId: portfolio.id, montoTotal, orders });
  await updateBuyingPower();
  await cargarListas();
  const feedback = `Portafolio "${portfolio.name}" simulado (${formatUsd(montoTotal)} USD repartidos). Poder de compra: ${formatUsd(result.buyingPower)} USD.`;
  const fb = document.getElementById('portfolio-sim-feedback');
  if (fb) fb.textContent = feedback;
  showToast(feedback);
  return result;
}

function formatMovementMethod(t) {
  const method = String(t.metodo || '').toLowerCase();
  if (method === 'card' || method === 'tarjeta') {
    return `Tarjeta •••• ${t.last4 || '----'}`;
  }
  const labels = { airtm: 'Airtm', ach: 'ACH', wire: 'Wire' };
  return labels[method] || 'Método no indicado';
}

function formatMovementStatus(status) {
  const normalized = String(status || 'completada').toLowerCase();
  if (normalized === 'en_proceso' || normalized === 'en proceso' || normalized === 'pendiente') {
    return { text: 'En proceso', className: 'processing' };
  }
  if (normalized === 'rechazada' || normalized === 'fallida') {
    return { text: 'Rechazada', className: 'failed' };
  }
  return { text: 'Completada', className: 'completed' };
}

function formatShortReference(reference) {
  const value = String(reference || '').trim();
  if (!value) return 'Sin referencia';
  const suffix = value.match(/(\d+)$/)?.[1];
  return suffix ? suffix.slice(-5) : value.replace(/^SIM-[^-]+-?/i, '').slice(-5);
}

function formatMovementDate(date) {
  if (!date) return 'Sin fecha';
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return 'Sin fecha';
  return parsed.toLocaleString('es-SV', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function renderTransferMovement(t) {
  const isDeposit = t.tipo === 'deposito';
  const method = formatMovementMethod(t);
  const title = `${isDeposit ? 'Depósito' : t.tipo === 'retiro' ? 'Retiro' : 'Transferencia'} · ${method}`;
  const shortReference = formatShortReference(t.referenciaSimulada);
  const amount = Number(isDeposit ? (t.montoNeto ?? t.montoBruto ?? t.monto) : (t.montoNeto ?? t.monto ?? 0));
  const signedAmount = `${isDeposit ? '+' : '-'}${formatUsd(amount).replace(/^[$]/, '$')}`;
  const status = formatMovementStatus(t.estado);
  const technicalReference = t.referenciaSimulada || 'SIM-TRANSFER';

  return `
    <li class="broker-movement">
      <div class="broker-movement-main">
        <div class="broker-movement-left">
          <strong class="broker-movement-title">${escapeHtml(title)}</strong>
          <span class="broker-movement-meta">${escapeHtml(formatMovementDate(t.fecha))} · Ref. ${escapeHtml(shortReference)}</span>
        </div>
        <div class="broker-movement-right">
          <strong class="broker-movement-amount ${isDeposit ? 'income' : 'expense'}">${signedAmount} USD</strong>
          <span class="movement-status ${status.className}">${escapeHtml(status.text)}</span>
        </div>
      </div>
      <details class="broker-movement-details">
        <summary>Ver detalle</summary>
        <div class="broker-movement-breakdown">
          <span><b>Referencia:</b> <code title="${escapeHtml(technicalReference)}">${escapeHtml(technicalReference)}</code></span>
          <span><b>Bruto:</b> ${formatUsd(t.montoBruto ?? t.monto ?? 0)} USD</span>
          <span><b>Tarifa Hapi:</b> ${formatUsd(t.tarifaHapi || 0)} USD</span>
          <span><b>Neto:</b> ${formatUsd(t.montoNeto ?? t.monto ?? 0)} USD</span>
        </div>
      </details>
    </li>
  `;
}

function renderHistorial() {
  const ul = document.getElementById('lista-historial');
  if (!ul) return;

  const query = (document.getElementById('filter-search')?.value || '').trim().toUpperCase();
  const tipoFiltro = document.getElementById('filter-type')?.value || 'ALL';

  const ordenesItems = cachedOrders.map((o) => ({
    tipo: o.tipo || 'compra_simulada',
    etiqueta: o.tipo === 'compra_portafolio_simulada'
      ? 'Portafolio modelo'
      : o.tipo === 'venta_simulada' ? 'Venta simulada' : 'Compra simulada',
    titulo: o.etf,
    detalle: `${Number(o.shares || 0).toFixed(4)} acc. @ ${formatUsd(o.precioUnitario || 0)} · Comisión: ${formatUsd(o.comisionTotal || 0)}`,
    monto: Number(o.monto || 0),
    fecha: o.fecha || '',
    direccion: o.tipo === 'venta_simulada' ? 'income' : 'expense',
  }));

  const transferItems = cachedTransfers.map((t) => ({
    tipo: 'transferencia',
    transfer: t,
    titulo: t.referenciaSimulada || 'SIM-TRANSFER',
    fecha: t.fecha || '',
  }));

  const combinados = [...ordenesItems, ...transferItems]
    .filter((item) => tipoFiltro === 'ALL' || item.tipo === tipoFiltro)
    .filter((item) => !query || item.titulo.toUpperCase().includes(query) || (item.etiqueta || '').toUpperCase().includes(query))
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

  if (!combinados.length) {
    ul.innerHTML = '<li class="muted">No hay operaciones que coincidan con el filtro.</li>';
    return;
  }

  ul.innerHTML = combinados
    .map((item) => {
      if (item.tipo === 'transferencia') return renderTransferMovement(item.transfer);

      const fechaTexto = formatMovementDate(item.fecha);
      const sign = item.direccion === 'income' ? '+' : '-';
      return `
        <li class="broker-movement">
          <div class="broker-movement-main">
            <div class="broker-movement-left">
              <strong class="broker-movement-title">${escapeHtml(item.etiqueta)} · ${escapeHtml(item.titulo)}</strong>
              <span class="broker-movement-meta">${escapeHtml(item.detalle)} · ${escapeHtml(fechaTexto)}</span>
            </div>
            <div class="broker-movement-right">
              <strong class="broker-movement-amount ${item.direccion}">${sign}${formatUsd(item.monto)} USD</strong>
              <span class="movement-status completed">Completada</span>
            </div>
          </div>
        </li>
      `;
    })
    .join('');
}

function buildPositions(ordenes = []) {
  const positions = ordenes.reduce((acc, order) => {
    const ticker = order.etf;
    const quote = typeof getMarketQuote === 'function' ? getMarketQuote(ticker) : { currentPrice: 0 };
    const marketPrice = Number(quote?.currentPrice || 0);
    const orderShares = Math.abs(Number(order.shares || 0)) || (marketPrice > 0 ? Math.abs(Number(order.monto || 0)) / marketPrice : 0);
    const executionPrice = Number(order.precioUnitario) || marketPrice;
    if (!ticker || !Number.isFinite(orderShares) || orderShares <= 0) return acc;

    if (!acc[ticker]) {
      acc[ticker] = { ticker, shares: 0, costBasis: 0, price: marketPrice };
    }
    const position = acc[ticker];
    position.price = marketPrice;

    if (order.tipo === 'venta_simulada') {
      const sharesSold = Math.min(orderShares, Math.max(0, position.shares));
      const averageCost = position.shares > 0 ? position.costBasis / position.shares : 0;
      position.shares -= sharesSold;
      position.costBasis = Math.max(0, position.costBasis - averageCost * sharesSold);
    } else {
      position.shares += orderShares;
      position.costBasis += orderShares * executionPrice;
    }
    return acc;
  }, {});

  Object.values(positions).forEach((position) => {
    position.amount = position.shares * position.price;
    position.averageCost = position.shares > 0 ? position.costBasis / position.shares : 0;
    position.gainLoss = position.amount - position.costBasis;
    position.gainLossPct = position.costBasis > 0 ? (position.gainLoss / position.costBasis) * 100 : 0;
  });
  return positions;
}

function drawDonutChart(entries, total) {
  const canvas = document.getElementById('portfolio-donut');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = 82;
  const lineWidth = 26;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!entries.length || total <= 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    return;
  }

  let startAngle = -Math.PI / 2;
  entries.forEach(([, pos], idx) => {
    const slice = (pos.amount / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, startAngle + slice);
    ctx.strokeStyle = DONUT_COLORS[idx % DONUT_COLORS.length];
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    startAngle += slice;
  });
}

function renderPortafolio(ordenes = cachedOrders) {
  cachedOrders = ordenes;
  const ul = document.getElementById('lista-portafolio');
  const totalEl = document.getElementById('portfolio-total');
  if (!ul) return;

  const entries = Object.values(buildPositions(ordenes)).filter((position) => position.shares > 1e-8);
  const total = entries.reduce((sum, position) => sum + position.amount, 0);
  const totalCost = entries.reduce((sum, position) => sum + position.costBasis, 0);
  const totalGainLoss = total - totalCost;
  const totalGainLossPct = totalCost > 0 ? (totalGainLoss / totalCost) * 100 : 0;
  const totalGainClass = totalGainLoss >= 0 ? 'pct-up' : 'pct-down';
  const signedTotalGain = `${totalGainLoss >= 0 ? '+' : ''}${formatUsd(totalGainLoss)}`;

  if (totalEl) {
    totalEl.innerHTML = `
      <span class="portfolio-total-metric"><small>Valor actual</small><strong>${formatUsd(total)} USD</strong></span>
      <span class="portfolio-total-metric"><small>Costo invertido</small><strong>${formatUsd(totalCost)} USD</strong></span>
      <span class="portfolio-total-metric"><small>Ganancia/Pérdida</small><strong class="${totalGainClass}">${signedTotalGain} (${totalGainLoss >= 0 ? '+' : ''}${totalGainLossPct.toFixed(2)}%)</strong></span>
    `;
  }

  drawDonutChart(entries.map((p) => [p.ticker, p]), total);
  renderDividendProjection(ordenes);

  if (!entries.length) {
    ul.innerHTML = '<li class="muted">Aún no tienes posiciones simuladas.</li>';
    return;
  }

  ul.innerHTML = entries
    .map((p) => {
      const weight = total > 0 ? ((p.amount / total) * 100).toFixed(1) : '0.0';
      const gainClass = p.gainLoss >= 0 ? 'pct-up' : 'pct-down';
      const signedGain = `${p.gainLoss >= 0 ? '+' : ''}${formatUsd(p.gainLoss)}`;
      const detail = portfolioTab === 'assets'
        ? `${p.shares.toFixed(6)} acciones · costo prom. ${formatUsd(p.averageCost)} · precio actual ${formatUsd(p.price)}`
        : `${p.shares.toFixed(6)} acciones · peso ${weight}%`;
      return `
        <li class="portfolio-position-row">
          <div class="portfolio-position-heading"><strong>${escapeHtml(p.ticker)}</strong><span class="muted">${detail}</span></div>
          <div class="portfolio-position-metrics">
            <span>Valor actual<strong>${formatUsd(p.amount)} USD</strong></span>
            <span>Costo invertido<strong>${formatUsd(p.costBasis)} USD</strong></span>
          </div>
          <div class="portfolio-position-gain ${gainClass}"><span>Ganancia/Pérdida</span><strong>${signedGain} (${p.gainLoss >= 0 ? '+' : ''}${p.gainLossPct.toFixed(2)}%)</strong></div>
        </li>
      `;
    })
    .join('');
}

async function cargarListas() {
  if (typeof openDB !== 'function') return;
  const db = await openDB();
  const readAll = (storeName) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const request = tx.objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
    tx.onerror = () => reject(tx.error);
  });
  [cachedOrders, cachedTransfers] = await Promise.all([
    readAll('ordenes_simuladas'),
    readAll('transferencias_tarjeta'),
  ]);

  const orderList = document.getElementById('lista-ordenes');
  if (orderList) {
    orderList.innerHTML = cachedOrders
      .slice()
      .reverse()
      .slice(0, 5)
      .map((order) => `<li><span><strong>${order.etf}</strong> — $${Number(order.monto).toFixed(2)} USD</span><span class="muted">Simulado</span></li>`)
      .join('') || '<li class="muted">Sin órdenes aún.</li>';
  }
  const transferList = document.getElementById('lista-transferencias');
  if (transferList) {
    transferList.innerHTML = cachedTransfers
      .slice()
      .reverse()
      .map(renderTransferMovement)
      .join('') || '<li class="muted">Sin movimientos aún.</li>';
  }
  renderPortafolio(cachedOrders);
  renderHistorial();
}

document.addEventListener('DOMContentLoaded', () => {
  setupPwaInstall();
  applyTheme(localStorage.getItem(THEME_KEY) || 'light');

  document.getElementById('btn-theme')?.addEventListener('click', () => {
    const nextTheme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, nextTheme);
    applyTheme(nextTheme);
  });

  document.querySelectorAll('.side-nav button').forEach((btn) => {
    btn.addEventListener('click', () => activarVista(btn.dataset.target));
  });

  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.expandPortfolios === 'true') {
        showAllPortfolios = true;
        setDiscoverTab('portfolios');
        renderThematicPortfolios();
      }
      if (btn.dataset.openPortfolioTab) {
        setDiscoverTab(btn.dataset.openPortfolioTab);
      }
      activarVista(btn.dataset.jump);
    });
  });

  document.getElementById('btn-add-watchlist')?.addEventListener('click', () => {
    addingWatchlistAsset = true;
    activarVista('view-search');
    setDiscoverTab('browse');
    document.getElementById('buscador-interno')?.focus();
    renderBrowse(getSearchQuery());
    showToast('Selecciona un activo para agregarlo a Watchlists.');
  });

  document.getElementById('btn-toggle-watchlist')?.addEventListener('click', () => {
    showAllWatchlist = !showAllWatchlist;
    renderWatchlist();
  });

  document.querySelectorAll('[data-balance-action]').forEach((action) => {
    const open = () => openBalanceForm(action.dataset.balanceAction === 'withdraw' ? 'retiro' : 'deposito');
    action.addEventListener('click', open);
    if (action.getAttribute('role') === 'button') {
      action.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      });
    }
  });

  document.getElementById('form-balance')?.addEventListener('submit', submitBalanceMovement);
  document.getElementById('btn-cancel-balance')?.addEventListener('click', () => {
    document.getElementById('modal-balance-operation')?.close();
  });
  document.getElementById('select-balance-operation')?.addEventListener('change', () => {
    updateBalanceMethodOptions();
    updateFundingCardLabel();
    updateBalancePreview();
  });
  ['select-balance-method', 'select-balance-plan'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', updateBalancePreview);
  });
  document.getElementById('input-balance-amount')?.addEventListener('input', updateBalancePreview);
  document.getElementById('btn-open-add-card')?.addEventListener('click', () => {
    document.getElementById('modal-add-card')?.showModal();
  });
  document.getElementById('btn-cancel-add-card')?.addEventListener('click', () => {
    document.getElementById('modal-add-card')?.close();
  });
  document.getElementById('form-add-card')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const errorEl = document.getElementById('add-card-error');
    if (errorEl) errorEl.hidden = true;
    try {
      const card = await addVaultCard({
        label: document.getElementById('input-card-alias').value,
        brand: document.getElementById('select-card-brand').value,
        type: document.getElementById('select-card-type').value,
        last4: document.getElementById('input-card-last4').value,
      });
      form.reset();
      document.getElementById('modal-add-card')?.close();
      await Promise.all([refreshVaultCards(), refreshFundingCardOptions(card.id)]);
      showToast(`Tarjeta simulada ${card.brand} •••• ${card.last4} agregada.`);
    } catch (error) {
      if (errorEl) {
        errorEl.textContent = error.message || 'No se pudo agregar la tarjeta.';
        errorEl.hidden = false;
      }
    }
  });
  updateBalanceMethodOptions();
  updateFundingCardLabel();
  updateBalancePreview();
  updateOrderFeePreview();

  document.querySelectorAll('[data-discover-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setDiscoverTab(btn.dataset.discoverTab));
  });

  document.querySelectorAll('[data-trend]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTrend = btn.dataset.trend;
      document.querySelectorAll('[data-trend]').forEach((b) => b.classList.toggle('active', b === btn));
      renderBrowse(getSearchQuery());
    });
  });

  document.querySelectorAll('[data-portfolio-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activePortfolioFilter = btn.dataset.portfolioFilter;
      document.querySelectorAll('[data-portfolio-filter]').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      renderThematicPortfolios();
    });
  });

  document.getElementById('btn-toggle-all-portfolios')?.addEventListener('click', () => {
    showAllPortfolios = !showAllPortfolios;
    renderThematicPortfolios();
  });

  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      portfolioTab = btn.dataset.portfolioTab;
      document.querySelectorAll('.seg-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderPortafolio(cachedOrders);
    });
  });

  document.getElementById('filter-search')?.addEventListener('input', renderHistorial);
  document.getElementById('filter-type')?.addEventListener('change', renderHistorial);

  const onSearchInput = (sourceId, mirrorId) => (e) => {
    const val = e.target.value;
    const mirror = document.getElementById(mirrorId);
    if (mirror && mirror.value !== val) mirror.value = val;
    renderBrowse(val);
    if (val.trim()) {
      activarVista('view-search');
      setDiscoverTab('browse');
    }
  };

  document.getElementById('buscador-etf')?.addEventListener('input', onSearchInput('buscador-etf', 'buscador-interno'));
  document.getElementById('buscador-interno')?.addEventListener('input', onSearchInput('buscador-interno', 'buscador-etf'));

  document.getElementById('btn-refresh-prices')?.addEventListener('click', async () => {
    if (typeof syncMarketQuotesFromAdapter === 'function') {
      const syncResult = await syncMarketQuotesFromAdapter();
      if (syncResult.source !== 'mock_fallback') {
        lastQuotesUpdatedAt = syncResult.updatedAt || lastQuotesUpdatedAt;
        refreshMarketUi();
        return;
      }
    }
    tickMarketPrices(0.01);
    refreshMarketUi();
  });

  const dialog = document.getElementById('modal-portfolio-sim');
  document.getElementById('btn-cancel-portfolio-sim')?.addEventListener('click', () => dialog?.close());
  document.getElementById('form-portfolio-sim')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const monto = parseFloat(document.getElementById('input-portfolio-monto')?.value || '0');
    try {
      if (selectedPortfolioId && monto > 0) {
        await simularPortafolio(selectedPortfolioId, monto);
        dialog?.close();
      }
    } catch (error) {
      const feedback = document.getElementById('portfolio-sim-feedback');
      if (feedback) feedback.textContent = error.message || 'No se pudo simular el portafolio.';
      showToast(error.message || 'No se pudo simular el portafolio.');
    }
  });

  document.getElementById('form-orden')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const etf = document.getElementById('select-etf').value;
    const monto = parseFloat(document.getElementById('input-monto').value);
    const side = document.getElementById('select-tipo-orden').value;
    const quote = getMarketQuote(etf);
    const fb = document.getElementById('orden-feedback');

    if (!Number.isFinite(monto) || monto <= 0) {
      if (fb) fb.textContent = 'Ingresa un monto válido mayor que cero.';
      return;
    }
    if (!quote || quote.currentPrice <= 0) {
      if (fb) fb.textContent = `No se puede simular compra de ${etf}: precio actual inválido ($0.00).`;
      return;
    }

    const shares = +(monto / quote.currentPrice).toFixed(6);
    if (side === 'sell' && shares > getAvailableShares(etf) + 1e-8) {
      if (fb) fb.textContent = `No tienes suficientes acciones simuladas de ${etf} para vender ${shares.toFixed(4)}.`;
      return;
    }
    const feeDetails = getOrderFeeDetails(side, monto, shares);
    try {
      const result = await executeSimulatedOrder({
        etf,
        monto,
        precioUnitario: quote.currentPrice,
        shares,
        side,
        clearing: feeDetails.clearing,
        sec: feeDetails.sec,
        finraTaf: feeDetails.finraTaf,
        comisionTotal: feeDetails.total,
      });
      await updateBuyingPower();
      await cargarListas();
      const feedback = `${side === 'sell' ? 'Venta' : 'Compra'} simulada de ${etf} registrada. Poder de compra: ${formatUsd(result.buyingPower)} USD.`;
      if (fb) fb.textContent = `${feedback} Comisiones estimadas: ${formatUsd(feeDetails.total)}.`;
      showToast(feedback);
    } catch (error) {
      if (fb) fb.textContent = error.message || 'No se pudo ejecutar la orden simulada.';
      showToast(error.message || 'No se pudo ejecutar la orden simulada.');
    }
  });

  ['select-tipo-orden', 'select-etf', 'input-monto', 'select-plan-orden', 'check-24x5'].forEach((id) => {
    const input = document.getElementById(id);
    input?.addEventListener(id === 'input-monto' ? 'input' : 'change', updateOrderFeePreview);
  });

  document.querySelectorAll('[data-invest-action]').forEach((button) => {
    button.addEventListener('click', () => {
      activarVista('view-search');
      setDiscoverTab('browse');
      document.getElementById('buscador-interno')?.focus();
    });
  });

  renderWatchlist();
  renderCategories();
  renderBrowse();
  renderActiveVolume();
  renderThematicPortfolios();
  renderInvestorPortfolios();

  if (typeof syncMarketQuotesFromAdapter === 'function') {
    syncMarketQuotesFromAdapter()
      .then((syncResult) => {
        if (syncResult.source !== 'mock_fallback') {
          lastQuotesUpdatedAt = syncResult.updatedAt || lastQuotesUpdatedAt;
          refreshMarketUi();
        }
      })
      .catch(console.error);
  }

  if (typeof registerEtfSimulatorCard === 'function') {
    registerEtfSimulatorCard()
      .then(async () => {
        await updateBuyingPower();
        await Promise.all([refreshVaultCards(), refreshFundingCardOptions()]);
      })
      .catch(console.error);
  }

  cargarListas().catch(console.error);
  hideSplashScreen();
});

function renderVolumeCards(containerId, tickers) {
  const container = document.getElementById(containerId);
  if (!container || typeof getAllQuotes !== 'function') return;

  container.innerHTML = tickers
    .map((ticker) => {
      const item = getMarketQuote(ticker);
      const isUp = item.changePct >= 0;
      return `
        <button type="button" class="active-volume-card" data-select-ticker="${item.ticker}">
          <span class="volume-symbol"><span class="ticker-dot" style="background:${item.color}">${item.ticker.slice(0, 1)}</span><strong>${item.ticker}</strong></span>
          <strong>$${formatPriceText(item.currentPrice)}</strong>
          <span class="${isUp ? 'pct-up' : 'pct-down'}">${formatChangeAbs(item.changeAbs, item.currentPrice)} (${isUp ? '+' : ''}${item.changePct.toFixed(2)}%)</span>
        </button>
      `;
    })
    .join('');

  container.querySelectorAll('[data-select-ticker]').forEach((card) => {
    card.addEventListener('click', () => {
      const select = document.getElementById('select-etf');
      if (select) select.value = card.dataset.selectTicker;
      activarVista('view-orden');
    });
  });
}

function renderActiveVolume() {
  renderVolumeCards('active-volume-list', ['HUBC', 'NIVF', 'FBLG', 'SOXL', 'AMOD']);
  renderVolumeCards('dollar-volume-list', ['NVDA', 'SOXL', 'SOXS', 'MU']);
}

function formatUsd(amount) {
  return `$${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

function formatChangeAbs(changeAbs, price) {
  const decimals = price > 0 && price < 1 ? 4 : 2;
  const value = Number(changeAbs || 0);
  return `${value < 0 ? '-' : '+'}$${Math.abs(value).toFixed(decimals)}`;
}

function showToast(message) {
  const toast = document.getElementById('app-toast');
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { toast.hidden = true; }, 3600);
}

async function updateBuyingPower() {
  if (typeof getSimulatorBalance !== 'function') return;
  cachedBalance = await getSimulatorBalance();
  const balanceLabel = `${formatUsd(cachedBalance)} USD`;
  const balanceEl = document.getElementById('saldo-disponible');
  const cardBalance = document.getElementById('saldo-tarjeta');
  if (balanceEl) balanceEl.textContent = balanceLabel;
  if (cardBalance) cardBalance.textContent = `${formatUsd(cachedBalance)} USD SIMULADOS`;
  updateBalancePreview();
  updateOrderFeePreview();
}

async function refreshVaultCards() {
  const container = document.getElementById('vault-cards-list');
  if (!container || typeof getVaultCards !== 'function') return;
  const cards = await getVaultCards();
  container.replaceChildren();
  if (!cards.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'No hay tarjetas simuladas guardadas.';
    container.append(empty);
    return;
  }

  cards.forEach((card) => {
    const cardElement = document.createElement('article');
    cardElement.className = 'vault-card-item';
    const info = document.createElement('div');
    info.className = 'vault-card-info';
    const title = document.createElement('strong');
    title.textContent = `${card.label} · ${card.brand} •••• ${card.last4}`;
    const type = document.createElement('span');
    type.className = 'muted';
    type.textContent = card.type === 'credit' ? 'Crédito simulado' : 'Débito simulado';
    info.append(title, type);

    const balanceArea = document.createElement('div');
    balanceArea.className = 'vault-card-balance';
    const balance = document.createElement('strong');
    balance.textContent = card.balanceHidden !== false ? '••••••' : `${formatUsd(card.vaultBalance)} USD`;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'btn-link';
    toggle.dataset.toggleVaultCard = card.id;
    toggle.textContent = card.balanceHidden !== false ? 'Ver saldo' : 'Ocultar saldo';
    balanceArea.append(balance, toggle);
    cardElement.append(info, balanceArea);
    container.append(cardElement);
  });

  container.querySelectorAll('[data-toggle-vault-card]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        await toggleVaultCardPrivacy(button.dataset.toggleVaultCard);
        await refreshVaultCards();
      } catch (error) {
        showToast(error.message || 'No se pudo cambiar la privacidad del saldo.');
      }
    });
  });
}

async function refreshFundingCardOptions(selectedCardId) {
  const select = document.getElementById('select-funding-card');
  if (!select || typeof getCardOptionsForFunding !== 'function') return;
  const options = await getCardOptionsForFunding();
  select.replaceChildren();
  options.forEach((card) => {
    const option = new Option(`${card.label} · ${card.brand} •••• ${card.last4}`, card.id);
    select.add(option);
  });
  if (selectedCardId && options.some((card) => card.id === selectedCardId)) {
    select.value = selectedCardId;
  }
  select.disabled = options.length === 0;
}

function updateBalanceMethodOptions() {
  const operation = document.getElementById('select-balance-operation')?.value || 'deposito';
  const methodSelect = document.getElementById('select-balance-method');
  if (!methodSelect) return;
  const cardOption = methodSelect.querySelector('option[value="card"]');
  if (cardOption) cardOption.disabled = operation === 'retiro';
  if (operation === 'retiro' && methodSelect.value === 'card') methodSelect.value = 'airtm';
}

function updateFundingCardLabel() {
  const operation = document.getElementById('select-balance-operation')?.value || 'deposito';
  const label = document.getElementById('label-funding-card');
  if (label) label.textContent = operation === 'deposito' ? 'Tarjeta de origen' : 'Tarjeta destino de la bóveda';
}

function updateBalancePreview() {
  const type = document.getElementById('select-balance-operation')?.value || 'deposito';
  const method = document.getElementById('select-balance-method')?.value || (type === 'deposito' ? 'card' : 'airtm');
  const plan = document.getElementById('select-balance-plan')?.value || 'standard';
  const amount = Number(document.getElementById('input-balance-amount')?.value || 0);
  const preview = document.getElementById('balance-operation-preview');
  const warning = document.getElementById('balance-method-warning');
  const error = document.getElementById('balance-operation-error');
  if (!preview || !Number.isFinite(amount) || amount <= 0) {
    if (preview) preview.innerHTML = '';
    if (warning) warning.hidden = true;
    return;
  }
  const fee = type === 'deposito'
    ? calcularTarifaDepositoHapi(amount, method)
    : calcularTarifaRetiroHapi(amount, method, plan);
  const net = Number((amount - fee).toFixed(2));
  preview.innerHTML = `
    <p>Monto ingresado: <strong>${formatUsd(amount)}</strong></p>
    <p>Tarifa Hapi (${method}): <strong>-${formatUsd(fee)}</strong></p>
    <p>Neto ${type === 'deposito' ? 'acreditado' : 'recibido'}: <strong>${formatUsd(net)}</strong></p>
    <p>Impacto en poder de compra: <strong>${type === 'deposito' ? '+' : '-'}${formatUsd(Math.max(net, 0))}</strong></p>
  `;
  if (warning) {
    const outsideCardRange = type === 'deposito' && method === 'card' && (amount < 5 || amount > 10_000);
    warning.textContent = outsideCardRange
      ? 'El monto está fuera del rango recomendado para tarjeta ($5–$10,000). La simulación se permitirá si la tarifa no supera el monto.'
      : '';
    warning.hidden = !outsideCardRange;
  }
  if (error && net >= 0) error.hidden = true;
}

async function openBalanceForm(type) {
  const operation = document.getElementById('select-balance-operation');
  if (operation) operation.value = type;
  updateBalanceMethodOptions();
  updateFundingCardLabel();
  updateBalancePreview();
  try {
    await refreshFundingCardOptions(document.getElementById('select-funding-card')?.value);
    const dialog = document.getElementById('modal-balance-operation');
    if (dialog && !dialog.open) dialog.showModal();
    document.getElementById('input-balance-amount')?.focus();
  } catch (error) {
    showToast(error.message || 'No se pudieron cargar las tarjetas simuladas.');
  }
}

function getOrderFeeDetails(side, amount, shares) {
  return calcularComisionOrdenHapi({
    tipo: side,
    esFraccion: Math.abs(shares - Math.round(shares)) > 1e-8,
    es24x5: document.getElementById('check-24x5')?.checked || false,
    plan: document.getElementById('select-plan-orden')?.value || 'standard',
    acciones: shares,
    montoTotal: amount,
    fechaISO: new Date().toISOString(),
  });
}

function updateOrderFeePreview() {
  const preview = document.getElementById('orden-fee-breakdown');
  if (!preview || typeof calcularComisionOrdenHapi !== 'function') return;
  const ticker = document.getElementById('select-etf')?.value || 'SPY';
  const quote = getMarketQuote(ticker);
  const amount = Number(document.getElementById('input-monto')?.value || 0);
  const side = document.getElementById('select-tipo-orden')?.value || 'buy';
  const button = document.querySelector('#form-orden button[type="submit"]');
  if (button) button.textContent = side === 'sell' ? 'Confirmar venta simulada' : 'Confirmar compra simulada';
  if (!quote || quote.currentPrice <= 0 || !Number.isFinite(amount) || amount <= 0) {
    preview.innerHTML = '<p>Ingresa un monto válido para estimar las comisiones.</p>';
    return;
  }
  const shares = +(amount / quote.currentPrice).toFixed(6);
  const fees = getOrderFeeDetails(side, amount, shares);
  const feeTotal = Number(fees.total || 0);
  const amountAfterFees = side === 'sell' ? Math.max(0, amount - feeTotal) : amount + feeTotal;
  const estimatedBuyingPower = side === 'sell'
    ? cachedBalance + amountAfterFees
    : cachedBalance - amountAfterFees;
  const insufficientFunds = side === 'buy' && cachedBalance < amountAfterFees;
  const receivedEstimate = side === 'sell'
    ? `+${formatUsd(amountAfterFees)} USD`
    : `${(shares).toFixed(6)} acciones de ${escapeHtml(ticker)}`;
  preview.innerHTML = `
    <p>Clearing: <strong>${formatUsd(fees.clearing)}</strong></p>
    <p>SEC: <strong>${formatUsd(fees.sec)}</strong></p>
    <p>FINRA TAF: <strong>${formatUsd(fees.finraTaf)}</strong></p>
    <p>Comisión estimada total: <strong>${formatUsd(feeTotal)}</strong></p>
    <p>Recibes (estimado): <strong>${receivedEstimate}</strong></p>
    <p>Total a ${side === 'sell' ? 'acreditar' : 'descontar'}: <strong>${formatUsd(amountAfterFees)} USD</strong></p>
    <p>Poder de compra actual → estimado después de la orden: <strong>${formatUsd(cachedBalance)} → ${formatUsd(estimatedBuyingPower)} USD</strong></p>
    ${insufficientFunds ? `<p class="pct-down"><strong>Fondos insuficientes: faltan ${formatUsd(amountAfterFees - cachedBalance)} USD.</strong></p>` : ''}
  `;
}

function getAvailableShares(ticker, orders = cachedOrders) {
  return orders.reduce((total, order) => {
    if (order.etf !== ticker) return total;
    return total + Number(order.shares || 0) * (order.tipo === 'venta_simulada' ? -1 : 1);
  }, 0);
}

async function submitBalanceMovement(event) {
  event.preventDefault();
  const errorEl = document.getElementById('balance-operation-error');
  if (errorEl) errorEl.hidden = true;
  const amount = Number(document.getElementById('input-balance-amount')?.value || 0);
  const type = document.getElementById('select-balance-operation')?.value || 'deposito';
  const method = document.getElementById('select-balance-method')?.value || (type === 'deposito' ? 'card' : 'airtm');
  const plan = document.getElementById('select-balance-plan')?.value || 'standard';
  const cardId = document.getElementById('select-funding-card')?.value;
  if (!event.currentTarget.reportValidity()) return;

  try {
    const fee = type === 'deposito'
      ? calcularTarifaDepositoHapi(amount, method)
      : calcularTarifaRetiroHapi(amount, method, plan);
    const net = Number((amount - fee).toFixed(2));
    if (net < 0) throw new Error('El monto debe cubrir la tarifa Hapi para poder ejecutar esta operación.');
    const result = await applyBalanceMovement(type, amount, {
      cardId,
      metodo: method,
      plan,
      tarifaHapi: fee,
      montoNeto: net,
    });
    cachedBalance = result.buyingPower;
    await cargarListas();
    await Promise.all([updateBuyingPower(), refreshVaultCards(), refreshFundingCardOptions(cardId)]);
    document.getElementById('modal-balance-operation')?.close();
    showToast(`${type === 'retiro' ? 'Retiro' : 'Depósito'} ${method} confirmado. Neto: ${formatUsd(net)}; tarifa Hapi: ${formatUsd(fee)}. Poder de compra: ${formatUsd(cachedBalance)} USD.`);
  } catch (error) {
    if (errorEl) {
      errorEl.textContent = error.message || 'No se pudo completar la operación.';
      errorEl.hidden = false;
    }
  }
}

function renderDividendProjection(ordenes = cachedOrders) {
  const annualEl = document.getElementById('dividend-annual');
  const monthlyEl = document.getElementById('dividend-monthly');
  const biweeklyEl = document.getElementById('dividend-biweekly');
  const contributionEl = document.getElementById('input-aporte-mensual');
  if (!annualEl || !monthlyEl || !biweeklyEl) return;

  const positions = buildPositions(ordenes);
  let positionValue = 0;
  let annualDividend = 0;

  Object.values(positions).forEach((position) => {
    if (position.amount <= 0) return;
    const asset = typeof getMarketQuote === 'function' ? getMarketQuote(position.ticker) : null;
    const yieldPct = Number(asset?.dividendYieldPct || 0);
    positionValue += position.amount;
    annualDividend += position.amount * (yieldPct / 100);
  });

  const monthlyContribution = Math.max(0, Number(contributionEl?.value || 0));
  let projectedYieldPct = 0;
  if (positionValue > 0) projectedYieldPct = (annualDividend / positionValue) * 100;
  const contributionAnnualDividend = monthlyContribution * 12 * (projectedYieldPct / 100);
  const estimatedAnnual = annualDividend + contributionAnnualDividend;

  annualEl.textContent = `${formatUsd(estimatedAnnual)} USD`;
  monthlyEl.textContent = `${formatUsd(estimatedAnnual / 12)} USD`;
  biweeklyEl.textContent = `${formatUsd(estimatedAnnual / 26)} USD`;
}

document.getElementById('input-aporte-mensual')?.addEventListener('input', () => {
    renderDividendProjection(cachedOrders);
  });

const TUTORIAL_DONE_KEY = 'sim_etf_tutorial_done';
let tutorialStep = 0;

const TUTORIAL_STEPS = [
  {
    target: 'view-home',
    icon: '⌂',
    title: 'Inicio',
    copy: 'Consulta el resumen de tu cuenta, el Poder de compra disponible y accesos rápidos para depositar, retirar o empezar a invertir.'
  },
  {
    target: 'view-search',
    icon: '⌕',
    title: 'Buscar',
    copy: 'Explora ETFs y acciones por categoría, revisa tendencias del mercado y descubre portafolios modelo para simular.'
  },
  {
    target: 'view-portfolio',
    icon: '◔',
    title: 'Portafolio',
    copy: 'Revisa distribución y posiciones abiertas, la ganancia o pérdida en vivo contra el precio actual y la proyección educativa de dividendos.'
  },
  {
    target: 'view-orden',
    icon: '↗',
    title: 'Órdenes',
    copy: 'Simula compras y ventas con vista previa de comisiones Hapi, acciones o USD estimados a recibir y el poder de compra restante.'
  },
  {
    target: 'view-tarjeta',
    icon: '▣',
    title: 'Tarjeta',
    copy: 'Administra tu bóveda de tarjetas privadas simuladas. Sus saldos se ocultan por defecto y son distintos del Poder de compra.'
  },
  {
    target: 'view-history',
    icon: '◷',
    title: 'Historial',
    copy: 'Consulta el registro de compras, ventas y transferencias, con detalle de tarifas, referencias y estado de cada movimiento.'
  },
  {
    target: 'view-more',
    icon: '⋯',
    title: 'Más',
    copy: 'Encuentra ajustes de práctica y alertas. Desde aquí también puedes repetir este recorrido cuando lo necesites.'
  }
];

function markTutorialDone() {
  try {
    localStorage.setItem(TUTORIAL_DONE_KEY, 'true');
  } catch (error) {
    console.warn('No se pudo guardar el estado del tutorial:', error);
  }
}

function renderTutorialStep() {
  const step = TUTORIAL_STEPS[tutorialStep];
  if (!step) return;

  activarVista(step.target);
  document.querySelectorAll('.side-nav button').forEach((button) => {
    const isTourTarget = button.dataset.target === step.target;
    button.classList.toggle('tour-target', isTourTarget);
    if (isTourTarget) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  document.querySelector(`.side-nav button[data-target="${step.target}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });

  const icon = document.getElementById('tutorial-step-icon');
  const title = document.getElementById('tutorial-step-title');
  const copy = document.getElementById('tutorial-step-copy');
  const label = document.getElementById('tutorial-step-label');
  const prev = document.getElementById('btn-tutorial-prev');
  const next = document.getElementById('btn-tutorial-next');
  const progress = document.querySelector('#tutorial-progress span');

  if (icon) icon.textContent = step.icon;
  if (title) title.textContent = step.title;
  if (copy) copy.textContent = step.copy;
  if (label) label.textContent = `Paso ${tutorialStep + 1} de ${TUTORIAL_STEPS.length}`;
  if (prev) prev.disabled = tutorialStep === 0;
  if (next) next.textContent = tutorialStep === TUTORIAL_STEPS.length - 1 ? 'Finalizar' : 'Siguiente';
  if (progress) progress.style.width = `${((tutorialStep + 1) / TUTORIAL_STEPS.length) * 100}%`;
}

function openTutorial(force = false) {
  if (!force) {
    try {
      if (localStorage.getItem(TUTORIAL_DONE_KEY) === 'true') return;
    } catch (_) {}
  }

  tutorialStep = 0;
  renderTutorialStep();
  const dialog = document.getElementById('modal-tutorial');
  if (dialog && typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
}

function clearTutorialTarget() {
  document.querySelectorAll('.side-nav button.tour-target').forEach((button) => {
    button.classList.remove('tour-target');
    button.removeAttribute('aria-current');
  });
}

function closeTutorial(markDone = true) {
  if (markDone) markTutorialDone();
  clearTutorialTarget();
  document.getElementById('modal-tutorial')?.close();
}

document.getElementById('modal-tutorial')?.addEventListener('close', clearTutorialTarget);

document.querySelectorAll('[data-open-tutorial]').forEach((button) => {
    button.addEventListener('click', () => openTutorial(true));
  });

  document.getElementById('btn-tutorial-prev')?.addEventListener('click', () => {
    if (tutorialStep > 0) {
      tutorialStep -= 1;
      renderTutorialStep();
    }
  });

  document.getElementById('btn-tutorial-next')?.addEventListener('click', () => {
    if (tutorialStep < TUTORIAL_STEPS.length - 1) {
      tutorialStep += 1;
      renderTutorialStep();
    } else {
      closeTutorial(true);
    }
  });

  document.getElementById('btn-tutorial-skip')?.addEventListener('click', () => closeTutorial(true));
  document.getElementById('btn-tutorial-close')?.addEventListener('click', () => closeTutorial(true));

  openTutorial(false);

const PORTFOLIO_TOUR_STEPS = [
  {
    target: '.side-nav button[data-target="view-portfolio"]',
    title: 'Menú lateral · Portafolio',
    copy: 'Estás en la sección donde controlas el valor total de tu inversión y revisas tus estrategias.',
  },
  {
    target: '.investor-spotlight',
    title: 'Portafolios modelo',
    copy: 'Explora portafolios inspirados en grandes inversionistas con el botón Discover portfolios.',
  },
  {
    target: '#investor-portfolio-grid',
    title: 'Tarjetas de estrategias',
    copy: 'Toca Empezar aquí, Berkshire / Valor, Three-Fund de Bogle o All-Weather Adaptado para simular una inversión distribuida según sus porcentajes.',
  },
  {
    target: '#portfolio-total',
    title: 'Resumen de rendimiento',
    copy: 'Valor actual estima tus acciones al precio vigente de Finnhub; Costo invertido usa el precio de compra. Ganancia/Pérdida compara ambos valores en USD y porcentaje.',
  },
  {
    target: '.segmented[aria-label="Vista del portafolio"]',
    title: 'Portfolio o Assets',
    copy: 'Portfolio destaca el peso porcentual de cada activo; Assets muestra el detalle de acciones y precios.',
  },
  {
    target: '.portfolio-layout',
    title: 'Diversificación y posiciones',
    copy: 'La dona muestra cómo se reparte el valor entre activos y la lista resume cada posición y su rendimiento.',
  },
  {
    target: '.dividend-projection',
    title: 'Proyección de dividendos',
    copy: 'Es una estimación educativa de ingresos anuales y sus equivalentes mensuales, basada en los rendimientos de dividendos estimados.',
  },
  {
    target: '#watchlist-tour-target',
    title: 'Watchlists',
    copy: 'Sigue precios de referencia en esta columna mientras revisas tu portafolio.',
  },
];

let portfolioTourStep = 0;
let portfolioTourTarget = null;
let portfolioTourLauncher = null;

function updatePortfolioTourPopoverPosition() {
  const popover = document.getElementById('portfolio-tour-popover');
  if (!popover || popover.hidden || !portfolioTourTarget?.isConnected) return;

  const targetRect = portfolioTourTarget.getBoundingClientRect();
  const popoverRect = popover.getBoundingClientRect();
  const gap = 14;
  const margin = 12;
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight;
  const centeredLeft = Math.min(
    Math.max(margin, targetRect.left + (targetRect.width - popoverRect.width) / 2),
    viewportWidth - popoverRect.width - margin,
  );
  const aboveSpace = targetRect.top - margin - gap;
  const belowSpace = viewportHeight - targetRect.bottom - margin - gap;

  if (aboveSpace >= popoverRect.height || belowSpace >= popoverRect.height) {
    const placeAbove = aboveSpace >= popoverRect.height && (aboveSpace >= belowSpace || belowSpace < popoverRect.height);
    popover.style.left = `${centeredLeft}px`;
    popover.style.top = `${placeAbove ? targetRect.top - popoverRect.height - gap : targetRect.bottom + gap}px`;
    popover.dataset.placement = placeAbove ? 'top' : 'bottom';
    return;
  }

  if (window.matchMedia('(min-width: 760px)').matches) {
    const rightSpace = viewportWidth - targetRect.right - margin - gap;
    const leftSpace = targetRect.left - margin - gap;
    if (rightSpace >= popoverRect.width || leftSpace >= popoverRect.width) {
      const placeRight = rightSpace >= popoverRect.width && rightSpace >= leftSpace;
      popover.style.left = `${placeRight ? targetRect.right + gap : targetRect.left - popoverRect.width - gap}px`;
      popover.style.top = `${Math.min(Math.max(margin, targetRect.top + (targetRect.height - popoverRect.height) / 2), viewportHeight - popoverRect.height - margin)}px`;
      popover.dataset.placement = placeRight ? 'right' : 'left';
      return;
    }
  }

  // On compact screens, move the target below the card so the two never overlap.
  const targetTopAfterScroll = popoverRect.height + gap + margin;
  const scrollDelta = targetRect.top - targetTopAfterScroll;
  if (Math.abs(scrollDelta) > 2 && document.documentElement.scrollHeight > viewportHeight) {
    window.scrollBy({ top: scrollDelta, behavior: 'smooth' });
  }
  popover.style.left = `${centeredLeft}px`;
  popover.style.top = `${margin}px`;
  popover.dataset.placement = 'top';
}

function renderPortfolioTourStep() {
  const step = PORTFOLIO_TOUR_STEPS[portfolioTourStep];
  const popover = document.getElementById('portfolio-tour-popover');
  if (!step || !popover) return;

  document.querySelectorAll('.view').forEach((view) => view.classList.toggle('active', view.id === 'view-portfolio'));
  document.querySelectorAll('.side-nav button').forEach((button) => {
    const selected = button.dataset.target === 'view-portfolio';
    button.classList.toggle('active', selected);
    if (selected) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });

  portfolioTourTarget?.classList.remove('portfolio-tour-target');
  portfolioTourTarget = document.querySelector(step.target);
  if (!portfolioTourTarget) return;
  portfolioTourTarget.classList.add('portfolio-tour-target');
  portfolioTourTarget.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });

  document.getElementById('portfolio-tour-step').textContent = `Paso ${portfolioTourStep + 1} de ${PORTFOLIO_TOUR_STEPS.length}`;
  document.getElementById('portfolio-tour-title').textContent = step.title;
  document.getElementById('portfolio-tour-copy').textContent = step.copy;
  document.getElementById('portfolio-tour-progress-fill').style.width = `${((portfolioTourStep + 1) / PORTFOLIO_TOUR_STEPS.length) * 100}%`;
  const previous = popover.querySelector('[data-portfolio-tour-prev]');
  const next = popover.querySelector('[data-portfolio-tour-next]');
  previous.disabled = portfolioTourStep === 0;
  next.textContent = portfolioTourStep === PORTFOLIO_TOUR_STEPS.length - 1 ? 'Finalizar' : 'Siguiente';
  popover.hidden = false;
  next.focus({ preventScroll: true });
  requestAnimationFrame(updatePortfolioTourPopoverPosition);
  window.setTimeout(updatePortfolioTourPopoverPosition, 380);
}

function startPortfolioTour(event) {
  portfolioTourLauncher = event?.currentTarget || document.querySelector('[data-start-portfolio-tour]');
  activarVista('view-portfolio');
  portfolioTourStep = 0;
  renderPortfolioTourStep();
}

function closePortfolioTour() {
  const popover = document.getElementById('portfolio-tour-popover');
  popover.hidden = true;
  popover.style.removeProperty('top');
  popover.style.removeProperty('left');
  delete popover.dataset.placement;
  portfolioTourTarget?.classList.remove('portfolio-tour-target');
  portfolioTourTarget = null;
  portfolioTourLauncher?.focus({ preventScroll: true });
  portfolioTourLauncher = null;
}

document.querySelector('[data-start-portfolio-tour]')?.addEventListener('click', (event) => startPortfolioTour(event));
document.querySelector('[data-portfolio-tour-prev]')?.addEventListener('click', () => {
  if (portfolioTourStep > 0) {
    portfolioTourStep -= 1;
    renderPortfolioTourStep();
  }
});
document.querySelector('[data-portfolio-tour-next]')?.addEventListener('click', () => {
  if (portfolioTourStep < PORTFOLIO_TOUR_STEPS.length - 1) {
    portfolioTourStep += 1;
    renderPortfolioTourStep();
  } else {
    closePortfolioTour();
  }
});
document.querySelectorAll('[data-close-portfolio-tour]').forEach((button) => button.addEventListener('click', closePortfolioTour));
window.addEventListener('resize', updatePortfolioTourPopoverPosition);
window.addEventListener('scroll', updatePortfolioTourPopoverPosition, { passive: true });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !document.getElementById('portfolio-tour-popover')?.hidden) closePortfolioTour();
});