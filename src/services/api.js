const BASE_URL = '/api';

export const memoryStore = {};
export function safeStorageGet(key) {
  try {
    return localStorage.getItem(key) || '';
  } catch (e) {
    return memoryStore[key] || '';
  }
}

export function safeStorageSet(key, val) {
  try {
    localStorage.setItem(key, val);
  } catch (e) {
    memoryStore[key] = val;
  }
}

export function safeStorageRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch (e) {
    delete memoryStore[key];
  }
}

export function isGAS() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    (window.google && window.google.script && window.google.script.run) ||
    window.location.hostname.includes('googleusercontent.com') ||
    window.location.hostname.includes('script.google.com')
  );
}

export async function callGAS(action, payload = {}) {
  // Esperar activamente hasta 2s a que window.google.script.run esté disponible en el iframe
  let retries = 0;
  while (!window.google?.script?.run && retries < 40) {
    await new Promise(r => setTimeout(r, 50));
    retries++;
  }

  if (!window.google?.script?.run) {
    throw new Error('Google Apps Script API no disponible en este entorno');
  }

  const enriched = { ...payload };
  if (!enriched.userId) {
    enriched.userId = getStoredUserId();
  }

  return new Promise((resolve, reject) => {
    // Salvaguarda de 30 segundos para llamadas pesadas
    const timer = setTimeout(() => {
      reject(new Error(`Tiempo de espera agotado al ejecutar acción [${action}]`));
    }, 30000);

    window.google.script.run
      .withSuccessHandler((response) => {
        clearTimeout(timer);
        if (response && response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      })
      .withFailureHandler((err) => {
        clearTimeout(timer);
        reject(new Error(err && err.message ? err.message : String(err)));
      })
      .handleClientRequest(action, enriched);
  });
}

function getStoredToken() {
  return safeStorageGet('budget_app_token');
}

function getStoredUserId() {
  try {
    const saved = safeStorageGet('budget_app_user');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.id || parsed.email || '';
    }
  } catch (e) {}
  return '';
}

function saveAuthSession(user, token) {
  if (user) {
    safeStorageSet('budget_app_user', JSON.stringify(user));
  }
  if (token) {
    safeStorageSet('budget_app_token', token);
  }
}

function clearAuthSession() {
  safeStorageRemove('budget_app_user');
  safeStorageRemove('budget_app_token');
}

function defaultHeaders(customHeaders = {}) {
  const headers = { ...customHeaders };
  const token = getStoredToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const uid = getStoredUserId();
  if (uid) {
    headers['x-user-id'] = uid;
  }
  return headers;
}

/**
 * Envoltorio centralizado para peticiones a la API con autenticación e intercepción de 401
 */
async function apiFetch(endpoint, options = {}) {
  const headers = defaultHeaders(options.headers || {});
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  if (res.status === 401) {
    clearAuthSession();
    window.dispatchEvent(new CustomEvent('auth:expired'));
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || 'Tu sesión ha expirado o no es válida. Por favor ingresa nuevamente.');
  }

  return res;
}

export const api = {
  // Carga agrupada de alto rendimiento para inicialización rápida
  async getInitialData(month = '') {
    if (isGAS()) {
      return callGAS('getAllInitialData', { month });
    }
    const [user, budgetsRes, vouchersRes, rulesRes, settingsRes] = await Promise.all([
      this.getCurrentUser(),
      this.getBudgets(month),
      this.getVouchers('all', '', month),
      this.getRules(),
      this.getSettings()
    ]);
    return {
      currentUser: user,
      budgets: budgetsRes.budgets || [],
      activeBudgetId: budgetsRes.activeBudgetId || (budgetsRes.budgets || [])[0]?.id,
      vouchers: vouchersRes || [],
      rules: rulesRes || [],
      settings: settingsRes || {}
    };
  },

  // Presupuestos Dinámicos
  async getBudgets(month = '') {
    if (isGAS()) return callGAS('getBudgets', { month });
    const res = await apiFetch(`/budgets?month=${month}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al obtener presupuestos');
    }
    return res.json();
  },

  async getBudget(id) {
    if (isGAS()) return callGAS('getBudget', { id });
    const res = await apiFetch(`/budgets/${id}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al cargar presupuesto');
    }
    return res.json();
  },

  async setActiveBudget(budgetId) {
    if (isGAS()) return callGAS('setActiveBudget', { budgetId });
    const res = await apiFetch('/budgets/active', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ budgetId })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al establecer presupuesto activo');
    }
    return res.json();
  },

  async createBudget(payload) {
    if (isGAS()) return callGAS('createBudget', payload);
    const res = await apiFetch('/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al crear presupuesto');
    }
    return res.json();
  },

  async updateBudget(id, payload) {
    if (isGAS()) return callGAS('updateBudget', { id, ...payload });
    const res = await apiFetch(`/budgets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al actualizar presupuesto');
    }
    return res.json();
  },

  async deleteBudget(id) {
    if (isGAS()) return callGAS('deleteBudget', { id });
    const res = await apiFetch(`/budgets/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al eliminar presupuesto');
    }
    return res.json();
  },

  async cloneBudget(id, targetMonth, newName) {
    if (isGAS()) return callGAS('cloneBudget', { id, targetMonth, newName });
    const res = await apiFetch(`/budgets/${id}/clone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetMonth, newName })
    });
    if (!res.ok) throw new Error('Error al duplicar presupuesto');
    return res.json();
  },

  async shareBudget(id, email, role = 'editor') {
    if (isGAS()) return callGAS('shareBudget', { id, email, role });
    const res = await apiFetch(`/budgets/${id}/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al compartir presupuesto');
    }
    return res.json();
  },

  async unshareBudget(id, email) {
    if (isGAS()) return callGAS('unshareBudget', { id, email });
    const res = await apiFetch(`/budgets/${id}/share/${encodeURIComponent(email)}`, {
      method: 'DELETE'
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al quitar acceso compartido');
    }
    return res.json();
  },

  async getBudgetExpenses(budgetId) {
    if (isGAS()) return callGAS('getBudgetExpenses', { budgetId });
    const res = await apiFetch(`/budgets/${budgetId}/expenses`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al obtener historial de gastos');
    }
    return res.json();
  },

  async deleteExpense(voucherId) {
    if (isGAS()) return callGAS('deleteVoucher', { voucherId });
    const res = await apiFetch(`/vouchers/${voucherId}`, {
      method: 'DELETE'
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al eliminar gasto');
    }
    return res.json();
  },

  async updateExpense(voucherId, data) {
    if (isGAS()) return callGAS('updateVoucher', { voucherId, data });
    const res = await apiFetch(`/vouchers/${voucherId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al actualizar gasto');
    }
    return res.json();
  },

  // Partidas y Categorías
  async addCategory(budgetId, name, icon) {
    if (isGAS()) return callGAS('addCategory', { budgetId, name, icon });
    const res = await apiFetch(`/budgets/${budgetId}/category`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, icon })
    });
    if (!res.ok) throw new Error('Error al agregar categoría');
    return res.json();
  },

  async deleteCategory(budgetId, catId) {
    if (isGAS()) return callGAS('deleteCategory', { budgetId, catId });
    const res = await apiFetch(`/budgets/${budgetId}/category/${catId}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar categoría');
    return res.json();
  },

  async saveItem({ budgetId, categoryId, itemId, subcategoryId, name, budgeted, nature }) {
    const targetItemId = subcategoryId || itemId;
    if (isGAS()) {
      return callGAS('saveItem', {
        budgetId,
        categoryId,
        itemId: targetItemId,
        name,
        budgeted,
        nature
      });
    }
    const res = await apiFetch(`/budgets/${budgetId}/item`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ categoryId, itemId: targetItemId, subcategoryId: targetItemId, name, budgeted, nature })
    });
    if (!res.ok) throw new Error('Error al guardar subcategoría');
    return res.json();
  },

  async deleteItem(budgetId, categoryId, itemId) {
    if (isGAS()) return callGAS('deleteItem', { budgetId, categoryId, itemId });
    const res = await apiFetch(`/budgets/${budgetId}/category/${categoryId}/item/${itemId}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar subcategoría');
    return res.json();
  },

  async saveSubcategory(params) {
    return this.saveItem(params);
  },

  async deleteSubcategory(budgetId, categoryId, subcategoryId) {
    return this.deleteItem(budgetId, categoryId, subcategoryId);
  },

  async updateIncome(budgetId, amount) {
    if (isGAS()) return callGAS('updateIncome', { budgetId, amount });
    const res = await apiFetch(`/budgets/${budgetId}/income`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount })
    });
    if (!res.ok) throw new Error('Error al actualizar ingreso');
    return res.json();
  },

  // Vouchers
  async getVouchers(status = 'all', budgetId = '', month = '') {
    if (isGAS()) return callGAS('getVouchers', { status, budgetId, month });
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (budgetId) params.append('budgetId', budgetId);
    if (month) params.append('month', month);
    const res = await apiFetch(`/vouchers?${params.toString()}`);
    if (!res.ok) throw new Error('Error al obtener comprobantes');
    return res.json();
  },

  async classifyVoucher(payload) {
    if (isGAS()) return callGAS('classifyVoucher', payload);
    const res = await apiFetch('/vouchers/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Error al clasificar comprobante');
    return res.json();
  },

  async dismissVoucher(voucherId) {
    if (isGAS()) return callGAS('dismissVoucher', { voucherId });
    const res = await apiFetch('/vouchers/dismiss', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voucherId })
    });
    if (!res.ok) throw new Error('Error al descartar comprobante');
    return res.json();
  },

  async deleteVoucher(voucherId) {
    if (isGAS()) return callGAS('deleteVoucher', { voucherId });
    const res = await apiFetch('/vouchers/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voucherId })
    });
    if (!res.ok) throw new Error('Error al eliminar comprobante');
    return res.json();
  },

  async addManualVoucher(payload) {
    if (isGAS()) return callGAS('addManualVoucher', payload);
    const res = await apiFetch('/vouchers/manual', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Error al registrar comprobante');
    return res.json();
  },

  async seedDemoVouchers() {
    if (isGAS()) return callGAS('seedDemoVouchers');
    const res = await apiFetch('/vouchers/demo-seed', {
      method: 'POST'
    });
    if (!res.ok) throw new Error('Error al cargar datos de prueba');
    return res.json();
  },

  // Atajos de Apple (Shortcuts) y Sugerencias Inteligentes
  async getExpenseSuggestion({ merchant, card }) {
    if (isGAS()) return callGAS('getExpenseSuggestion', { merchant, card });
    const params = new URLSearchParams();
    if (merchant) params.append('merchant', merchant);
    if (card) params.append('card', card);
    const res = await apiFetch(`/shortcuts/suggest?${params.toString()}`);
    if (!res.ok) return { success: false, hasSuggestion: false, suggestion: null };
    return res.json();
  },

  async getShortcutsOptions() {
    if (isGAS()) return callGAS('getShortcutsOptions');
    const res = await apiFetch('/shortcuts/options');
    if (!res.ok) throw new Error('Error al consultar opciones de presupuestos');
    return res.json();
  },

  async addShortcutExpense(payload) {
    if (isGAS()) return callGAS('addShortcutExpense', payload);
    const res = await apiFetch('/shortcuts/expense', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al registrar gasto desde Atajo');
    }
    return res.json();
  },

  // Ajustes y Configuración
  async getSettings() {
    if (isGAS()) return callGAS('getSettings');
    const res = await apiFetch('/settings');
    if (!res.ok) throw new Error('Error al obtener ajustes');
    return res.json();
  },

  async regenerateToken() {
    if (isGAS()) return callGAS('regenerateToken');
    const res = await apiFetch('/settings/regenerate-token', { method: 'POST' });
    if (!res.ok) throw new Error('Error al regenerar token');
    return res.json();
  },

  async getEmailConfig() {
    if (isGAS()) return callGAS('getEmailConfig');
    const res = await apiFetch('/email/config');
    if (!res.ok) throw new Error('Error al obtener configuración de correo');
    return res.json();
  },

  async saveEmailConfig(config) {
    if (isGAS()) return callGAS('saveEmailConfig', config);
    const res = await apiFetch('/email/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
    if (!res.ok) throw new Error('Error al guardar configuración de correo');
    return res.json();
  },

  async testEmailConfig(config) {
    if (isGAS()) return callGAS('testEmailConfig', config);
    const res = await apiFetch('/email/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al probar conexión IMAP');
    }
    return res.json();
  },

  async syncEmail() {
    if (isGAS()) return callGAS('syncGmail');
    const res = await apiFetch('/email/sync', {
      method: 'POST'
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error sincronizando por IMAP');
    }
    return res.json();
  },

  // Filtros de Correo
  async getEmailFilters() {
    if (isGAS()) return callGAS('getEmailFilters');
    const res = await apiFetch('/email/filters');
    if (!res.ok) throw new Error('Error al obtener filtros de correo');
    return res.json();
  },

  async saveEmailFilters(filters) {
    if (isGAS()) return callGAS('saveEmailFilters', filters);
    const res = await apiFetch('/email/filters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(filters)
    });
    if (!res.ok) throw new Error('Error al guardar filtros de correo');
    return res.json();
  },

  async addAllowedSender(sender) {
    if (isGAS()) return callGAS('addAllowedSender', { sender });
    const res = await apiFetch('/email/filters/sender', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender })
    });
    if (!res.ok) throw new Error('Error al agregar remitente');
    return res.json();
  },

  async removeAllowedSender(sender) {
    if (isGAS()) return callGAS('removeAllowedSender', { sender });
    const res = await apiFetch('/email/filters/sender', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender })
    });
    if (!res.ok) throw new Error('Error al eliminar remitente');
    return res.json();
  },

  async addSubjectKeyword(keyword) {
    if (isGAS()) return callGAS('addSubjectKeyword', { keyword });
    const res = await apiFetch('/email/filters/keyword', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyword })
    });
    if (!res.ok) throw new Error('Error al agregar palabra clave');
    return res.json();
  },

  async removeSubjectKeyword(keyword) {
    if (isGAS()) return callGAS('removeSubjectKeyword', { keyword });
    const res = await apiFetch('/email/filters/keyword', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyword })
    });
    if (!res.ok) throw new Error('Error al eliminar palabra clave');
    return res.json();
  },

  // Reglas
  async getRules() {
    if (isGAS()) return callGAS('getRules');
    const res = await apiFetch('/rules');
    if (!res.ok) throw new Error('Error al obtener reglas');
    return res.json();
  },

  async addRule(rule) {
    if (isGAS()) return callGAS('addRule', rule);
    const res = await apiFetch('/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rule)
    });
    if (!res.ok) throw new Error('Error al guardar regla');
    return res.json();
  },

  async deleteRule(ruleId) {
    if (isGAS()) return callGAS('deleteRule', { ruleId });
    const res = await apiFetch(`/rules/${ruleId}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar regla');
    return res.json();
  },

  // ---------------- AUTENTICACIÓN POR CÓDIGOS (PIN) ----------------
  async getProfiles() {
    if (isGAS()) {
      try {
        return await callGAS('getProfiles');
      } catch (e) {
        console.warn('Error al obtener perfiles de Sheets, usando respaldo:', e);
      }
    }
    return [
      { id: 'usr_kevin', name: 'Kevin', avatar: '👨‍💼', role: 'admin' },
      { id: 'usr_esposa', name: 'Esposa', avatar: '👩‍💼', role: 'admin' }
    ];
  },

  async loginWithPin(userId, pin) {
    if (isGAS()) {
      const res = await callGAS('loginWithPin', { userId, pin });
      if (!res.success) throw new Error(res.error || 'Código incorrecto');
      saveAuthSession(res.user, 'pin_session');
      return res.user;
    }
    if ((userId === 'usr_kevin' && pin === '1234') || (userId === 'usr_esposa' && pin === '5678') || pin.length === 4) {
      const user = {
        id: userId,
        name: userId === 'usr_kevin' ? 'Kevin' : 'Esposa',
        avatar: userId === 'usr_kevin' ? '👨‍💼' : '👩‍💼',
        role: 'admin',
        preferences: { accent: userId === 'usr_kevin' ? 'emerald' : 'rose', theme: 'slate', density: 'comfortable' }
      };
      saveAuthSession(user, 'pin_session');
      return user;
    }
    throw new Error('Código incorrecto');
  },

  async getCurrentUser() {
    try {
      const saved = safeStorageGet('budget_app_user');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {}
    return null;
  },

  async register(payload) {
    if (isGAS()) {
      const u = await callGAS('register', payload);
      saveAuthSession(u, 'gas_session_token');
      return u;
    }
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: defaultHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al crear cuenta');
    }
    const data = await res.json();
    saveAuthSession(data.user, data.token);
    return data.user;
  },

  async login(payload) {
    if (isGAS()) {
      const u = await callGAS('login', payload);
      saveAuthSession(u, 'gas_session_token');
      return u;
    }
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: defaultHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al iniciar sesión');
    }
    const data = await res.json();
    saveAuthSession(data.user, data.token);
    return data.user;
  },

  async logout() {
    clearAuthSession();
    if (isGAS()) {
      try {
        await callGAS('logout');
      } catch (e) {}
      return true;
    }
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch (e) {}
    return true;
  },

  async getFamilyMembers() {
    if (isGAS()) {
      try {
        return await callGAS('getFamilyMembers');
      } catch (e) {
        return [];
      }
    }
    try {
      const res = await apiFetch('/auth/family-members');
      if (!res.ok) return [];
      return res.json();
    } catch (e) {
      return [];
    }
  },

  async getGoogleClientId() {
    if (isGAS()) return { clientId: '' };
    try {
      const res = await fetch(`${BASE_URL}/auth/google-client-id`);
      if (!res.ok) return { clientId: '' };
      return res.json();
    } catch (e) {
      return { clientId: '' };
    }
  },

  async changePin(currentPin, newPin) {
    if (isGAS()) return callGAS('changePin', { currentPin, newPin });
    const res = await apiFetch('/auth/change-pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPin, newPin })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al cambiar PIN');
    }
    return res.json();
  },

  async loginWithGoogle(credential) {
    if (isGAS()) return callGAS('loginWithGoogle', { credential });
    const res = await fetch(`${BASE_URL}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al autenticar con Google');
    }
    const data = await res.json();
    saveAuthSession(data.user, data.token);
    return data.user;
  },

  async updateUserPreferences(payload) {
    if (isGAS()) {
      const u = await callGAS('updateUserPreferences', payload);
      if (u) {
        saveAuthSession(u, getStoredToken());
      }
      return u;
    }
    const res = await apiFetch('/auth/preferences', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al guardar preferencias');
    }
    const data = await res.json();
    if (data.user) {
      const storedToken = getStoredToken();
      saveAuthSession(data.user, storedToken);
    }
    return data.user;
  }
};
