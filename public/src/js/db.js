const DB_NAME = 'fintech_sandbox_db';
const DB_VERSION = 1;
const SIM_CARD_ID = 'sim-card-4821';
const INITIAL_SIMULATOR_BALANCE = 50_000_000;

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
      if (!db.objectStoreNames.contains('alertas_precio')) {
        db.createObjectStore('alertas_precio', { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function registerEtfSimulatorCard() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('virtual_cards', 'readwrite');
    const store = tx.objectStore('virtual_cards');
    const request = store.get(SIM_CARD_ID);
    let account;
    request.onsuccess = () => {
      account = request.result || {
        id: SIM_CARD_ID,
        holder: 'Gerardo Zelaya',
        last4: '4821',
        balance: INITIAL_SIMULATOR_BALANCE,
        currency: 'USD',
        updatedAt: new Date().toISOString(),
      };
      if (!request.result) store.put(account);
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
      .get(SIM_CARD_ID);
    request.onsuccess = () => resolve(Number(request.result?.balance ?? INITIAL_SIMULATOR_BALANCE));
    request.onerror = () => reject(request.error);
  });
}

async function applyBalanceMovement(tipo, monto, desglose = {}) {
  const amount = Number(monto);
  if (!['deposito', 'retiro'].includes(tipo) || !Number.isFinite(amount) || amount <= 0) {
    throw new Error('Ingresa un monto válido mayor que cero.');
  }

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['virtual_cards', 'transferencias_tarjeta'], 'readwrite');
    const cards = tx.objectStore('virtual_cards');
    const transfers = tx.objectStore('transferencias_tarjeta');
    let result;
    let operationError;

    cards.get(SIM_CARD_ID).onsuccess = (event) => {
      const current = event.target.result || {
        id: SIM_CARD_ID,
        holder: 'Gerardo Zelaya',
        last4: '4821',
        balance: INITIAL_SIMULATOR_BALANCE,
        currency: 'USD',
      };
      const balance = Number(current.balance || 0);
      if (tipo === 'retiro' && amount > balance) {
        operationError = new Error('El monto del retiro supera tu poder de compra disponible.');
        tx.abort();
        return;
      }

      const tarifaHapi = Number(desglose.tarifaHapi || 0);
      const montoNeto = Number(desglose.montoNeto ?? amount - tarifaHapi);
      if (!Number.isFinite(tarifaHapi) || tarifaHapi < 0 || !Number.isFinite(montoNeto) || montoNeto < 0) {
        operationError = new Error('La tarifa produce un monto neto no válido.');
        tx.abort();
        return;
      }
      const nextBalance = Number((balance + (tipo === 'deposito' ? montoNeto : -amount)).toFixed(2));
      const transfer = {
        ...desglose,
        tipo,
        monto: amount,
        montoBruto: amount,
        tarifaHapi,
        montoNeto,
        estado: 'completada',
        referenciaSimulada: `SIM-${tipo.toUpperCase()}-${Date.now()}`,
        fecha: new Date().toISOString(),
      };

      cards.put({ ...current, balance: nextBalance, currency: current.currency || 'USD', updatedAt: transfer.fecha });
      transfers.add(transfer);
      result = { balance: nextBalance, transfer };
    };

    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(operationError || tx.error || new Error('No se pudo guardar la operación.'));
    tx.onerror = () => reject(operationError || tx.error || new Error('No se pudo guardar la operación.'));
  });
}