const DB_NAME = 'fintech_sandbox_db';
const DB_VERSION = 4;
const SIM_ACCOUNT_ID = 'sim-buying-power';
const DEFAULT_VAULT_CARD_ID = 'sim-card-4821';
const INITIAL_VAULT_BALANCE = 50_000_000;
const INITIAL_BUYING_POWER = 0;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('ordenes_simuladas')) {
        db.createObjectStore('ordenes_simuladas', { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('transferencias_tarjeta')) {
        db.createObjectStore('transferencias_tarjeta', { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('virtual_cards')) {
        db.createObjectStore('virtual_cards', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('cards')) {
        db.createObjectStore('cards', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('alertas_precio')) {
        db.createObjectStore('alertas_precio', { keyPath: 'id', autoIncrement: true });
      }

      if (e.oldVersion < 4 && db.objectStoreNames.contains('virtual_cards')) {
        const accounts = e.target.transaction.objectStore('virtual_cards');
        const cursorRequest = accounts.openCursor();
        cursorRequest.onsuccess = (cursorEvent) => {
          const cursor = cursorEvent.target.result;
          if (!cursor) return;
          const account = cursor.value;
          const savedPower = Number(account.buyingPower ?? account.balance);
          if (account.id === SIM_ACCOUNT_ID && savedPower >= INITIAL_VAULT_BALANCE) {
            account.buyingPower = INITIAL_BUYING_POWER;
            if ('balance' in account) account.balance = INITIAL_BUYING_POWER;
            cursor.update(account);
          }
          cursor.continue();
        };
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function registerEtfSimulatorCard() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['virtual_cards', 'cards'], 'readwrite');
    const accountStore = tx.objectStore('virtual_cards');
    const cardsStore = tx.objectStore('cards');
    let account;
    let defaultCard;
    let accountReady = false;
    let cardReady = false;

    const finishIfReady = () => {
      if (accountReady && cardReady) {
        accountStore.put(account);
        cardsStore.put(defaultCard);
      }
    };

    accountStore.get(SIM_ACCOUNT_ID).onsuccess = (event) => {
      if (event.target.result) {
        account = event.target.result;
      } else {
        const legacyAccount = event.target.transaction.objectStore('virtual_cards');
        legacyAccount.get(DEFAULT_VAULT_CARD_ID).onsuccess = (legacyEvent) => {
          const legacy = legacyEvent.target.result;
          account = {
            id: SIM_ACCOUNT_ID,
            buyingPower: Number(legacy?.buyingPower ?? legacy?.balance ?? INITIAL_BUYING_POWER),
            currency: 'USD',
            updatedAt: new Date().toISOString(),
          };
          if (legacy) accountStore.delete(DEFAULT_VAULT_CARD_ID);
          accountReady = true;
          finishIfReady();
        };
      }
      if (event.target.result) {
        accountReady = true;
        finishIfReady();
      }
    };

    cardsStore.get(DEFAULT_VAULT_CARD_ID).onsuccess = (event) => {
      defaultCard = event.target.result || {
        id: DEFAULT_VAULT_CARD_ID,
        label: 'Tarjeta principal',
        brand: 'Visa',
        last4: '4821',
        type: 'debit',
        vaultBalance: INITIAL_VAULT_BALANCE,
        balanceHidden: true,
        createdAt: new Date().toISOString(),
      };
      if (!Number.isFinite(Number(defaultCard.vaultBalance))) {
        defaultCard.vaultBalance = Number(defaultCard.balance ?? INITIAL_VAULT_BALANCE);
      }
      defaultCard.balanceHidden = defaultCard.balanceHidden !== false;
      cardReady = true;
      finishIfReady();
    };

    tx.oncomplete = () => resolve(account);
    tx.onerror = () => reject(tx.error);
  });
}

async function getSimulatorBalance() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const request = db.transaction('virtual_cards', 'readonly')
      .objectStore('virtual_cards')
      .get(SIM_ACCOUNT_ID);
    request.onsuccess = () => resolve(Number(request.result?.buyingPower ?? INITIAL_BUYING_POWER));
    request.onerror = () => reject(request.error);
  });
}

async function getCardOptionsForFunding() {
  const cards = await getVaultCards();
  return cards.map(({ id, label, brand, last4, type }) => ({ id, label, brand, last4, type }));
}

async function getVaultCards() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const request = db.transaction('cards', 'readonly').objectStore('cards').getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

async function toggleVaultCardPrivacy(cardId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('cards', 'readwrite');
    const store = tx.objectStore('cards');
    const request = store.get(cardId);
    let updatedCard;
    request.onsuccess = () => {
      if (!request.result) {
        tx.abort();
        return;
      }
      updatedCard = { ...request.result, balanceHidden: !request.result.balanceHidden };
      store.put(updatedCard);
    };
    tx.oncomplete = () => resolve(updatedCard);
    tx.onabort = () => reject(tx.error || new Error('No se encontró la tarjeta.'));
    tx.onerror = () => reject(tx.error || new Error('No se pudo actualizar la privacidad.'));
  });
}

async function addVaultCard({ label, brand, last4, type = 'debit' }) {
  const safeLabel = String(label || '').trim().slice(0, 40);
  const safeBrand = String(brand || '').trim().slice(0, 20);
  const safeLast4 = String(last4 || '').trim();
  if (!safeLabel || !safeBrand || !/^\d{4}$/.test(safeLast4)) {
    throw new Error('Ingresa un alias, marca y exactamente los últimos 4 dígitos simulados.');
  }

  const card = {
    id: `sim-card-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label: safeLabel,
    brand: safeBrand,
    last4: safeLast4,
    type: type === 'credit' ? 'credit' : 'debit',
    vaultBalance: 0,
    balanceHidden: true,
    createdAt: new Date().toISOString(),
  };
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('cards', 'readwrite');
    tx.objectStore('cards').add(card);
    tx.oncomplete = () => resolve(card);
    tx.onerror = () => reject(tx.error);
  });
}

async function applyBalanceMovement(tipo, monto, desglose = {}) {
  const amount = Number(monto);
  if (!['deposito', 'retiro'].includes(tipo) || !Number.isFinite(amount) || amount <= 0) {
    throw new Error('Ingresa un monto válido mayor que cero.');
  }

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['virtual_cards', 'cards', 'transferencias_tarjeta'], 'readwrite');
    const accounts = tx.objectStore('virtual_cards');
    const vaultCards = tx.objectStore('cards');
    const transfers = tx.objectStore('transferencias_tarjeta');
    let result;
    let operationError;
    let account;
    let vaultCard;
    let accountLoaded = false;
    let cardLoaded = false;
    const cardId = String(desglose.cardId || DEFAULT_VAULT_CARD_ID);

    const completeMovementIfReady = () => {
      if (!accountLoaded || !cardLoaded) return;
      if (!vaultCard) {
        operationError = new Error('Selecciona una tarjeta simulada válida.');
        tx.abort();
        return;
      }

      const buyingPower = Number(account.buyingPower ?? INITIAL_BUYING_POWER);
      const vaultBalance = Number(vaultCard.vaultBalance || 0);
      const tarifaHapi = Number(desglose.tarifaHapi || 0);
      const montoNeto = Number(desglose.montoNeto ?? amount - tarifaHapi);
      if (!Number.isFinite(tarifaHapi) || tarifaHapi < 0 || !Number.isFinite(montoNeto) || montoNeto < 0 || montoNeto > amount) {
        operationError = new Error('La tarifa produce un monto neto no válido.');
        tx.abort();
        return;
      }
      if (tipo === 'deposito' && amount > vaultBalance) {
        operationError = new Error(`Saldo privado insuficiente en ${vaultCard.label} •••• ${vaultCard.last4}.`);
        tx.abort();
        return;
      }
      if (tipo === 'retiro' && montoNeto > buyingPower) {
        operationError = new Error('El monto neto del retiro supera tu poder de compra disponible.');
        tx.abort();
        return;
      }

      const nextBuyingPower = Number((buyingPower + (tipo === 'deposito' ? montoNeto : -montoNeto)).toFixed(2));
      const nextVaultBalance = Number((vaultBalance + (tipo === 'deposito' ? -amount : montoNeto)).toFixed(2));
      const transfer = {
        ...desglose,
        tipo,
        cardId,
        cardLabel: vaultCard.label,
        cardBrand: vaultCard.brand,
        last4: vaultCard.last4,
        monto: amount,
        montoBruto: amount,
        tarifaHapi,
        montoNeto,
        estado: 'completada',
        referenciaSimulada: `SIM-${tipo.toUpperCase()}-${Date.now()}`,
        fecha: new Date().toISOString(),
      };

      accounts.put({ ...account, id: SIM_ACCOUNT_ID, buyingPower: nextBuyingPower, currency: 'USD', updatedAt: transfer.fecha });
      vaultCards.put({ ...vaultCard, vaultBalance: nextVaultBalance, balanceHidden: vaultCard.balanceHidden !== false, updatedAt: transfer.fecha });
      transfers.add(transfer);
      result = { buyingPower: nextBuyingPower, transfer };
    };

    accounts.get(SIM_ACCOUNT_ID).onsuccess = (event) => {
      account = event.target.result || { id: SIM_ACCOUNT_ID, buyingPower: INITIAL_BUYING_POWER, currency: 'USD' };
      accountLoaded = true;
      completeMovementIfReady();
    };
    vaultCards.get(cardId).onsuccess = (event) => {
      vaultCard = event.target.result;
      cardLoaded = true;
      completeMovementIfReady();
    };

    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(operationError || tx.error || new Error('No se pudo guardar la operación.'));
    tx.onerror = () => reject(operationError || tx.error || new Error('No se pudo guardar la operación.'));
  });
}

function commitSimulatedOrders({ orders, buyingPowerChange, requiredBuyingPower = 0 }) {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(['virtual_cards', 'ordenes_simuladas'], 'readwrite');
    const accounts = tx.objectStore('virtual_cards');
    const orderStore = tx.objectStore('ordenes_simuladas');
    let result;
    let operationError;

    accounts.get(SIM_ACCOUNT_ID).onsuccess = (event) => {
      const account = event.target.result || {
        id: SIM_ACCOUNT_ID,
        buyingPower: INITIAL_BUYING_POWER,
        currency: 'USD',
      };
      const buyingPower = Number(account.buyingPower ?? INITIAL_BUYING_POWER);
      if (buyingPower < requiredBuyingPower) {
        const missing = Number((requiredBuyingPower - buyingPower).toFixed(2));
        operationError = new Error(`Fondos insuficientes: faltan $${missing.toFixed(2)} USD para completar la operación.`);
        tx.abort();
        return;
      }

      const nextBuyingPower = Number((buyingPower + buyingPowerChange).toFixed(2));
      const now = new Date().toISOString();
      accounts.put({ ...account, id: SIM_ACCOUNT_ID, buyingPower: nextBuyingPower, currency: 'USD', updatedAt: now });
      orders.forEach((order) => orderStore.add({ ...order, fecha: order.fecha || now }));
      result = { buyingPower: nextBuyingPower };
    };

    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(operationError || tx.error || new Error('No se pudo guardar la operación simulada.'));
    tx.onerror = () => reject(operationError || tx.error || new Error('No se pudo guardar la operación simulada.'));
  }));
}

async function executeSimulatedOrder({
  etf,
  monto,
  precioUnitario,
  shares,
  side,
  clearing = 0,
  sec = 0,
  finraTaf = 0,
  comisionTotal = 0,
  portfolioId,
}) {
  const amount = Number(monto);
  const fee = Number(comisionTotal);
  if (!['buy', 'sell'].includes(side) || !String(etf || '').trim() || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(fee) || fee < 0) {
    throw new Error('La orden simulada contiene datos no válidos.');
  }

  const order = {
    etf,
    monto: amount,
    precioUnitario: Number(precioUnitario),
    shares: Number(shares),
    side,
    clearing: Number(clearing) || 0,
    sec: Number(sec) || 0,
    finraTaf: Number(finraTaf) || 0,
    comisionTotal: fee,
    ...(portfolioId ? { portfolioId } : {}),
    tipo: side === 'sell' ? 'venta_simulada' : 'compra_simulada',
  };
  const costOrCredit = side === 'buy' ? amount + fee : Math.max(0, amount - fee);
  return commitSimulatedOrders({
    orders: [order],
    buyingPowerChange: side === 'buy' ? -costOrCredit : costOrCredit,
    requiredBuyingPower: side === 'buy' ? costOrCredit : 0,
  });
}

async function executeSimulatedPortfolio({ portfolioId, montoTotal, orders }) {
  const total = Number(montoTotal);
  if (!portfolioId || !Array.isArray(orders) || !orders.length || !Number.isFinite(total) || total <= 0) {
    throw new Error('El portafolio simulado contiene datos no válidos.');
  }

  const now = new Date().toISOString();
  const simulatedOrders = orders.map((order) => ({
    ...order,
    side: 'buy',
    portfolioId,
    tipo: 'compra_portafolio_simulada',
    fecha: now,
  }));
  return commitSimulatedOrders({
    orders: simulatedOrders,
    buyingPowerChange: -total,
    requiredBuyingPower: total,
  });
}