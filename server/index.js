import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { storage } from './storage.js';
import { imapService } from './imapService.js';
import { parseVoucherContent } from './voucherParser.js';
import { autoSyncWorker } from './autoSyncWorker.js';
import { hashPassword, verifyPassword, needsRehash, generateSessionToken, createRateLimiter } from './security.js';
import { authenticate, requireAuth } from './auth.js';
import { OAuth2Client } from 'google-auth-library';

const googleClient = new OAuth2Client();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, '..', 'dist');

const app = express();
const PORT = process.env.PORT || 3001;

// 1. Cabeceras HTTP de Seguridad Estricta (OWASP Top 10 - A05)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// 2. Control Estricto de Orígenes Cruzados (CORS)
const allowedOrigins = [
  'https://presupuestos.pasmed-ia.com',
  'http://localhost:3001',
  'http://localhost:5173',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:5173'
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Bloqueado por política de CORS de origen no autorizado'));
  },
  credentials: true
}));

// Middleware especial para interceptar y arreglar JSON malformado de Atajos de iOS 
// ANTES de que express.json lo rechace con 400 Bad Request
app.use(['/api/webhook', '/api/shortcuts'], express.text({ type: '*/*', limit: '2mb' }));
app.use(['/api/webhook', '/api/shortcuts'], (req, res, next) => {
  if (req.method === 'POST' && typeof req.body === 'string') {
    const raw = req.body;
    try {
      req.body = JSON.parse(raw);
    } catch (e) {
      console.warn('⚠️ Sintaxis JSON inválida recibida en Atajos de Apple. Reparando automáticamente antes de body-parser...');
      try {
        let fixed = raw.replace(/:\s*([a-zA-Z0-9_\- >/áéíóúÁÉÍÓÚñÑ]+)([,}\n\r])/g, (match, val, ending) => {
          val = val.trim();
          if (val === 'true' || val === 'false' || val === 'null' || (!isNaN(val) && !val.includes('>'))) {
            return match;
          }
          return `: "${val}"${ending}`;
        });
        req.body = JSON.parse(fixed);
      } catch (e1) {
        const amtMatch = raw.match(/["']?(?:amount|monto|price|total)["']?\s*[:=]\s*["']?([0-9.,]+)["']?/i);
        const merMatch = raw.match(/["']?(?:merchant|comercio|vendor|name)["']?\s*[:=]\s*["']?([^"',}\n\r]+)["']?/i);
        const cardMatch = raw.match(/["']?(?:card|tarjeta)["']?\s*[:=]\s*["']?([^"',}\n\r]+)["']?/i);
        const catMatch = raw.match(/["']?(?:category|categoria)["']?\s*[:=]\s*["']?([^"',}\n\r]+)["']?/i);
        const tokenMatch = raw.match(/["']?token["']?\s*[:=]\s*["']?([^"',}\n\r]+)["']?/i);

        req.body = {
          amount: amtMatch ? amtMatch[1] : undefined,
          merchant: merMatch ? merMatch[1].trim() : 'Apple Pay',
          card: cardMatch ? cardMatch[1].trim() : 'Apple Pay',
          category: catMatch ? catMatch[1].trim() : undefined,
          token: tokenMatch ? tokenMatch[1].trim() : undefined
        };
      }
    }
  }
  next();
});

app.use(express.json({ 
  limit: '2mb',
  verify: (req, res, buf) => {
    req.rawBody = buf ? buf.toString() : '';
  }
}));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.text({ type: ['text/*', 'application/json'], limit: '2mb' }));

// 3. Rate Limiters Defensivos contra Ataques de Fuerza Bruta (OWASP API4:2023)
const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10,
  message: 'Demasiados intentos de acceso fallidos. Por seguridad, espera 15 minutos.'
});

const registerLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 15,
  message: 'Límite de creación de cuentas excedido. Intenta más tarde.'
});

// 4. Middleware de Autenticación Criptográfica Global (Zero Trust)
app.use(authenticate);

// ---------------- AUTH & USUARIOS ----------------

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/register', registerLimiter, (req, res) => {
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
    name: name ? name.trim() : cleanEmail.split('@')[0],
    email: cleanEmail,
    pin: hashPassword(pin),
    role: 'user',
    activeBudgetId: null,
    createdAt: new Date().toISOString()
  };
  storage.saveUser(user);
  
  const safeUser = { ...user };
  delete safeUser.pin;
  delete safeUser.password;

  const token = generateSessionToken(safeUser);
  res.json({ success: true, user: safeUser, token });
});

app.post('/api/auth/login', loginLimiter, (req, res) => {
  const { email, pin, password } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Debes ingresar tu correo de Gmail' });
  }

  const cleanEmail = email.toLowerCase().trim();
  const inputSecret = (pin || password || '').toString().trim();

  const user = storage.getUserByEmail(cleanEmail);

  if (!user) {
    return res.status(401).json({ error: 'Credenciales inválidas o usuario no registrado.' });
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

  const safeUser = { ...user };
  delete safeUser.pin;
  delete safeUser.password;

  const token = generateSessionToken(safeUser);
  return res.json({ success: true, user: safeUser, token });
});

app.post('/api/auth/change-pin', requireAuth, (req, res) => {
  const userId = req.user.id;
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

app.patch('/api/auth/preferences', requireAuth, (req, res) => {
  const userId = req.user.id;
  const { preferences, avatar, name } = req.body;

  const user = storage.getUserById(userId);
  if (!user) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }

  if (preferences && typeof preferences === 'object') {
    user.preferences = {
      ...(user.preferences || {}),
      ...preferences
    };
  }
  if (avatar && typeof avatar === 'string') {
    user.avatar = avatar.trim();
  }
  if (name && typeof name === 'string' && name.trim()) {
    user.name = name.trim();
  }

  const updatedUser = storage.saveUser(user);
  const { pin, password, ...safeUser } = updatedUser;
  res.json({ success: true, user: safeUser });
});

app.post('/api/auth/logout', (req, res) => {
  res.json({ success: true, message: 'Sesión cerrada correctamente' });
});

app.get('/api/auth/family-members', requireAuth, (req, res) => {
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
      if (creds.clientId) return res.json({ clientId: creds.clientId });
    }
  } catch (e) {
    console.error('Error reading google client id:', e);
  }
  res.json({ clientId: '121246232694-i56tvb71ghip0uv791ffvplge16kkl2e.apps.googleusercontent.com' });
});

app.post('/api/auth/google', async (req, res) => {
  const { credential } = req.body;
  if (!credential) {
    return res.status(400).json({ error: 'Token de credencial de Google requerido' });
  }

  try {
    const allowedAudiences = [
      '121246232694-i56tvb71ghip0uv791ffvplge16kkl2e.apps.googleusercontent.com',
      '1088321946301-8a9huo7astcriftg9ikr4u1nh86kv9ob.apps.googleusercontent.com'
    ];

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: allowedAudiences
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

    const safeUser = { ...user };
    delete safeUser.pin;
    delete safeUser.password;

    const token = generateSessionToken(safeUser);
    res.json({ success: true, user: safeUser, token });
  } catch (err) {
    console.error('Error validando token de Google:', err.message);
    res.status(401).json({ error: 'Error al verificar la cuenta de Google: ' + err.message });
  }
});

// Helper para calcular gastos reales de un presupuesto a partir de vouchers clasificados
function computeEnrichedBudget(budget, userId) {
  if (!budget) return null;
  // Los gastos pertenecen al presupuesto y se suman para todos los colaboradores autorizados
  const allVouchers = storage.getVouchers().filter(v => v.budgetId === budget.id && v.status === 'classified');
  const settings = storage.getSettings();

  // Cálculo de métricas temporales y prorrateo dinámico de gasto diario
  const now = new Date();
  const currentCalYear = now.getFullYear();
  const currentCalMonth = now.getMonth() + 1; // 1-12
  const currentCalDay = now.getDate();

  let targetYear = currentCalYear;
  let targetMonth = currentCalMonth;
  let isCurrentMonth = true;

  if (budget.month && budget.month !== 'none' && budget.month.includes('-')) {
    const parts = budget.month.split('-');
    targetYear = parseInt(parts[0], 10) || currentCalYear;
    targetMonth = parseInt(parts[1], 10) || currentCalMonth;
    isCurrentMonth = (targetYear === currentCalYear && targetMonth === currentCalMonth);
  }

  const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
  let currentDay = currentCalDay;
  let daysRemaining = 1;
  let daysElapsed = currentCalDay;

  if (isCurrentMonth) {
    currentDay = Math.min(currentCalDay, daysInMonth);
    daysElapsed = currentDay;
    daysRemaining = Math.max((daysInMonth - currentDay) + 1, 1);
  } else if (targetYear < currentCalYear || (targetYear === currentCalYear && targetMonth < currentCalMonth)) {
    currentDay = daysInMonth;
    daysElapsed = daysInMonth;
    daysRemaining = 0;
  } else {
    currentDay = 0;
    daysElapsed = 0;
    daysRemaining = daysInMonth;
  }

  const enrichedCategories = (budget.categories || []).map(cat => {
    let catBudgeted = 0;
    let catSpent = 0;

    const enrichedItems = (cat.items || []).map(item => {
      const bAmount = Number(item.budgeted) || 0;
      catBudgeted += bAmount;

      const itemVouchers = allVouchers.filter(v => 
        v.budgetId === budget.id && 
        v.categoryId === cat.id && 
        v.itemId === item.id &&
        v.status === 'classified'
      );

      const itemSpent = itemVouchers.reduce((acc, v) => {
        let amountInBudgetCurr = Number(v.amount) || 0;
        if (v.currency !== budget.currency) {
          const rate = settings.exchangeRateUsdCrc || 515;
          if (budget.currency === 'CRC' && v.currency === 'USD') {
            amountInBudgetCurr = amountInBudgetCurr * rate;
          } else if (budget.currency === 'USD' && v.currency === 'CRC') {
            amountInBudgetCurr = amountInBudgetCurr / rate;
          }
        }
        return acc + amountInBudgetCurr;
      }, 0);

      catSpent += itemSpent;

      const itemRemaining = bAmount - itemSpent;
      const itemDailyAllowance = (daysRemaining > 0 && itemRemaining > 0)
        ? Math.round((itemRemaining / daysRemaining) * 100) / 100
        : 0;

      return {
        ...item,
        nature: item.nature || 'esencial',
        budgeted: bAmount,
        spent: itemSpent,
        remaining: itemRemaining,
        dailyAllowance: itemDailyAllowance,
        daysRemaining,
        vouchersCount: itemVouchers.length,
        vouchers: itemVouchers.map(v => {
          const author = storage.getUserById(v.userId || 'usr_kevin');
          return {
            id: v.id,
            merchant: v.merchant,
            amount: Number(v.amount) || 0,
            currency: v.currency,
            date: v.date,
            bank: v.bank,
            reference: v.reference,
            userId: v.userId,
            authorName: author ? author.name : (v.userId === 'usr_kevin' ? 'Kevin Bagnarello' : 'Colaborador'),
            authorEmail: author ? author.email : ''
          };
        })
      };
    });

    const unassignedVouchers = allVouchers.filter(v =>
      v.budgetId === budget.id &&
      v.categoryId === cat.id &&
      !v.itemId &&
      v.status === 'classified'
    );
    const unassignedSpent = unassignedVouchers.reduce((acc, v) => {
      let amountInBudgetCurr = Number(v.amount) || 0;
      if (v.currency !== budget.currency) {
        const rate = settings.exchangeRateUsdCrc || 515;
        if (budget.currency === 'CRC' && v.currency === 'USD') {
          amountInBudgetCurr = amountInBudgetCurr * rate;
        } else if (budget.currency === 'USD' && v.currency === 'CRC') {
          amountInBudgetCurr = amountInBudgetCurr / rate;
        }
      }
      return acc + amountInBudgetCurr;
    }, 0);

    catSpent += unassignedSpent;

    const catRemaining = catBudgeted - catSpent;
    const catDailyAllowance = (daysRemaining > 0 && catRemaining > 0)
      ? Math.round((catRemaining / daysRemaining) * 100) / 100
      : 0;

    return {
      ...cat,
      totalBudgeted: catBudgeted,
      totalSpent: catSpent,
      remaining: catRemaining,
      dailyAllowance: catDailyAllowance,
      daysRemaining,
      items: enrichedItems,
      subcategories: enrichedItems,
      unassignedSpent,
      unassignedVouchers: unassignedVouchers.map(v => {
        const author = storage.getUserById(v.userId || 'usr_kevin');
        return {
          id: v.id,
          merchant: v.merchant,
          amount: Number(v.amount) || 0,
          currency: v.currency,
          date: v.date,
          bank: v.bank,
          reference: v.reference,
          userId: v.userId,
          authorName: author ? author.name : (v.userId === 'usr_kevin' ? 'Kevin Bagnarello' : 'Colaborador'),
          authorEmail: author ? author.email : ''
        };
      }),
      vouchersCount: (cat.items || []).reduce((acc, i) => acc + (enrichedItems.find(ei => ei.id === i.id)?.vouchersCount || 0), 0) + unassignedVouchers.length
    };
  });

  const knownCatIds = new Set((budget.categories || []).map(c => c.id));
  const otherVouchers = allVouchers.filter(v => !knownCatIds.has(v.categoryId));
  const otherSpent = otherVouchers.reduce((acc, v) => {
    let amountInBudgetCurr = Number(v.amount) || 0;
    if (v.currency !== budget.currency) {
      const rate = settings.exchangeRateUsdCrc || 515;
      if (budget.currency === 'CRC' && v.currency === 'USD') {
        amountInBudgetCurr = amountInBudgetCurr * rate;
      } else if (budget.currency === 'USD' && v.currency === 'CRC') {
        amountInBudgetCurr = amountInBudgetCurr / rate;
      }
    }
    return acc + amountInBudgetCurr;
  }, 0);

  const totalBudgeted = enrichedCategories.reduce((acc, c) => acc + c.totalBudgeted, 0);
  const totalSpent = enrichedCategories.reduce((acc, c) => acc + c.totalSpent, 0) + otherSpent;
  const remaining = totalBudgeted - totalSpent;

  let dailyAllowance = 0;
  if (daysRemaining > 0 && remaining > 0) {
    dailyAllowance = remaining / daysRemaining;
  }

  const timeElapsedPercent = daysInMonth > 0 ? Math.min(Math.round((daysElapsed / daysInMonth) * 100), 100) : 0;
  const consumptionPercent = totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : 0;

  let paceStatus = 'healthy';
  if (consumptionPercent > 100) {
    paceStatus = 'overbudget';
  } else if (isCurrentMonth && consumptionPercent > (timeElapsedPercent + 15)) {
    paceStatus = 'warning';
  } else if (consumptionPercent >= 80) {
    paceStatus = 'caution';
  } else {
    paceStatus = 'healthy';
  }

  // Desglose por naturaleza de las subcategorías dentro de este presupuesto
  const natureBreakdown = {
    esencial: { budgeted: 0, spent: 0, remaining: 0, count: 0 },
    no_esencial: { budgeted: 0, spent: 0, remaining: 0, count: 0 },
    ahorro: { budgeted: 0, spent: 0, remaining: 0, count: 0 }
  };

  enrichedCategories.forEach(cat => {
    (cat.items || []).forEach(item => {
      const nat = item.nature || 'esencial';
      if (natureBreakdown[nat]) {
        natureBreakdown[nat].budgeted += (item.budgeted || 0);
        natureBreakdown[nat].spent += (item.spent || 0);
        natureBreakdown[nat].remaining += (item.remaining || 0);
        natureBreakdown[nat].count += 1;
      }
    });
  });

  const isOwner = Boolean(budget.userId && budget.userId === userId);
  const sharedWithList = Array.isArray(budget.sharedWith) ? budget.sharedWith : [];
  const isShared = sharedWithList.length > 0 || !isOwner;
  const ownerUser = budget.userId ? storage.getUserById(budget.userId) : null;

  return {
    ...budget,
    isMain: Boolean(budget.isMain),
    nature: budget.nature || 'esencial',
    natureBreakdown,
    categories: enrichedCategories,
    totalBudgeted,
    totalSpent,
    remaining,
    dailyAllowance: Math.round(dailyAllowance * 100) / 100,
    daysInMonth,
    currentDay,
    daysRemaining,
    daysElapsed,
    timeElapsedPercent,
    consumptionPercent,
    paceStatus,
    isCurrentMonth,
    exchangeRateUsdCrc: settings.exchangeRateUsdCrc || 515,
    isOwner,
    isShared,
    ownerName: ownerUser?.name || 'Propietario',
    ownerEmail: ownerUser?.email || '',
    sharedWith: sharedWithList
  };
}

// ---------------- ENDPOINTS DE PRESUPUESTOS (PROTEGIDOS CON REQUIRES AUTH) ----------------

// Listar todos los presupuestos del usuario autenticado (propios y compartidos)
app.get('/api/budgets', requireAuth, (req, res) => {
  try {
    const { month } = req.query;
    const rawBudgets = storage.getBudgetsByMonth(month, req.user.id);
    const enriched = rawBudgets.map(b => computeEnrichedBudget(b, req.user.id));
    const activeId = storage.getActiveBudgetId(req.user.id);
    res.json({
      activeBudgetId: activeId,
      budgets: enriched
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Establecer presupuesto activo para el usuario
app.post('/api/budgets/active', requireAuth, (req, res) => {
  try {
    const { budgetId } = req.body;
    if (budgetId) {
      storage.setActiveBudgetId(req.user.id, budgetId);
    }
    res.json({ success: true, activeBudgetId: storage.getActiveBudgetId(req.user.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Obtener un presupuesto individual por ID
app.get('/api/budgets/:id', requireAuth, (req, res) => {
  try {
    const raw = storage.getBudgetById(req.params.id, req.user.id);
    if (!raw) return res.status(404).json({ error: 'Presupuesto no encontrado o no autorizado' });
    storage.setActiveBudgetId(req.user.id, raw.id);
    res.json(computeEnrichedBudget(raw, req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crear nuevo presupuesto
app.post('/api/budgets', requireAuth, (req, res) => {
  try {
    const created = storage.createBudget({ ...req.body, userId: req.user.id });
    res.json(computeEnrichedBudget(created, req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Compartir presupuesto con otro usuario por correo electrónico
app.post('/api/budgets/:id/share', requireAuth, (req, res) => {
  try {
    const email = req.body.email || req.body.targetEmail;
    const role = req.body.role;
    const updated = storage.shareBudget(req.params.id, email, role, req.user.id);
    res.json(computeEnrichedBudget(updated, req.user.id));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Revocar acceso compartido o salir de un presupuesto compartido
app.delete('/api/budgets/:id/share/:email', requireAuth, (req, res) => {
  try {
    const email = decodeURIComponent(req.params.email);
    const updated = storage.unshareBudget(req.params.id, email, req.user.id);
    res.json(computeEnrichedBudget(updated, req.user.id));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Actualizar metadata de presupuesto (IDOR protegido)
app.put('/api/budgets/:id', requireAuth, (req, res) => {
  try {
    const updated = storage.updateBudget(req.params.id, req.body, req.user.id);
    if (!updated) return res.status(404).json({ error: 'Presupuesto no encontrado o no autorizado' });
    res.json(computeEnrichedBudget(updated, req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Eliminar presupuesto (IDOR protegido)
app.delete('/api/budgets/:id', requireAuth, (req, res) => {
  try {
    storage.deleteBudget(req.params.id, req.user.id);
    res.json({ success: true, activeBudgetId: storage.getActiveBudgetId(req.user.id) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Clonar presupuesto a otro mes
app.post('/api/budgets/:id/clone', requireAuth, (req, res) => {
  try {
    const { targetMonth, newName } = req.body;
    const cloned = storage.cloneBudget(req.params.id, targetMonth, newName, req.user.id);
    res.json(computeEnrichedBudget(cloned, req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Operaciones de Categorías y Partidas (IDOR protegido)
app.post('/api/budgets/:id/category', requireAuth, (req, res) => {
  try {
    const { name, icon } = req.body;
    const newCat = storage.addCategory(req.params.id, name, icon, req.user.id);
    if (!newCat) return res.status(404).json({ error: 'Presupuesto no encontrado o no autorizado' });
    res.json(computeEnrichedBudget(storage.getBudgetById(req.params.id, req.user.id), req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/budgets/:id/category/:catId', requireAuth, (req, res) => {
  try {
    const deleted = storage.deleteCategory(req.params.id, req.params.catId, req.user.id);
    if (!deleted) return res.status(404).json({ error: 'Presupuesto no encontrado o no autorizado' });
    res.json(computeEnrichedBudget(storage.getBudgetById(req.params.id, req.user.id), req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Guardar o actualizar Subcategoría (compatible con item y subcategory)
const handleSaveSubcategory = (req, res) => {
  try {
    const { categoryId, itemId, subcategoryId, name, budgeted, nature } = req.body;
    const targetItemId = subcategoryId || itemId;
    if (targetItemId) {
      storage.updateBudgetItem(req.params.id, categoryId, targetItemId, budgeted, req.user.id, nature);
    } else {
      storage.addBudgetItem(req.params.id, categoryId, name, budgeted, req.user.id, nature);
    }
    res.json(computeEnrichedBudget(storage.getBudgetById(req.params.id, req.user.id), req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
app.post('/api/budgets/:id/item', requireAuth, handleSaveSubcategory);
app.post('/api/budgets/:id/subcategory', requireAuth, handleSaveSubcategory);

// Eliminar Subcategoría
const handleDeleteSubcategory = (req, res) => {
  try {
    const targetItemId = req.params.subId || req.params.itemId;
    storage.deleteBudgetItem(req.params.id, req.params.catId, targetItemId, req.user.id);
    res.json(computeEnrichedBudget(storage.getBudgetById(req.params.id, req.user.id), req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
app.delete('/api/budgets/:id/category/:catId/item/:itemId', requireAuth, handleDeleteSubcategory);
app.delete('/api/budgets/:id/category/:catId/subcategory/:subId', requireAuth, handleDeleteSubcategory);

app.post('/api/budgets/:id/income', requireAuth, (req, res) => {
  try {
    storage.updateIncome(req.params.id, req.body.amount, req.user.id);
    res.json(computeEnrichedBudget(storage.getBudgetById(req.params.id, req.user.id), req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- VOUCHERS Y CONCILIACIÓN (PROTEGIDOS) ----------------

app.get('/api/vouchers', requireAuth, (req, res) => {
  try {
    const { status, budgetId, month } = req.query;
    let vouchers = storage.getVouchers().filter(v => v.userId === req.user.id || (v.budgetId && storage.canAccessBudget(v.budgetId, req.user.id)));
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

app.post('/api/vouchers/classify', requireAuth, (req, res) => {
  try {
    const { voucherId, budgetId, categoryId, itemId, createRule, ruleKeyword } = req.body;
    const updated = storage.classifyVoucher(voucherId, {
      budgetId,
      categoryId,
      itemId,
      createRule,
      ruleKeyword
    }, req.user.id);
    if (!updated) return res.status(404).json({ error: 'Voucher no encontrado o no autorizado' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vouchers/dismiss', requireAuth, (req, res) => {
  try {
    const updated = storage.dismissVoucher(req.body.voucherId, req.user.id);
    if (!updated) return res.status(404).json({ error: 'Voucher no encontrado o no autorizado' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/budgets/:id/expenses', requireAuth, (req, res) => {
  try {
    const expenses = storage.getExpensesByBudget(req.params.id, req.user.id);
    res.json(expenses);
  } catch (err) {
    res.status(403).json({ error: err.message });
  }
});

app.put('/api/vouchers/:id', requireAuth, (req, res) => {
  try {
    const updated = storage.updateVoucher(req.params.id, req.body, req.user.id);
    res.json({ success: true, voucher: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/vouchers/:id', requireAuth, (req, res) => {
  try {
    storage.deleteVoucher(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(403).json({ error: err.message });
  }
});

app.post('/api/vouchers/delete', requireAuth, (req, res) => {
  try {
    storage.deleteVoucher(req.body.voucherId, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vouchers/manual', requireAuth, (req, res) => {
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

    const rawAmount = req.body.amount !== undefined && req.body.amount !== null ? req.body.amount : req.body.customAmount;
    const amount = rawAmount !== undefined && rawAmount !== null ? parseFloat(rawAmount) : (parsed ? parsed.amount : 0);
    const merchant = req.body.merchant || req.body.customMerchant || (parsed ? parsed.merchant : 'Gasto manual');
    const currency = req.body.currency || req.body.customCurrency || (parsed ? parsed.currency : 'CRC');

    const voucher = storage.addVoucher({
      date: date ? new Date(date).toISOString() : new Date().toISOString(),
      amount,
      currency,
      merchant,
      bank: req.body.card || parsed?.bank || 'Registro Manual',
      card: req.body.card || parsed?.bank || null,
      source: 'manual',
      reference: parsed?.reference || 'MAN-' + Date.now().toString().slice(-6),
      rawSubject: subject || 'Registro Manual',
      rawSnippet: text ? text.slice(0, 200) : 'Ingresado manualmente',
      status: 'pending',
      suggestedBudgetId: targetBudgetId || storage.getActiveBudgetId(req.user.id)
    }, req.user.id);
    res.json(voucher);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vouchers/demo-seed', requireAuth, (req, res) => {
  try {
    const today = new Date();
    const activeBudgetId = storage.getActiveBudgetId(req.user.id);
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
      }, req.user.id);
      if (v) added.push(v);
    }

    res.json({ success: true, count: added.length, vouchers: added });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- WEBHOOK APPLE PAY & ATAJOS DE APPLE (IOS SHORTCUTS) ----------------
// Middleware de autenticación flexible: identifica al usuario por su token personal único o sesión Bearer
const authenticateShortcutOrWebhook = (req, res, next) => {
  let token = req.query.token || req.headers['x-webhook-token'] || req.body?.token;
  if (token) {
    const cleanToken = token.toString().trim().replace(/^['"]|['"]$/g, '');
    const user = storage.getUserByWebhookToken(cleanToken);
    if (user) {
      req.user = user;
      return next();
    }
    return res.status(401).json({ error: 'Token de acceso no válido o revocado. Consulta tu enlace personal en la aplicación.' });
  }

  if (req.user) {
    return next();
  }

  return res.status(401).json({ error: 'Token de acceso no provisto. Usa tu token personal de Atajos.' });
};

// 1. Obtener sugerencia inteligente en tiempo real basada en Comercio y Tarjeta
app.get('/api/shortcuts/suggest', authenticateShortcutOrWebhook, (req, res) => {
  try {
    const { merchant, card } = req.query;
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'No autorizado' });
    const suggestion = storage.getExpenseSuggestion({ merchant, card, userId });
    res.json({
      success: true,
      hasSuggestion: Boolean(suggestion),
      suggestion
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Consultar opciones de Presupuestos y Categorías para Atajos de Apple
app.get('/api/shortcuts/options', authenticateShortcutOrWebhook, (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'No autorizado' });
    const activeBudgetId = storage.getActiveBudgetId(userId);
    const budgets = storage.getBudgetsByMonth(null, userId);

    const options = budgets.map(b => ({
      id: b.id,
      name: b.name,
      currency: b.currency,
      isDefault: b.id === activeBudgetId,
      categories: (b.categories || []).map(c => ({
        id: c.id,
        name: c.name,
        icon: c.icon || 'Folder',
        subcategories: (c.items || c.subcategories || []).map(i => ({
          id: i.id,
          name: i.name,
          nature: i.nature || 'esencial',
          budgeted: i.budgeted || 0
        }))
      }))
    }));
    res.json({ success: true, budgets: options });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2B. Endpoint optimizado para la acción "Elegir de la lista" de Atajos de iOS
// Devuelve un arreglo plano listo para seleccionar con un toque: ["Categoría > Subcategoría", ...]
const handleShortcutsList = (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'No autorizado' });
    const activeBudgetId = storage.getActiveBudgetId(userId);
    const budgets = storage.getBudgetsByMonth(null, userId);

    let targetBudgets = [];
    const bgtParam = req.query.budgetId || req.query.budget || req.body?.budgetId || req.body?.budget;
    if (bgtParam) {
      const bgt = budgets.find(b => b.id === bgtParam || b.name.toLowerCase() === (bgtParam || '').toLowerCase());
      if (bgt) targetBudgets = [bgt];
    }
    if (targetBudgets.length === 0) {
      const active = budgets.find(b => b.id === activeBudgetId && b.categories?.length > 0);
      if (active) {
        targetBudgets = [active];
      } else {
        targetBudgets = budgets.filter(b => b.categories?.length > 0);
      }
    }
    if (targetBudgets.length === 0 && budgets.length > 0) {
      targetBudgets = [budgets[0]];
    }

    const showBudgetName = targetBudgets.length > 1;
    const list = [];
    for (const bgt of targetBudgets) {
      for (const cat of (bgt.categories || [])) {
        const items = cat.items || cat.subcategories || [];
        if (items.length > 0) {
          for (const it of items) {
            list.push(showBudgetName ? `${bgt.name}: ${cat.name} > ${it.name}` : `${cat.name} > ${it.name}`);
          }
        } else {
          list.push(showBudgetName ? `${bgt.name}: ${cat.name}` : cat.name);
        }
      }
    }

    if (list.length === 0) {
      list.push("Sin categorías disponibles");
    }

    if (req.query.format === 'text' || req.body?.format === 'text') {
      res.type('text/plain').send(list.join('\n'));
    } else {
      res.json(list);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

app.get('/api/shortcuts/list', authenticateShortcutOrWebhook, handleShortcutsList);
app.post('/api/shortcuts/list', authenticateShortcutOrWebhook, handleShortcutsList);

// 2C. Lista simple de solo Categorías
const handleShortcutsCategories = (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'No autorizado' });
    const activeBudgetId = storage.getActiveBudgetId(userId);
    const budgets = storage.getBudgetsByMonth(null, userId);

    const targetBudget = budgets.find(b => b.id === activeBudgetId && b.categories?.length > 0) 
      || budgets.find(b => b.categories?.length > 0) 
      || budgets[0];

    const categories = (targetBudget?.categories || []).map(c => c.name);
    res.json(categories.length > 0 ? categories : []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

app.get('/api/shortcuts/categories', authenticateShortcutOrWebhook, handleShortcutsCategories);
app.post('/api/shortcuts/categories', authenticateShortcutOrWebhook, handleShortcutsCategories);

// 3. Registrar gasto desde Atajos de Apple / Webhook (Soporte Bilingüe: Español e Inglés)
const handleShortcutExpense = (req, res) => {
  try {
    let b = req.body || {};
    if (typeof b === 'string') {
      try {
        b = JSON.parse(b);
      } catch (e) {
        try {
          const params = new URLSearchParams(b);
          const parsed = Object.fromEntries(params);
          if (Object.keys(parsed).length > 0) b = parsed;
        } catch (e2) {}
      }
    }
    // Compatibilidad total: fusionar parámetros de URL (query) y cuerpo (body)
    b = { ...req.query, ...(typeof b === 'object' && b !== null ? b : {}) };

    // 1. Extracción de Monto bilingüe
    const rawAmount = b.amount ?? b.Amount ?? b.monto ?? b.Monto ?? b.price ?? b.Price ?? b.total ?? b.Total ?? b.importe ?? b.Importe ?? b.cost ?? b.Cost;
    
    // Si no se proporcionó monto (o se ejecutó manualmente el atajo con ▶️ para probarlo):
    if (rawAmount === undefined || rawAmount === null || rawAmount === '') {
      return res.json({
        success: true,
        test: true,
        message: '✓ Conexión con tu cuenta exitosa. Cuando hagas un pago real con Apple Pay, el monto y comercio se registrarán automáticamente.',
        user: { id: req.user?.id, email: req.user?.email }
      });
    }

    // 2. Extracción de Comercio bilingüe (con valor por defecto para no rechazar pagos reales)
    let rawMerchant = b.merchant || b.Merchant || b.comercio || b.Comercio || b.vendor || b.Vendor || b.store || b.Store || b.payee || b.Payee || b.business || b.Business || b.name || b.Name;
    if (!rawMerchant || typeof rawMerchant !== 'string' || !rawMerchant.trim()) {
      rawMerchant = 'Apple Pay';
    }

    // Parseo inteligente de montos en formatos inglés o español
    let parsedAmt = 0;
    if (typeof rawAmount === 'number') {
      parsedAmt = rawAmount;
    } else if (typeof rawAmount === 'string') {
      let clean = rawAmount.trim().replace(/[^\d.,]/g, '');
      if (clean.includes(',') && clean.includes('.')) {
        if (clean.indexOf(',') < clean.indexOf('.')) {
          // Formato inglés: 1,500.50
          clean = clean.replace(/,/g, '');
        } else {
          // Formato español: 1.500,50
          clean = clean.replace(/\./g, '').replace(',', '.');
        }
      } else if (clean.includes(',')) {
        const parts = clean.split(',');
        if (parts[1] && parts[1].length === 3) {
          clean = clean.replace(/,/g, '');
        } else {
          clean = clean.replace(',', '.');
        }
      } else if (clean.includes('.')) {
        const parts = clean.split('.');
        if (parts[1] && parts[1].length === 3 && parts[0].length >= 1) {
          clean = clean.replace(/\./g, '');
        }
      }
      parsedAmt = parseFloat(clean) || 0;
    }

    // 3. Extracción de Tarjeta / Medio de pago bilingüe
    const card = b.card || b.Card || b.tarjeta || b.Tarjeta || b.account || b.Account || b.payment_method || b.metodo || 'Apple Pay';

    // 4. Extracción de Moneda bilingüe
    let rawCurrency = b.currency || b.Currency || b.moneda || b.Moneda;
    if (!rawCurrency) {
      if (typeof rawAmount === 'string' && (rawAmount.includes('$') || rawAmount.toUpperCase().includes('USD'))) {
        rawCurrency = 'USD';
      } else if (typeof rawAmount === 'string' && (rawAmount.includes('₡') || rawAmount.toUpperCase().includes('CRC'))) {
        rawCurrency = 'CRC';
      } else {
        rawCurrency = parsedAmt > 1000 ? 'CRC' : 'USD';
      }
    }
    const curr = (rawCurrency.toUpperCase().includes('USD') || rawCurrency === '$') ? 'USD' : 'CRC';

    // 5. Fecha bilingüe
    const date = b.date || b.Date || b.fecha || b.Fecha;

    // 6. Notas / Detalles bilingüe
    const notes = b.notes || b.Notes || b.notas || b.Notas || b.description || b.Description || b.detalle || b.Detalle || '';

    // 7. Destinos manuales opcionales (Acepta IDs o nombres legibles en español/inglés)
    const rawBudget = b.budgetId || b.budget_id || b.presupuestoId || b.budget || b.presupuesto;
    let rawCategory = b.categoryId || b.category_id || b.categoriaId || b.category || b.categoria || b.categoryName || b.categoriaNombre;
    let rawSubcategory = b.itemId || b.item_id || b.subcategoryId || b.subcategory_id || b.subcategoriaId || b.subcategory || b.subcategoria || b.item || b.partida || b.subcategoryName || b.subcategoriaNombre;

    // Desglose de categorías compuestas (ej: "General: PErro > Comida" o "PErro > Comida")
    let parsedBudgetName = rawBudget;
    if (typeof rawCategory === 'string') {
      if (rawCategory.includes(':')) {
        const colonParts = rawCategory.split(':').map(s => s.trim());
        if (colonParts.length >= 2) {
          if (!parsedBudgetName) parsedBudgetName = colonParts[0];
          rawCategory = colonParts.slice(1).join(':').trim();
        }
      }
      if (rawCategory.includes('>') || rawCategory.includes(' / ')) {
        const sep = rawCategory.includes('>') ? '>' : ' / ';
        const parts = rawCategory.split(sep).map(s => s.trim());
        if (parts.length >= 2) {
          rawCategory = parts[0];
          if (!rawSubcategory) {
            rawSubcategory = parts[1];
          }
        }
      }
    }
    const autoClassify = b.autoClassify !== undefined ? Boolean(b.autoClassify) : (b.auto_classify !== undefined ? Boolean(b.auto_classify) : true);
    const createRule = Boolean(b.createRule || b.create_rule || (rawCategory && rawMerchant));
    const merchant = String(rawMerchant).trim();
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'No autorizado' });

    let budgetId = null;
    let categoryId = null;
    let targetItemId = null;
    let resolvedCategoryName = '';
    let resolvedItemName = '';

    const normalizeText = (s) => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    // Resolver presupuesto accesible
    const userBudgets = storage.getBudgetsByMonth(null, userId);
    let targetBudget = null;

    const budgetQuery = rawBudget || parsedBudgetName;
    if (budgetQuery) {
      targetBudget = userBudgets.find(bg => bg.id === budgetQuery || normalizeText(bg.name) === normalizeText(budgetQuery));
    }

    // Si nos dieron categoría o subcategoría, buscar ÚNICAMENTE en los presupuestos del usuario
    if (!targetBudget && (rawCategory || rawSubcategory)) {
      const normCat = rawCategory ? normalizeText(rawCategory) : '';
      const normSub = rawSubcategory ? normalizeText(rawSubcategory) : '';

      for (const bgt of userBudgets) {
        for (const cat of (bgt.categories || [])) {
          const catMatches = normCat && (cat.id === rawCategory || normalizeText(cat.name) === normCat || normalizeText(cat.name).includes(normCat) || normCat.includes(normalizeText(cat.name)));
          const items = cat.items || cat.subcategories || [];
          const itemMatches = normSub && items.some(it => it.id === rawSubcategory || normalizeText(it.name) === normSub || normalizeText(it.name).includes(normSub) || normSub.includes(normalizeText(it.name)));
          
          if (catMatches || itemMatches) {
            targetBudget = bgt;
            break;
          }
        }
        if (targetBudget) break;
      }
    }

    if (!targetBudget) {
      const activeId = storage.getActiveBudgetId(userId);
      targetBudget = userBudgets.find(bg => bg.id === activeId) || userBudgets[0] || null;
    }

    if (targetBudget) {
      budgetId = targetBudget.id;

      // Si se proporcionó solo subcategoría/partida sin categoría padre, buscar a qué categoría pertenece
      if (rawSubcategory && !rawCategory) {
        for (const cat of (targetBudget.categories || [])) {
          const items = cat.items || cat.subcategories || [];
          const found = items.find(it => 
            it.id === rawSubcategory || 
            normalizeText(it.name) === normalizeText(rawSubcategory) || 
            normalizeText(it.name).includes(normalizeText(rawSubcategory))
          );
          if (found) {
            categoryId = cat.id;
            resolvedCategoryName = cat.name;
            targetItemId = found.id;
            resolvedItemName = found.name;
            break;
          }
        }
      }

      // Si se proporcionó categoría (por ID o por Nombre)
      if (rawCategory) {
        const normCat = normalizeText(rawCategory);
        const matchedCat = (targetBudget.categories || []).find(c => 
          c.id === rawCategory || 
          normalizeText(c.name) === normCat || 
          normalizeText(c.name).includes(normCat) || 
          normCat.includes(normalizeText(c.name))
        );

        if (matchedCat) {
          categoryId = matchedCat.id;
          resolvedCategoryName = matchedCat.name;

          if (rawSubcategory) {
            const items = matchedCat.items || matchedCat.subcategories || [];
            const normSub = normalizeText(rawSubcategory);
            const foundItem = items.find(it => 
              it.id === rawSubcategory || 
              normalizeText(it.name) === normSub || 
              normalizeText(it.name).includes(normSub) || 
              normSub.includes(normalizeText(it.name))
            );
            if (foundItem) {
              targetItemId = foundItem.id;
              resolvedItemName = foundItem.name;
            }
          }
        }
      }
    }

    // Caso A: El usuario o el atajo seleccionó presupuesto y categoría (o se resolvieron por nombre)
    if (budgetId && categoryId) {
      const voucher = storage.addVoucher({
        amount: parsedAmt,
        currency: curr,
        merchant,
        bank: card ? `${card}` : 'Apple Pay',
        source: 'apple_pay',
        date: date ? new Date(date).toISOString() : new Date().toISOString(),
        rawSubject: 'Atajo de Apple: Gasto Directo',
        rawSnippet: `Pago registrado vía Atajo de Apple en ${merchant}: ${curr} ${parsedAmt}. Asignado a: ${resolvedCategoryName}${resolvedItemName ? ' > ' + resolvedItemName : ''}. ${notes}`,
        status: 'classified',
        budgetId,
        categoryId,
        itemId: targetItemId
      }, userId);

      if (createRule && merchant) {
        const bgt = storage.getBudgetById(budgetId, userId);
        const cat = bgt?.categories?.find(c => c.id === categoryId);
        storage.addRule({
          keyword: merchant.toLowerCase(),
          budgetId,
          budgetName: bgt?.name || 'Presupuesto',
          categoryId,
          categoryName: cat?.name || resolvedCategoryName || 'Categoría',
          itemId: targetItemId
        });
      }

      return res.json({
        success: true,
        classified: true,
        message: `✓ Gasto registrado y asignado a "${resolvedCategoryName}${resolvedItemName ? ' > ' + resolvedItemName : ''}"`,
        expense: voucher
      });
    }

    // Caso B: No se envió presupuesto ni categoría -> Consultar sugerencia inteligente
    const suggestion = storage.getExpenseSuggestion({ merchant, card, userId });

    // Si autoClassify está activado y encontramos sugerencia basada en comercio y/o tarjeta
    if (autoClassify && suggestion) {
      const voucher = storage.addVoucher({
        amount: parsedAmt,
        currency: curr,
        merchant,
        bank: card ? `${card}` : 'Apple Pay',
        source: 'apple_pay',
        date: date ? new Date(date).toISOString() : new Date().toISOString(),
        rawSubject: 'Atajo de Apple: Auto-clasificado',
        rawSnippet: `Pago registrado vía Atajo de Apple en ${merchant}: ${curr} ${parsedAmt}. Sugerencia aplicada: ${suggestion.budgetName} > ${suggestion.categoryName}`,
        status: 'classified',
        budgetId: suggestion.budgetId,
        categoryId: suggestion.categoryId,
        itemId: suggestion.itemId
      }, userId);

      return res.json({
        success: true,
        classified: true,
        suggestion,
        message: `✓ Gasto asignado automáticamente a "${suggestion.budgetName} > ${suggestion.categoryName}"`,
        expense: voucher
      });
    }

    // Caso C: Sin sugerencia o sin auto-clasificación -> Guardar pendiente en bandeja
    const voucher = storage.addVoucher({
      amount: parsedAmt,
      currency: curr,
      merchant: merchant.trim(),
      bank: card ? `${card}` : 'Atajo de Apple',
      source: 'apple_pay',
      date: date ? new Date(date).toISOString() : new Date().toISOString(),
      rawSubject: 'Atajo de Apple: Pendiente de Asignar',
      rawSnippet: `Pago registrado vía Atajo de Apple en ${merchant}: ${curr} ${parsedAmt}. ${notes || ''}`,
      status: 'pending',
      suggestedBudgetId: suggestion ? suggestion.budgetId : null,
      suggestedCategoryId: suggestion ? suggestion.categoryId : null,
      suggestedCategoryName: suggestion ? suggestion.categoryName : null,
      suggestedItemId: suggestion ? suggestion.itemId : null
    }, userId);

    return res.json({
      success: true,
      classified: false,
      suggestion: suggestion || null,
      message: suggestion 
        ? '✓ Gasto guardado con sugerencia previa pendiente de confirmar'
        : '✓ Gasto guardado sin sugerencia previa (debe elegirse presupuesto y categoría)',
      voucher
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

app.post('/api/shortcuts/expense', authenticateShortcutOrWebhook, handleShortcutExpense);
app.get('/api/shortcuts/expense', authenticateShortcutOrWebhook, handleShortcutExpense);
app.post('/api/webhook/apple-pay', authenticateShortcutOrWebhook, handleShortcutExpense);
app.get('/api/webhook/apple-pay', authenticateShortcutOrWebhook, handleShortcutExpense);

// ---------------- CONFIGURACIÓN IMAP ESTÁNDAR (PROTEGIDO) ----------------

app.get('/api/email/config', requireAuth, (req, res) => {
  const config = imapService.getImapConfig();
  res.json({
    host: config.host,
    port: config.port,
    user: config.user,
    hasPassword: !!config.password,
    lastSync: config.lastSync || null
  });
});

app.post('/api/email/config', requireAuth, (req, res) => {
  try {
    const saved = imapService.saveImapConfig(req.body);
    res.json({ success: true, config: { host: saved.host, port: saved.port, user: saved.user } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/email/test', requireAuth, async (req, res) => {
  try {
    const result = await imapService.testConnection(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/email/sync', requireAuth, async (req, res) => {
  try {
    const result = await imapService.syncVouchers();
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------------- REGLAS DE FILTRADO DE CORREO (PROTEGIDO) ----------------

app.get('/api/email/filters', requireAuth, (req, res) => {
  res.json(storage.getEmailFilters());
});

app.post('/api/email/filters', requireAuth, (req, res) => {
  try {
    const updated = storage.saveEmailFilters(req.body);
    autoSyncWorker.restart();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/email/filters/sender', requireAuth, (req, res) => {
  try {
    const { sender } = req.body;
    if (!sender) return res.status(400).json({ error: 'Remitente requerido' });
    const updated = storage.addAllowedSender(sender);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/email/filters/sender', requireAuth, (req, res) => {
  try {
    const { sender } = req.body;
    const updated = storage.removeAllowedSender(sender);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/email/filters/keyword', requireAuth, (req, res) => {
  try {
    const { keyword } = req.body;
    if (!keyword) return res.status(400).json({ error: 'Palabra clave requerida' });
    const updated = storage.addSubjectKeyword(keyword);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/email/filters/keyword', requireAuth, (req, res) => {
  try {
    const { keyword } = req.body;
    const updated = storage.removeSubjectKeyword(keyword);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- REGLAS DE CATEGORIZACIÓN (PROTEGIDO) ----------------

app.get('/api/rules', requireAuth, (req, res) => {
  res.json(storage.getRules());
});

app.post('/api/rules', requireAuth, (req, res) => {
  try {
    const newRule = storage.addRule(req.body);
    res.json(newRule);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/rules/:id', requireAuth, (req, res) => {
  try {
    storage.deleteRule(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Ajustes del sistema (PROTEGIDO)
app.get('/api/settings', requireAuth, (req, res) => {
  const settings = storage.getSettings();
  const userToken = storage.getUserWebhookToken(req.user.id);
  const host = req.headers.host || 'presupuestos.pasmed-ia.com';
  const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  res.json({
    ...settings,
    applePayWebhookToken: userToken,
    applePayWebhookUrl: `${protocol}://${host}/api/webhook/apple-pay?token=${userToken}`,
    shortcutsListUrl: `${protocol}://${host}/api/shortcuts/list?token=${userToken}`
  });
});

// Regenerar token personal de webhook/atajos
app.post('/api/settings/regenerate-token', requireAuth, (req, res) => {
  try {
    const newToken = storage.rotateUserWebhookToken(req.user.id);
    const host = req.headers.host || 'presupuestos.pasmed-ia.com';
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    res.json({
      success: true,
      applePayWebhookToken: newToken,
      applePayWebhookUrl: `${protocol}://${host}/api/webhook/apple-pay?token=${newToken}`,
      shortcutsListUrl: `${protocol}://${host}/api/shortcuts/list?token=${newToken}`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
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

// Iniciar servidor
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✓ Servidor blindado y escuchando en http://0.0.0.0:${PORT}`);
  autoSyncWorker.start();
  storage.init().catch(err => {
    console.warn('Advertencia inicializando Firestore:', err.message);
  });
});
