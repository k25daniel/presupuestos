import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { parseVoucherContent } from './voucherParser.js';
import { storage } from './storage.js';

function formatImapError(err, context = 'conectando') {
  if (err.authenticationFailed || (err.responseText && /invalid credentials/i.test(err.responseText)) || (err.message && /invalid credentials/i.test(err.message))) {
    return 'Credenciales de Gmail inválidas. Recuerda: 1) Debes usar una "Contraseña de Aplicación" de 16 letras (generada en myaccount.google.com/apppasswords), NO tu contraseña habitual ni PIN. 2) Requiere tener Verificación en 2 pasos activa en Google.';
  }
  if (err.responseText) {
    return `Error IMAP (${err.responseStatus || 'FALLO'}): ${err.responseText}`;
  }
  if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND' || err.code === 'ETIMEDOUT') {
    return `No se pudo conectar al servidor de correo (${err.code}). Revisa el servidor host y tu conexión.`;
  }
  return `Error ${context} por IMAP: ${err.message || 'Error desconocido'}`;
}

export const imapService = {
  getImapConfig() {
    const settings = storage.getSettings();
    return settings.emailImapConfig || {
      host: 'imap.gmail.com',
      port: 993,
      secure: true,
      user: '',
      password: '',
    };
  },

  saveImapConfig(config) {
    const settings = storage.getSettings();
    settings.emailImapConfig = {
      host: config.host?.trim() || 'imap.gmail.com',
      port: Number(config.port) || 993,
      secure: config.secure !== false,
      user: config.user?.trim() || '',
      password: config.password ? config.password.replace(/\s+/g, '') : '',
      lastSync: settings.emailImapConfig?.lastSync || null
    };
    storage.saveSettings(settings);
    return settings.emailImapConfig;
  },

  async testConnection(config) {
    const user = config.user?.trim();
    const pass = config.password ? config.password.replace(/\s+/g, '') : '';
    if (!user || !pass) {
      throw new Error('Por favor ingresa tu correo y contraseña de aplicación.');
    }

    const client = new ImapFlow({
      host: config.host?.trim() || 'imap.gmail.com',
      port: Number(config.port) || 993,
      secure: config.secure !== false,
      auth: {
        user,
        pass,
      },
      logger: false,
    });

    client.on('error', (err) => {
      console.warn('[IMAP Test Client Error]:', err.message);
    });

    try {
      await client.connect();
      try {
        await client.logout();
      } catch (e) {
        // Safe ignore
      }
      return { success: true, message: '✓ Conexión IMAP establecida con éxito' };
    } catch (err) {
      throw new Error(formatImapError(err, 'conectando'));
    }
  },

  async syncVouchers(customConfig) {
    const rawConfig = customConfig || this.getImapConfig();
    const config = {
      host: rawConfig.host?.trim() || 'imap.gmail.com',
      port: Number(rawConfig.port) || 993,
      secure: rawConfig.secure !== false,
      user: rawConfig.user?.trim(),
      password: rawConfig.password ? rawConfig.password.replace(/\s+/g, '') : ''
    };

    if (!config.user || !config.password) {
      throw new Error('Configura primero tu correo y contraseña de aplicación en Ajustes.');
    }

    const client = new ImapFlow({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.password,
      },
      logger: false,
    });

    client.on('error', (err) => {
      console.warn('[IMAP Sync Client Error]:', err.message);
    });

    const addedVouchers = [];

    try {
      await client.connect();

      const lock = await client.getMailboxLock('INBOX');
      try {
        const total = client.mailbox?.exists || 0;
        if (total === 0) {
          return { syncedCount: 0, vouchers: [] };
        }

        // Buscar mensajes de los últimos 30 días con search
        const sinceDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        let uids = [];
        try {
          const searchResult = await client.search({ since: sinceDate }, { uid: true });
          if (Array.isArray(searchResult) && searchResult.length > 0) {
            uids = searchResult;
          }
        } catch (searchErr) {
          console.warn('Búsqueda por fecha falló, recurriendo a secuencia de los últimos mensajes:', searchErr.message);
        }

        let messages;
        if (uids.length > 0) {
          // Si encontramos UIDs por fecha, tomamos los más recientes (hasta 60)
          const targetUids = uids.slice(-60);
          messages = client.fetch(targetUids, { envelope: true, source: true }, { uid: true });
        } else {
          // Si no encontramos por fecha o falló el search, tomamos los últimos 50 mensajes de la bandeja
          const startSeq = Math.max(1, total - 49);
          messages = client.fetch(`${startSeq}:*`, { envelope: true, source: true });
        }

        const filters = storage.getEmailFilters();
        const allowedSenders = filters.allowedSenders || [];
        const subjectKeywords = filters.subjectKeywords || [];

        for await (const msg of messages) {
          try {
            const parsedMail = await simpleParser(msg.source);
            const subject = parsedMail.subject || '';
            const body = parsedMail.text || parsedMail.html || '';
            const from = parsedMail.from?.text || '';
            const date = parsedMail.date || new Date();

            // 1. Validar remitente según las reglas del usuario
            const matchesSender = allowedSenders.length === 0 || allowedSenders.some(s => 
              from.toLowerCase().includes(s.toLowerCase())
            );

            // 2. Validar palabras clave de asunto según las reglas del usuario
            const matchesSubject = subjectKeywords.length === 0 || subjectKeywords.some(kw => 
              subject.toLowerCase().includes(kw.toLowerCase())
            );

            // 3. Detección de comprobante bancario o comercial
            const textPreview = typeof body === 'string' ? body.slice(0, 400) : '';
            const isReceiptGeneral = /(comprobante|voucher|notificaci[oó]n|compra|transferencia|sinpe|cargo|d[eé]bito|uber|netflix|factura|banco|recibo|ticket|pago|tarjeta|bac|bncr|bcr|davivienda|scotiabank)/i.test(subject + ' ' + from + ' ' + textPreview);

            // Si el usuario configuró remitentes o palabras de asunto, deben cumplirse
            const isRuleMatch = (allowedSenders.length > 0 && matchesSender) || (subjectKeywords.length > 0 && matchesSubject);
            const shouldProcess = (allowedSenders.length === 0 && subjectKeywords.length === 0) 
              ? isReceiptGeneral 
              : (isRuleMatch && isReceiptGeneral);

            if (shouldProcess) {
              const parsed = parseVoucherContent({
                subject,
                body,
                from,
                date
              });

              if (parsed.amount > 0) {
                const voucher = storage.addVoucher({
                  id: `imap_${msg.uid || Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                  date: parsed.date,
                  amount: parsed.amount,
                  currency: parsed.currency,
                  merchant: parsed.merchant,
                  bank: parsed.bank,
                  reference: parsed.reference,
                  rawSubject: parsed.rawSubject,
                  rawSnippet: parsed.rawSnippet,
                  source: 'email_imap',
                  status: 'pending'
                });

                if (voucher) {
                  addedVouchers.push(voucher);
                }
              }
            }
          } catch (e) {
            console.error('Error parseando correo individual IMAP:', e.message);
          }
        }
      } finally {
        lock.release();
      }

      await client.logout();

      const settings = storage.getSettings();
      if (settings.emailImapConfig) {
        settings.emailImapConfig.lastSync = new Date().toISOString();
        storage.saveSettings(settings);
      }

      return {
        syncedCount: addedVouchers.length,
        vouchers: addedVouchers
      };
    } catch (err) {
      throw new Error(formatImapError(err, 'sincronizando'));
    }
  }
};
