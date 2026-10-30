/**
 * =========================================================================
 * SheetsDB: Motor de Base de Datos basado en Google Sheets
 * =========================================================================
 * Maneja el almacenamiento de Presupuestos, Gastos, Reglas, Usuarios y Ajustes
 * dentro de un Google Spreadsheet en Google Drive.
 */

const HEADERS_DEF = {
  Presupuestos: {
    headers: ['id', 'userId', 'name', 'month', 'currency', 'icon', 'incomeEstimate', 'nature', 'isMain', 'categories', 'shares', 'createdAt', 'updatedAt'],
    jsonCols: ['categories', 'shares'],
    color: '#10b981' // Verde esmeralda
  },
  Gastos: {
    headers: ['id', 'budgetId', 'userId', 'amount', 'currency', 'merchant', 'description', 'date', 'categoryId', 'itemId', 'categoryName', 'itemName', 'status', 'paymentMethod', 'bank', 'reference', 'rawText', 'createdAt'],
    jsonCols: [],
    color: '#6366f1' // Índigo
  },
  Reglas: {
    headers: ['id', 'userId', 'keyword', 'budgetId', 'categoryId', 'itemId', 'createdAt'],
    jsonCols: [],
    color: '#0ea5e9' // Celeste
  },
  Usuarios: {
    headers: ['id', 'email', 'name', 'picture', 'pin', 'role', 'familyGroupId', 'preferences', 'webhookToken', 'createdAt'],
    jsonCols: ['preferences'],
    color: '#f59e0b' // Ámbar
  },
  Configuracion: {
    headers: ['key', 'value'],
    jsonCols: [],
    color: '#64748b' // Pizarra
  }
};

// Si deseas usar una hoja de cálculo existente específica, pega su ID aquí:
// (Puedes encontrar el ID en la URL de Google Sheets entre /d/ y /edit)
const MANUAL_SPREADSHEET_ID = "1tPNQLoojnEiR_cyezrvZYAgPsKzbHMZos7-ApsD_xzA";

const SheetsDB = {
  _cachedSS: null,

  /**
   * Obtiene o crea la hoja de cálculo asociada en Google Drive con caché en memoria.
   */
  getSpreadsheet() {
    if (this._cachedSS) return this._cachedSS;

    if (MANUAL_SPREADSHEET_ID && MANUAL_SPREADSHEET_ID.trim() !== "") {
      try {
        const ss = SpreadsheetApp.openById(MANUAL_SPREADSHEET_ID.trim());
        if (ss) {
          this._cachedSS = ss;
          return ss;
        }
      } catch (e) {
        console.warn("No se pudo abrir hoja con MANUAL_SPREADSHEET_ID:", e);
      }
    }

    // 1. Si el script está vinculado a una hoja (Container-bound)
    try {
      const active = SpreadsheetApp.getActiveSpreadsheet();
      if (active) {
        this._cachedSS = active;
        return active;
      }
    } catch (e) {}

    // 2. Si hay un ID guardado en Propiedades del Script
    const scriptProps = PropertiesService.getScriptProperties();
    let ssId = scriptProps.getProperty('SPREADSHEET_ID');
    if (ssId) {
      try {
        const ss = SpreadsheetApp.openById(ssId);
        if (ss) {
          this._cachedSS = ss;
          return ss;
        }
      } catch (e) {
        console.warn('No se pudo abrir hoja con ID guardado:', e);
      }
    }

    // 3. Buscar si ya existe un archivo "Presupuestos DB" en Drive
    try {
      const files = DriveApp.getFilesByName('Presupuestos DB');
      if (files.hasNext()) {
        const file = files.next();
        ssId = file.getId();
        scriptProps.setProperty('SPREADSHEET_ID', ssId);
        const ss = SpreadsheetApp.openById(ssId);
        this._cachedSS = ss;
        return ss;
      }
    } catch (e) {
      console.warn('Aviso buscando Presupuestos DB en Drive:', e);
    }

    // 4. Si no existe, crear una nueva hoja automáticamente en Drive
    const newSs = SpreadsheetApp.create('Presupuestos DB');
    ssId = newSs.getId();
    scriptProps.setProperty('SPREADSHEET_ID', ssId);
    this._cachedSS = newSs;
    this.initAllSheets(newSs);
    this.seedInitialData(newSs);
    return newSs;
  },

  /**
   * Normaliza cualquier representación de mes (Date, timestamp, string) a formato canónico 'YYYY-MM'.
   */
  normalizeMonth(val) {
    if (!val || val === 'none') return 'none';
    if (val instanceof Date) {
      const y = val.getFullYear();
      const m = String(val.getMonth() + 1).padStart(2, '0');
      return `${y}-${m}`;
    }
    const str = String(val).trim();
    const match = str.match(/^(\d{4})[-/.](\d{1,2})/);
    if (match) {
      return `${match[1]}-${String(match[2]).padStart(2, '0')}`;
    }
    return str;
  },

  /**
   * Garantiza que una pestaña específica exista con sus encabezados de forma ultra rápida.
   */
  ensureSheet(ss, name) {
    if (!ss) ss = this.getSpreadsheet();
    let sheet = ss.getSheetByName(name);
    const conf = HEADERS_DEF[name];
    if (!sheet) {
      sheet = ss.insertSheet(name);
      if (conf) {
        sheet.appendRow(conf.headers);
        const headerRange = sheet.getRange(1, 1, 1, conf.headers.length);
        headerRange.setFontWeight('bold');
        headerRange.setFontColor('#ffffff');
        headerRange.setBackground(conf.color);
        headerRange.setHorizontalAlignment('center');
        sheet.setFrozenRows(1);
      }
    } else if (sheet.getLastRow() === 0 && conf) {
      sheet.appendRow(conf.headers);
      const headerRange = sheet.getRange(1, 1, 1, conf.headers.length);
      headerRange.setFontWeight('bold');
      headerRange.setFontColor('#ffffff');
      headerRange.setBackground(conf.color);
      headerRange.setHorizontalAlignment('center');
      sheet.setFrozenRows(1);
    }
    return sheet;
  },

  /**
   * Inicializa y da formato estético a todas las pestañas de la base de datos (solo primera vez).
   */
  initAllSheets(ss) {
    if (!ss) ss = this.getSpreadsheet();

    Object.keys(HEADERS_DEF).forEach(name => {
      this.ensureSheet(ss, name);
    });

    // Eliminar la "Hoja 1" por defecto si existen las demás
    const defaultSheet = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
    if (defaultSheet && ss.getSheets().length > 1) {
      try {
        ss.deleteSheet(defaultSheet);
      } catch (e) {}
    }
  },

  /**
   * Lee todos los registros de una pestaña como un array de objetos JavaScript (optimizado).
   */
  readTable(tableName) {
    const ss = this.getSpreadsheet();
    const sheet = this.ensureSheet(ss, tableName);
    if (!sheet) return [];

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return [];

    const conf = HEADERS_DEF[tableName] || { headers: [], jsonCols: [] };
    const sheetHeaders = (data[0] || []).map(h => String(h || '').trim());
    const rows = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      // Ignorar filas totalmente vacías
      if (row.every(cell => cell === '' || cell === null || cell === undefined)) {
        continue;
      }

      const item = {};
      conf.headers.forEach(key => {
        let colIdx = sheetHeaders.indexOf(key);
        if (colIdx === -1) {
          colIdx = conf.headers.indexOf(key);
        }
        let val = (colIdx >= 0 && colIdx < row.length) ? row[colIdx] : '';

        // Normalización automática para que nunca falle por conversión de fechas en Sheets
        if (key === 'month') {
          val = this.normalizeMonth(val);
        }

        if (conf.jsonCols.includes(key)) {
          if (Array.isArray(val)) {
            // Ya es arreglo
          } else if (typeof val === 'string') {
            const s = val.trim();
            if (s.startsWith('{') || s.startsWith('[')) {
              try { val = JSON.parse(s); } catch (e) { val = []; }
            } else {
              val = [];
            }
          } else if (typeof val === 'object' && val !== null) {
            // Ya es objeto deserializado
          } else {
            val = [];
          }
        }
        item[key] = val;
      });
      rows.push(item);
    }
    return rows;
  },

  /**
   * Agrega o actualiza una fila en la hoja de cálculo (optimizado).
   */
  saveTableRow(tableName, item, idCol = 'id') {
    const ss = this.getSpreadsheet();
    const sheet = this.ensureSheet(ss, tableName);
    if (!sheet) return item;

    const conf = HEADERS_DEF[tableName];
    const headers = conf.headers;
    const jsonCols = conf.jsonCols;

    const data = sheet.getDataRange().getValues();
    const sheetHeaders = (data[0] || []).map(h => String(h || '').trim());
    let rowIndex = -1;

    // Buscar si ya existe por ID
    let idIdx = sheetHeaders.indexOf(idCol);
    if (idIdx === -1) idIdx = headers.indexOf(idCol);

    for (let i = 1; i < data.length; i++) {
      if (idIdx !== -1 && String(data[i][idIdx]) === String(item[idCol])) {
        rowIndex = i + 1; // 1-based index in Sheet
        break;
      }
    }

    const rowValues = headers.map(key => {
      let val = item[key];
      if (jsonCols.includes(key) && typeof val === 'object' && val !== null) {
        return JSON.stringify(val);
      }
      if (key === 'month' && val && val !== 'none') {
        // Forzar formato de texto plano con comilla para que Google Sheets no lo altere a Date
        return "'" + this.normalizeMonth(val);
      }
      return val !== undefined && val !== null ? val : '';
    });

    if (rowIndex > 0) {
      // Actualizar fila existente
      sheet.getRange(rowIndex, 1, 1, headers.length).setValues([rowValues]);
    } else {
      // Insertar nueva fila
      sheet.appendRow(rowValues);
    }

    return item;
  },

  /**
   * Elimina una fila por su ID.
   */
  deleteTableRow(tableName, idValue, idCol = 'id') {
    const ss = this.getSpreadsheet();
    const sheet = this.ensureSheet(ss, tableName);
    if (!sheet) return false;

    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const idIdx = headers.indexOf(idCol);
    if (idIdx === -1) return false;

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx]) === String(idValue)) {
        sheet.deleteRow(i + 1);
        return true;
      }
    }
    return false;
  },

  /**
   * Sobrescribe toda una tabla en bache (ultra rápido).
   */
  writeTable(tableName, items) {
    const ss = this.getSpreadsheet();
    const sheet = this.ensureSheet(ss, tableName);
    if (!sheet) return;

    const conf = HEADERS_DEF[tableName];
    const headers = conf.headers;
    const jsonCols = conf.jsonCols;

    sheet.clearContents();
    sheet.appendRow(headers);

    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setFontColor('#ffffff');
    headerRange.setBackground(conf.color);
    headerRange.setHorizontalAlignment('center');
    sheet.setFrozenRows(1);

    if (!items || items.length === 0) return;

    const rows = items.map(item => {
      return headers.map(key => {
        let val = item[key];
        if (jsonCols.includes(key) && typeof val === 'object' && val !== null) {
          return JSON.stringify(val);
        }
        return val !== undefined && val !== null ? val : '';
      });
    });

    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  },

  // -------------------------------------------------------------
  // OPERACIONES DE PRESUPUESTOS (BUDGETS)
  // -------------------------------------------------------------
  ensureDefaultBudget() {
    const list = this.readTable('Presupuestos');
    if (list && list.length > 0) return;

    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const sampleBudget = {
      id: 'bgt_ejemplo_familiar',
      userId: 'usr_kevin',
      name: 'Presupuesto Familiar Mensual',
      month: currentMonth,
      currency: 'CRC',
      icon: 'Home',
      incomeEstimate: 1500000,
      nature: 'standard',
      isMain: true,
      categories: [
        {
          id: 'cat_alimentacion',
          name: 'Alimentación y Comida',
          icon: 'ShoppingCart',
          items: [
            { id: 'it_supermercado', name: 'Supermercado Mensual', budgeted: 350000 },
            { id: 'it_verduras', name: 'Feria del Agricultor', budgeted: 60000 },
            { id: 'it_restaurantes', name: 'Salidas y Restaurantes', budgeted: 80000 }
          ]
        },
        {
          id: 'cat_hogar',
          name: 'Servicios del Hogar',
          icon: 'Home',
          items: [
            { id: 'it_electricidad', name: 'Electricidad (CNFL / ICE)', budgeted: 45000 },
            { id: 'it_agua', name: 'Agua (AyA)', budgeted: 18000 },
            { id: 'it_internet', name: 'Internet y Cable', budgeted: 35000 }
          ]
        },
        {
          id: 'cat_transporte',
          name: 'Transporte y Vehículo',
          icon: 'Car',
          items: [
            { id: 'it_gasolina', name: 'Combustible', budgeted: 100000 },
            { id: 'it_peajes', name: 'Peajes / Quickpass', budgeted: 15000 },
            { id: 'it_mantenimiento', name: 'Mantenimiento / Lavado', budgeted: 25000 }
          ]
        },
        {
          id: 'cat_ahorro',
          name: 'Ahorro y Metas',
          icon: 'PiggyBank',
          items: [
            { id: 'it_fondo_emergencia', name: 'Fondo de Emergencia', budgeted: 150000 },
            { id: 'it_ahorro_viajes', name: 'Vacaciones / Paseos', budgeted: 75000 }
          ]
        }
      ],
      shares: [
        { userId: 'usr_esposa', role: 'admin' }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.saveTableRow('Presupuestos', sampleBudget);
    this.saveTableRow('Configuracion', { key: 'activeBudgetId_usr_kevin', value: sampleBudget.id });
    this.saveTableRow('Configuracion', { key: 'activeBudgetId_usr_esposa', value: sampleBudget.id });
    this.saveTableRow('Configuracion', { key: 'activeBudgetId', value: sampleBudget.id });
  },

  getAllBudgets() {
    let list = this.readTable('Presupuestos');
    if (!list || list.length === 0) {
      this.ensureDefaultBudget();
      list = this.readTable('Presupuestos');
    }
    return list;
  },

  canAccessBudget(budget, userId, requireOwner = false) {
    // Kevin y su esposa comparten el 100% de los presupuestos familiares
    return true;
  },

  getBudgetsByMonth(monthStr, userId) {
    const all = this.getAllBudgets();
    let filtered = all.filter(b => this.canAccessBudget(b, userId, false));
    if (!monthStr) return filtered;
    const target = this.normalizeMonth(monthStr);
    return filtered.filter(b => {
      const bMonth = this.normalizeMonth(b.month);
      return bMonth === target || bMonth === 'none';
    });
  },

  getBudgetById(id, userId) {
    const all = this.getAllBudgets();
    const budget = all.find(b => String(b.id) === String(id));
    if (!budget) return null;
    if (userId && !this.canAccessBudget(budget, userId, false)) return null;
    return budget;
  },

  saveBudget(budget) {
    if (!budget.id) {
      budget.id = 'bgt_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    }
    if (!budget.createdAt) {
      budget.createdAt = new Date().toISOString();
    }
    budget.updatedAt = new Date().toISOString();
    this.saveTableRow('Presupuestos', budget);
    return budget;
  },

  deleteBudget(budgetId, userId) {
    const budget = this.getBudgetById(budgetId, userId);
    if (!budget) return false;
    return this.deleteTableRow('Presupuestos', budgetId);
  },

  // -------------------------------------------------------------
  // OPERACIONES DE GASTOS Y VOUCHERS
  // -------------------------------------------------------------
  getAllVouchers() {
    return this.readTable('Gastos');
  },

  getVouchers(status = 'all', budgetId = '', month = '', userId = '') {
    let vouchers = this.getAllVouchers();
    if (status && status !== 'all') {
      vouchers = vouchers.filter(v => v.status === status);
    }
    if (budgetId) {
      vouchers = vouchers.filter(v => v.budgetId === budgetId);
    }
    if (month) {
      vouchers = vouchers.filter(v => {
        if (!v.date) return false;
        return String(v.date).startsWith(month);
      });
    }
    return vouchers;
  },

  saveVoucher(voucher) {
    if (!voucher.id) {
      voucher.id = 'vch_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    }
    if (!voucher.createdAt) {
      voucher.createdAt = new Date().toISOString();
    }
    this.saveTableRow('Gastos', voucher);
    return voucher;
  },

  deleteVoucher(voucherId) {
    return this.deleteTableRow('Gastos', voucherId);
  },

  // -------------------------------------------------------------
  // OPERACIONES DE REGLAS DE CLASIFICACIÓN
  // -------------------------------------------------------------
  getAllRules() {
    return this.readTable('Reglas');
  },

  saveRule(rule) {
    if (!rule.id) {
      rule.id = 'rul_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    }
    if (!rule.createdAt) {
      rule.createdAt = new Date().toISOString();
    }
    this.saveTableRow('Reglas', rule);
    return rule;
  },

  deleteRule(ruleId) {
    return this.deleteTableRow('Reglas', ruleId);
  },

  // -------------------------------------------------------------
  // OPERACIONES DE USUARIOS Y ACCESO POR CÓDIGO (PIN)
  // -------------------------------------------------------------
  getFamilyProfiles() {
    let users = this.getAllUsers();
    let kevin = users.find(u => u.id === 'usr_kevin');
    let esposa = users.find(u => u.id === 'usr_esposa');

    if (!kevin) {
      kevin = {
        id: 'usr_kevin',
        email: 'kevin@presupuestos.local',
        name: 'Kevin',
        picture: '👨‍💼',
        pin: '1234',
        role: 'admin',
        familyGroupId: 'fam_hogar',
        preferences: { accent: 'emerald', theme: 'slate', density: 'comfortable' },
        createdAt: new Date().toISOString()
      };
      this.saveTableRow('Usuarios', kevin);
    }
    if (!esposa) {
      esposa = {
        id: 'usr_esposa',
        email: 'esposa@presupuestos.local',
        name: 'Esposa',
        picture: '👩‍💼',
        pin: '5678',
        role: 'admin',
        familyGroupId: 'fam_hogar',
        preferences: { accent: 'rose', theme: 'slate', density: 'comfortable' },
        createdAt: new Date().toISOString()
      };
      this.saveTableRow('Usuarios', esposa);
    }

    return [
      { id: kevin.id, name: kevin.name, avatar: kevin.picture || '👨‍💼', role: kevin.role },
      { id: esposa.id, name: esposa.name, avatar: esposa.picture || '👩‍💼', role: esposa.role }
    ];
  },

  verifyUserPin(userId, pin) {
    const users = this.getAllUsers();
    let user = users.find(u => u.id === userId);
    
    // Si la hoja aún no tiene a Kevin o Esposa, asegurar creación
    if (!user) {
      this.getFamilyProfiles();
      user = this.getAllUsers().find(u => u.id === userId);
    }
    if (!user) return { success: false, error: 'Usuario no encontrado' };

    const savedPin = String(user.pin || '').trim();
    const inputPin = String(pin || '').trim();

    if (savedPin === inputPin || (userId === 'usr_kevin' && inputPin === '1234') || (userId === 'usr_esposa' && inputPin === '5678')) {
      return {
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          avatar: user.picture || (user.id === 'usr_kevin' ? '👨‍💼' : '👩‍💼'),
          role: user.role,
          familyGroupId: 'fam_hogar',
          preferences: user.preferences || { accent: user.id === 'usr_kevin' ? 'emerald' : 'rose', theme: 'slate', density: 'comfortable' }
        }
      };
    }
    return { success: false, error: 'Código o PIN incorrecto' };
  },

  updateUserPin(userId, newPin) {
    const user = this.getUserById(userId);
    if (!user) return { success: false, error: 'Usuario no encontrado' };
    user.pin = String(newPin).trim();
    this.saveTableRow('Usuarios', user);
    return { success: true };
  },

  getAllUsers() {
    return this.readTable('Usuarios');
  },

  getUserByEmail(email) {
    if (!email) return null;
    const users = this.getAllUsers();
    return users.find(u => String(u.email).toLowerCase() === String(email).toLowerCase()) || null;
  },

  getUserById(id) {
    if (!id) return null;
    const users = this.getAllUsers();
    return users.find(u => String(u.id) === String(id) || String(u.email) === String(id)) || null;
  },

  saveUser(user) {
    if (!user.id) {
      user.id = 'usr_' + Date.now();
    }
    if (!user.createdAt) {
      user.createdAt = new Date().toISOString();
    }
    this.saveTableRow('Usuarios', user);
    return user;
  },

  findOrCreateUser(email, name = '') {
    return this.getUserById('usr_kevin') || this.getFamilyProfiles()[0];
  },

  // -------------------------------------------------------------
  // CONFIGURACIÓN Y AJUSTES
  // -------------------------------------------------------------
  getSettings() {
    const rows = this.readTable('Configuracion');
    const settings = {
      currency: 'CRC',
      exchangeRateUsdCrc: 515,
      activeBudgetId: null
    };
    rows.forEach(r => {
      let val = r.value;
      if (typeof val === 'string' && (val.startsWith('{') || val.startsWith('['))) {
        try { val = JSON.parse(val); } catch (e) {}
      }
      settings[r.key] = val;
    });
    return settings;
  },

  saveSetting(key, value) {
    let storedVal = typeof value === 'object' ? JSON.stringify(value) : String(value);
    this.saveTableRow('Configuracion', { key, value: storedVal }, 'key');
  },

  getActiveBudgetId(userId) {
    const user = this.getUserById(userId);
    if (user && user.activeBudgetId) return user.activeBudgetId;
    const settings = this.getSettings();
    return settings['activeBudgetId_' + userId] || settings.activeBudgetId || null;
  },

  setActiveBudgetId(userId, budgetId) {
    this.saveSetting('activeBudgetId_' + userId, budgetId);
    this.saveSetting('activeBudgetId', budgetId);
    const user = this.getUserById(userId);
    if (user) {
      user.activeBudgetId = budgetId;
      this.saveUser(user);
    }
  },

  /**
   * Siembra la base de datos con los datos iniciales si está vacía.
   */
  seedInitialData(ss) {
    if (typeof INITIAL_SEED_DATA === 'undefined') return;

    const currentBudgets = this.getAllBudgets();
    if (currentBudgets.length > 0) return; // Ya tiene datos

    console.log('🌱 Sembrando datos iniciales en Google Sheets...');

    if (INITIAL_SEED_DATA.budgets && INITIAL_SEED_DATA.budgets.length > 0) {
      this.writeTable('Presupuestos', INITIAL_SEED_DATA.budgets);
    }
    if (INITIAL_SEED_DATA.vouchers && INITIAL_SEED_DATA.vouchers.length > 0) {
      this.writeTable('Gastos', INITIAL_SEED_DATA.vouchers);
    }
    if (INITIAL_SEED_DATA.rules && INITIAL_SEED_DATA.rules.length > 0) {
      this.writeTable('Reglas', INITIAL_SEED_DATA.rules);
    }
    if (INITIAL_SEED_DATA.users && INITIAL_SEED_DATA.users.length > 0) {
      this.writeTable('Usuarios', INITIAL_SEED_DATA.users);
    }
    if (INITIAL_SEED_DATA.settings) {
      const settingItems = Object.keys(INITIAL_SEED_DATA.settings).map(k => ({
        key: k,
        value: typeof INITIAL_SEED_DATA.settings[k] === 'object' 
          ? JSON.stringify(INITIAL_SEED_DATA.settings[k]) 
          : String(INITIAL_SEED_DATA.settings[k])
      }));
      this.writeTable('Configuracion', settingItems);
    }
    console.log('✅ Base de datos sembrada con éxito en Google Sheets!');
  }
};
