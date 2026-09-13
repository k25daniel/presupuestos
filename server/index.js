import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { storage } from './storage.js';
import { imapService } from './imapService.js';
import { parseVoucherContent } from './voucherParser.js';
import { autoSyncWorker } from './autoSyncWorker.js';
import { hashPassword, verifyPassword, needsRehash } from './security.js';
import { OAuth2Client } from 'google-auth-library';

const googleClient = new OAuth2Client();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, '..', 'dist');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Middleware de sesión/usuario
app.use((req, res, next) => {
  const userId = req.headers['x-user-id'] || storage.getActiveSessionUserId();
  req.user = storage.getUserById(userId) || storage.getUserById('usr_kevin');
  next();
});

// ---------------- AUTH & USUARIOS GMAIL ----------------
app.get('/api/auth/me', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: 'No autenticado' });
  }
  const user = storage.getUserById(userId);
  if (!user) {
    return res.status(401).json({ error: 'No autenticado' });
  }
  const safeUser = { ...user };
  delete safeUser.pin;
  delete safeUser.password;
  res.json({ user: safeUser });
});

app.post('/api/auth/register', (req, res) => {
  const { email, pin, name } = req.body;
  if (!email || !pin) {
    return res.status(400).json({ error: 'Correo y PIN son requeridos' });
  }
  const cleanEmail = email.toLowerCase().trim();
  let user = storage.getUserByEmail(cleanEmail);
  if (user) {
    return res.status(400).json({ error: 'El correo ya está registrado' });
  }
  
  user = {
    id: 'usr_' + Date.now().toString(36),
    name: name || email.split('@')[0],
    email: cleanEmail,
    pin: hashPassword(pin),
    role: 'user',
    activeBudgetId: null,
    createdAt: new Date().toISOString()
  };
  storage.saveUser(user);
  
  storage.setActiveSessionUserId(user.id);
  const safeUser = { ...user };
  delete safeUser.pin;
  delete safeUser.password;
  res.json({ success: true, user: safeUser });
});

app.post('/api/auth/login', (req, res) => {
  const { email, pin, password } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Debes ingresar tu correo de Gmail' });
  }

  const cleanEmail = email.toLowerCase().trim();
  const inputSecret = (pin || password || '').toString().trim();

  const user = storage.getUserByEmail(cleanEmail);

  if (!user) {
    return res.status(401).json({ error: 'Usuario no autorizado. Solo miembros autorizados de la familia pueden acceder.' });
  }

  // Validar PIN o Contraseña con hashing seguro y comparación timing-safe
  const userSecret = (user.pin || user.password || '1234').toString().trim();
  const isValid = verifyPassword(inputSecret, userSecret);
  if (!isValid) {
    return res.status(401).json({ error: 'PIN o contraseña incorrecto' });
  }

  // Si la contraseña aún no estaba encriptada con Scrypt, migrarla automáticamente
  if (needsRehash(user.pin || user.password)) {
    user.pin = hashPassword(inputSecret);
    delete user.password;
    storage.saveUser(user);
  }

  storage.setActiveSessionUserId(user.id);
  const safeUser = { ...user };
  delete safeUser.pin;
  delete safeUser.password;
  return res.json({ success: true, user: safeUser });
});

app.post('/api/auth/change-pin', (req, res) => {
  const userId = req.headers['x-user-id'] || storage.getActiveSessionUserId();
  const { currentPin, newPin } = req.body;

  if (!newPin || newPin.length < 4) {
    return res.status(400).json({ error: 'El nuevo PIN debe tener al menos 4 dígitos' });
  }

  const user = storage.getUserById(userId);
  if (!user) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }

  const validSecret = (user.pin || user.password || '1234').toString().trim();
  const isValid = verifyPassword(currentPin, validSecret);
  if (!isValid) {
    return res.status(401).json({ error: 'El PIN actual no es correcto' });
  }

  user.pin = hashPassword(newPin);
  delete user.password;
  storage.saveUser(user);

  res.json({ success: true, message: 'PIN actualizado y encriptado exitosamente' });
});

app.post('/api/auth/logout', (req, res) => {
  res.json({ success: true, message: 'Sesión cerrada correctamente' });
});

app.get('/api/auth/family-members', (req, res) => {
  const users = storage.getUsers().map(u => {
    const { pin, password, ...safe } = u;
    return safe;
  });
  res.json(users);
});

app.get('/api/auth/google-client-id', (req, res) => {
  try {
    const credPath = path.join(__dirname, '..', 'data', 'credentials.json');
    if (fs.existsSync(credPath)) {
      const creds = JSON.parse(fs.readFileSync(credPath, 'utf-8'));
      return res.json({ clientId: creds.clientId || '' });
    }
  } catch (e) {
    console.error('Error reading google client id:', e);
  }
  res.json({ clientId: '1088321946301-8a9huo7astcriftg9ikr4u1nh86kv9ob.apps.googleusercontent.com' });
});

app.post('/api/auth/google', async (req, res) => {
  const { credential } = req.body;
  if (!credential) {
    return res.status(400).json({ error: 'Token de credencial de Google requerido' });
  }

  try {
    const credPath = path.join(__dirname, '..', 'data', 'credentials.json');
    let clientId = '1088321946301-8a9huo7astcriftg9ikr4u1nh86kv9ob.apps.googleusercontent.com';
    if (fs.existsSync(credPath)) {
      try {
        const creds = JSON.parse(fs.readFileSync(credPath, 'utf-8'));
        if (creds.clientId) clientId = creds.clientId;
      } catch (e) {}
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId
    });
    const payload = ticket.getPayload();
    const { email, name, picture } = payload;

    if (!email) {
      return res.status(400).json({ error: 'No se pudo obtener el correo de la cuenta de Google' });
    }

    const cleanEmail = email.toLowerCase().trim();
    let user = storage.getUserByEmail(cleanEmail);

    if (!user) {
      user = {
        id: 'usr_' + Date.now().toString(36),
        name: name || cleanEmail.split('@')[0],
        email: cleanEmail,
        picture: picture || null,
        avatar: '👨‍💼',
        role: 'user',
        authProvider: 'google',
        activeBudgetId: null,
        createdAt: new Date().toISOString()
      };
      storage.saveUser(user);
    } else {
      if (picture && user.picture !== picture) {
        user.picture = picture;
        storage.saveUser(user);
      }
      if (name && !user.name) {
        user.name = name;
        storage.saveUser(user);
      }
    }

    storage.setActiveSessionUserId(user.id);
    const safeUser = { ...user };
    delete safeUser.pin;
    delete safeUser.password;
    res.json({ success: true, user: safeUser });
  } catch (err) {
    console.error('Error validando token de Google:', err.message);
    res.status(401).json({ error: 'Error al verificar la cuenta de Google: ' + err.message });
  }
});

// Helper para calcular gastos reales de un presupuesto a partir de vouchers clasificados
function computeEnrichedBudget(budget, userId) {
  if (!budget) return null;
  const allVouchers = storage.getVouchers().filter(v => (v.userId || 'usr_kevin') === userId);
  const settings = storage.getSettings();
  const exchangeRate = settings.exchangeRate || 515;

  // Filtrar solo los vouchers asignados a este presupuesto específico
  const budgetVouchers = allVouchers.filter(v => v.status === 'classified' && v.budgetId === budget.id);

  let totalBudgetSpent = 0;

  const enrichedCategories = (budget.categories || []).map(cat => {
    let catSpent = 0;

    const enrichedItems = (cat.items || []).map(item => {
      const itemVouchers = budgetVouchers.filter(v => v.categoryId === cat.id && v.itemId === item.id);
      
      const itemSpent = itemVouchers.reduce((acc, v) => {
        let val = v.amount;
        // Si el voucher está en otra moneda diferente a la del presupuesto, convertir
        if (v.currency === 'USD' && budget.currency === 'CRC') {
          val = val * exchangeRate;
        } else if (v.currency === 'CRC' && budget.currency === 'USD') {
          val = val / exchangeRate;
        }
        return acc + val;
      }, 0);

      catSpent += itemSpent;
      return {
        ...item,
        spent: Math.round(itemSpent * 100) / 100,
        remaining: Math.round((item.budgeted - itemSpent) * 100) / 100,
        voucherCount: itemVouchers.length,
        vouchers: itemVouchers
      };
    });

    // Vouchers generales a la categoría sin subpartida
    const generalVouchers = budgetVouchers.filter(v => v.categoryId === cat.id && !v.itemId);
    const genSpent = generalVouchers.reduce((acc, v) => {
      let val = v.amount;
      if (v.currency === 'USD' && budget.currency === 'CRC') {
        val = val * exchangeRate;
      } else if (v.currency === 'CRC' && budget.currency === 'USD') {
        val = val / exchangeRate;
      }
      return acc + val;
    }, 0);
    catSpent += genSpent;

    const catBudgeted = enrichedItems.reduce((acc, i) => acc + (i.budgeted || 0), 0);
    totalBudgetSpent += catSpent;

    return {
      ...cat,
      items: enrichedItems,
      totalBudgeted: catBudgeted,
      totalSpent: Math.round(catSpent * 100) / 100,
      remaining: Math.round((catBudgeted - catSpent) * 100) / 100,
      percentSpent: catBudgeted > 0 ? Math.round((catSpent / catBudgeted) * 100) : 0
    };
  });

  const totalBudgeted = enrichedCategories.reduce((acc, c) => acc + c.totalBudgeted, 0);

  return {
    ...budget,
    totalBudgeted,
    totalSpent: Math.round(totalBudgetSpent * 100) / 100,
    remaining: Math.round((totalBudgeted - totalBudgetSpent) * 100) / 100,
    percentSpent: totalBudgeted > 0 ? Math.round((totalBudgetSpent / totalBudgeted) * 100) : 0,
    categories: enrichedCategories
  };
}

// ---------------- ENDPOINTS DE PRESUPUESTOS DINÁMICOS ----------------

// Listar todos los presupuestos de un mes
app.get('/api/budgets', (req, res) => {
  try {
    const { month } = req.query;
    const rawBudgets = storage.getBudgetsByMonth(month, req.user?.id);
    const enriched = rawBudgets.map(b => computeEnrichedBudget(b, req.user?.id));
    const activeId = storage.getActiveBudgetId(req.user?.id);
    res.json({
      activeBudgetId: activeId,
      budgets: enriched
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Establecer presupuesto activo
app.post('/api/budgets/active', (req, res) => {
  try {
    const { budgetId } = req.body;
    if (budgetId) {
      storage.setActiveBudgetId(req.user?.id, budgetId);
    }
    res.json({ success: true, activeBudgetId: storage.getActiveBudgetId(req.user?.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Obtener un presupuesto individual por ID
app.get('/api/budgets/:id', (req, res) => {
  try {
    const raw = storage.getBudgetById(req.params.id);
    if (!raw) return res.status(404).json({ error: 'Presupuesto no encontrado' });
    storage.setActiveBudgetId(req.user?.id, raw.id);
    res.json(computeEnrichedBudget(raw, req.user?.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crear nuevo presupuesto (Cualquier nombre, moneda y plantilla)
app.post('/api/budgets', (req, res) => {
  try {
    const created = storage.createBudget({ ...req.body, userId: req.user?.id });
    res.json(computeEnrichedBudget(created, req.user?.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Actualizar metadata de presupuesto
app.put('/api/budgets/:id', (req, res) => {
  try {
    const updated = storage.updateBudget(req.params.id, req.body);
    res.json(computeEnrichedBudget(updated, req.user?.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Eliminar presupuesto
app.delete('/api/budgets/:id', (req, res) => {
  try {
    storage.deleteBudget(req.params.id, req.user?.id);
    res.json({ success: true, activeBudgetId: storage.getActiveBudgetId(req.user?.id) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Clonar presupuesto a otro mes
app.post('/api/budgets/:id/clone', (req, res) => {
  try {
    const { targetMonth, newName } = req.body;
    const cloned = storage.cloneBudget(req.params.id, targetMonth, newName, req.user?.id);
    res.json(computeEnrichedBudget(cloned, req.user?.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Operaciones dentro de un presupuesto
app.post('/api/budgets/:id/category', (req, res) => {
  try {
    const { name, icon } = req.body;
    storage.addCategory(req.params.id, name, icon);
    res.json(computeEnrichedBudget(storage.getBudgetById(req.params.id), req.user?.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/budgets/:id/category/:catId', (req, res) => {
  try {
    storage.deleteCategory(req.params.id, req.params.catId);
    res.json(computeEnrichedBudget(storage.getBudgetById(req.params.id), req.user?.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/budgets/:id/item', (req, res) => {
  try {
    const { categoryId, itemId, name, budgeted } = req.body;
    if (itemId) {
      storage.updateBudgetItem(req.params.id, categoryId, itemId, budgeted);
    } else {
      storage.addBudgetItem(req.params.id, categoryId, name, budgeted);
    }
    res.json(computeEnrichedBudget(storage.getBudgetById(req.params.id), req.user?.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/budgets/:id/category/:catId/item/:itemId', (req, res) => {
  try {
    storage.deleteBudgetItem(req.params.id, req.params.catId, req.params.itemId);
    res.json(computeEnrichedBudget(storage.getBudgetById(req.params.id), req.user?.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/budgets/:id/income', (req, res) => {
  try {
    storage.updateIncome(req.params.id, req.body.amount);
    res.json(computeEnrichedBudget(storage.getBudgetById(req.params.id), req.user?.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- VOUCHERS Y CONCILIACIÓN ----------------

app.get('/api/vouchers', (req, res) => {
  try {
    const { status, budgetId, month } = req.query;
    let vouchers = storage.getVouchers().filter(v => (v.userId || 'usr_kevin') === req.user?.id);
    if (status && status !== 'all') {
      vouchers = vouchers.filter(v => v.status === status);
    }
    if (budgetId) {
      vouchers = vouchers.filter(v => v.budgetId === budgetId);
    }
    if (month) {
      vouchers = vouchers.filter(v => v.month === month || (v.date && v.date.startsWith(month)));
    }
    res.json(vouchers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vouchers/classify', (req, res) => {
  try {
    const { voucherId, budgetId, categoryId, itemId, createRule, ruleKeyword } = req.body;
    const updated = storage.classifyVoucher(voucherId, {
      budgetId,
      categoryId,
      itemId,
      createRule,
      ruleKeyword
    });
    if (!updated) return res.status(404).json({ error: 'Voucher no encontrado' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vouchers/dismiss', (req, res) => {
  try {
    const updated = storage.dismissVoucher(req.body.voucherId);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vouchers/delete', (req, res) => {
  try {
    storage.deleteVoucher(req.body.voucherId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Pegar texto o comprobante manual
app.post('/api/vouchers/manual', (req, res) => {
  const { text, subject, customAmount, customMerchant, customCurrency, date, targetBudgetId } = req.body;
  try {
    let parsed;
    if (text || subject) {
      parsed = parseVoucherContent({
        subject: subject || 'Comprobante',
        body: text || '',
        date: date ? new Date(date) : new Date()
      });
    }

    const amount = customAmount ? parseFloat(customAmount) : (parsed ? parsed.amount : 0);
    const merchant = customMerchant || (parsed ? parsed.merchant : 'Gasto manual');
    const currency = customCurrency || (parsed ? parsed.currency : 'CRC');

    const voucher = storage.addVoucher({
      date: date ? new Date(date).toISOString() : new Date().toISOString(),
      amount,
      currency,
      merchant,
      bank: parsed?.bank || 'Registro Manual',
      source: 'manual',
      reference: parsed?.reference || 'MAN-' + Date.now().toString().slice(-6),
      rawSubject: subject || 'Registro Manual',
      rawSnippet: text ? text.slice(0, 200) : 'Ingresado manualmente',
      status: 'pending',
      suggestedBudgetId: targetBudgetId || storage.getActiveBudgetId(req.user?.id)
    }, req.user?.id);
    res.json(voucher);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Cargar vouchers demo para probar inmediatamente
app.post('/api/vouchers/demo-seed', (req, res) => {
  try {
    const today = new Date();
    const activeBudgetId = storage.getActiveBudgetId(req.user?.id);
    const demoItems = [
      {
        merchant: 'AUTOMERCADO ESCAZU',
        amount: 38450,
        currency: 'CRC',
        bank: 'BAC Credomatic',
        source: 'email_imap',
        rawSubject: 'BAC: Notificación de Compra',
        rawSnippet: 'Compra aprobada en AUTOMERCADO ESCAZU por ₡38,450.00 con tarjeta débito.',
        date: new Date(today.getTime() - 1000 * 60 * 60 * 2).toISOString()
      },
      {
        merchant: 'American Airlines',
        amount: 420,
        currency: 'USD',
        bank: 'Apple Pay',
        source: 'apple_pay',
        rawSubject: 'Apple Pay Pago Realizado',
        rawSnippet: 'Pago de $420.00 en American Airlines con Apple Pay desde iPhone.',
        date: new Date(today.getTime() - 1000 * 60 * 60 * 6).toISOString()
      },
      {
        merchant: 'Hotel Riu Palace Cancún',
        amount: 850,
        currency: 'USD',
        bank: 'Apple Pay',
        source: 'apple_pay',
        rawSubject: 'Apple Pay Pago Realizado',
        rawSnippet: 'Pago de $850.00 en RIU HOTELS CANCUN con tarjeta Visa.',
        date: new Date(today.getTime() - 1000 * 60 * 60 * 12).toISOString()
      },
      {
        merchant: 'Gasolinera Delta Santa Ana',
        amount: 28000,
        currency: 'CRC',
        bank: 'Banco Nacional',
        source: 'email_imap',
        rawSubject: 'BNCR: Notificación de Cargo',
        rawSnippet: 'Cargo por ₡28,000.00 en GASOLINERA DELTA. Autorización 48192.',
        date: new Date(today.getTime() - 1000 * 60 * 60 * 24).toISOString()
      },
      {
        merchant: 'Uber Eats',
        amount: 14500,
        currency: 'CRC',
        bank: 'Apple Pay',
        source: 'apple_pay',
        rawSubject: 'Apple Pay Pago Realizado',
        rawSnippet: 'Pago de ₡14,500.00 en Uber Eats con Apple Pay.',
        date: new Date(today.getTime() - 1000 * 60 * 60 * 36).toISOString()
      }
    ];

    const added = [];
    for (const item of demoItems) {
      const v = storage.addVoucher({
        ...item,
        suggestedBudgetId: item.currency === 'USD' ? 'bgt_viaje_cancun' : activeBudgetId
      }, req.user?.id);
      if (v) added.push(v);
    }

    res.json({ success: true, count: added.length, vouchers: added });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- WEBHOOK APPLE PAY / ATAJOS DE IOS ----------------
// Permite que un atajo de iPhone envíe transacciones cada vez que se paga con Apple Pay
app.post('/api/webhook/apple-pay', (req, res) => {
  try {
    const token = req.query.token;
    const settings = storage.getSettings();

    if (!token || token !== settings.applePayWebhookToken) {
      return res.status(401).json({ error: 'Token de webhook inválido o no provisto' });
    }

    const { amount, merchant, currency, card, date, notes } = req.body;

    if (!amount || !merchant) {
      return res.status(400).json({ error: 'Monto y comercio son requeridos' });
    }

    const parsedAmt = typeof amount === 'string' ? parseFloat(amount.replace(/[^\d.]/g, '')) : Number(amount);
    const curr = currency || (parsedAmt > 1000 ? 'CRC' : 'USD');

    const voucher = storage.addVoucher({
      amount: parsedAmt,
      currency: curr,
      merchant: merchant.trim(),
      bank: card ? `Apple Pay (${card})` : 'Apple Pay',
      source: 'apple_pay',
      date: date ? new Date(date).toISOString() : new Date().toISOString(),
      rawSubject: 'Apple Pay Transacción Instantánea',
      rawSnippet: `Pago registrado vía Apple Pay en ${merchant}: ${curr} ${parsedAmt}. ${notes || ''}`,
      status: 'pending'
    }, 'usr_kevin');

    res.json({
      success: true,
      message: '✓ Pago de Apple Pay recibido y añadido a la bandeja',
      voucher
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- CORREO IMAP ESTÁNDAR (SIN GOOGLE CLOUD CONSOLE) ----------------

app.get('/api/email/config', (req, res) => {
  const config = imapService.getImapConfig();
  res.json({
    host: config.host,
    port: config.port,
    user: config.user,
    hasPassword: !!config.password,
    lastSync: config.lastSync || null
  });
});

app.post('/api/email/config', (req, res) => {
  try {
    const saved = imapService.saveImapConfig(req.body);
    res.json({ success: true, config: { host: saved.host, port: saved.port, user: saved.user } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/email/test', async (req, res) => {
  try {
    const result = await imapService.testConnection(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/email/sync', async (req, res) => {
  try {
    const result = await imapService.syncVouchers();
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------------- REGLAS DE FILTRADO DE CORREO ----------------

app.get('/api/email/filters', (req, res) => {
  res.json(storage.getEmailFilters());
});

app.post('/api/email/filters', (req, res) => {
  try {
    const updated = storage.saveEmailFilters(req.body);
    autoSyncWorker.restart();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/email/filters/sender', (req, res) => {
  try {
    const { sender } = req.body;
    if (!sender) return res.status(400).json({ error: 'Remitente requerido' });
    const updated = storage.addAllowedSender(sender);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/email/filters/sender', (req, res) => {
  try {
    const { sender } = req.body;
    const updated = storage.removeAllowedSender(sender);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/email/filters/keyword', (req, res) => {
  try {
    const { keyword } = req.body;
    if (!keyword) return res.status(400).json({ error: 'Palabra clave requerida' });
    const updated = storage.addSubjectKeyword(keyword);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/email/filters/keyword', (req, res) => {
  try {
    const { keyword } = req.body;
    const updated = storage.removeSubjectKeyword(keyword);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- REGLAS DE CATEGORIZACIÓN ----------------

app.get('/api/rules', (req, res) => {
  res.json(storage.getRules());
});

app.post('/api/rules', (req, res) => {
  try {
    const newRule = storage.addRule(req.body);
    res.json(newRule);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/rules/:id', (req, res) => {
  try {
    storage.deleteRule(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Ajustes
app.get('/api/settings', (req, res) => {
  const settings = storage.getSettings();
  res.json({
    ...settings,
    applePayWebhookUrl: `http://${req.headers.host || 'localhost:3001'}/api/webhook/apple-pay?token=${settings.applePayWebhookToken}`
  });
});

// Servir frontend compilado en producción
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(distPath, 'index.html'));
    }
    next();
  });
}

// Iniciar el servidor web de inmediato y escuchar en todas las interfaces de red (0.0.0.0)
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✓ Servidor de Presupuestos Dinámicos escuchando en http://0.0.0.0:${PORT}`);
  autoSyncWorker.start();
  // Sincronizar Firestore en segundo plano sin bloquear peticiones web entrantes
  storage.init().catch(err => {
    console.warn('Advertencia inicializando Firestore:', err.message);
  });
});
