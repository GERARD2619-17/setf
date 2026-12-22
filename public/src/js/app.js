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
}

function renderWatchlist() {
  const ul = document.getElementById('watchlist-items');
  const countEl = document.getElementById('watchlist-count');
  if (!ul || typeof getAllQuotes !== 'function') return;

  const quotes = getAllQuotes();
  if (countEl) countEl.textContent = `${quotes.length} Assets`;

  ul.innerHTML = quotes
    .slice(0, 5)
    .map((q) => {
      const isUp = q.changePct >= 0;
      const sign = isUp ? '+' : '';
      const decimals = q.currentPrice > 0 && q.currentPrice < 1 ? 4 : 2;
      return `
        <li data-select-ticker="${q.ticker}">
          <div class="wl-left">
            <span class="ticker-dot" style="background:${q.color}">${q.ticker}</span>
            <strong>${q.ticker}</strong>
          </div>
          <div class="wl-right">
            <strong>$${formatPriceText(q.currentPrice)}</strong>
            <span class="${isUp ? 'pct-up' : 'pct-down'}">${sign}$${Math.abs(q.changeAbs).toFixed(decimals)} (${sign}${q.changePct.toFixed(2)}%)</span>
          </div>
        </li>
      `;
    })
    .join('');

  ul.querySelectorAll('[data-select-ticker]').forEach((li) => {
    li.addEventListener('click', () => {
      const select = document.getElementById('select-etf');
      if (select) select.value = li.dataset.selectTicker;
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
  const items = getAllQuotes()
    .filter((item) => activeCategory === 'all' || item.category === activeCategory)
    .filter((item) => !q || item.ticker.includes(q) || item.name.toUpperCase().includes(q))
    .filter((item) => (activeTrend === 'winners' ? item.changePct >= 0 : item.changePct < 0));

  ul.innerHTML = items.length
    ? items
        .map((item) => {
          const isUp = item.changePct >= 0;
          const sign = isUp ? '+' : '';
          return `
            <li data-select-ticker="${item.ticker}">
              <div class="wl-left">
                <span class="ticker-dot" style="background:${item.color}">${item.ticker}</span>
                <div>
                  <strong>${item.ticker}</strong>
                  <div class="muted">${item.name}</div>
                </div>
              </div>
              <div class="thematic-right">
                <strong>$${formatPriceText(item.currentPrice)}</strong>
                <span class="${isUp ? 'pct-up' : 'pct-down'}">${sign}${item.changePct.toFixed(2)}%</span>
              </div>
            </li>
          `;
        })
        .join('')
    : '<li class="muted">Sin activos coincidentes.</li>';

  ul.querySelectorAll('[data-select-ticker]').forEach((li) => {
    li.addEventListener('click', () => {
      const select = document.getElementById('select-etf');
      if (select) select.value = li.dataset.selectTicker;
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
  if (input) input.value = '1000';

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
      const tag = p.category === 'nichos' ? 'Nicho' : 'Clásico';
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

  const db = await openDB();
  const tx = db.transaction('ordenes_simuladas', 'readwrite');
  const store = tx.objectStore('ordenes_simuladas');
  const now = new Date().toISOString();

  portfolio.allocations.forEach((alloc) => {
    const monto = +(montoTotal * alloc.weight).toFixed(2);
    const quote = getMarketQuote(alloc.ticker);
    const shares = +(monto / quote.currentPrice).toFixed(6);
    store.add({
      etf: alloc.ticker,
      monto,
      precioUnitario: quote.currentPrice,
      shares,
      portfolioId: portfolio.id,
      fecha: now,
      tipo: 'compra_portafolio_simulada',
    });
  });

  tx.oncomplete = () => {
    const fb = document.getElementById('portfolio-sim-feedback');
    if (fb) {
      fb.textContent = `Portafolio "${portfolio.name}" simulado ($${montoTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD repartidos).`;
    }
    cargarListas();
  };
}

function renderHistorial() {
  const ul = document.getElementById('lista-historial');
  if (!ul) return;

  const query = (document.getElementById('filter-search')?.value || '').trim().toUpperCase();
  const tipoFiltro = document.getElementById('filter-type')?.value || 'ALL';

  const ordenesItems = cachedOrders.map((o) => ({
    tipo: o.tipo || 'compra_simulada',
    etiqueta: o.tipo === 'compra_portafolio_simulada' ? `Portafolio (${o.portfolioId || 'modelo'})` : 'Compra simulada',
    titulo: o.etf,
    detalle: `${Number(o.shares || 0).toFixed(4)} acc. @ $${Number(o.precioUnitario || 0).toFixed(2)}`,
    monto: Number(o.monto || 0),
    fecha: o.fecha || '',
  }));

  const transferItems = cachedTransfers.map((t) => ({
    tipo: 'transferencia',
    etiqueta: `Transferencia (${t.estado || 'en_proceso'})`,
    titulo: t.referenciaSimulada || 'SIM-TRANSFER',
    detalle: `Comisión red: $${Number(t.comisionRed || 0).toLocaleString()}`,
    monto: Number(t.montoNeto || 0),
    fecha: t.fecha || '',
  }));

  const combinados = [...ordenesItems, ...transferItems]
    .filter((item) => tipoFiltro === 'ALL' || item.tipo === tipoFiltro)
    .filter((item) => !query || item.titulo.toUpperCase().includes(query) || item.etiqueta.toUpperCase().includes(query))
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

  if (!combinados.length) {
    ul.innerHTML = '<li class="muted">No hay operaciones que coincidan con el filtro.</li>';
    return;
  }

  ul.innerHTML = combinados
    .map((item) => {
      const fechaTexto = item.fecha ? new Date(item.fecha).toLocaleString('es-SV') : 'Sin fecha';
      return `
        <li>
          <div>
            <strong>${item.titulo}</strong> — <span class="muted">${item.etiqueta}</span>
            <span class="history-meta">${item.detalle} · ${fechaTexto}</span>
          </div>
          <strong>$${item.monto.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</strong>
        </li>
      `;
    })
    .join('');
}

function buildPositions(ordenes = []) {
  return ordenes.reduce((acc, o) => {
    const ticker = o.etf;
    const monto = Number(o.monto || 0);
    const quote = typeof getMarketQuote === 'function' ? getMarketQuote(ticker) : { currentPrice: 100 };
    const shares = Number(o.shares ?? monto / quote.currentPrice);

    if (!acc[ticker]) acc[ticker] = { ticker, amount: 0, shares: 0, price: quote.currentPrice };
    acc[ticker].amount += monto;
    acc[ticker].shares += shares;
    acc[ticker].price = quote.currentPrice;
    return acc;
  }, {});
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

  const entries = Object.values(buildPositions(ordenes));
  const total = entries.reduce((sum, p) => sum + p.amount, 0);

  if (totalEl) {
    totalEl.textContent = `Total simulado: $${total.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} USD`;
  }

  drawDonutChart(entries.map((p) => [p.ticker, p]), total);

  if (!entries.length) {
    ul.innerHTML = '<li class="muted">Aún no tienes posiciones simuladas.</li>';
    return;
  }

  ul.innerHTML = entries
    .map((p) => {
      const weight = total > 0 ? ((p.amount / total) * 100).toFixed(1) : '0.0';
      if (portfolioTab === 'assets') {
        return `<li><div><strong>${p.ticker}</strong> <span class="muted">${p.shares.toFixed(4)} acc. @ $${p.price.toFixed(2)}</span></div><span>$${p.amount.toFixed(2)} USD</span></li>`;
      }
      return `<li><div><strong>${p.ticker}</strong> <span class="muted">Peso ${weight}%</span></div><span>$${p.amount.toFixed(2)} USD</span></li>`;
    })
    .join('');
}

async function cargarListas() {
  if (typeof openDB !== 'function') return;
  const db = await openDB();

  const tx1 = db.transaction('ordenes_simuladas', 'readonly');
  tx1.objectStore('ordenes_simuladas').getAll().onsuccess = (e) => {
    cachedOrders = e.target.result || [];
    const ul = document.getElementById('lista-ordenes');
    if (ul) {
      ul.innerHTML =
        cachedOrders
          .slice()
          .reverse()
          .slice(0, 5)
          .map(
            (o) =>
              `<li><span><strong>${o.etf}</strong> — $${Number(o.monto).toFixed(2)} USD</span><span class="muted">Simulado</span></li>`
          )
          .join('') || '<li class="muted">Sin órdenes aún.</li>';
    }
    renderPortafolio(cachedOrders);
    renderHistorial();
  };

  const tx2 = db.transaction('transferencias_tarjeta', 'readonly');
  tx2.objectStore('transferencias_tarjeta').getAll().onsuccess = (e) => {
    cachedTransfers = e.target.result || [];
    const ul = document.getElementById('lista-transferencias');
    if (ul) {
      ul.innerHTML = cachedTransfers
        .slice()
        .reverse()
        .map(
          (t) =>
            `<li><span>${t.referenciaSimulada}: Neto $${Number(t.montoNeto).toLocaleString()} USD</span><span class="muted">${t.estado}</span></li>`
        )
        .join('');
    }
    renderHistorial();
  };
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
    activarVista('view-search');
    setDiscoverTab('browse');
    document.getElementById('buscador-interno')?.focus();
  });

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
      if (syncResult.updated > 0) {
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
    if (selectedPortfolioId && monto > 0) {
      await simularPortafolio(selectedPortfolioId, monto);
    }
    dialog?.close();
  });

  document.getElementById('form-orden')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const etf = document.getElementById('select-etf').value;
    const monto = parseFloat(document.getElementById('input-monto').value);
    const quote = getMarketQuote(etf);
    const fb = document.getElementById('orden-feedback');

    if (!quote || quote.currentPrice <= 0) {
      if (fb) fb.textContent = `No se puede simular compra de ${etf}: precio actual inválido ($0.00).`;
      return;
    }

    const shares = +(monto / quote.currentPrice).toFixed(6);

    const db = await openDB();
    const tx = db.transaction('ordenes_simuladas', 'readwrite');
    tx.objectStore('ordenes_simuladas').add({
      etf,
      monto,
      precioUnitario: quote.currentPrice,
      shares,
      fecha: new Date().toISOString(),
      tipo: 'compra_simulada',
    });

    tx.oncomplete = () => {
      if (fb) fb.textContent = `Orden simulada registrada: $${monto.toFixed(2)} USD en ${etf} (${shares.toFixed(4)} acc.).`;
      cargarListas();
    };
  });

  document.getElementById('btn-simular-envio')?.addEventListener('click', async () => {
    if (typeof calcularDesgloseRetiro !== 'function') return;
    const desglose = calcularDesgloseRetiro(50_000_000.0);

    const db = await openDB();
    const tx = db.transaction('transferencias_tarjeta', 'readwrite');
    tx.objectStore('transferencias_tarjeta').add({
      ...desglose,
      diasHabilesEstimados: '1-3',
      estado: 'en_proceso',
      referenciaSimulada: 'SIM-' + Date.now(),
      fecha: new Date().toISOString(),
    });

    tx.oncomplete = () => cargarListas();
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
        if (syncResult.updated > 0) refreshMarketUi();
      })
      .catch(console.error);
  }

  if (typeof registerEtfSimulatorCard === 'function') {
    registerEtfSimulatorCard()
      .then(() => {
        const saldoEl = document.getElementById('saldo-disponible');
        if (saldoEl) saldoEl.textContent = '$50,000,000.00 USD';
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
      const sign = isUp ? '+' : '';
      const decimals = item.currentPrice > 0 && item.currentPrice < 1 ? 4 : 2;
      const changeLabel = item.changeAbs === 0 ? '$0.00' : `${sign}${Math.abs(item.changeAbs).toFixed(decimals)}`;
      return `
        <button type="button" class="active-volume-card" data-select-ticker="${item.ticker}">
          <span class="volume-symbol"><span class="ticker-dot" style="background:${item.color}">${item.ticker.slice(0, 1)}</span><strong>${item.ticker}</strong></span>
          <strong>$${formatPriceText(item.currentPrice)}</strong>
          <span class="${isUp ? 'pct-up' : 'pct-down'}">${changeLabel} (${sign}${item.changePct.toFixed(2)}%)</span>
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