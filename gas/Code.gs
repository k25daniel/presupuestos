/**
 * =========================================================================
 * Presupuestos Inteligentes - Google Apps Script Backend (Code.gs)
 * =========================================================================
 * Controlador principal para la Web App y la API de comunicación con React.
 */

function doGet(e) {
  // Manejo de peticiones API REST vía GET (p.ej. Atajos de iOS o consultas externas)
  if (e && e.parameter && e.parameter.action) {
    try {
      const result = handleClientRequest(e.parameter.action, e.parameter);
      return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    } catch (err) {
      return ContentService.createTextOutput(JSON.stringify({ error: err.message }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  }

  // Servir la aplicación React de forma inmediata (<100ms) sin bloquear la carga inicial
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('Presupuesto Inteligente | Familiar & Personal')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
}

function doPost(e) {
  try {
    let postData = {};
    if (e && e.postData && e.postData.contents) {
      try {
        postData = JSON.parse(e.postData.contents);
      } catch (err) {
        postData = e.parameter || {};
      }
    }
    const action = (e && e.parameter && e.parameter.action) || postData.action || 'addShortcutExpense';
    const result = handleClientRequest(action, postData);
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Resuelve el usuario de Google activo que interactúa con la aplicación.
 */
function resolveCurrentUser(payload) {
  if (payload && payload.userId) {
    const user = SheetsDB.getUserById(payload.userId);
    if (user) return user;
  }
  let email = '';
  try {
    email = Session.getActiveUser().getEmail();
  } catch (e) {}

  if (!email) {
    try {
      email = Session.getEffectiveUser().getEmail();
    } catch (e) {}
  }

  if (payload && payload.userId && String(payload.userId).includes('@')) {
    email = payload.userId;
  }

  if (!email) {
    email = 'k25daniel@gmail.com';
  }

  return SheetsDB.findOrCreateUser(email);
}

/**
 * Enrutador principal de peticiones del cliente React (llamado vía google.script.run)
 */
function handleClientRequest(action, payload) {
  payload = payload || {};
  const currentUser = resolveCurrentUser(payload);
  const userId = currentUser ? currentUser.id : 'usr_kevin';

  switch (action) {
    // ---------------- AUTENTICACIÓN Y CARGA INICIAL ----------------
    case 'getProfiles':
      return SheetsDB.getFamilyProfiles();

    case 'loginWithPin':
      return SheetsDB.verifyUserPin(payload.userId, payload.pin);

    case 'getAllInitialData': {
      const month = payload.month || '';
      const rawBudgets = SheetsDB.getBudgetsByMonth(month, userId);
      const allVouchers = SheetsDB.getAllVouchers();
      const settings = SheetsDB.getSettings();
      const enriched = rawBudgets.map(b => computeEnrichedBudget(b, userId, allVouchers, settings));
      const activeId = SheetsDB.getActiveBudgetId(userId);
      const rules = SheetsDB.getRules(userId);
      const vouchers = SheetsDB.getVouchers(payload.filter || 'all', payload.search || '', month, userId);
      
      return {
        currentUser: currentUser,
        budgets: enriched,
        activeBudgetId: activeId,
        vouchers: vouchers,
        rules: rules,
        settings: settings
      };
    }

    case 'getCurrentUser':
      return currentUser;

    case 'getFamilyMembers':
      return SheetsDB.getAllUsers();

    case 'login':
    case 'register':
      if (payload.email) {
        return SheetsDB.findOrCreateUser(payload.email, payload.name);
      }
      return currentUser;

    case 'logout':
      return { success: true };

    case 'updateUserPreferences': {
      if (currentUser) {
        currentUser.preferences = {
          ...(currentUser.preferences || {}),
          ...payload
        };
        SheetsDB.saveUser(currentUser);
        return currentUser;
      }
      return null;
    }

    case 'changePin': {
      const targetUid = payload.userId || (currentUser ? currentUser.id : 'usr_kevin');
      return SheetsDB.updateUserPin(targetUid, payload.newPin);
    }

    // ---------------- PRESUPUESTOS ----------------
    case 'getBudgets': {
      const month = payload.month || '';
      const rawBudgets = SheetsDB.getBudgetsByMonth(month, userId);
      const allVouchers = SheetsDB.getAllVouchers();
      const settings = SheetsDB.getSettings();
      const enriched = rawBudgets.map(b => computeEnrichedBudget(b, userId, allVouchers, settings)).filter(Boolean);
      let activeId = SheetsDB.getActiveBudgetId(userId);
      if (!activeId || !enriched.some(b => b.id === activeId)) {
        activeId = enriched[0] ? enriched[0].id : null;
        if (activeId) {
          SheetsDB.setActiveBudgetId(userId, activeId);
        }
      }
      return {
        activeBudgetId: activeId,
        budgets: enriched
      };
    }

    case 'getBudget': {
      const raw = SheetsDB.getBudgetById(payload.id, userId);
      if (!raw) throw new Error('Presupuesto no encontrado');
      const allVouchers = SheetsDB.getAllVouchers();
      const settings = SheetsDB.getSettings();
      return computeEnrichedBudget(raw, userId, allVouchers, settings);
    }

    case 'setActiveBudget': {
      SheetsDB.setActiveBudgetId(userId, payload.budgetId);
      SheetsDB.setActiveBudgetId('usr_kevin', payload.budgetId);
      SheetsDB.setActiveBudgetId('usr_esposa', payload.budgetId);
      return { success: true, activeBudgetId: payload.budgetId };
    }

    case 'createBudget': {
      let categories = payload.categories;
      if (!Array.isArray(categories) || categories.length === 0) {
        categories = getCategoriesByTemplate(payload.template, payload.currency);
      }

      const budgetMonth = payload.month ? SheetsDB.normalizeMonth(payload.month) : 'none';

      const newBudget = {
        id: 'bgt_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        name: payload.name || 'Nuevo Presupuesto',
        month: budgetMonth,
        currency: payload.currency || 'CRC',
        icon: payload.icon || 'Folder',
        incomeEstimate: Number(payload.incomeEstimate) || 0,
        nature: payload.nature || 'esencial',
        isMain: Boolean(payload.isMain),
        categories: categories,
        shares: [
          { userId: 'usr_kevin', role: 'admin' },
          { userId: 'usr_esposa', role: 'admin' }
        ],
        userId: userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      SheetsDB.saveBudget(newBudget);
      // Asignar inmediatamente este presupuesto como el activo
      SheetsDB.setActiveBudgetId(userId, newBudget.id);
      SheetsDB.setActiveBudgetId('usr_kevin', newBudget.id);
      SheetsDB.setActiveBudgetId('usr_esposa', newBudget.id);

      const allVouchers = SheetsDB.getAllVouchers();
      const settings = SheetsDB.getSettings();
      return computeEnrichedBudget(newBudget, userId, allVouchers, settings);
    }

    case 'updateBudget': {
      const budget = SheetsDB.getBudgetById(payload.id, userId);
      if (!budget) throw new Error('Presupuesto no encontrado');
      if (payload.name !== undefined) budget.name = payload.name;
      if (payload.month !== undefined) budget.month = payload.month;
      if (payload.currency !== undefined) budget.currency = payload.currency;
      if (payload.icon !== undefined) budget.icon = payload.icon;
      if (payload.incomeEstimate !== undefined) budget.incomeEstimate = Number(payload.incomeEstimate) || 0;
      if (payload.nature !== undefined) budget.nature = payload.nature;
      if (payload.isMain !== undefined) budget.isMain = Boolean(payload.isMain);
      if (payload.categories !== undefined) budget.categories = payload.categories;

      SheetsDB.saveBudget(budget);
      const allVouchers = SheetsDB.getAllVouchers();
      const settings = SheetsDB.getSettings();
      return computeEnrichedBudget(budget, userId, allVouchers, settings);
    }

    case 'deleteBudget': {
      const deleted = SheetsDB.deleteBudget(payload.id, userId);
      return { success: deleted };
    }

    case 'cloneBudget': {
      const source = SheetsDB.getBudgetById(payload.id, userId);
      if (!source) throw new Error('Presupuesto origen no encontrado');
      const cloned = JSON.parse(JSON.stringify(source));
      cloned.id = 'bgt_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
      cloned.month = payload.targetMonth || source.month;
      cloned.name = payload.newName || (source.name + ' (Copia)');
      cloned.createdAt = new Date().toISOString();
      cloned.updatedAt = new Date().toISOString();

      SheetsDB.saveBudget(cloned);
      const allVouchers = SheetsDB.getAllVouchers();
      const settings = SheetsDB.getSettings();
      return computeEnrichedBudget(cloned, userId, allVouchers, settings);
    }

    case 'shareBudget': {
      const budget = SheetsDB.getBudgetById(payload.id, userId);
      if (!budget) throw new Error('Presupuesto no encontrado');
      if (!Array.isArray(budget.shares)) budget.shares = [];
      const email = String(payload.email || '').trim().toLowerCase();
      if (!budget.shares.some(s => s.email === email)) {
        budget.shares.push({ email, role: payload.role || 'editor' });
      }
      SheetsDB.saveBudget(budget);
      return { success: true, shares: budget.shares };
    }

    case 'unshareBudget': {
      const budget = SheetsDB.getBudgetById(payload.id, userId);
      if (!budget) throw new Error('Presupuesto no encontrado');
      if (Array.isArray(budget.shares)) {
        const email = String(payload.email || '').trim().toLowerCase();
        budget.shares = budget.shares.filter(s => s.email !== email);
      }
      SheetsDB.saveBudget(budget);
      return { success: true, shares: budget.shares };
    }

    case 'addCategory': {
      const budget = SheetsDB.getBudgetById(payload.budgetId, userId);
      if (!budget) throw new Error('Presupuesto no encontrado');
      if (!Array.isArray(budget.categories)) budget.categories = [];
      const newCat = {
        id: 'cat_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        name: payload.name || 'Nueva Categoría',
        icon: payload.icon || 'Folder',
        items: []
      };
      budget.categories.push(newCat);
      SheetsDB.saveBudget(budget);
      const allVouchers = SheetsDB.getAllVouchers();
      const settings = SheetsDB.getSettings();
      return computeEnrichedBudget(budget, userId, allVouchers, settings);
    }

    case 'deleteCategory': {
      const budget = SheetsDB.getBudgetById(payload.budgetId, userId);
      if (!budget) throw new Error('Presupuesto no encontrado');
      budget.categories = (budget.categories || []).filter(c => c.id !== payload.catId);
      SheetsDB.saveBudget(budget);
      const allVouchers = SheetsDB.getAllVouchers();
      const settings = SheetsDB.getSettings();
      return computeEnrichedBudget(budget, userId, allVouchers, settings);
    }

    case 'saveItem': {
      const budget = SheetsDB.getBudgetById(payload.budgetId, userId);
      if (!budget) throw new Error('Presupuesto no encontrado');
      if (!Array.isArray(budget.categories)) budget.categories = [];
      const cat = budget.categories.find(c => c.id === payload.categoryId);
      if (!cat) throw new Error('Categoría no encontrada');
      if (!Array.isArray(cat.items)) cat.items = [];

      const targetItemId = payload.itemId || payload.subcategoryId;
      const existingItem = targetItemId ? cat.items.find(i => i.id === targetItemId) : null;

      if (existingItem) {
        if (payload.name !== undefined) existingItem.name = payload.name;
        if (payload.budgeted !== undefined) existingItem.budgeted = Number(payload.budgeted) || 0;
        if (payload.nature !== undefined) existingItem.nature = payload.nature;
      } else {
        cat.items.push({
          id: targetItemId || ('it_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6)),
          name: payload.name || 'Nueva Subcategoría',
          budgeted: Number(payload.budgeted) || 0,
          nature: payload.nature || 'esencial'
        });
      }

      SheetsDB.saveBudget(budget);
      const allVouchers = SheetsDB.getAllVouchers();
      const settings = SheetsDB.getSettings();
      return computeEnrichedBudget(budget, userId, allVouchers, settings);
    }

    case 'deleteItem': {
      const budget = SheetsDB.getBudgetById(payload.budgetId, userId);
      if (!budget) throw new Error('Presupuesto no encontrado');
      const cat = (budget.categories || []).find(c => c.id === payload.categoryId);
      if (cat && Array.isArray(cat.items)) {
        cat.items = cat.items.filter(i => i.id !== payload.itemId);
      }
      SheetsDB.saveBudget(budget);
      const allVouchers = SheetsDB.getAllVouchers();
      const settings = SheetsDB.getSettings();
      return computeEnrichedBudget(budget, userId, allVouchers, settings);
    }

    case 'updateIncome': {
      const budget = SheetsDB.getBudgetById(payload.budgetId, userId);
      if (!budget) throw new Error('Presupuesto no encontrado');
      budget.incomeEstimate = Number(payload.amount) || 0;
      SheetsDB.saveBudget(budget);
      const allVouchers = SheetsDB.getAllVouchers();
      const settings = SheetsDB.getSettings();
      return computeEnrichedBudget(budget, userId, allVouchers, settings);
    }

    // ---------------- GASTOS Y COMPROBANTES ----------------
    case 'getVouchers': {
      return SheetsDB.getVouchers(payload.status, payload.budgetId, payload.month, userId);
    }

    case 'getBudgetExpenses': {
      const all = SheetsDB.getAllVouchers();
      return all.filter(v => v.budgetId === payload.budgetId && v.status === 'classified');
    }

    case 'classifyVoucher': {
      const vouchers = SheetsDB.getAllVouchers();
      const voucher = vouchers.find(v => v.id === payload.voucherId);
      if (!voucher) throw new Error('Comprobante no encontrado');

      voucher.budgetId = payload.budgetId;
      voucher.categoryId = payload.categoryId;
      voucher.itemId = payload.itemId || null;
      voucher.status = 'classified';

      // Enriquecer con nombres legibles si están disponibles
      const budget = SheetsDB.getBudgetById(payload.budgetId, userId);
      if (budget) {
        const cat = (budget.categories || []).find(c => c.id === payload.categoryId);
        if (cat) {
          voucher.categoryName = cat.name;
          const it = (cat.items || []).find(i => i.id === payload.itemId);
          if (it) voucher.itemName = it.name;
        }
      }

      SheetsDB.saveVoucher(voucher);

      // Si solicitó crear regla automática
      if (payload.createRule && payload.ruleKeyword) {
        SheetsDB.saveRule({
          userId: userId,
          keyword: String(payload.ruleKeyword).trim().toLowerCase(),
          budgetId: payload.budgetId,
          categoryId: payload.categoryId,
          itemId: payload.itemId || null
        });
      }

      return voucher;
    }

    case 'dismissVoucher': {
      const vouchers = SheetsDB.getAllVouchers();
      const voucher = vouchers.find(v => v.id === payload.voucherId);
      if (!voucher) throw new Error('Comprobante no encontrado');
      voucher.status = 'dismissed';
      SheetsDB.saveVoucher(voucher);
      return voucher;
    }

    case 'deleteVoucher': {
      const deleted = SheetsDB.deleteVoucher(payload.voucherId);
      return { success: deleted };
    }

    case 'updateVoucher': {
      const vouchers = SheetsDB.getAllVouchers();
      const voucher = vouchers.find(v => v.id === payload.voucherId);
      if (!voucher) throw new Error('Comprobante no encontrado');

      const updates = payload.data || payload;
      Object.keys(updates).forEach(k => {
        if (k !== 'id') voucher[k] = updates[k];
      });

      SheetsDB.saveVoucher(voucher);
      return voucher;
    }

    case 'addManualVoucher': {
      const budget = SheetsDB.getBudgetById(payload.budgetId, userId);
      let catName = '';
      let itemName = '';
      if (budget) {
        const cat = (budget.categories || []).find(c => c.id === payload.categoryId);
        if (cat) {
          catName = cat.name;
          const it = (cat.items || []).find(i => i.id === payload.itemId);
          if (it) itemName = it.name;
        }
      }

      const newVoucher = {
        id: 'man_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        budgetId: payload.budgetId,
        userId: userId,
        amount: Number(payload.amount) || 0,
        currency: payload.currency || (budget ? budget.currency : 'CRC'),
        merchant: payload.merchant || 'Gasto Manual',
        description: payload.description || '',
        date: payload.date || new Date().toISOString(),
        categoryId: payload.categoryId || null,
        itemId: payload.itemId || null,
        categoryName: catName,
        itemName: itemName,
        status: 'classified',
        paymentMethod: payload.paymentMethod || 'Manual',
        bank: payload.bank || '',
        reference: payload.reference || '',
        createdAt: new Date().toISOString()
      };

      SheetsDB.saveVoucher(newVoucher);
      return newVoucher;
    }

    case 'seedDemoVouchers': {
      return { count: 0, message: 'Los datos ya están disponibles en Google Sheets' };
    }

    // ---------------- REGLAS ----------------
    case 'getRules':
      return SheetsDB.getAllRules();

    case 'addRule': {
      const rule = {
        userId: userId,
        keyword: String(payload.keyword || '').trim().toLowerCase(),
        budgetId: payload.budgetId,
        categoryId: payload.categoryId,
        itemId: payload.itemId || null
      };
      return SheetsDB.saveRule(rule);
    }

    case 'deleteRule': {
      return { success: SheetsDB.deleteRule(payload.ruleId) };
    }

    // ---------------- AJUSTES ----------------
    case 'getSettings': {
      const settings = SheetsDB.getSettings();
      settings.currentUser = currentUser;
      return settings;
    }

    case 'regenerateToken': {
      const newToken = 'whk_' + Math.random().toString(36).substring(2, 10);
      if (currentUser) {
        currentUser.webhookToken = newToken;
        currentUser.applePayWebhookToken = newToken;
        SheetsDB.saveUser(currentUser);
      }
      SheetsDB.saveSetting('applePayWebhookToken', newToken);
      return { success: true, applePayWebhookToken: newToken };
    }

    case 'getExpenseSuggestion': {
      const rules = SheetsDB.getAllRules();
      const merchant = String(payload.merchant || '').toLowerCase();
      const matched = rules.find(r => merchant.includes(String(r.keyword).toLowerCase()));
      if (matched) {
        return {
          success: true,
          hasSuggestion: true,
          suggestion: {
            budgetId: matched.budgetId,
            categoryId: matched.categoryId,
            itemId: matched.itemId
          }
        };
      }
      return { success: true, hasSuggestion: false, suggestion: null };
    }

    case 'addShortcutExpense': {
      // Registrar gasto proveniente de Apple Shortcuts
      const activeId = SheetsDB.getActiveBudgetId(userId);
      const budget = activeId ? SheetsDB.getBudgetById(activeId, userId) : SheetsDB.getAllBudgets()[0];
      const newVoucher = {
        id: 'ios_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        budgetId: budget ? budget.id : null,
        userId: userId,
        amount: Number(payload.amount) || 0,
        currency: payload.currency || (budget ? budget.currency : 'CRC'),
        merchant: payload.merchant || 'Atajo iOS',
        description: payload.card ? ('Tarjeta: ' + payload.card) : '',
        date: new Date().toISOString(),
        categoryId: payload.categoryId || null,
        itemId: payload.itemId || null,
        status: payload.categoryId ? 'classified' : 'pending',
        paymentMethod: 'Apple Pay / iOS',
        createdAt: new Date().toISOString()
      };
      SheetsDB.saveVoucher(newVoucher);
      return { success: true, voucher: newVoucher };
    }

    // ---------------- SINCRONIZACIÓN NATIVA CON GMAIL ----------------
    case 'syncGmail': {
      return syncGmailTransactions(userId);
    }

    default:
      throw new Error('Acción no soportada: ' + action);
  }
}

/**
 * Plantillas predeterminadas de categorías para presupuestos nuevos
 */
function getCategoriesByTemplate(template, currency) {
  const isUSD = currency === 'USD';
  const mult = isUSD ? (1 / 515) : 1;
  const round = (val) => isUSD ? Math.round(val * mult) : Math.round(val);

  switch (template) {
    case 'hogar':
      return [
        {
          id: 'cat_alimentacion',
          name: 'Alimentación y Supermercado',
          icon: 'ShoppingCart',
          items: [
            { id: 'it_super', name: 'Supermercado Mensual', budgeted: round(350000) },
            { id: 'it_feria', name: 'Feria del Agricultor', budgeted: round(60000) },
            { id: 'it_rest', name: 'Restaurantes y Salidas', budgeted: round(80000) }
          ]
        },
        {
          id: 'cat_servicios',
          name: 'Servicios Básicos del Hogar',
          icon: 'Home',
          items: [
            { id: 'it_luz', name: 'Electricidad (CNFL / ICE)', budgeted: round(45000) },
            { id: 'it_agua', name: 'Agua potable (AyA)', budgeted: round(18000) },
            { id: 'it_net', name: 'Internet y Cable', budgeted: round(35000) },
            { id: 'it_tel', name: 'Telefonía Celular', budgeted: round(25000) }
          ]
        },
        {
          id: 'cat_transporte',
          name: 'Transporte y Vehículo',
          icon: 'Car',
          items: [
            { id: 'it_gas', name: 'Combustible', budgeted: round(100000) },
            { id: 'it_peajes', name: 'Peajes / Quickpass', budgeted: round(15000) },
            { id: 'it_mant', name: 'Mantenimiento / Lavado', budgeted: round(25000) }
          ]
        },
        {
          id: 'cat_ahorro',
          name: 'Ahorro y Metas Familiares',
          icon: 'PiggyBank',
          items: [
            { id: 'it_fondo', name: 'Fondo de Emergencia', budgeted: round(150000) },
            { id: 'it_meta', name: 'Meta Vacaciones', budgeted: round(75000) }
          ]
        }
      ];

    case 'viaje':
      return [
        {
          id: 'cat_vuelo_hotel',
          name: 'Transporte y Hospedaje',
          icon: 'Plane',
          items: [
            { id: 'it_vuelos', name: 'Boletos de Avión / Bus', budgeted: round(300000) },
            { id: 'it_hotel', name: 'Hotel / Airbnb', budgeted: round(250000) },
            { id: 'it_traslados', name: 'Taxis / Uber / Alquiler', budgeted: round(80000) }
          ]
        },
        {
          id: 'cat_comidas_viaje',
          name: 'Comidas y Bebidas',
          icon: 'Utensils',
          items: [
            { id: 'it_comidas', name: 'Almuerzos y Cenas', budgeted: round(150000) },
            { id: 'it_snacks', name: 'Cafés y Snacks', budgeted: round(40000) }
          ]
        },
        {
          id: 'cat_actividades',
          name: 'Tours, Entradas y Compras',
          icon: 'Gift',
          items: [
            { id: 'it_tours', name: 'Tours y Excursiones', budgeted: round(120000) },
            { id: 'it_recuerdos', name: 'Souvenirs y Compras', budgeted: round(50000) }
          ]
        }
      ];

    case 'personal':
      return [
        {
          id: 'cat_estilo_vida',
          name: 'Estilo de Vida y Ocio',
          icon: 'Coffee',
          items: [
            { id: 'it_salidas', name: 'Restaurantes y Cafeterías', budgeted: round(75000) },
            { id: 'it_cine', name: 'Cine y Eventos', budgeted: round(30000) },
            { id: 'it_streaming', name: 'Suscripciones (Netflix, Spotify)', budgeted: round(20000) }
          ]
        },
        {
          id: 'cat_cuidado_personal',
          name: 'Cuidado Personal y Ropa',
          icon: 'ShoppingBag',
          items: [
            { id: 'it_ropa', name: 'Ropa y Calzado', budgeted: round(50000) },
            { id: 'it_barberia', name: 'Barbería / Salón', budgeted: round(25000) }
          ]
        }
      ];

    case 'empty':
    default:
      return [
        {
          id: 'cat_general',
          name: 'Gastos Generales',
          icon: 'Folder',
          items: [
            { id: 'it_general_1', name: 'Varios / Imprevistos', budgeted: round(50000) }
          ]
        }
      ];
  }
}

/**
 * Cálculo completo del presupuesto enriquecido con gastos reales y métricas
 */
function computeEnrichedBudget(budget, userId, allVouchers, settings) {
  if (!budget) return null;
  settings = settings || {};

  const budgetVouchers = allVouchers.filter(v => v.budgetId === budget.id && v.status === 'classified');

  const now = new Date();
  const currentCalYear = now.getFullYear();
  const currentCalMonth = now.getMonth() + 1;
  const currentCalDay = now.getDate();

  let targetYear = currentCalYear;
  let targetMonth = currentCalMonth;
  let isCurrentMonth = true;

  const normMonth = SheetsDB.normalizeMonth(budget.month);
  budget.month = normMonth;

  if (normMonth && normMonth !== 'none' && String(normMonth).includes('-')) {
    const parts = String(normMonth).split('-');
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

      const itemVouchers = budgetVouchers.filter(v => v.categoryId === cat.id && v.itemId === item.id);

      const itemSpent = itemVouchers.reduce((acc, v) => {
        let amount = Number(v.amount) || 0;
        if (v.currency && v.currency !== budget.currency) {
          const rate = settings.exchangeRateUsdCrc || 515;
          if (budget.currency === 'CRC' && v.currency === 'USD') amount *= rate;
          else if (budget.currency === 'USD' && v.currency === 'CRC') amount /= rate;
        }
        return acc + amount;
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
        vouchers: itemVouchers
      };
    });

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
      vouchersCount: (cat.items || []).reduce((acc, i) => acc + (enrichedItems.find(ei => ei.id === i.id)?.vouchersCount || 0), 0)
    };
  });

  const totalBudgeted = enrichedCategories.reduce((acc, c) => acc + c.totalBudgeted, 0);
  const totalSpent = enrichedCategories.reduce((acc, c) => acc + c.totalSpent, 0);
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
  }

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

  const isOwner = Boolean(!budget.userId || budget.userId === userId);
  const sharesList = Array.isArray(budget.shares) ? budget.shares : [];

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
    isShared: sharesList.length > 0 || !isOwner,
    shares: sharesList
  };
}

/**
 * Escanea correos de bancos en Gmail y genera comprobantes automáticamente
 */
function syncGmailTransactions(userId) {
  try {
    const query = 'from:(baccredomatic.cr OR bancobcr.com OR bncr.fi.cr OR davivienda.cr OR promerica.fi.cr) newer_than:7d';
    const threads = GmailApp.search(query, 0, 15);
    let count = 0;

    threads.forEach(thread => {
      const messages = thread.getMessages();
      messages.forEach(msg => {
        const body = msg.getPlainBody();
        const subject = msg.getSubject();
        const date = msg.getDate().toISOString();

        // Extraer montos típicos de bancos en Costa Rica (ej: CRC 12,500 o USD 45.00)
        const matchCRC = body.match(/(?:CRC|₡|\bCOLONES\b)\s*([0-9.,]+)/i);
        const matchUSD = body.match(/(?:USD|\$|\bDOLARES\b)\s*([0-9.,]+)/i);

        let amount = 0;
        let currency = 'CRC';

        if (matchCRC) {
          amount = parseFloat(matchCRC[1].replace(/,/g, ''));
          currency = 'CRC';
        } else if (matchUSD) {
          amount = parseFloat(matchUSD[1].replace(/,/g, ''));
          currency = 'USD';
        }

        if (amount > 0) {
          const voucher = {
            id: 'gml_' + msg.getId(),
            budgetId: null,
            userId: userId,
            amount: amount,
            currency: currency,
            merchant: subject.replace(/Notificación|Voucher|Comprobante/gi, '').trim() || 'Comercio',
            description: subject,
            date: date,
            status: 'pending',
            paymentMethod: 'Notificación Bancaria',
            rawText: subject,
            createdAt: new Date().toISOString()
          };
          SheetsDB.saveVoucher(voucher);
          count++;
        }
      });
    });

    return { success: true, newVouchers: count };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

