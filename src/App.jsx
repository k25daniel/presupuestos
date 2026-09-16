import React, { useState, useEffect, useCallback } from 'react';
import { api } from './services/api';
import { Navbar } from './components/Navbar';
import { BudgetStoriesBar } from './components/BudgetStoriesBar';
import { BudgetTabs } from './components/BudgetTabs';
import { BudgetSummaryCards } from './components/BudgetSummaryCards';
import { BudgetTable } from './components/BudgetTable';
import { VouchersInbox } from './components/VouchersInbox';
import { RulesManagerModal } from './components/RulesManagerModal';
import { ConnectSourcesModal } from './components/ConnectSourcesModal';
import { CreateBudgetModal } from './components/CreateBudgetModal';
import { AddExpenseModal } from './components/AddExpenseModal';
import { ShareBudgetModal } from './components/ShareBudgetModal';
import { ExpenseHistoryModal } from './components/ExpenseHistoryModal';
import { CloneBudgetModal } from './components/CloneBudgetModal';
import { LoginScreen } from './components/LoginScreen';
import { ChangePinModal } from './components/ChangePinModal';
import { ProfileCustomizationModal } from './components/ProfileCustomizationModal';
import { useTheme } from './hooks/useTheme';
import { Loader2, Wallet, Plus, Copy, Sparkles, Receipt } from 'lucide-react';

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

function getPreviousMonth(monthStr) {
  if (!monthStr) return '';
  const [y, m] = monthStr.split('-').map(Number);
  const prevDate = new Date(y, m - 2, 1);
  return `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthStr) {
  if (!monthStr) return '';
  const [y, m] = monthStr.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function App() {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const [budgets, setBudgets] = useState([]);
  const [activeBudgetId, setActiveBudgetId] = useState('');
  const [vouchers, setVouchers] = useState([]);
  const [rules, setRules] = useState([]);
  const [settings, setSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [prevMonthBudgets, setPrevMonthBudgets] = useState([]);

  // Estado de Autenticación de Usuario (Gmail)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('budget_app_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [authChecking, setAuthChecking] = useState(true);

  // Modales
  const [showCreateBudgetModal, setShowCreateBudgetModal] = useState(false);
  const [showShareBudgetModal, setShowShareBudgetModal] = useState(false);
  const [showExpenseHistoryModal, setShowExpenseHistoryModal] = useState(false);
  const [showCloneBudgetModal, setShowCloneBudgetModal] = useState(false);
  const [showConnectSourcesModal, setShowConnectSourcesModal] = useState(false);
  const [showVouchersModal, setShowVouchersModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [initialExpenseData, setInitialExpenseData] = useState(null);
  const [showChangePinModal, setShowChangePinModal] = useState(false);
  const [showProfileCustomizationModal, setShowProfileCustomizationModal] = useState(false);

  const themeState = useTheme(currentUser, setCurrentUser);

  // Carga de datos
  const loadData = useCallback(async () => {
    try {
      const [budgetsRes, vouchersRes, rulesRes, settingsRes] = await Promise.all([
        api.getBudgets(currentMonth),
        api.getVouchers('all', '', currentMonth),
        api.getRules(),
        api.getSettings()
      ]);

      const currentList = budgetsRes.budgets || [];
      setBudgets(currentList);
      const defaultId = budgetsRes.activeBudgetId || currentList[0]?.id;
      setActiveBudgetId(prev => prev && currentList.some(b => b.id === prev) ? prev : defaultId);
      setVouchers(vouchersRes);
      setRules(rulesRes);
      setSettings(settingsRes);

      // Si no hay presupuestos en este mes, cargar el mes anterior para ofrecer duplicación
      if (currentList.length === 0) {
        try {
          const prevMonth = getPreviousMonth(currentMonth);
          const prevRes = await api.getBudgets(prevMonth);
          setPrevMonthBudgets(prevRes.budgets || []);
        } catch (e) {
          setPrevMonthBudgets([]);
        }
      } else {
        setPrevMonthBudgets([]);
      }
    } catch (err) {
      console.error('Error cargando presupuestos:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentMonth]);

  useEffect(() => {
    async function checkAuth() {
      try {
        const user = await api.getCurrentUser();
        if (user) {
          setCurrentUser(user);
        } else {
          setCurrentUser(null);
        }
      } catch (err) {
        console.warn('Error verificando usuario activo:', err);
        setCurrentUser(null);
      } finally {
        setAuthChecking(false);
      }
    }
    checkAuth();

    const handleExpired = () => {
      setCurrentUser(null);
    };
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, []);

  // Detección de parámetros de URL desde Atajos de Apple (iOS Shortcuts)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const searchParams = new URLSearchParams(window.location.search);
    const hasShortcutTrigger = 
      searchParams.get('shortcut') || 
      searchParams.get('addExpense') || 
      searchParams.get('nuevoGasto') || 
      searchParams.get('amount') || 
      searchParams.get('monto') || 
      searchParams.get('merchant') || 
      searchParams.get('comercio');

    if (hasShortcutTrigger) {
      setInitialExpenseData({
        amount: searchParams.get('amount') || searchParams.get('monto') || '',
        merchant: searchParams.get('merchant') || searchParams.get('comercio') || '',
        card: searchParams.get('card') || searchParams.get('tarjeta') || '',
        currency: searchParams.get('currency') || searchParams.get('moneda') || ''
      });
      setShowAddExpenseModal(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadData();
    }
  }, [loadData, currentUser]);

  // Sincronización en tiempo real: sondeo periódico cada 7s cuando la pestaña está visible
  useEffect(() => {
    if (!currentUser) return;
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadData();
      }
    }, 7000);
    return () => clearInterval(interval);
  }, [currentUser, loadData]);

  // Sincronización inmediata al reenfocar la ventana del navegador
  useEffect(() => {
    if (!currentUser) return;
    const handleFocus = () => {
      loadData();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [currentUser, loadData]);

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    loadData();
  };

  const handleLogout = async () => {
    await api.logout();
    setCurrentUser(null);
  };

  const handleSwitchUser = () => {
    setCurrentUser(null);
  };

  const activeBudget = budgets.find(b => b.id === activeBudgetId) || budgets[0];

  // Manejadores de Presupuestos
  const handleSelectBudget = (id) => {
    setActiveBudgetId(id);
    api.setActiveBudget(id).catch(console.error);
  };

  const handleCreateBudget = async (payload) => {
    setIsLoading(true);
    try {
      const created = await api.createBudget(payload);
      await loadData();
      setActiveBudgetId(created.id);
    } catch (err) {
      alert('Error creando presupuesto: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteBudget = async (id) => {
    try {
      await api.deleteBudget(id);
      await loadData();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleCloneBudget = async (targetMonth, newName) => {
    if (!activeBudget) return;
    try {
      setIsLoading(true);
      const cloned = await api.cloneBudget(activeBudget.id, targetMonth, newName);
      if (targetMonth && targetMonth !== currentMonth) {
        setCurrentMonth(targetMonth);
      } else {
        await loadData();
      }
      setActiveBudgetId(cloned.id);
    } catch (err) {
      alert('Error duplicando presupuesto: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloneFromPreviousMonth = async (sourceBudgetId, sourceName) => {
    try {
      setIsLoading(true);
      const cloned = await api.cloneBudget(sourceBudgetId, currentMonth, sourceName);
      await loadData();
      setActiveBudgetId(cloned.id);
    } catch (err) {
      alert('Error al duplicar presupuesto: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShareBudget = async (budgetId, targetEmail, role) => {
    const updated = await api.shareBudget(budgetId, targetEmail, role);
    await loadData();
    return updated;
  };

  const handleUnshareBudget = async (budgetId, targetEmail) => {
    const updated = await api.unshareBudget(budgetId, targetEmail);
    await loadData();
    return updated;
  };

  // Manejo de Subcategorías y Categorías dentro del presupuesto activo
  const handleAddItem = async (payload) => {
    if (!activeBudget) return;
    try {
      await api.saveItem({
        budgetId: activeBudget.id,
        ...payload
      });
      await loadData();
    } catch (err) {
      alert('Error guardando subcategoría: ' + err.message);
    }
  };

  const handleUpdateItem = async (payload) => {
    if (!activeBudget) return;
    try {
      await api.saveItem({
        budgetId: activeBudget.id,
        ...payload
      });
      await loadData();
    } catch (err) {
      alert('Error actualizando subcategoría: ' + err.message);
    }
  };

  const handleDeleteItem = async (payload) => {
    if (!activeBudget) return;
    try {
      await api.deleteItem(activeBudget.id, payload.categoryId, payload.itemId);
      await loadData();
    } catch (err) {
      alert('Error eliminando subcategoría: ' + err.message);
    }
  };

  const handleAddCategory = async (payload) => {
    if (!activeBudget) return;
    try {
      await api.addCategory(activeBudget.id, payload.name, payload.icon);
      await loadData();
    } catch (err) {
      alert('Error creando categoría: ' + err.message);
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    if (!activeBudget) return;
    try {
      await api.deleteCategory(activeBudget.id, categoryId);
      await loadData();
    } catch (err) {
      alert('Error eliminando categoría: ' + err.message);
    }
  };

  const handleUpdateIncome = async (amount) => {
    if (!activeBudget) return;
    try {
      await api.updateIncome(activeBudget.id, amount);
      await loadData();
    } catch (err) {
      alert('Error actualizando meta: ' + err.message);
    }
  };

  // Manejadores de Vouchers
  const handleClassifyVoucher = async (payload) => {
    await api.classifyVoucher(payload);
    await loadData();
  };

  const handleDismissVoucher = async (voucherId) => {
    await api.dismissVoucher(voucherId);
    await loadData();
  };

  const handleDeleteVoucher = async (voucherId) => {
    await api.deleteVoucher(voucherId);
    await loadData();
  };

  const handleSyncEmail = async () => {
    const res = await api.syncEmail();
    await loadData();
    return res;
  };

  const handleSeedDemo = async () => {
    await api.seedDemoVouchers();
    await loadData();
    setShowConnectSourcesModal(false);
    setShowVouchersModal(true);
  };

  const handlePasteManualVoucher = async (payload) => {
    await api.addManualVoucher({
      ...payload,
      targetBudgetId: activeBudget?.id
    });
    await loadData();
  };

  const handleAddManualExpense = async (payload) => {
    const created = await api.addManualVoucher({
      ...payload,
      targetBudgetId: payload.targetBudgetId || payload.budgetId || activeBudget?.id
    });
    if (created) {
      await api.classifyVoucher({
        voucherId: created.id,
        budgetId: payload.targetBudgetId || payload.budgetId || activeBudget?.id,
        categoryId: payload.categoryId,
        itemId: payload.itemId || payload.subcategoryId,
        createRule: Boolean(payload.createRule),
        ruleKeyword: payload.merchant || payload.customMerchant
      });
      await loadData();
    }
  };

  // Reglas
  const handleAddRule = async (rule) => {
    await api.addRule(rule);
    const updated = await api.getRules();
    setRules(updated);
  };

  const handleDeleteRule = async (ruleId) => {
    await api.deleteRule(ruleId);
    const updated = await api.getRules();
    setRules(updated);
  };

  if (authChecking) {
    return (
      <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-emerald)' }}>
        <Loader2 className="animate-spin" size={40} />
      </div>
    );
  }

  // Si no está autenticado, mostrar pantalla de Login con Gmail
  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  if (isLoading && budgets.length === 0) {
    return (
      <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-emerald)' }}>
        <Loader2 className="animate-spin" size={40} />
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Barra de Navegación con Selector Dinámico de Presupuestos y Perfil */}
      <Navbar
        currentMonth={currentMonth}
        onMonthChange={setCurrentMonth}
        budgets={budgets}
        activeBudgetId={activeBudgetId}
        onSelectBudget={handleSelectBudget}
        onOpenCreateBudget={() => setShowCreateBudgetModal(true)}
        onOpenCloneBudget={() => setShowCloneBudgetModal(true)}
        onOpenAddExpense={() => setShowAddExpenseModal(true)}
        onOpenShareBudget={() => setShowShareBudgetModal(true)}
        onOpenExpenseHistory={() => setShowExpenseHistoryModal(true)}
        onOpenConnectSources={() => setShowConnectSourcesModal(true)}
        currentUser={currentUser}
        onOpenChangePin={() => setShowChangePinModal(true)}
        onOpenProfileCustomization={() => setShowProfileCustomizationModal(true)}
        onLogout={handleLogout}
        onSwitchUser={handleSwitchUser}
      />

      {/* Historias visuales de Presupuestos (Estilo Instagram / WhatsApp) */}
      <BudgetStoriesBar
        budgets={budgets}
        activeBudgetId={activeBudgetId}
        onSelectBudget={handleSelectBudget}
        onOpenCreateBudget={() => setShowCreateBudgetModal(true)}
      />

      {/* Pestañas de Presupuestos Activos */}
      <BudgetTabs
        budgets={budgets}
        activeBudgetId={activeBudgetId}
        onSelectBudget={handleSelectBudget}
        onOpenCreateBudget={() => setShowCreateBudgetModal(true)}
        onDeleteBudget={handleDeleteBudget}
      />

      {/* Contenido Principal: Tarjetas y Tabla si hay presupuestos, o pantalla de bienvenida/duplicar si está vacío */}
      {budgets.length === 0 ? (
        prevMonthBudgets.length > 0 ? (
          <div className="glass-panel" style={{ textAlign: 'center', padding: '48px 24px', margin: '24px 0', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 'var(--radius-lg)' }}>
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '18px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(99, 102, 241, 0.25))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-emerald)',
              margin: '0 auto 16px auto'
            }}>
              <Copy size={28} />
            </div>
            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
              ¿Duplicar presupuesto de {formatMonthLabel(getPreviousMonth(currentMonth))}?
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', maxWidth: '520px', margin: '0 auto 24px auto', lineHeight: 1.5 }}>
              No tienes ningún presupuesto configurado para {formatMonthLabel(currentMonth)}. Puedes duplicar tu presupuesto anterior con todas sus categorías, límites y colaboradores intactos (iniciando gastos en ₡0).
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {prevMonthBudgets.map(pb => (
                <button
                  key={pb.id}
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleCloneFromPreviousMonth(pb.id, pb.name)}
                  style={{ padding: '12px 22px', fontSize: '0.95rem', gap: '8px' }}
                >
                  <Sparkles size={17} />
                  <span>Duplicar "{pb.name}" para este mes</span>
                </button>
              ))}
            </div>
            <div style={{ marginTop: '20px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowCreateBudgetModal(true)}
                style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}
              >
                + O crear un presupuesto nuevo en blanco
              </button>
            </div>
          </div>
        ) : (
          <div className="glass-panel" style={{ textAlign: 'center', padding: '60px 24px', margin: '24px 0', border: '1px dashed rgba(16, 185, 129, 0.3)', borderRadius: 'var(--radius-lg)' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '20px',
              background: 'rgba(16, 185, 129, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-emerald)',
              margin: '0 auto 16px auto'
            }}>
              <Wallet size={32} />
            </div>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
              No tienes ningún presupuesto activo
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 24px auto', lineHeight: 1.5 }}>
              Empieza completamente en blanco creando tu presupuesto familiar o personal para este mes.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowCreateBudgetModal(true)}
              style={{ padding: '12px 24px', fontSize: '0.95rem', gap: '8px' }}
            >
              <Plus size={18} />
              <span>Crear Mi Primer Presupuesto</span>
            </button>
          </div>
        )
      ) : (
        <>
          {/* Tarjetas KPI y Visuales de Resumen del Presupuesto Activo */}
          <BudgetSummaryCards
            budget={activeBudget}
            allBudgets={budgets}
            onUpdateIncome={handleUpdateIncome}
            onOpenExpenseHistory={() => setShowExpenseHistoryModal(true)}
          />

          {/* Tabla de Categorías y Subcategorías del Presupuesto Activo */}
          <BudgetTable
            budget={activeBudget}
            currentMonth={currentMonth}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
            onAddItem={handleAddItem}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
            onCloneBudget={handleCloneBudget}
            onOpenShareBudget={() => setShowShareBudgetModal(true)}
            onOpenCloneBudget={() => setShowCloneBudgetModal(true)}
            onExpenseDeleted={loadData}
            currentUser={currentUser}
          />
        </>
      )}

      {/* MODAL HISTORIAL DE GASTOS */}
      {showExpenseHistoryModal && (
        <ExpenseHistoryModal
          budget={activeBudget}
          currentUser={currentUser}
          onClose={() => setShowExpenseHistoryModal(false)}
          onExpenseDeleted={loadData}
        />
      )}

      {/* MODAL DUPLICAR PRESUPUESTO */}
      {showCloneBudgetModal && (
        <CloneBudgetModal
          budget={activeBudget}
          currentMonth={currentMonth}
          onClose={() => setShowCloneBudgetModal(false)}
          onClone={handleCloneBudget}
        />
      )}

      {/* MODAL CREAR NUEVO PRESUPUESTO */}
      {showCreateBudgetModal && (
        <CreateBudgetModal
          currentMonth={currentMonth}
          onClose={() => setShowCreateBudgetModal(false)}
          onCreateBudget={handleCreateBudget}
        />
      )}

      {/* MODAL COMPARTIR PRESUPUESTO */}
      {showShareBudgetModal && (
        <ShareBudgetModal
          budget={activeBudget}
          currentUser={currentUser}
          onClose={() => setShowShareBudgetModal(false)}
          onShare={handleShareBudget}
          onUnshare={handleUnshareBudget}
        />
      )}

      {/* MODAL CONECTAR APPLE PAY / CORREO IMAP / PEGAR */}
      {showConnectSourcesModal && (
        <ConnectSourcesModal
          onClose={() => setShowConnectSourcesModal(false)}
          settings={settings}
          onSaveEmailConfig={api.saveEmailConfig}
          onTestEmailConfig={api.testEmailConfig}
          onSyncEmail={api.syncEmail}
          onPasteManualVoucher={handlePasteManualVoucher}
          onSeedDemo={handleSeedDemo}
        />
      )}

      {/* BANDEJA DE VOUCHERS */}
      {showVouchersModal && (
        <VouchersInbox
          vouchers={vouchers}
          budgets={budgets}
          activeBudgetId={activeBudgetId}
          onClose={() => setShowVouchersModal(false)}
          onClassifyVoucher={handleClassifyVoucher}
          onDismissVoucher={handleDismissVoucher}
          onDeleteVoucher={handleDeleteVoucher}
          onSyncEmail={handleSyncEmail}
          onSeedDemo={handleSeedDemo}
          onOpenConnectSources={() => {
            setShowVouchersModal(false);
            setShowConnectSourcesModal(true);
          }}
        />
      )}

      {/* MODAL REGLAS */}
      {showRulesModal && (
        <RulesManagerModal
          rules={rules}
          budgets={budgets}
          activeBudgetId={activeBudgetId}
          onClose={() => setShowRulesModal(false)}
          onAddRule={handleAddRule}
          onDeleteRule={handleDeleteRule}
        />
      )}

      {/* MODAL NUEVO GASTO MANUAL / ATAJOS DE APPLE */}
      {showAddExpenseModal && (
        <AddExpenseModal
          budgets={budgets}
          activeBudgetId={activeBudgetId}
          currentMonth={currentMonth}
          initialData={initialExpenseData}
          onClose={() => {
            setShowAddExpenseModal(false);
            setInitialExpenseData(null);
          }}
          onAddManualExpense={handleAddManualExpense}
        />
      )}

      {/* MODAL CAMBIAR PIN */}
      {showChangePinModal && (
        <ChangePinModal onClose={() => setShowChangePinModal(false)} />
      )}

      {/* MODAL PERSONALIZACIÓN DE PERFIL Y TEMA */}
      {showProfileCustomizationModal && (
        <ProfileCustomizationModal
          currentUser={currentUser}
          themeState={themeState}
          onClose={() => setShowProfileCustomizationModal(false)}
          onOpenChangePin={() => setShowChangePinModal(true)}
          onLogout={handleLogout}
          onUserUpdated={setCurrentUser}
        />
      )}

      {/* BARRA FLOTANTE RÁPIDA PARA CELULARES (Acceso con el pulgar) */}
      <div 
        className="mobile-only-row"
        style={{
          position: 'fixed',
          bottom: '14px',
          left: '14px',
          right: '14px',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          maxWidth: '440px',
          margin: '0 auto',
          background: 'var(--bg-glass)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          padding: '6px 8px',
          borderRadius: 'var(--radius-full)',
          border: '1px solid var(--border-subtle)',
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
        }}
      >
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowAddExpenseModal(true)}
          style={{ flex: 1.4, height: '44px', borderRadius: 'var(--radius-full)', fontSize: '0.88rem' }}
        >
          <Plus size={18} />
          <span>+ Nuevo Gasto</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setShowExpenseHistoryModal(true)}
          style={{ flex: 1, height: '44px', borderRadius: 'var(--radius-full)', fontSize: '0.84rem' }}
        >
          <Receipt size={16} style={{ color: 'var(--accent-color)' }} />
          <span>Historial</span>
        </button>
      </div>
    </div>
  );
}

export default App;
