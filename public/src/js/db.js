const DB_NAME = 'fintech_sandbox_db';
const DB_VERSION = 1;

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
    tx.objectStore('virtual_cards').put({
      id: 'sim-card-4821',
      holder: 'Gerardo Zelaya',
      last4: '4821',
      balance: 50_000_000.0,
      currency: 'USD',
      updatedAt: new Date().toISOString(),
    });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}