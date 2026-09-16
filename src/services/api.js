const BASE_URL = '/api';

function getStoredToken() {
  try {
    return localStorage.getItem('budget_app_token') || '';
  } catch (e) {
    return '';
  }
}

function getStoredUserId() {
  try {
    const saved = localStorage.getItem('budget_app_user');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.id || '';
    }
  } catch (e) {}
  return '';
}

function saveAuthSession(user, token) {
  if (user) {
    localStorage.setItem('budget_app_user', JSON.stringify(user));
  }
  if (token) {
    localStorage.setItem('budget_app_token', token);
  }
}

function clearAuthSession() {
  localStorage.removeItem('budget_app_user');
  localStorage.removeItem('budget_app_token');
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
  // Presupuestos Dinámicos
  async getBudgets(month = '') {
    const res = await apiFetch(`/budgets?month=${month}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al obtener presupuestos');
    }
    return res.json();
  },

  async getBudget(id) {
    const res = await apiFetch(`/budgets/${id}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al cargar presupuesto');
    }
    return res.json();
  },

  async setActiveBudget(budgetId) {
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
    const res = await apiFetch(`/budgets/${id}/clone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetMonth, newName })
    });
    if (!res.ok) throw new Error('Error al duplicar presupuesto');
    return res.json();
  },

  async shareBudget(id, email, role = 'editor') {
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
    const res = await apiFetch(`/budgets/${budgetId}/expenses`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Error al obtener historial de gastos');
    }
    return res.json();
  },

  async deleteExpense(voucherId) {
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
    const res = await apiFetch(`/budgets/${budgetId}/category`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, icon })
    });
    if (!res.ok) throw new Error('Error al agregar categoría');
    return res.json();
  },

  async deleteCategory(budgetId, catId) {
    const res = await apiFetch(`/budgets/${budgetId}/category/${catId}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar categoría');
    return res.json();
  },

  async saveItem({ budgetId, categoryId, itemId, subcategoryId, name, budgeted, nature }) {
    const targetItemId = subcategoryId || itemId;
    const res = await apiFetch(`/budgets/${budgetId}/item`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ categoryId, itemId: targetItemId, subcategoryId: targetItemId, name, budgeted, nature })
    });
    if (!res.ok) throw new Error('Error al guardar subcategoría');
    return res.json();
  },

  async deleteItem(budgetId, categoryId, itemId) {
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
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (budgetId) params.append('budgetId', budgetId);
    if (month) params.append('month', month);
    const res = await apiFetch(`/vouchers?${params.toString()}`);
    if (!res.ok) throw new Error('Error al obtener comprobantes');
    return res.json();
  },

  async classifyVoucher(payload) {
    const res = await apiFetch('/vouchers/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Error al clasificar comprobante');
    return res.json();
  },

  async dismissVoucher(voucherId) {
    const res = await apiFetch('/vouchers/dismiss', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voucherId })
    });
    if (!res.ok) throw new Error('Error al descartar comprobante');
    return res.json();
  },

  async deleteVoucher(voucherId) {
    const res = await apiFetch('/vouchers/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voucherId })
    });
    if (!res.ok) throw new Error('Error al eliminar comprobante');
    return res.json();
  },

  async addManualVoucher(payload) {
    const res = await apiFetch('/vouchers/manual', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Error al registrar comprobante');
    return res.json();
  },

  async seedDemoVouchers() {
    const res = await apiFetch('/vouchers/demo-seed', {
      method: 'POST'
    });
    if (!res.ok) throw new Error('Error al cargar datos de prueba');
    return res.json();
  },

  // Atajos de Apple (Shortcuts) y Sugerencias Inteligentes
  async getExpenseSuggestion({ merchant, card }) {
    const params = new URLSearchParams();
    if (merchant) params.append('merchant', merchant);
    if (card) params.append('card', card);
    const res = await apiFetch(`/shortcuts/suggest?${params.toString()}`);
    if (!res.ok) return { success: false, hasSuggestion: false, suggestion: null };
    return res.json();
  },

  async getShortcutsOptions() {
    const res = await apiFetch('/shortcuts/options');
    if (!res.ok) throw new Error('Error al consultar opciones de presupuestos');
    return res.json();
  },

  async addShortcutExpense(payload) {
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

  // IMAP Directo y Apple Pay Settings
  async getSettings() {
    const res = await apiFetch('/settings');
    if (!res.ok) throw new Error('Error al obtener ajustes');
    return res.json();
  },

  async getEmailConfig() {
    const res = await apiFetch('/email/config');
    if (!res.ok) throw new Error('Error al obtener configuración de correo');
    return res.json();
  },

  async saveEmailConfig(config) {
    const res = await apiFetch('/email/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
    if (!res.ok) throw new Error('Error al guardar configuración de correo');
    return res.json();
  },

  async testEmailConfig(config) {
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
    const res = await apiFetch('/email/filters');
    if (!res.ok) throw new Error('Error al obtener filtros de correo');
    return res.json();
  },

  async saveEmailFilters(filters) {
    const res = await apiFetch('/email/filters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(filters)
    });
    if (!res.ok) throw new Error('Error al guardar filtros de correo');
    return res.json();
  },

  async addAllowedSender(sender) {
    const res = await apiFetch('/email/filters/sender', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender })
    });
    if (!res.ok) throw new Error('Error al agregar remitente');
    return res.json();
  },

  async removeAllowedSender(sender) {
    const res = await apiFetch('/email/filters/sender', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender })
    });
    if (!res.ok) throw new Error('Error al eliminar remitente');
    return res.json();
  },

  async addSubjectKeyword(keyword) {
    const res = await apiFetch('/email/filters/keyword', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyword })
    });
    if (!res.ok) throw new Error('Error al agregar palabra clave');
    return res.json();
  },

  async removeSubjectKeyword(keyword) {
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
    const res = await apiFetch('/rules');
    if (!res.ok) throw new Error('Error al obtener reglas');
    return res.json();
  },

  async addRule(rule) {
    const res = await apiFetch('/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rule)
    });
    if (!res.ok) throw new Error('Error al guardar regla');
    return res.json();
  },

  async deleteRule(ruleId) {
    const res = await apiFetch(`/rules/${ruleId}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar regla');
    return res.json();
  },

  // ---------------- AUTENTICACIÓN ----------------
  async getCurrentUser() {
    try {
      const res = await apiFetch('/auth/me');
      if (!res.ok) return null;
      const data = await res.json();
      return data.user;
    } catch (e) {
      return null;
    }
  },

  async register(payload) {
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
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch (e) {}
    clearAuthSession();
    return true;
  },

  async getFamilyMembers() {
    try {
      const res = await apiFetch('/auth/family-members');
      if (!res.ok) return [];
      return res.json();
    } catch (e) {
      return [];
    }
  },

  async getGoogleClientId() {
    try {
      const res = await fetch(`${BASE_URL}/auth/google-client-id`);
      if (!res.ok) return { clientId: '' };
      return res.json();
    } catch (e) {
      return { clientId: '' };
    }
  },

  async changePin(currentPin, newPin) {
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
