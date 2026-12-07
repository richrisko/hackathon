(function () {
  const databaseName = 'quizvy-local-settings';
  const storeName = 'audio';

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('Tento prohlížeč nepodporuje místní ukládání zvuků.'));
        return;
      }

      const request = window.indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(storeName)) {
          database.createObjectStore(storeName);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Nastavení zvuku se nepodařilo otevřít.'));
    });
  }

  async function save(key, file) {
    if (!file || file.size === 0 || file.size > 10 * 1024 * 1024) {
      throw new Error('Vyber zvukový soubor o velikosti do 10 MB.');
    }
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name)) {
      throw new Error('Vybraný soubor není rozpoznán jako zvuk.');
    }
    const database = await openDatabase();
    try {
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(storeName, 'readwrite');
        transaction.objectStore(storeName).put(file, key);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error || new Error('Zvuk se nepodařilo uložit.'));
        transaction.onabort = () => reject(transaction.error || new Error('Ukládání zvuku bylo přerušeno.'));
      });
    } finally {
      database.close();
    }
  }

  async function load(key) {
    const database = await openDatabase();
    try {
      return await new Promise((resolve, reject) => {
        const request = database.transaction(storeName, 'readonly').objectStore(storeName).get(key);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error('Uložený zvuk se nepodařilo načíst.'));
      });
    } finally {
      database.close();
    }
  }

  async function remove(key) {
    const database = await openDatabase();
    try {
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(storeName, 'readwrite');
        transaction.objectStore(storeName).delete(key);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error || new Error('Uložený zvuk se nepodařilo odebrat.'));
      });
    } finally {
      database.close();
    }
  }

  async function play(key) {
    const blob = await load(key);
    if (!blob) return false;

    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.preload = 'auto';
    const releaseUrl = () => URL.revokeObjectURL(url);
    audio.addEventListener('ended', releaseUrl, { once: true });
    audio.addEventListener('error', releaseUrl, { once: true });
    try {
      await audio.play();
      return true;
    } catch (error) {
      releaseUrl();
      throw error;
    }
  }

  window.QuizvyAudioSettings = { save, load, remove, play };
})();
