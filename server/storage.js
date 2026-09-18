import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { firestoreSync } from './firestore-sync.js';
import { encryptJSON, decryptJSON } from './security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const BUDGETS_FILE = path.join(DATA_DIR, 'budgets.json');
const VOUCHERS_FILE = path.join(DATA_DIR, 'vouchers.json');
const RULES_FILE = path.join(DATA_DIR, 'rules.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

function readJSON(file, defaultValue) {
  try {
    if (!fs.existsSync(file)) {
      writeJSON(file, defaultValue);
      return defaultValue;
    }
    const data = fs.readFileSync(file, 'utf-8');
    return decryptJSON(data, defaultValue);
  } catch (err) {
    console.error(`Error reading ${file}:`, err);
    return defaultValue;
  }
}

function writeJSON(file, data) {
  try {
    const encryptedEnvelope = encryptJSON(data);
    fs.writeFileSync(file, JSON.stringify(encryptedEnvelope, null, 2), { encoding: 'utf-8', mode: 0o600 });
  } catch (err) {
    console.error(`Error writing to ${file}:`, err);
  }
}

// Plantillas de categorías para presupuestos nuevos
export const TEMPLATES = {
  hogar: [
    {
      id: 'cat_vivienda',
      name: 'Vivienda & Servicios',
      icon: 'Home',
      items: [
        { id: 'it_alquiler', name: 'Alquiler o Hipoteca', budgeted: 350000 },
        { id: 'it_electricidad', name: 'Electricidad (ICE / CNFL)', budgeted: 35000 },
        { id: 'it_agua', name: 'Agua (AyA / ESPH)', budgeted: 15000 },
        { id: 'it_internet', name: 'Internet / Telefonía', budgeted: 30000 },
      ]
    },
    {
      id: 'cat_super',
      name: 'Supermercado & Alimentación',
      icon: 'ShoppingCart',
      items: [
        { id: 'it_super_mensual', name: 'Supermercado (Walmart / Automercado)', budgeted: 280000 },
        { id: 'it_feria', name: 'Feria del Agricultor / Verduras', budgeted: 40000 },
        { id: 'it_carniceria', name: 'Carnicería / Panadería', budgeted: 35000 },
      ]
    },
    {
      id: 'cat_transporte',
      name: 'Transporte & Combustible',
      icon: 'Car',
      items: [
        { id: 'it_gasolina', name: 'Gasolina', budgeted: 75000 },
        { id: 'it_peajes', name: 'Peajes / Lavado / Mantenimiento', budgeted: 25000 },
      ]
    },
    {
      id: 'cat_salud',
      name: 'Salud & Farmacia',
      icon: 'HeartPulse',
      items: [
        { id: 'it_farmacia', name: 'Farmacia & Medicamentos', budgeted: 25000 },
        { id: 'it_citas', name: 'Consultas Médicas', budgeted: 35000 },
      ]
    }
  ],
  viaje: [
    {
      id: 'cat_vuelos_hospedaje',
      name: 'Vuelos & Hospedaje',
      icon: 'Plane',
      items: [
        { id: 'it_tiquetes', name: 'Tiquetes Aéreos', budgeted: 850 },
        { id: 'it_hotel', name: 'Hotel / Resort All Inclusive', budgeted: 1200 },
        { id: 'it_seguro_viaje', name: 'Seguro Médico de Viaje', budgeted: 90 },
      ]
    },
    {
      id: 'cat_comida_viaje',
      name: 'Comidas & Restaurantes en Viaje',
      icon: 'Utensils',
      items: [
        { id: 'it_cenas', name: 'Cenas Especiales', budgeted: 300 },
        { id: 'it_meriendas', name: 'Snacks, Bebidas & Cafés', budgeted: 150 },
      ]
    },
    {
      id: 'cat_tours',
      name: 'Tours, Atracciones & Compras',
      icon: 'Sparkles',
      items: [
        { id: 'it_tours_excursiones', name: 'Excursiones & Parques', budgeted: 350 },
        { id: 'it_souvenirs', name: 'Compras & Recuerdos', budgeted: 200 },
        { id: 'it_uber_viaje', name: 'Transporte local / Taxis', budgeted: 120 },
      ]
    }
  ],
  personal: [
    {
      id: 'cat_ocio_personal',
      name: 'Salidas, Restaurantes & Ocio',
      icon: 'Utensils',
      items: [
        { id: 'it_salidas', name: 'Cenas & Salidas', budgeted: 60000 },
        { id: 'it_cafes', name: 'Cafeterías & Meriendas', budgeted: 20000 },
        { id: 'it_pedidos', name: 'Uber Eats / Pedidos', budgeted: 35000 },
      ]
    },
    {
      id: 'cat_suscripciones',
      name: 'Suscripciones Digitales',
      icon: 'Tv',
      items: [
        { id: 'it_streaming', name: 'Netflix / Spotify / YouTube', budgeted: 20000 },
      ]
    },
    {
      id: 'cat_gustos',
      name: 'Ropa & Cuidado Personal',
      icon: 'ShoppingBag',
      items: [
        { id: 'it_ropa', name: 'Ropa & Calzado', budgeted: 40000 },
        { id: 'it_barberia', name: 'Cuidado Personal / Barbería', budgeted: 20000 },
      ]
    }
  ]
};

// Presupuestos iniciales: completamente en blanco por defecto (0 presupuestos precargados)
function mergeCollections(localArr = [], cloudArr = []) {
  const map = new Map();
  (localArr || []).forEach(item => {
    if (item && item.id) map.set(item.id, item);
  });
  (cloudArr || []).forEach(item => {
    if (item && item.id) {
      const existing = map.get(item.id);
      map.set(item.id, { ...existing, ...item });
    }
  });
  return Array.from(map.values());
}

export const DEFAULT_BUDGETS = [];

export const storage = {
  async init() {
    try {
      const localData = {
        users: this.getUsers(),
        budgets: this.getAllBudgets(),
        vouchers: this.getVouchers(),
        rules: this.getRules(),
        settings: this.getSettings()
      };
      await firestoreSync.init(localData);
      const cloud = await firestoreSync.fetchAll();

      if (cloud) {
        // 1. Presupuestos: merge inteligente bidireccional (nunca borrar datos existentes)
        const mergedBudgets = mergeCollections(localData.budgets, cloud.budgets);
        writeJSON(BUDGETS_FILE, mergedBudgets);
        if (Array.isArray(localData.budgets) && localData.budgets.length > 0) {
          localData.budgets.forEach(b => {
            if (!cloud.budgets?.some(cb => cb.id === b.id)) {
              firestoreSync.saveBudget(b);
            }
          });
        }

        // 2. Usuarios: merge sin pérdida
        const mergedUsers = mergeCollections(localData.users, cloud.users);
        writeJSON(USERS_FILE, mergedUsers);
        if (Array.isArray(localData.users) && localData.users.length > 0) {
          localData.users.forEach(u => {
            if (!cloud.users?.some(cu => cu.id === u.id)) {
              firestoreSync.saveUser(u);
            }
          });
        }

        // 3. Vouchers: merge sin pérdida
        const mergedVouchers = mergeCollections(localData.vouchers, cloud.vouchers);
        writeJSON(VOUCHERS_FILE, mergedVouchers);

        // 4. Reglas: merge sin pérdida
        const mergedRules = mergeCollections(localData.rules, cloud.rules);
        writeJSON(RULES_FILE, mergedRules);

        // 5. Configuración: conservar y respaldar
        if (cloud.settings) {
          writeJSON(SETTINGS_FILE, { ...localData.settings, ...cloud.settings });
        } else if (localData.settings) {
          firestoreSync.saveSettings(localData.settings);
        }

        // Asegurar que los usuarios tengan nombre y correo visibles en Firestore
        mergedUsers.forEach(u => firestoreSync.saveUser(u));

        console.log(`✓ Base de datos sincronizada: ${mergedBudgets.length} presupuestos, ${mergedUsers.length} usuarios.`);
      }
    } catch (e) {
      console.warn('Advertencia en init de storage:', e.message);
    }
  },

  // ---------------- AJUSTES Y WEBHOOK ----------------
  getSettings() {
    const settings = readJSON(SETTINGS_FILE, {
      currency: 'CRC',
      exchangeRate: 515,
      activeBudgetId: 'bgt_hogar_actual',
      applePayWebhookToken: 'whk_' + Math.random().toString(36).substring(2, 10),
      emailImapConfig: {
        host: 'imap.gmail.com',
        port: 993,
        secure: true,
        user: '',
        password: '',
        lastSync: null
      }
    });

    if (!settings.applePayWebhookToken) {
      settings.applePayWebhookToken = 'whk_' + Math.random().toString(36).substring(2, 10);
      writeJSON(SETTINGS_FILE, settings);
    }
    return settings;
  },

  saveSettings(settings) {
    writeJSON(SETTINGS_FILE, settings);
    firestoreSync.saveSettings(settings);
  },

  getActiveBudgetId(userId) {
    if (!userId) return null;
    const user = this.getUserById(userId);
    if (user && user.activeBudgetId) {
      if (this.canAccessBudget(user.activeBudgetId, userId, false)) {
        return user.activeBudgetId;
      }
    }
    const accessibleBudgets = this.getBudgetsByMonth(null, userId);
    return accessibleBudgets.length > 0 ? accessibleBudgets[0].id : null;
  },

  setActiveBudgetId(userId, budgetId) {
    if (!userId) return;
    const user = this.getUserById(userId);
    if (user) {
      user.activeBudgetId = budgetId;
      this.saveUser(user);
    }
  },

  // ---------------- FILTROS DE CORREO Y AUTOSYNC ----------------
  getEmailFilters() {
    const settings = this.getSettings();
    if (!settings.emailFilters) {
      settings.emailFilters = {
        allowedSenders: [
          'NotificacionBAC@baccredomatic.cr',
          'notificaciones@bancobcr.com',
          'alertas@bncr.fi.cr',
          'notificaciones@davivienda.cr',
          'servicioalcliente@promerica.fi.cr'
        ],
        subjectKeywords: [
          'Notificación de transacción',
          'Voucher Digital',
          'Comprobante',
          'Compra aprobada',
          'Cargo en cuenta',
          'Transferencia SINPE',
          'Recibo de compra'
        ],
        autoSyncIntervalMinutes: 5,
        autoSyncEnabled: true
      };
      this.saveSettings(settings);
    }
    return settings.emailFilters;
  },

  saveEmailFilters(filters) {
    const settings = this.getSettings();
    const current = this.getEmailFilters();
    settings.emailFilters = {
      ...current,
      ...filters
    };
    this.saveSettings(settings);
    return settings.emailFilters;
  },

  addAllowedSender(sender) {
    const filters = this.getEmailFilters();
    const clean = sender.trim();
    if (clean && !filters.allowedSenders.some(s => s.toLowerCase() === clean.toLowerCase())) {
      filters.allowedSenders.push(clean);
      this.saveEmailFilters(filters);
    }
    return filters;
  },

  removeAllowedSender(sender) {
    const filters = this.getEmailFilters();
    filters.allowedSenders = filters.allowedSenders.filter(s => s.toLowerCase() !== sender.trim().toLowerCase());
    this.saveEmailFilters(filters);
    return filters;
  },

  addSubjectKeyword(keyword) {
    const filters = this.getEmailFilters();
    const clean = keyword.trim();
    if (clean && !filters.subjectKeywords.some(k => k.toLowerCase() === clean.toLowerCase())) {
      filters.subjectKeywords.push(clean);
      this.saveEmailFilters(filters);
    }
    return filters;
  },

  removeSubjectKeyword(keyword) {
    const filters = this.getEmailFilters();
    filters.subjectKeywords = filters.subjectKeywords.filter(k => k.toLowerCase() !== keyword.trim().toLowerCase());
    this.saveEmailFilters(filters);
    return filters;
  },

  // ---------------- GESTIÓN DINÁMICA DE PRESUPUESTOS ----------------
  getAllBudgets() {
    const data = readJSON(BUDGETS_FILE, []);
    if (!Array.isArray(data)) {
      writeJSON(BUDGETS_FILE, []);
      return [];
    }
    return data;
  },

  saveBudgets(budgets) {
    writeJSON(BUDGETS_FILE, budgets);
    if (Array.isArray(budgets)) {
      budgets.forEach(b => firestoreSync.saveBudget(b));
    }
  },

  canAccessBudget(budgetOrId, userId, requireOwner = false) {
    if (!userId) return false;
    const budget = typeof budgetOrId === 'string' ? this.getRawBudgetById(budgetOrId) : budgetOrId;
    if (!budget) return false;

    // 1. Propietario del presupuesto (debe coincidir el userId exactamente)
    const isOwner = Boolean(budget.userId && budget.userId === userId);
    if (isOwner) return true;
    if (requireOwner) return false;

    // 2. Presupuesto compartido explícitamente con el usuario (por correo o por userId)
    const user = this.getUserById(userId);
    const userEmail = user?.email?.toLowerCase().trim();

    if (Array.isArray(budget.sharedWith)) {
      return budget.sharedWith.some(item => {
        if (!item) return false;
        const email = (typeof item === 'string' ? item : item.email)?.toLowerCase().trim();
        const sharedUserId = typeof item === 'object' ? item.userId : null;
        if (userEmail && email && email === userEmail) return true;
        if (sharedUserId && sharedUserId === userId) return true;
        return false;
      });
    }

    return false;
  },

  getRawBudgetById(id) {
    const budgets = this.getAllBudgets();
    return budgets.find(b => b.id === id) || null;
  },

  getBudgetsByMonth(monthStr, userId) {
    const budgets = this.getAllBudgets();
    let filtered = budgets;
    if (userId) {
      filtered = filtered.filter(b => this.canAccessBudget(b, userId, false));
    }
    if (!monthStr) return filtered;
    return filtered.filter(b => b.month === monthStr || b.month === 'none');
  },

  getBudgetById(id, userId) {
    const budget = this.getRawBudgetById(id);
    if (!budget) return null;
    if (userId && !this.canAccessBudget(budget, userId, false)) return null;
    return budget;
  },

  createBudget({ name, month, currency = 'CRC', icon = 'Folder', incomeEstimate = 0, template = 'empty', categories, userId, isMain = false, nature = 'esencial' }) {
    const budgets = this.getAllBudgets();
    let initialCats = [];
    if (Array.isArray(categories) && categories.length > 0) {
      initialCats = JSON.parse(JSON.stringify(categories));
    } else if (template && TEMPLATES[template]) {
      initialCats = JSON.parse(JSON.stringify(TEMPLATES[template]));
    }

    // Asegurar compatibilidad bidireccional entre items y subcategories
    initialCats.forEach(cat => {
      if (!cat.items && cat.subcategories) cat.items = cat.subcategories;
      if (!cat.subcategories && cat.items) cat.subcategories = cat.items;
    });

    const targetUserId = userId;
    const userBudgets = budgets.filter(b => b.userId === targetUserId);
    const shouldBeMain = Boolean(isMain || userBudgets.length === 0);

    if (shouldBeMain) {
      budgets.forEach(b => {
        if (b.userId === targetUserId) {
          b.isMain = false;
        }
      });
    }

    const newBudget = {
      id: 'bgt_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      name: name.trim(),
      month: month || new Date().toISOString().substring(0, 7),
      currency: currency || 'CRC',
      icon: icon || 'Folder',
      incomeEstimate: Number(incomeEstimate) || 0,
      createdAt: new Date().toISOString(),
      categories: initialCats,
      userId: targetUserId,
      sharedWith: [],
      isMain: shouldBeMain,
      nature: ['esencial', 'no_esencial', 'ahorro'].includes(nature) ? nature : 'esencial'
    };

    budgets.push(newBudget);
    this.saveBudgets(budgets);
    if (userId) this.setActiveBudgetId(userId, newBudget.id);
    return newBudget;
  },

  shareBudget(budgetId, targetEmail, role = 'editor', userId) {
    if (!targetEmail || typeof targetEmail !== 'string') {
      throw new Error('Debes ingresar un correo electrónico válido.');
    }
    const email = targetEmail.toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('El formato del correo electrónico no es válido.');
    }

    const budgets = this.getAllBudgets();
    const budget = budgets.find(b => b.id === budgetId);
    if (!budget) {
      throw new Error('Presupuesto no encontrado.');
    }

    if (userId && budget.userId !== userId) {
      throw new Error('Solo el creador del presupuesto puede compartirlo.');
    }

    const ownerUser = this.getUserById(budget.userId);
    if (ownerUser?.email?.toLowerCase().trim() === email) {
      throw new Error('No puedes compartir el presupuesto contigo mismo.');
    }

    if (!Array.isArray(budget.sharedWith)) {
      budget.sharedWith = [];
    }

    budget.sharedWith = budget.sharedWith.map(s => typeof s === 'string' ? { email: s.toLowerCase().trim(), role: 'editor', addedAt: new Date().toISOString() } : s);

    const existingIndex = budget.sharedWith.findIndex(s => s.email === email);
    if (existingIndex >= 0) {
      budget.sharedWith[existingIndex].role = role;
    } else {
      budget.sharedWith.push({
        email,
        role: role || 'editor',
        addedAt: new Date().toISOString()
      });
    }

    this.saveBudgets(budgets);
    return budget;
  },

  unshareBudget(budgetId, targetEmail, userId) {
    if (!targetEmail || typeof targetEmail !== 'string') {
      throw new Error('Correo inválido');
    }
    const email = targetEmail.toLowerCase().trim();
    const budgets = this.getAllBudgets();
    const budget = budgets.find(b => b.id === budgetId);
    if (!budget) throw new Error('Presupuesto no encontrado');

    const currentUser = this.getUserById(userId);
    const currentUserEmail = currentUser?.email?.toLowerCase().trim();
    const isOwner = Boolean(budget.userId && budget.userId === userId);
    const isSelfLeaving = currentUserEmail === email;

    if (!isOwner && !isSelfLeaving) {
      throw new Error('Solo el propietario puede quitar accesos o salir del presupuesto.');
    }

    if (Array.isArray(budget.sharedWith)) {
      budget.sharedWith = budget.sharedWith.filter(s => {
        const sEmail = (typeof s === 'string' ? s : s.email)?.toLowerCase().trim();
        return sEmail !== email;
      });
      this.saveBudgets(budgets);
    }
    return budget;
  },

  updateBudget(budgetId, updates, userId) {
    const budgets = this.getAllBudgets();
    const budget = budgets.find(b => b.id === budgetId && this.canAccessBudget(b, userId, false));
    if (budget) {
      if (updates.name) budget.name = updates.name.trim();
      if (updates.currency) budget.currency = updates.currency;
      if (updates.icon) budget.icon = updates.icon;
      if (updates.month) budget.month = updates.month;
      if (updates.incomeEstimate !== undefined) budget.incomeEstimate = Number(updates.incomeEstimate) || 0;
      if (updates.nature && ['esencial', 'no_esencial', 'ahorro'].includes(updates.nature)) {
        budget.nature = updates.nature;
      }
      if (updates.isMain !== undefined) {
        const isMain = Boolean(updates.isMain);
        if (isMain) {
          const ownerId = budget.userId;
          budgets.forEach(b => {
            if (b.userId === ownerId) {
              b.isMain = false;
            }
          });
          budget.isMain = true;
        } else {
          budget.isMain = false;
        }
      }
      this.saveBudgets(budgets);
      return budget;
    }
    return null;
  },

  deleteBudget(budgetId, userId) {
    let budgets = this.getAllBudgets();
    const target = budgets.find(b => b.id === budgetId);
    if (!target) return false;
    if (userId && target.userId !== userId) {
      throw new Error('Solo el creador del presupuesto tiene permiso para eliminarlo.');
    }
    budgets = budgets.filter(b => b.id !== budgetId);
    this.saveBudgets(budgets);
    firestoreSync.deleteBudget(budgetId);
    const remainingUserBudgets = budgets.filter(b => b.userId === (userId || target.userId));
    if (remainingUserBudgets.length > 0 && userId) {
      this.setActiveBudgetId(userId, remainingUserBudgets[0].id);
    } else if (userId) {
      this.setActiveBudgetId(userId, null);
    }
    return true;
  },

  cloneBudget(sourceBudgetId, targetMonth, newName, userId) {
    const budgets = this.getAllBudgets();
    const source = budgets.find(b => b.id === sourceBudgetId && this.canAccessBudget(b, userId, false));
    if (!source) throw new Error('Presupuesto origen no encontrado o no autorizado');

    const cloned = JSON.parse(JSON.stringify(source));
    cloned.id = 'bgt_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    cloned.name = newName || source.name;
    cloned.month = targetMonth;
    cloned.createdAt = new Date().toISOString();
    cloned.userId = userId || 'usr_kevin';
    cloned.sharedWith = Array.isArray(source.sharedWith) ? JSON.parse(JSON.stringify(source.sharedWith)) : [];

    budgets.push(cloned);
    this.saveBudgets(budgets);
    if (userId) this.setActiveBudgetId(userId, cloned.id);
    return cloned;
  },

  // ---------------- CATEGORÍAS Y PARTIDAS DE UN PRESUPUESTO ----------------
  addCategory(budgetId, name, icon = 'Folder', userId) {
    const budgets = this.getAllBudgets();
    const budget = budgets.find(b => b.id === budgetId && this.canAccessBudget(b, userId, false));
    if (budget) {
      const newCat = {
        id: 'cat_' + Date.now(),
        name: name.trim(),
        icon: icon || 'Folder',
        items: []
      };
      budget.categories.push(newCat);
      this.saveBudgets(budgets);
      return newCat;
    }
    return null;
  },

  deleteCategory(budgetId, categoryId, userId) {
    const budgets = this.getAllBudgets();
    const budget = budgets.find(b => b.id === budgetId && this.canAccessBudget(b, userId, false));
    if (budget) {
      budget.categories = budget.categories.filter(c => c.id !== categoryId);
      this.saveBudgets(budgets);
      return true;
    }
    return false;
  },

  addBudgetItem(budgetId, categoryId, name, budgeted = 0, userId, nature = 'esencial') {
    const budgets = this.getAllBudgets();
    const budget = budgets.find(b => b.id === budgetId && this.canAccessBudget(b, userId, false));
    if (budget) {
      const cat = budget.categories.find(c => c.id === categoryId);
      if (cat) {
        if (!Array.isArray(cat.items)) cat.items = [];
        const newItem = {
          id: 'it_' + Date.now(),
          name: name.trim(),
          budgeted: Number(budgeted) || 0,
          nature: ['esencial', 'no_esencial', 'ahorro'].includes(nature) ? nature : 'esencial'
        };
        cat.items.push(newItem);
        cat.subcategories = cat.items;
        this.saveBudgets(budgets);
        return newItem;
      }
    }
    return null;
  },

  updateBudgetItem(budgetId, categoryId, itemId, budgetedAmount, userId, nature) {
    const budgets = this.getAllBudgets();
    const budget = budgets.find(b => b.id === budgetId && this.canAccessBudget(b, userId, false));
    if (budget) {
      const cat = budget.categories.find(c => c.id === categoryId);
      const item = cat?.items?.find(i => i.id === itemId);
      if (item) {
        if (budgetedAmount !== undefined) item.budgeted = Number(budgetedAmount) || 0;
        if (nature && ['esencial', 'no_esencial', 'ahorro'].includes(nature)) {
          item.nature = nature;
        }
        if (!item.nature) item.nature = 'esencial';
        cat.subcategories = cat.items;
        this.saveBudgets(budgets);
        return item;
      }
    }
    return null;
  },

  deleteBudgetItem(budgetId, categoryId, itemId, userId) {
    const budgets = this.getAllBudgets();
    const budget = budgets.find(b => b.id === budgetId && this.canAccessBudget(b, userId, false));
    if (budget) {
      const cat = budget.categories.find(c => c.id === categoryId);
      if (cat && Array.isArray(cat.items)) {
        cat.items = cat.items.filter(i => i.id !== itemId);
        cat.subcategories = cat.items;
        this.saveBudgets(budgets);
        return true;
      }
    }
    return false;
  },

  // Aliases con la nueva terminología de Subcategorías
  addSubcategory(budgetId, categoryId, name, budgeted = 0, userId, nature = 'esencial') {
    return this.addBudgetItem(budgetId, categoryId, name, budgeted, userId, nature);
  },
  updateSubcategory(budgetId, categoryId, itemId, budgetedAmount, userId, nature) {
    return this.updateBudgetItem(budgetId, categoryId, itemId, budgetedAmount, userId, nature);
  },
  deleteSubcategory(budgetId, categoryId, itemId, userId) {
    return this.deleteBudgetItem(budgetId, categoryId, itemId, userId);
  },

  updateIncome(budgetId, amount, userId) {
    const budgets = this.getAllBudgets();
    const budget = budgets.find(b => b.id === budgetId && this.canAccessBudget(b, userId, false));
    if (budget) {
      budget.incomeEstimate = Number(amount) || 0;
      this.saveBudgets(budgets);
      return true;
    }
    return false;
  },

  // ---------------- VOUCHERS Y COMPROBANTES ----------------
  getVouchers() {
    return readJSON(VOUCHERS_FILE, []);
  },

  saveVouchers(vouchers) {
    writeJSON(VOUCHERS_FILE, vouchers);
  },

  addVoucher(voucher, userId) {
    const vouchers = this.getVouchers();
    // Evitar duplicados por id o referencia
    const existing = vouchers.find(v => 
      (v.id && v.id === voucher.id) || 
      (v.reference && voucher.reference && v.reference === voucher.reference && v.amount === voucher.amount)
    );
    if (existing) return existing;

    const suggestion = voucher.suggestedBudgetId ? null : this.getExpenseSuggestion({
      merchant: voucher.merchant,
      card: voucher.bank || voucher.card,
      userId
    });

    const newVoucher = {
      id: voucher.id || 'vouch_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      date: voucher.date || new Date().toISOString(),
      amount: Number(voucher.amount) || 0,
      currency: voucher.currency || 'CRC',
      merchant: voucher.merchant || 'Comercio',
      bank: voucher.bank || voucher.card || 'Apple Pay / Banco',
      source: voucher.source || 'manual', // 'apple_pay', 'email_imap', 'manual', 'demo'
      reference: voucher.reference || 'REF-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
      status: voucher.status || 'pending',
      rawSubject: voucher.rawSubject || '',
      rawSnippet: voucher.rawSnippet || '',
      suggestedBudgetId: voucher.suggestedBudgetId || (suggestion ? suggestion.budgetId : null),
      suggestedCategoryId: voucher.suggestedCategoryId || (suggestion ? suggestion.categoryId : null),
      suggestedCategoryName: voucher.suggestedCategoryName || (suggestion ? suggestion.categoryName : null),
      suggestedItemId: voucher.suggestedItemId || (suggestion ? suggestion.itemId : null),
      suggestedReason: suggestion ? suggestion.reason : null,
      budgetId: voucher.budgetId || null,
      categoryId: voucher.categoryId || null,
      itemId: voucher.itemId || null,
      month: voucher.month || (voucher.date ? voucher.date.substring(0, 7) : new Date().toISOString().substring(0, 7)),
      userId: userId || 'usr_kevin'
    };

    vouchers.unshift(newVoucher);
    this.saveVouchers(vouchers);
    firestoreSync.saveVoucher(newVoucher);
    return newVoucher;
  },

  classifyVoucher(voucherId, { budgetId, categoryId, itemId, createRule, ruleKeyword }, userId) {
    const vouchers = this.getVouchers();
    const voucher = vouchers.find(v => v.id === voucherId && (!userId || (v.userId || 'usr_kevin') === userId));
    if (!voucher) return null;

    voucher.status = 'classified';
    voucher.budgetId = budgetId;
    voucher.categoryId = categoryId;
    voucher.itemId = itemId || null;

    if (createRule && ruleKeyword) {
      const budget = this.getBudgetById(budgetId, userId);
      const cat = budget?.categories?.find(c => c.id === categoryId);
      this.addRule({
        keyword: ruleKeyword,
        budgetId,
        budgetName: budget?.name || 'Presupuesto',
        categoryId,
        categoryName: cat?.name || 'Categoría',
        itemId: itemId || null
      });
    }

    this.saveVouchers(vouchers);
    firestoreSync.saveVoucher(voucher);
    return voucher;
  },

  dismissVoucher(voucherId, userId) {
    const vouchers = this.getVouchers();
    const voucher = vouchers.find(v => v.id === voucherId && (!userId || (v.userId || 'usr_kevin') === userId));
    if (voucher) {
      voucher.status = 'dismissed';
      this.saveVouchers(vouchers);
      firestoreSync.saveVoucher(voucher);
      return voucher;
    }
    return null;
  },

  getExpensesByBudget(budgetId, userId) {
    if (!this.canAccessBudget(budgetId, userId, false)) {
      throw new Error('No tienes autorización para ver los gastos de este presupuesto.');
    }
    const budget = this.getRawBudgetById(budgetId);
    const vouchers = this.getVouchers().filter(v => v.budgetId === budgetId && v.status === 'classified');

    return vouchers.map(v => {
      const author = this.getUserById(v.userId || 'usr_kevin');
      const cat = budget?.categories?.find(c => c.id === v.categoryId);
      const item = cat?.items?.find(i => i.id === v.itemId);

      return {
        ...v,
        authorName: author?.name || 'Usuario',
        authorEmail: author?.email || '',
        categoryName: cat?.name || 'Sin Categoría',
        categoryIcon: cat?.icon || 'Folder',
        itemName: item?.name || 'Gasto no asignado a partida específica'
      };
    });
  },

  deleteVoucher(voucherId, userId) {
    let vouchers = this.getVouchers();
    const target = vouchers.find(v => v.id === voucherId);
    if (!target) return false;

    // Permitir borrar si es el autor del gasto O si es el propietario del presupuesto
    const isAuthor = Boolean(target.userId && target.userId === userId);
    let isBudgetOwner = false;
    if (target.budgetId) {
      const budget = this.getRawBudgetById(target.budgetId);
      if (budget && budget.userId === userId) {
        isBudgetOwner = true;
      }
    }

    if (userId && !isAuthor && !isBudgetOwner) {
      throw new Error('No tienes autorización para eliminar este gasto.');
    }

    vouchers = vouchers.filter(v => v.id !== voucherId);
    this.saveVouchers(vouchers);
    firestoreSync.deleteVoucher(voucherId);
    return true;
  },

  updateVoucher(voucherId, updates, userId) {
    const vouchers = this.getVouchers();
    const target = vouchers.find(v => v.id === voucherId);
    if (!target) {
      throw new Error('Gasto no encontrado.');
    }

    const isAuthor = Boolean(target.userId && target.userId === userId);
    let isBudgetOwner = false;
    if (target.budgetId) {
      const budget = this.getRawBudgetById(target.budgetId);
      if (budget && budget.userId === userId) {
        isBudgetOwner = true;
      }
    }

    if (userId && !isAuthor && !isBudgetOwner) {
      if (target.budgetId && !this.canAccessBudget(target.budgetId, userId, true)) {
        throw new Error('No tienes autorización para editar este gasto.');
      }
    }

    if (updates.budgetId && updates.budgetId !== target.budgetId) {
      if (userId && !this.canAccessBudget(updates.budgetId, userId, false)) {
        throw new Error('No tienes autorización para mover el gasto a ese presupuesto.');
      }
    }

    if (updates.amount !== undefined && updates.amount !== null) {
      target.amount = Number(updates.amount);
    }
    if (updates.currency) {
      target.currency = updates.currency;
    }
    if (updates.merchant) {
      target.merchant = updates.merchant.trim();
    }
    if (updates.card || updates.bank) {
      target.bank = updates.card || updates.bank;
    }
    if (updates.date) {
      target.date = new Date(updates.date).toISOString();
      target.month = target.date.substring(0, 7);
    }
    if (updates.budgetId !== undefined) {
      target.budgetId = updates.budgetId;
    }
    if (updates.categoryId !== undefined) {
      target.categoryId = updates.categoryId;
    }
    if (updates.itemId !== undefined) {
      target.itemId = updates.itemId || null;
    }
    if (target.budgetId && target.categoryId) {
      target.status = 'classified';
    }

    if (updates.createRule && target.merchant && target.budgetId && target.categoryId) {
      const b = this.getRawBudgetById(target.budgetId);
      const cat = b?.categories?.find(c => c.id === target.categoryId);
      this.addRule({
        keyword: target.merchant.trim().toLowerCase(),
        budgetId: target.budgetId,
        budgetName: b?.name || 'Presupuesto',
        categoryId: target.categoryId,
        categoryName: cat?.name || 'Categoría',
        itemId: target.itemId || null
      });
    }

    this.saveVouchers(vouchers);
    firestoreSync.saveVoucher(target);

    const author = this.getUserById(target.userId || 'usr_kevin');
    const budget = target.budgetId ? this.getRawBudgetById(target.budgetId) : null;
    const cat = budget?.categories?.find(c => c.id === target.categoryId);
    const item = cat?.items?.find(i => i.id === target.itemId);

    return {
      ...target,
      authorName: author?.name || 'Usuario',
      authorEmail: author?.email || '',
      categoryName: cat?.name || 'Sin Categoría',
      categoryIcon: cat?.icon || 'Folder',
      itemName: item?.name || 'Gasto no asignado a partida específica'
    };
  },

  // ---------------- REGLAS ----------------
  getRules() {
    return readJSON(RULES_FILE, [
      { id: 'r1', keyword: 'walmart', categoryName: 'Supermercado & Alimentación' },
      { id: 'r2', keyword: 'automercado', categoryName: 'Supermercado & Alimentación' },
      { id: 'r3', keyword: 'uber', categoryName: 'Transporte / Salidas' },
      { id: 'r4', keyword: 'kolbi', categoryName: 'Vivienda & Servicios' },
      { id: 'r5', keyword: 'gasolinera', categoryName: 'Transporte & Combustible' },
      { id: 'r6', keyword: 'hotel', categoryName: 'Vuelos & Hospedaje' }
    ]);
  },

  saveRules(rules) {
    writeJSON(RULES_FILE, rules);
    firestoreSync.saveRules(rules);
  },

  addRule(rule) {
    const rules = this.getRules();
    const newRule = {
      id: 'rule_' + Date.now(),
      keyword: rule.keyword.toLowerCase().trim(),
      budgetId: rule.budgetId || null,
      budgetName: rule.budgetName || null,
      categoryId: rule.categoryId,
      categoryName: rule.categoryName,
      itemId: rule.itemId || null,
      createdAt: new Date().toISOString()
    };
    const filtered = rules.filter(r => r.keyword !== newRule.keyword);
    filtered.unshift(newRule);
    this.saveRules(filtered);
    return newRule;
  },

  deleteRule(ruleId) {
    const rules = this.getRules();
    const filtered = rules.filter(r => r.id !== ruleId);
    this.saveRules(filtered);
    firestoreSync.deleteRule(ruleId);
    return true;
  },

  matchRule(text) {
    if (!text) return null;
    const lower = text.toLowerCase();
    const rules = this.getRules();
    for (const rule of rules) {
      if (lower.includes(rule.keyword.toLowerCase())) {
        return rule;
      }
    }
    return null;
  },

  getExpenseSuggestion({ merchant, card, userId }) {
    const normMerchant = (merchant || '').toLowerCase().trim();
    const normCard = (card || '').toLowerCase().trim();

    if (!normMerchant && !normCard) return null;

    const budgets = this.getAllBudgets();
    const resolveDetails = (budgetId, categoryId, itemId) => {
      const budget = budgets.find(b => b.id === budgetId && this.canAccessBudget(b, userId, false));
      if (!budget) return null;
      const cat = budget.categories?.find(c => c.id === categoryId);
      if (!cat) return null;
      const item = itemId ? (cat.items?.find(i => i.id === itemId) || cat.subcategories?.find(i => i.id === itemId) || null) : null;
      return {
        budgetId: budget.id,
        budgetName: budget.name,
        currency: budget.currency,
        categoryId: cat.id,
        categoryName: cat.name,
        categoryIcon: cat.icon || 'Folder',
        itemId: item?.id || null,
        itemName: item?.name || null,
        nature: item?.nature || 'esencial'
      };
    };

    // 1. Reglas automáticas configuradas
    const rules = this.getRules();
    for (const rule of rules) {
      const kw = (rule.keyword || '').toLowerCase().trim();
      if (!kw) continue;
      if ((normMerchant && normMerchant.includes(kw)) || (normCard && normCard.includes(kw))) {
        const details = resolveDetails(rule.budgetId, rule.categoryId, rule.itemId);
        if (details) {
          return {
            ...details,
            confidence: 'high',
            reason: `Regla configurada para "${rule.keyword}"`
          };
        }
      }
    }

    // 2. Historial de compras clasificadas
    const vouchers = this.getVouchers().filter(v => v.status === 'classified' && v.budgetId && v.categoryId);

    // 2A. Coincidencia por Comercio Y Tarjeta (Máxima afinidad)
    if (normMerchant && normCard) {
      for (const v of vouchers) {
        const vMerch = (v.merchant || '').toLowerCase();
        const vBank = (v.bank || '').toLowerCase();
        const merchMatches = vMerch.includes(normMerchant) || normMerchant.includes(vMerch);
        const cardMatches = vBank.includes(normCard) || normCard.includes(vBank);
        if (merchMatches && cardMatches) {
          const details = resolveDetails(v.budgetId, v.categoryId, v.itemId);
          if (details) {
            return {
              ...details,
              confidence: 'very_high',
              reason: `Basado en compras en "${v.merchant}" con tu tarjeta "${card}"`
            };
          }
        }
      }
    }

    // 2B. Coincidencia por Comercio
    if (normMerchant) {
      for (const v of vouchers) {
        const vMerch = (v.merchant || '').toLowerCase();
        if (vMerch.includes(normMerchant) || normMerchant.includes(vMerch)) {
          const details = resolveDetails(v.budgetId, v.categoryId, v.itemId);
          if (details) {
            return {
              ...details,
              confidence: 'medium',
              reason: `Basado en compras anteriores en "${v.merchant}"`
            };
          }
        }
      }
    }

    // 2C. Si no hay comercio pero sí tarjeta (uso habitual de la tarjeta)
    if (!normMerchant && normCard) {
      for (const v of vouchers) {
        const vBank = (v.bank || '').toLowerCase();
        if (vBank.includes(normCard) || normCard.includes(vBank)) {
          const details = resolveDetails(v.budgetId, v.categoryId, v.itemId);
          if (details) {
            return {
              ...details,
              confidence: 'low',
              reason: `Basado en el uso habitual de tu tarjeta "${card}"`
            };
          }
        }
      }
    }

    // Sin información previa: devolver null (requisito explícito)
    return null;
  },

  // ---------------- USUARIOS Y AUTENTICACIÓN ----------------
  getUsers() {
    const defaultUsers = [
      {
        id: 'usr_kevin',
        email: 'k25daniel@gmail.com',
        name: 'Kevin Bagnarello',
        avatar: '👨‍💼',
        familyGroupId: 'fam_bagnarello',
        role: 'admin',
        picture: 'https://lh3.googleusercontent.com/a/ACg8ocK0eWOiPFrRlNt7ypIsw-tOb7vNSteKX4hxQUpvjhw-NMrQvelHuQ=s96-c',
        pin: '1234'
      }
    ];
    const data = readJSON(USERS_FILE, defaultUsers);
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.users)) return data.users;
    return defaultUsers;
  },

  getUserById(id) {
    if (!id) return null;
    const users = this.getUsers();
    return Array.isArray(users) ? (users.find(u => u.id === id) || null) : null;
  },

  getUserByEmail(email) {
    if (!email) return null;
    const normalized = email.toLowerCase().trim();
    const users = this.getUsers();
    return Array.isArray(users) ? (users.find(u => u.email.toLowerCase().trim() === normalized) || null) : null;
  },

  saveUser(userData) {
    let users = this.getUsers();
    if (!Array.isArray(users)) users = [];
    const email = (userData.email || '').toLowerCase().trim();
    let user = users.find(u => u.email.toLowerCase().trim() === email || u.id === userData.id);

    if (user) {
      Object.assign(user, userData);
    } else {
      user = {
        id: userData.id || 'usr_' + Date.now(),
        email,
        name: userData.name || email.split('@')[0],
        avatar: userData.avatar || '👤',
        familyGroupId: userData.familyGroupId || 'fam_default',
        role: userData.role || 'user',
        picture: userData.picture || null,
        pin: userData.pin || null,
        createdAt: userData.createdAt || new Date().toISOString(),
        ...userData
      };
      users.push(user);
    }

    writeJSON(USERS_FILE, users);
    firestoreSync.saveUser(user);
    return user;
  },

  getUserWebhookToken(userId) {
    if (!userId) return null;
    const user = this.getUserById(userId);
    if (!user) return null;
    if (!user.webhookToken && !user.applePayWebhookToken) {
      const settings = this.getSettings();
      if (userId === 'usr_kevin' && settings.applePayWebhookToken) {
        user.webhookToken = settings.applePayWebhookToken;
      } else {
        user.webhookToken = 'whk_' + Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 6);
      }
      user.applePayWebhookToken = user.webhookToken;
      this.saveUser(user);
    }
    return user.webhookToken || user.applePayWebhookToken;
  },

  rotateUserWebhookToken(userId) {
    if (!userId) return null;
    const user = this.getUserById(userId);
    if (!user) return null;
    const newToken = 'whk_' + Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 6);
    // Guardar el nuevo token y borrar explícitamente los tokens anteriores
    user.webhookToken = newToken;
    user.applePayWebhookToken = newToken;
    user.revokedTokens = user.revokedTokens || [];
    this.saveUser(user);
    // Si es Kevin, también limpiar el token global de settings para anular el fallback
    if (userId === 'usr_kevin') {
      const settings = this.getSettings();
      settings.applePayWebhookToken = newToken;
      this.saveSettings(settings);
    }
    return newToken;
  },

  getUserByWebhookToken(token) {
    if (!token) return null;
    const cleanToken = token.toString().trim().replace(/^['"]|['"]$/g, '');
    const users = this.getUsers();
    
    // Buscar usuario cuyo token activo coincida exactamente
    const foundUser = users.find(u => 
      (u.webhookToken && u.webhookToken === cleanToken) || 
      (u.applePayWebhookToken && u.applePayWebhookToken === cleanToken)
    );
    if (foundUser) return foundUser;

    // Fallback de compatibilidad para Kevin: solo si Kevin NO tiene aún un token personal propio
    // (es decir, nunca ha rotado). Si ya tiene webhookToken, el token de settings quedó obsoleto.
    const settings = this.getSettings();
    if (settings.applePayWebhookToken && settings.applePayWebhookToken === cleanToken) {
      const kevin = this.getUserById('usr_kevin');
      if (kevin && !kevin.webhookToken && !kevin.applePayWebhookToken) {
        // Primera vez: asignar el token global a Kevin y guardarlo
        kevin.webhookToken = cleanToken;
        kevin.applePayWebhookToken = cleanToken;
        this.saveUser(kevin);
        return kevin;
      }
    }

    return null;
  },

  getActiveSessionUserId() {
    const settings = this.getSettings();
    return settings.activeUserId || 'usr_kevin';
  },

  setActiveSessionUserId(userId) {
    const settings = this.getSettings();
    settings.activeUserId = userId;
    this.saveSettings(settings);
    return userId;
  }
};
