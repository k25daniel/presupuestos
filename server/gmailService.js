import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseVoucherContent } from './voucherParser.js';
import { storage } from './storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const CREDENTIALS_FILE = path.join(DATA_DIR, 'credentials.json');

const SCOPES = [
  'openid',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/gmail.readonly'
];

function tokenFilePath(email) {
  const safe = (email || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  return path.join(DATA_DIR, `tokens_${safe}.json`);
}

export const gmailService = {
  getCredentials() {
    try {
      if (fs.existsSync(CREDENTIALS_FILE)) {
        return JSON.parse(fs.readFileSync(CREDENTIALS_FILE, 'utf-8'));
      }
    } catch (e) {
      console.error('Error reading credentials file:', e);
    }
    return null;
  },

  saveCredentials(credentials) {
    fs.writeFileSync(CREDENTIALS_FILE, JSON.stringify(credentials, null, 2), 'utf-8');
  },

  getUserTokens(email) {
    const file = tokenFilePath(email);
    try {
      if (fs.existsSync(file)) {
        return JSON.parse(fs.readFileSync(file, 'utf-8'));
      }
    } catch (e) {
      console.error(`Error reading tokens for ${email}:`, e);
    }
    return null;
  },

  saveUserTokens(email, tokens) {
    const file = tokenFilePath(email);
    fs.writeFileSync(file, JSON.stringify(tokens, null, 2), 'utf-8');
  },

  getOAuth2ClientForUser(email) {
    const creds = this.getCredentials();
    if (!creds || !creds.clientId || !creds.clientSecret) {
      return null;
    }
    const redirectUri = creds.redirectUri || 'http://localhost:3001/api/gmail/oauth2callback';
    const oauth2Client = new google.auth.OAuth2(
      creds.clientId,
      creds.clientSecret,
      redirectUri
    );

    if (email) {
      const tokens = this.getUserTokens(email);
      if (tokens) {
        oauth2Client.setCredentials(tokens);
      }
    }
    return oauth2Client;
  },

  getAuthUrl(loginHint = '') {
    const oauth2Client = this.getOAuth2ClientForUser();
    if (!oauth2Client) {
      throw new Error('Primero debes configurar el Client ID y Client Secret de Google Cloud.');
    }
    const options = {
      access_type: 'offline',
      prompt: 'consent',
      scope: SCOPES,
    };
    if (loginHint) {
      options.login_hint = loginHint;
    }
    return oauth2Client.generateAuthUrl(options);
  },

  async handleAuthCallback(code) {
    const oauth2Client = this.getOAuth2ClientForUser();
    if (!oauth2Client) throw new Error('Cliente OAuth2 no configurado');
    
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Obtener información del perfil del usuario
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfoRes = await oauth2.userinfo.get();
    const { email, name, picture } = userInfoRes.data;

    // Guardar tokens específicos para este correo
    this.saveUserTokens(email, tokens);

    // Registrar o actualizar usuario en la base local
    const user = storage.upsertGoogleUser({ email, name, picture });
    storage.setActiveSessionUserId(user.id);

    // Disparar sincronización inicial de vouchers automáticamente al loguearse
    let syncedCount = 0;
    try {
      const syncRes = await this.syncVouchersForUser(user);
      syncedCount = syncRes.syncedCount;
    } catch (syncErr) {
      console.warn('Sync inicial al hacer login dio advertencia:', syncErr.message);
    }

    return {
      user,
      syncedCount
    };
  },

  getUserGmailStatus(user) {
    const creds = this.getCredentials();
    const tokens = this.getUserTokens(user?.email);
    return {
      hasCredentials: !!(creds && creds.clientId && creds.clientSecret),
      hasTokens: !!tokens,
      userEmail: user?.email || null,
      userName: user?.name || null
    };
  },

  /**
   * Sincroniza vouchers del Gmail del usuario autenticado
   */
  async syncVouchersForUser(user, customQuery) {
    if (!user || !user.email) throw new Error('Usuario no especificado');
    
    const oauth2Client = this.getOAuth2ClientForUser(user.email);
    if (!oauth2Client) throw new Error('Credenciales de Google no configuradas en el sistema');
    
    const tokens = this.getUserTokens(user.email);
    if (!tokens) throw new Error(`La cuenta ${user.email} no ha autorizado acceso a Gmail`);

    oauth2Client.setCredentials(tokens);
    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
    const query = customQuery || 'subject:(comprobante OR voucher OR compra OR transferencia OR sinpe OR debito OR notificacion) newer_than:30d';

    const res = await gmail.users.messages.list({
      userId: 'me',
      q: query,
      maxResults: 25,
    });

    const messages = res.data.messages || [];
    const addedVouchers = [];

    for (const msgRef of messages) {
      try {
        const msg = await gmail.users.messages.get({
          userId: 'me',
          id: msgRef.id,
          format: 'full',
        });

        const headers = msg.data.payload.headers || [];
        const subject = headers.find(h => h.name.toLowerCase() === 'subject')?.value || '';
        const from = headers.find(h => h.name.toLowerCase() === 'from')?.value || '';
        const dateHeader = headers.find(h => h.name.toLowerCase() === 'date')?.value || '';

        let body = msg.data.snippet || '';
        if (msg.data.payload.parts) {
          for (const part of msg.data.payload.parts) {
            if (part.mimeType === 'text/plain' && part.body?.data) {
              body += ' ' + Buffer.from(part.body.data, 'base64').toString('utf-8');
            } else if (part.mimeType === 'text/html' && part.body?.data) {
              body += ' ' + Buffer.from(part.body.data, 'base64').toString('utf-8');
            }
          }
        } else if (msg.data.payload.body?.data) {
          body = Buffer.from(msg.data.payload.body.data, 'base64').toString('utf-8');
        }

        const parsed = parseVoucherContent({
          subject,
          body,
          from,
          date: dateHeader ? new Date(dateHeader) : new Date(parseInt(msg.data.internalDate))
        });

        if (parsed.amount > 0) {
          const voucherRecord = storage.addVoucher({
            id: 'gmail_' + msg.data.id,
            userId: user.id,
            userEmail: user.email,
            userName: user.name,
            familyGroupId: user.familyGroupId,
            date: parsed.date,
            amount: parsed.amount,
            currency: parsed.currency,
            merchant: parsed.merchant,
            bank: parsed.bank,
            reference: parsed.reference,
            rawSubject: parsed.rawSubject,
            rawSnippet: parsed.rawSnippet,
            status: 'pending'
          });

          if (voucherRecord) {
            addedVouchers.push(voucherRecord);
          }
        }
      } catch (err) {
        console.error(`Error procesando correo ${msgRef.id}:`, err);
      }
    }

    return {
      syncedCount: addedVouchers.length,
      vouchers: addedVouchers
    };
  },

  /**
   * Genera vouchers demo realistas para el usuario actual
   */
  seedDemoVouchersForUser(user) {
    const today = new Date();
    const isKevin = (user.email || '').includes('k25daniel') || user.id === 'usr_kevin';

    const kevinDemos = [
      {
        subject: 'BAC Credomatic: Notificación de Compra Aprobada',
        body: 'Le informamos que se ha realizado una compra con su tarjeta terminada en 4812 en AUTOMERCADO ESCAZU por un monto de ₡38,450.00 el día de hoy. Referencia: AUT-894123.',
        from: 'notificaciones@baccredomatic.cr',
        date: new Date(today.getTime() - 1000 * 60 * 60 * 3)
      },
      {
        subject: 'Tu recibo de Uber',
        body: 'Gracias por viajar con Uber. Total: ₡4,200.00. Conductor: Carlos M. Referencia: UBR-82910.',
        from: 'recibos@uber.com',
        date: new Date(today.getTime() - 1000 * 60 * 60 * 18)
      },
      {
        subject: 'Comprobante de Compra - Gasolinera Delta Santa Ana',
        body: 'BCR Notificaciones: Compra exitosa en GASOLINERA DELTA por ₡28,000.00 con su tarjeta débito. Autorización: 441029.',
        from: 'notificaciones@bancobcr.com',
        date: new Date(today.getTime() - 1000 * 60 * 60 * 48)
      },
      {
        subject: 'Facturación Mensual Kolbi Fibra',
        body: 'Cargo automático aplicado por ₡30,000.00 a su cuenta por servicio de internet residencial. Ref: KLB-10394.',
        from: 'facturacion@kolbi.cr',
        date: new Date(today.getTime() - 1000 * 60 * 60 * 72)
      }
    ];

    const esposaDemos = [
      {
        subject: 'Banco Nacional: Transferencia SINPE Móvil Enviada',
        body: 'Su transferencia SINPE Móvil por ₡18,500.00 a FERIA ORGANICA ha sido procesada con éxito. Comprobante No. 559102.',
        from: 'alertas@bncr.fi.cr',
        date: new Date(today.getTime() - 1000 * 60 * 60 * 5)
      },
      {
        subject: 'Farmacia Fischel: Comprobante de Compra',
        body: 'Compra aprobada en FISCHEL MULTIPLAZA por un monto de ₡16,200.00. Ref: FSC-38102.',
        from: 'notificaciones@fischel.co.cr',
        date: new Date(today.getTime() - 1000 * 60 * 60 * 24)
      },
      {
        subject: 'Tu pedido en Uber Eats',
        body: 'Total de tu pedido: ₡12,400.00 en RESTAURANTE LA CASONA. Ref: UBE-91820.',
        from: 'recibos@ubereats.com',
        date: new Date(today.getTime() - 1000 * 60 * 60 * 40)
      }
    ];

    const targetDemos = isKevin ? kevinDemos : esposaDemos;
    const added = [];

    for (const demo of targetDemos) {
      const parsed = parseVoucherContent(demo);
      const voucher = storage.addVoucher({
        id: `demo_${user.id}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        userId: user.id,
        userEmail: user.email,
        userName: user.name,
        familyGroupId: user.familyGroupId,
        date: parsed.date,
        amount: parsed.amount,
        currency: parsed.currency,
        merchant: parsed.merchant,
        bank: parsed.bank,
        reference: parsed.reference,
        rawSubject: parsed.rawSubject,
        rawSnippet: parsed.rawSnippet,
        status: 'pending'
      });
      if (voucher) added.push(voucher);
    }
    return added;
  }
};
