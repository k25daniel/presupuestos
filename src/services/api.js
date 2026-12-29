import {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  isFirebaseConfigured,
  isEmailAllowed,
  ALLOWED_EMAILS
} from './firebase';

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
  return false;
}

function generateId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

function normalizeMonth(val) {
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
}

function stripUndefined(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function requireAuth() {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error('Firebase no está configurado. Revisa las variables de entorno.');
  }
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Debes iniciar sesión con tu cuenta de Google.');
  }
  if (!user.emailVerified || !isEmailAllowed(user.email)) {
    throw new Error('Acceso denegado: tu cuenta de Google no está autorizada.');
  }
  return user;
}

function getCategoriesByTemplate(template, currency) {
  const isUSD = currency === 'USD';
  const mult = isUSD ? 1 / 515 : 1;
  const round = (val) => (isUSD ? Math.round(val * mult) : Math.round(val));

  switch (template) {
    case 'hogar':
      return [
        {
          id: 'cat_alimentacion',
          name: 'Alimentación y Supermercado',
          icon: 'ShoppingCart',
          items: [
            { id: 'it_super', name: 'Supermercado Mensual', budgeted: round(350000), nature: 'esencial' },
            { id: 'it_feria', name: 'Feria del Agricultor', budgeted: round(60000), nature: 'esencial' },
            { id: 'it_rest', name: 'Restaurantes y Salidas', budgeted: round(80000), nature: 'no_esencial' }
          ]
        },
        {
          id: 'cat_servicios',
          name: 'Servicios Básicos del Hogar',
          icon: 'Home',
          items: [
            { id: 'it_luz', name: 'Electricidad (CNFL / ICE)', budgeted: round(45000), nature: 'esencial' },
            { id: 'it_agua', name: 'Agua potable (AyA)', budgeted: round(18000), nature: 'esencial' },
            { id: 'it_net', name: 'Internet y Cable', budgeted: round(35000), nature: 'esencial' },
            { id: 'it_tel', name: 'Telefonía Celular', budgeted: round(25000), nature: 'esencial' }
          ]
        },
        {
          id: 'cat_transporte',
          name: 'Transporte y Vehículo',
          icon: 'Car',
          items: [
            { id: 'it_gas', name: 'Combustible', budgeted: round(100000), nature: 'esencial' },
            { id: 'it_peajes', name: 'Peajes / Quickpass', budgeted: round(15000), nature: 'esencial' },
            { id: 'it_mant', name: 'Mantenimiento / Lavado', budgeted: round(25000), nature: 'esencial' }
          ]
        },
        {
          id: 'cat_ahorro',
          name: 'Ahorro y Metas Familiares',
          icon: 'PiggyBank',
          items: [
            { id: 'it_fondo', name: 'Fondo de Emergencia', budgeted: round(150000), nature: 'ahorro' },
            { id: 'it_meta', name: 'Meta Vacaciones', budgeted: round(75000), nature: 'ahorro' }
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
            { id: 'it_vuelos', name: 'Boletos de Avión / Bus', budgeted: round(300000), nature: 'no_esencial' },
            { id: 'it_hotel', name: 'Hotel / Airbnb', budgeted: round(250000), nature: 'no_esencial' },
            { id: 'it_traslados', name: 'Taxis / Uber / Alquiler', budgeted: round(80000), nature: 'no_esencial' }
          ]
        },
        {
          id: 'cat_comidas_viaje',
          name: 'Comidas y Bebidas',
          icon: 'Utensils',
          items: [
            { id: 'it_comidas', name: 'Almuerzos y Cenas', budgeted: round(150000), nature: 'no_esencial' },
            { id: 'it_snacks', name: 'Cafés y Snacks', budgeted: round(40000), nature: 'no_esencial' }
          ]
        },
        {
          id: 'cat_actividades',
          name: 'Tours, Entradas y Compras',
          icon: 'Gift',
          items: [
            { id: 'it_tours', name: 'Tours y Excursiones', budgeted: round(120000), nature: 'no_esencial' },
            { id: 'it_recuerdos', name: 'Souvenirs y Compras', budgeted: round(50000), nature: 'no_esencial' }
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
            { id: 'it_salidas', name: 'Restaurantes y Cafeterías', budgeted: round(75000), nature: 'no_esencial' },
            { id: 'it_cine', name: 'Cine y Eventos', budgeted: round(30000), nature: 'no_esencial' },
            { id: 'it_streaming', name: 'Suscripciones (Netflix, Spotify)', budgeted: round(20000), nature: 'no_esencial' }
          ]
        },
        {
          id: 'cat_cuidado_personal',
          name: 'Cuidado Personal y Ropa',
          icon: 'ShoppingBag',
          items: [
            { id: 'it_ropa', name: 'Ropa y Calzado', budgeted: round(50000), nature: 'no_esencial' },
            { id: 'it_barberia', name: 'Barbería / Salón', budgeted: round(25000), nature: 'esencial' }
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
            { id: 'it_general_1', name: 'Varios / Imprevistos', budgeted: round(50000), nature: 'esencial' }
          ]
        }
      ];
  }
}

function computeEnrichedBudget(budget, userId, allVouchers, settings) {
  if (!budget) return null;
  settings = settings || {};

  const budgetVouchers = (allVouchers || []).filter(
    (v) => v.budgetId === budget.id && v.status === 'classified'
  );

  const now = new Date();
  const currentCalYear = now.getFullYear();
  const currentCalMonth = now.getMonth() + 1;
  const currentCalDay = now.getDate();

  let targetYear = currentCalYear;
  let targetMonth = currentCalMonth;
  let isCurrentMonth = true;

  const normMonth = normalizeMonth(budget.month);

  if (normMonth && normMonth !== 'none' && String(normMonth).includes('-')) {
    const parts = String(normMonth).split('-');
    targetYear = parseInt(parts[0], 10) || currentCalYear;
    targetMonth = parseInt(parts[1], 10) || currentCalMonth;
    isCurrentMonth = targetYear === currentCalYear && targetMonth === currentCalMonth;
  }

  const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
  let currentDay = currentCalDay;
  let daysRemaining = 1;
  let daysElapsed = currentCalDay;

  if (isCurrentMonth) {
    currentDay = Math.min(currentCalDay, daysInMonth);
    daysElapsed = currentDay;
    daysRemaining = Math.max(daysInMonth - currentDay + 1, 1);
  } else if (
    targetYear < currentCalYear ||
    (targetYear === currentCalYear && targetMonth < currentCalMonth)
  ) {
    currentDay = daysInMonth;
    daysElapsed = daysInMonth;
    daysRemaining = 0;
  } else {
    currentDay = 0;
    daysElapsed = 0;
    daysRemaining = daysInMonth;
  }

  const enrichedCategories = (budget.categories || []).map((cat) => {
    let catBudgeted = 0;
    let catSpent = 0;

    const enrichedItems = (cat.items || []).map((item) => {
      const bAmount = Number(item.budgeted) || 0;
      catBudgeted += bAmount;

      const itemVouchers = budgetVouchers.filter(
        (v) => v.categoryId === cat.id && v.itemId === item.id
      );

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
      const itemDailyAllowance =
        daysRemaining > 0 && itemRemaining > 0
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
    const catDailyAllowance =
      daysRemaining > 0 && catRemaining > 0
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
      vouchersCount: enrichedItems.reduce((acc, i) => acc + (i.vouchersCount || 0), 0)
    };
  });

  const totalBudgeted = enrichedCategories.reduce((acc, c) => acc + c.totalBudgeted, 0);
  const totalSpent = enrichedCategories.reduce((acc, c) => acc + c.totalSpent, 0);
  const remaining = totalBudgeted - totalSpent;

  let dailyAllowance = 0;
  if (daysRemaining > 0 && remaining > 0) {
    dailyAllowance = remaining / daysRemaining;
  }

  const timeElapsedPercent =
    daysInMonth > 0 ? Math.min(Math.round((daysElapsed / daysInMonth) * 100), 100) : 0;
  const consumptionPercent =
    totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : 0;

  let paceStatus = 'healthy';
  if (consumptionPercent > 100) {
    paceStatus = 'overbudget';
  } else if (isCurrentMonth && consumptionPercent > timeElapsedPercent + 15) {
    paceStatus = 'warning';
  } else if (consumptionPercent >= 80) {
    paceStatus = 'caution';
  }

  const natureBreakdown = {
    esencial: { budgeted: 0, spent: 0, remaining: 0, count: 0 },
    no_esencial: { budgeted: 0, spent: 0, remaining: 0, count: 0 },
    ahorro: { budgeted: 0, spent: 0, remaining: 0, count: 0 }
  };

  enrichedCategories.forEach((cat) => {
    (cat.items || []).forEach((item) => {
      const nat = item.nature || 'esencial';
      if (natureBreakdown[nat]) {
        natureBreakdown[nat].budgeted += item.budgeted || 0;
        natureBreakdown[nat].spent += item.spent || 0;
        natureBreakdown[nat].remaining += item.remaining || 0;
        natureBreakdown[nat].count += 1;
      }
    });
  });

  const isOwner = Boolean(!budget.userId || budget.userId === userId);
  const sharesList = Array.isArray(budget.shares) ? budget.shares : [];

  return {
    ...budget,
    month: normMonth,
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

// Helpers internos de Firestore (ignoran documentos legacy encriptados con _enc: true del servidor anterior)
async function fetchAllBudgetsRaw() {
  const snap = await getDocs(collection(db, 'budgets'));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((b) => !b._enc && (typeof b.name === 'string' && b.name.trim() !== ''));
}

async function fetchAllVouchersRaw() {
  const snap = await getDocs(collection(db, 'vouchers'));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((v) => !v._enc);
}

async function fetchAllRulesRaw() {
  const snap = await getDocs(collection(db, 'rules'));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((r) => !r._enc);
}

async function fetchSettingsRaw() {
  const ref = doc(db, 'settings', 'global');
  const snap = await getDoc(ref);
  const defaults = {
    currency: 'CRC',
    exchangeRateUsdCrc: 515,
    activeBudgetId: null,
    emailFilters: { allowedSenders: [], subjectKeywords: [] }
  };
  if (!snap.exists()) return defaults;
  const data = snap.data();
  if (data && data._enc) return defaults;
  return { ...defaults, ...data };
}

async function syncUserProfile(firebaseUser) {
  const ref = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(ref);
  const existing = snap.exists() ? snap.data() : {};

  const profile = {
    id: firebaseUser.uid,
    email: firebaseUser.email,
    name: existing.name || firebaseUser.displayName || firebaseUser.email.split('@')[0],
    picture: firebaseUser.photoURL || existing.picture || '',
    avatar: existing.avatar || '👨‍💼',
    role: 'admin',
    activeBudgetId: existing.activeBudgetId || null,
    preferences: existing.preferences || {
      accent: 'emerald',
      theme: 'slate',
      density: 'comfortable'
    },
    updatedAt: new Date().toISOString()
  };

  await setDoc(ref, stripUndefined(profile), { merge: true });
  return profile;
}

export const api = {
  isConfigured() {
    return isFirebaseConfigured;
  },

  getAllowedEmails() {
    return ALLOWED_EMAILS;
  },

  // ---------------- AUTENTICACIÓN GOOGLE CON FIREBASE ----------------
  subscribeAuth(onUserChange, onAuthError) {
    if (!isFirebaseConfigured || !auth) {
      onUserChange(null);
      return () => {};
    }

    let resolvedOnce = false;
    const fallbackTimer = setTimeout(() => {
      if (!resolvedOnce) {
        onUserChange(null);
      }
    }, 4500);

    // Resolver resultado si vino de signInWithRedirect (móviles)
    getRedirectResult(auth).catch((err) => {
      if (onAuthError && err?.message) {
        onAuthError(err.message);
      }
    });

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      resolvedOnce = true;
      clearTimeout(fallbackTimer);

      if (!firebaseUser) {
        onUserChange(null);
        return;
      }

      if (!firebaseUser.emailVerified || !isEmailAllowed(firebaseUser.email)) {
        const attemptedEmail = firebaseUser.email || 'desconocida';
        await signOut(auth).catch(() => {});
        onUserChange(null);
        if (onAuthError) {
          onAuthError(
            `Acceso denegado para "${attemptedEmail}". Esta aplicación es privada y solo permite acceso a la cuenta autorizada.`
          );
        }
        return;
      }

      try {
        const profile = await syncUserProfile(firebaseUser);
        onUserChange(profile);
      } catch (err) {
        console.error('Error sincronizando perfil en Firestore:', err);
        if (onAuthError) {
          if (err.code === 'permission-denied') {
            onAuthError(
              'Permiso denegado en Firestore. Verifica que las reglas de seguridad (firestore.rules) estén publicadas en Firebase.'
            );
          } else {
            onAuthError(err.message || 'Error conectando con Firebase.');
          }
        }
        onUserChange({
          id: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName || 'Kevin',
          picture: firebaseUser.photoURL || '',
          avatar: '👨‍💼',
          role: 'admin',
          preferences: { accent: 'emerald', theme: 'slate', density: 'comfortable' }
        });
      }
    });

    return () => {
      clearTimeout(fallbackTimer);
      unsub();
    };
  },

  async loginWithGooglePopup() {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      throw new Error('Firebase no está configurado todavía.');
    }

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const firebaseUser = result.user;

      if (!firebaseUser.emailVerified || !isEmailAllowed(firebaseUser.email)) {
        const attemptedEmail = firebaseUser.email || 'desconocida';
        await signOut(auth);
        throw new Error(
          `Acceso denegado para "${attemptedEmail}". Solo la cuenta de Gmail autorizada puede ingresar.`
        );
      }

      return await syncUserProfile(firebaseUser);
    } catch (err) {
      // Fallback automático si el navegador bloquea popups (ej. Safari móvil)
      if (err.code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        throw new Error('Inicio de sesión cancelado.');
      }
      if (err.code === 'auth/unauthorized-domain') {
        throw new Error(
          `El dominio "${window.location.hostname}" no está autorizado en Firebase Authentication -> Settings -> Authorized domains.`
        );
      }
      throw err;
    }
  },

  async logout() {
    if (auth) {
      await signOut(auth).catch(() => {});
    }
    return true;
  },

  async getCurrentUser() {
    if (!auth || !auth.currentUser) return null;
    if (!isEmailAllowed(auth.currentUser.email)) return null;
    return syncUserProfile(auth.currentUser);
  },

  async updateUserPreferences(payload) {
    const user = requireAuth();
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const current = snap.exists() ? snap.data() : {};

    const nextPreferences = payload.preferences
      ? { ...(current.preferences || {}), ...payload.preferences }
      : {
          ...(current.preferences || {}),
          ...(payload.accent ? { accent: payload.accent } : {}),
          ...(payload.theme ? { theme: payload.theme } : {}),
          ...(payload.density ? { density: payload.density } : {})
        };

    const updated = {
      id: user.uid,
      email: user.email,
      name: payload.name || current.name || user.displayName || 'Kevin',
      picture: user.photoURL || current.picture || '',
      avatar: payload.avatar || current.avatar || '👨‍💼',
      role: 'admin',
      activeBudgetId: current.activeBudgetId || null,
      preferences: nextPreferences,
      updatedAt: new Date().toISOString()
    };

    await setDoc(ref, stripUndefined(updated), { merge: true });
    return updated;
  },

  // ---------------- SUSCRIPCIÓN EN TIEMPO REAL ----------------
  subscribeRealtime(onChange) {
    if (!isFirebaseConfigured || !db || !auth?.currentUser) return () => {};
    let timer = null;
    const trigger = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => onChange(), 200);
    };

    const unsubBudgets = onSnapshot(collection(db, 'budgets'), trigger, (err) =>
      console.warn('Snapshot budgets:', err.code)
    );
    const unsubVouchers = onSnapshot(collection(db, 'vouchers'), trigger, (err) =>
      console.warn('Snapshot vouchers:', err.code)
    );

    return () => {
      if (timer) clearTimeout(timer);
      unsubBudgets();
      unsubVouchers();
    };
  },

  // ---------------- PRESUPUESTOS ----------------
  async getBudgets(month = '') {
    const user = requireAuth();
    const [allBudgets, allVouchers, settings] = await Promise.all([
      fetchAllBudgetsRaw(),
      fetchAllVouchersRaw(),
      fetchSettingsRaw()
    ]);

    const targetMonth = month ? normalizeMonth(month) : '';
    const filtered = targetMonth
      ? allBudgets.filter((b) => {
          const bMonth = normalizeMonth(b.month);
          return bMonth === targetMonth || bMonth === 'none';
        })
      : allBudgets;

    // Ordenar: principales primero, luego más recientes
    filtered.sort((a, b) => {
      if (Boolean(b.isMain) !== Boolean(a.isMain)) return b.isMain ? 1 : -1;
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });

    const enriched = filtered
      .map((b) => computeEnrichedBudget(b, user.uid, allVouchers, settings))
      .filter(Boolean);

    let activeId = settings.activeBudgetId || null;
    if (!activeId || !enriched.some((b) => b.id === activeId)) {
      activeId = enriched[0]?.id || null;
    }

    return {
      activeBudgetId: activeId,
      budgets: enriched
    };
  },

  async getBudget(id) {
    const user = requireAuth();
    const [snap, allVouchers, settings] = await Promise.all([
      getDoc(doc(db, 'budgets', id)),
      fetchAllVouchersRaw(),
      fetchSettingsRaw()
    ]);
    if (!snap.exists()) throw new Error('Presupuesto no encontrado');
    return computeEnrichedBudget({ id: snap.id, ...snap.data() }, user.uid, allVouchers, settings);
  },

  async setActiveBudget(budgetId) {
    const user = requireAuth();
    await setDoc(
      doc(db, 'settings', 'global'),
      { activeBudgetId: budgetId || null, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    await setDoc(
      doc(db, 'users', user.uid),
      { activeBudgetId: budgetId || null, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    return { success: true, activeBudgetId: budgetId };
  },

  async createBudget(payload) {
    const user = requireAuth();
    let categories = payload.categories;
    if (!Array.isArray(categories) || categories.length === 0) {
      categories = getCategoriesByTemplate(payload.template, payload.currency);
    }

    const id = generateId('bgt');
    const nowIso = new Date().toISOString();
    const newBudget = {
      id,
      name: (payload.name || 'Nuevo Presupuesto').trim(),
      month: payload.month ? normalizeMonth(payload.month) : 'none',
      currency: payload.currency || 'CRC',
      icon: payload.icon || 'Folder',
      incomeEstimate: Number(payload.incomeEstimate) || 0,
      nature: payload.nature || 'esencial',
      isMain: Boolean(payload.isMain),
      categories,
      shares: [],
      userId: user.uid,
      ownerEmail: user.email,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    await setDoc(doc(db, 'budgets', id), stripUndefined(newBudget));
    await this.setActiveBudget(id);

    const [allVouchers, settings] = await Promise.all([
      fetchAllVouchersRaw(),
      fetchSettingsRaw()
    ]);
    return computeEnrichedBudget(newBudget, user.uid, allVouchers, settings);
  },

  async updateBudget(id, payload) {
    const user = requireAuth();
    const ref = doc(db, 'budgets', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Presupuesto no encontrado');

    const budget = { id: snap.id, ...snap.data() };
    if (payload.name !== undefined) budget.name = payload.name;
    if (payload.month !== undefined) budget.month = normalizeMonth(payload.month);
    if (payload.currency !== undefined) budget.currency = payload.currency;
    if (payload.icon !== undefined) budget.icon = payload.icon;
    if (payload.incomeEstimate !== undefined) budget.incomeEstimate = Number(payload.incomeEstimate) || 0;
    if (payload.nature !== undefined) budget.nature = payload.nature;
    if (payload.isMain !== undefined) budget.isMain = Boolean(payload.isMain);
    if (payload.categories !== undefined) budget.categories = payload.categories;
    budget.updatedAt = new Date().toISOString();

    await setDoc(ref, stripUndefined(budget));
    const [allVouchers, settings] = await Promise.all([
      fetchAllVouchersRaw(),
      fetchSettingsRaw()
    ]);
    return computeEnrichedBudget(budget, user.uid, allVouchers, settings);
  },

  async deleteBudget(id) {
    requireAuth();
    await deleteDoc(doc(db, 'budgets', id));
    return { success: true };
  },

  async cloneBudget(id, targetMonth, newName) {
    const user = requireAuth();
    const snap = await getDoc(doc(db, 'budgets', id));
    if (!snap.exists()) throw new Error('Presupuesto origen no encontrado');
    const source = snap.data();

    const clonedId = generateId('bgt');
    const nowIso = new Date().toISOString();
    const cloned = {
      ...JSON.parse(JSON.stringify(source)),
      id: clonedId,
      month: targetMonth ? normalizeMonth(targetMonth) : source.month,
      name: (newName || `${source.name} (Copia)`).trim(),
      userId: user.uid,
      ownerEmail: user.email,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    await setDoc(doc(db, 'budgets', clonedId), stripUndefined(cloned));
    await this.setActiveBudget(clonedId);

    const [allVouchers, settings] = await Promise.all([
      fetchAllVouchersRaw(),
      fetchSettingsRaw()
    ]);
    return computeEnrichedBudget(cloned, user.uid, allVouchers, settings);
  },

  async shareBudget(id, email, role = 'editor') {
    const user = requireAuth();
    const ref = doc(db, 'budgets', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Presupuesto no encontrado');
    const budget = { id: snap.id, ...snap.data() };
    const shares = Array.isArray(budget.shares) ? [...budget.shares] : [];
    const normalized = String(email || '').trim().toLowerCase();
    if (normalized && !shares.some((s) => s.email === normalized)) {
      shares.push({ email: normalized, role });
    }
    budget.shares = shares;
    budget.updatedAt = new Date().toISOString();
    await setDoc(ref, stripUndefined(budget));
    const [allVouchers, settings] = await Promise.all([
      fetchAllVouchersRaw(),
      fetchSettingsRaw()
    ]);
    return computeEnrichedBudget(budget, user.uid, allVouchers, settings);
  },

  async unshareBudget(id, email) {
    const user = requireAuth();
    const ref = doc(db, 'budgets', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Presupuesto no encontrado');
    const budget = { id: snap.id, ...snap.data() };
    const normalized = String(email || '').trim().toLowerCase();
    budget.shares = (budget.shares || []).filter((s) => s.email !== normalized);
    budget.updatedAt = new Date().toISOString();
    await setDoc(ref, stripUndefined(budget));
    const [allVouchers, settings] = await Promise.all([
      fetchAllVouchersRaw(),
      fetchSettingsRaw()
    ]);
    return computeEnrichedBudget(budget, user.uid, allVouchers, settings);
  },

  // ---------------- CATEGORÍAS E ITEMS ----------------
  async addCategory(budgetId, name, icon = 'Folder') {
    const user = requireAuth();
    const ref = doc(db, 'budgets', budgetId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Presupuesto no encontrado');

    const budget = { id: snap.id, ...snap.data() };
    const categories = Array.isArray(budget.categories) ? [...budget.categories] : [];
    categories.push({
      id: generateId('cat'),
      name: (name || 'Nueva Categoría').trim(),
      icon: icon || 'Folder',
      items: []
    });
    budget.categories = categories;
    budget.updatedAt = new Date().toISOString();

    await setDoc(ref, stripUndefined(budget));
    const [allVouchers, settings] = await Promise.all([
      fetchAllVouchersRaw(),
      fetchSettingsRaw()
    ]);
    return computeEnrichedBudget(budget, user.uid, allVouchers, settings);
  },

  async deleteCategory(budgetId, catId) {
    const user = requireAuth();
    const ref = doc(db, 'budgets', budgetId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Presupuesto no encontrado');

    const budget = { id: snap.id, ...snap.data() };
    budget.categories = (budget.categories || []).filter((c) => c.id !== catId);
    budget.updatedAt = new Date().toISOString();

    await setDoc(ref, stripUndefined(budget));
    const [allVouchers, settings] = await Promise.all([
      fetchAllVouchersRaw(),
      fetchSettingsRaw()
    ]);
    return computeEnrichedBudget(budget, user.uid, allVouchers, settings);
  },

  async saveItem({ budgetId, categoryId, itemId, subcategoryId, name, budgeted, nature }) {
    const user = requireAuth();
    const targetItemId = subcategoryId || itemId;
    const ref = doc(db, 'budgets', budgetId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Presupuesto no encontrado');

    const budget = { id: snap.id, ...snap.data() };
    const categories = Array.isArray(budget.categories) ? [...budget.categories] : [];
    const catIdx = categories.findIndex((c) => c.id === categoryId);
    if (catIdx === -1) throw new Error('Categoría no encontrada');

    const cat = { ...categories[catIdx] };
    const items = Array.isArray(cat.items) ? [...cat.items] : [];
    const existingIdx = targetItemId ? items.findIndex((i) => i.id === targetItemId) : -1;

    if (existingIdx !== -1) {
      items[existingIdx] = {
        ...items[existingIdx],
        name: name !== undefined ? name : items[existingIdx].name,
        budgeted: budgeted !== undefined ? Number(budgeted) || 0 : items[existingIdx].budgeted,
        nature: nature !== undefined ? nature : items[existingIdx].nature || 'esencial'
      };
    } else {
      items.push({
        id: targetItemId || generateId('it'),
        name: name || 'Nueva Subcategoría',
        budgeted: Number(budgeted) || 0,
        nature: nature || 'esencial'
      });
    }

    cat.items = items;
    categories[catIdx] = cat;
    budget.categories = categories;
    budget.updatedAt = new Date().toISOString();

    await setDoc(ref, stripUndefined(budget));
    const [allVouchers, settings] = await Promise.all([
      fetchAllVouchersRaw(),
      fetchSettingsRaw()
    ]);
    return computeEnrichedBudget(budget, user.uid, allVouchers, settings);
  },

  async deleteItem(budgetId, categoryId, itemId) {
    const user = requireAuth();
    const ref = doc(db, 'budgets', budgetId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Presupuesto no encontrado');

    const budget = { id: snap.id, ...snap.data() };
    budget.categories = (budget.categories || []).map((c) => {
      if (c.id !== categoryId) return c;
      return {
        ...c,
        items: (c.items || []).filter((i) => i.id !== itemId)
      };
    });
    budget.updatedAt = new Date().toISOString();

    await setDoc(ref, stripUndefined(budget));
    const [allVouchers, settings] = await Promise.all([
      fetchAllVouchersRaw(),
      fetchSettingsRaw()
    ]);
    return computeEnrichedBudget(budget, user.uid, allVouchers, settings);
  },

  async saveSubcategory(params) {
    return this.saveItem(params);
  },

  async deleteSubcategory(budgetId, categoryId, subcategoryId) {
    return this.deleteItem(budgetId, categoryId, subcategoryId);
  },

  async updateIncome(budgetId, amount) {
    return this.updateBudget(budgetId, { incomeEstimate: Number(amount) || 0 });
  },

  // ---------------- GASTOS Y VOUCHERS ----------------
  async getVouchers(status = 'all', budgetId = '', month = '') {
    requireAuth();
    let vouchers = await fetchAllVouchersRaw();
    if (status && status !== 'all') {
      vouchers = vouchers.filter((v) => v.status === status);
    }
    if (budgetId) {
      vouchers = vouchers.filter((v) => v.budgetId === budgetId);
    }
    if (month) {
      const target = normalizeMonth(month);
      vouchers = vouchers.filter((v) => String(v.date || '').startsWith(target));
    }
    vouchers.sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')));
    return vouchers;
  },

  async getBudgetExpenses(budgetId) {
    requireAuth();
    const all = await fetchAllVouchersRaw();
    return all
      .filter((v) => v.budgetId === budgetId && v.status === 'classified')
      .sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')));
  },

  async addManualVoucher(payload) {
    const user = requireAuth();
    const id = generateId('vch');
    const nowIso = new Date().toISOString();
    const voucher = {
      id,
      budgetId: payload.targetBudgetId || payload.budgetId || null,
      userId: user.uid,
      amount: Number(payload.amount) || 0,
      currency: payload.currency || 'CRC',
      merchant: (payload.merchant || payload.customMerchant || payload.description || 'Gasto manual').trim(),
      description: (payload.description || payload.notes || payload.merchant || '').trim(),
      date: payload.date || nowIso.slice(0, 10),
      categoryId: payload.categoryId || null,
      itemId: payload.itemId || payload.subcategoryId || null,
      categoryName: payload.categoryName || '',
      itemName: payload.itemName || '',
      status: payload.categoryId ? 'classified' : 'pending',
      paymentMethod: payload.paymentMethod || payload.card || 'Manual',
      bank: payload.bank || '',
      reference: payload.reference || '',
      rawText: payload.rawText || '',
      createdAt: nowIso,
      updatedAt: nowIso
    };

    await setDoc(doc(db, 'vouchers', id), stripUndefined(voucher));
    return voucher;
  },

  async classifyVoucher(payload) {
    const user = requireAuth();
    const ref = doc(db, 'vouchers', payload.voucherId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Comprobante no encontrado');

    const voucher = { id: snap.id, ...snap.data() };
    voucher.budgetId = payload.budgetId;
    voucher.categoryId = payload.categoryId;
    voucher.itemId = payload.itemId || null;
    voucher.status = 'classified';
    voucher.updatedAt = new Date().toISOString();

    if (payload.budgetId) {
      const bSnap = await getDoc(doc(db, 'budgets', payload.budgetId));
      if (bSnap.exists()) {
        const budget = bSnap.data();
        const cat = (budget.categories || []).find((c) => c.id === payload.categoryId);
        if (cat) {
          voucher.categoryName = cat.name;
          const it = (cat.items || []).find((i) => i.id === payload.itemId);
          if (it) voucher.itemName = it.name;
        }
      }
    }

    await setDoc(ref, stripUndefined(voucher));

    if (payload.createRule && payload.ruleKeyword) {
      await this.addRule({
        userId: user.uid,
        keyword: String(payload.ruleKeyword).trim().toLowerCase(),
        budgetId: payload.budgetId,
        categoryId: payload.categoryId,
        itemId: payload.itemId || null
      });
    }

    return voucher;
  },

  async updateExpense(voucherId, data) {
    requireAuth();
    const ref = doc(db, 'vouchers', voucherId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Gasto no encontrado');

    const existing = { id: snap.id, ...snap.data() };
    const updated = {
      ...existing,
      ...data,
      amount: data.amount !== undefined ? Number(data.amount) || 0 : existing.amount,
      itemId: data.itemId || data.subcategoryId || existing.itemId,
      budgetId: data.targetBudgetId || data.budgetId || existing.budgetId,
      updatedAt: new Date().toISOString()
    };

    if (updated.budgetId && updated.categoryId) {
      const bSnap = await getDoc(doc(db, 'budgets', updated.budgetId));
      if (bSnap.exists()) {
        const budget = bSnap.data();
        const cat = (budget.categories || []).find((c) => c.id === updated.categoryId);
        if (cat) {
          updated.categoryName = cat.name;
          const it = (cat.items || []).find((i) => i.id === updated.itemId);
          if (it) updated.itemName = it.name;
        }
      }
    }

    await setDoc(ref, stripUndefined(updated));
    return updated;
  },

  async dismissVoucher(voucherId) {
    requireAuth();
    const ref = doc(db, 'vouchers', voucherId);
    await setDoc(ref, { status: 'dismissed', updatedAt: new Date().toISOString() }, { merge: true });
    return { success: true };
  },

  async deleteVoucher(voucherId) {
    requireAuth();
    await deleteDoc(doc(db, 'vouchers', voucherId));
    return { success: true };
  },

  async deleteExpense(voucherId) {
    return this.deleteVoucher(voucherId);
  },

  async getExpenseSuggestion({ merchant }) {
    try {
      requireAuth();
      if (!merchant) return { success: true, hasSuggestion: false, suggestion: null };
      const rules = await fetchAllRulesRaw();
      const needle = String(merchant).trim().toLowerCase();
      const matched = rules.find((r) => r.keyword && needle.includes(String(r.keyword).toLowerCase()));
      if (!matched) return { success: true, hasSuggestion: false, suggestion: null };
      return {
        success: true,
        hasSuggestion: true,
        suggestion: {
          budgetId: matched.budgetId,
          categoryId: matched.categoryId,
          itemId: matched.itemId
        }
      };
    } catch (e) {
      return { success: false, hasSuggestion: false, suggestion: null };
    }
  },

  // ---------------- REGLAS ----------------
  async getRules() {
    requireAuth();
    return fetchAllRulesRaw();
  },

  async addRule(rule) {
    const user = requireAuth();
    const id = rule.id || generateId('rul');
    const newRule = {
      id,
      userId: user.uid,
      keyword: String(rule.keyword || '').trim().toLowerCase(),
      budgetId: rule.budgetId || null,
      categoryId: rule.categoryId || null,
      itemId: rule.itemId || null,
      createdAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'rules', id), stripUndefined(newRule));
    return newRule;
  },

  async deleteRule(ruleId) {
    requireAuth();
    await deleteDoc(doc(db, 'rules', ruleId));
    return { success: true };
  },

  // ---------------- AJUSTES Y COMPATIBILIDAD ----------------
  async getSettings() {
    requireAuth();
    return fetchSettingsRaw();
  },

  async getEmailFilters() {
    const s = await this.getSettings();
    return s.emailFilters || { allowedSenders: [], subjectKeywords: [] };
  },

  async saveEmailFilters(filters) {
    requireAuth();
    await setDoc(
      doc(db, 'settings', 'global'),
      { emailFilters: filters, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    return filters;
  },

  async addAllowedSender(sender) {
    const filters = await this.getEmailFilters();
    const allowedSenders = Array.from(new Set([...(filters.allowedSenders || []), sender]));
    return this.saveEmailFilters({ ...filters, allowedSenders });
  },

  async removeAllowedSender(sender) {
    const filters = await this.getEmailFilters();
    const allowedSenders = (filters.allowedSenders || []).filter((s) => s !== sender);
    return this.saveEmailFilters({ ...filters, allowedSenders });
  },

  async addSubjectKeyword(keyword) {
    const filters = await this.getEmailFilters();
    const subjectKeywords = Array.from(new Set([...(filters.subjectKeywords || []), keyword]));
    return this.saveEmailFilters({ ...filters, subjectKeywords });
  },

  async removeSubjectKeyword(keyword) {
    const filters = await this.getEmailFilters();
    const subjectKeywords = (filters.subjectKeywords || []).filter((k) => k !== keyword);
    return this.saveEmailFilters({ ...filters, subjectKeywords });
  },

  async getFamilyMembers() {
    requireAuth();
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  async syncEmail() {
    return { success: false, message: 'Sincronización automática de correo no está activa en modo estático.' };
  },

  async seedDemoVouchers() {
    return { success: true };
  },

  async regenerateToken() {
    return { token: '' };
  }
};
