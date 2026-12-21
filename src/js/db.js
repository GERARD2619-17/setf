const DB_NAME = 'fintech_sandbox_db';
const DB_VERSION = 2;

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
        const store = db.createObjectStore('virtual_cards', { keyPath: 'id' });
        store.createIndex('by_type', 'type', { unique: false });
        store.createIndex('by_environment', 'environment', { unique: false });
      }
      if (!db.objectStoreNames.contains('alertas_precio')) {
        db.createObjectStore('alertas_precio', { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('config_usuario')) {
        db.createObjectStore('config_usuario', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function registerEtfSimulatorCard() {
  return new Promise((resolve, reject) => {
    openDB()
      .then((db) => {
        const tx = db.transaction('virtual_cards', 'readwrite');
        const store = tx.objectStore('virtual_cards');
        const now = new Date().toISOString();
        const card = {
          id: 'card-etf-sim-001',
          name: 'Simulador de ETF',
          type: 'virtual_etf_simulator',
          balance: 50_000_000,
          currency: 'USD',
          environment: 'test',
          simulated: true,
          status: 'active',
          createdAt: now,
          updatedAt: now,
        };
        const putReq = store.put(card);
        putReq.onsuccess = () => resolve(card);
        putReq.onerror = () => reject(putReq.error);
      })
      .catch(reject);
  });
}

function calcularDesgloseRetiro(montoBruto) {
  const comisionRed = +(montoBruto * 0.015).toFixed(2);
  const costoRetiro = 0.5;
  const montoNeto = +(montoBruto - comisionRed - costoRetiro).toFixed(2);
  return { montoBruto, comisionRed, costoRetiro, montoNeto };
}