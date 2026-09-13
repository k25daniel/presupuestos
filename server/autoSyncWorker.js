import { imapService } from './imapService.js';
import { storage } from './storage.js';

let intervalId = null;
let isRunning = false;

export const autoSyncWorker = {
  async runSync() {
    if (isRunning) return;
    const config = imapService.getImapConfig();
    const filters = storage.getEmailFilters();

    if (!filters.autoSyncEnabled) {
      return;
    }

    if (!config.user || !config.password) {
      // Correo no configurado todavía
      return;
    }

    isRunning = true;
    try {
      console.log(`[Auto-Sync IMAP] Buscando nuevos comprobantes para ${config.user}...`);
      const result = await imapService.syncVouchers();
      if (result.syncedCount > 0) {
        console.log(`[Auto-Sync IMAP] ✓ ¡${result.syncedCount} nuevos comprobantes agregados automáticamente!`);
      }
    } catch (err) {
      console.warn(`[Auto-Sync IMAP] Advertencia durante sincronización periódica: ${err.message}`);
    } finally {
      isRunning = false;
    }
  },

  start() {
    const filters = storage.getEmailFilters();
    const minutes = Math.max(1, filters.autoSyncIntervalMinutes || 3);
    const intervalMs = minutes * 60 * 1000;

    if (intervalId) {
      clearInterval(intervalId);
    }

    console.log(`✓ Auto-Sync de comprobantes activado (cada ${minutes} minutos)`);

    // Ejecutar una primera vez tras 10 segundos de haber iniciado el servidor
    setTimeout(() => {
      this.runSync().catch(console.error);
    }, 10000);

    // Intervalo continuo
    intervalId = setInterval(() => {
      this.runSync().catch(console.error);
    }, intervalMs);
  },

  restart() {
    this.start();
  },

  stop() {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }
};
