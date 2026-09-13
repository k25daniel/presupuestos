import React, { useState, useEffect, useCallback } from 'react';
import { api } from './services/api';
import { Navbar } from './components/Navbar';
import { BudgetTabs } from './components/BudgetTabs';
import { BudgetSummaryCards } from './components/BudgetSummaryCards';
import { BudgetTable } from './components/BudgetTable';
import { VouchersInbox } from './components/VouchersInbox';
import { RulesManagerModal } from './components/RulesManagerModal';
import { ConnectSourcesModal } from './components/ConnectSourcesModal';
import { CreateBudgetModal } from './components/CreateBudgetModal';
import { AddExpenseModal } from './components/AddExpenseModal';
import { LoginScreen } from './components/LoginScreen';
import { ChangePinModal } from './components/ChangePinModal';
import { Loader2, Wallet, Plus } from 'lucide-react';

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
  const [showConnectSourcesModal, setShowConnectSourcesModal] = useState(false);
  const [showVouchersModal, setShowVouchersModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [showChangePinModal, setShowChangePinModal] = useState(false);

  // Carga de datos
  const loadData = useCallback(async () => {
    try {
      const [budgetsRes, vouchersRes, rulesRes, settingsRes] = await Promise.all([
        api.getBudgets(currentMonth),
        api.getVouchers('all', '', currentMonth),
        api.getRules(),
        api.getSettings()
      ]);

      setBudgets(budgetsRes.budgets || []);
      const defaultId = budgetsRes.activeBudgetId || budgetsRes.budgets[0]?.id;
      setActiveBudgetId(prev => prev && budgetsRes.budgets.some(b => b.id === prev) ? prev : defaultId);
      setVouchers(vouchersRes);
      setRules(rulesRes);
      setSettings(settingsRes);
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

  useEffect(() => {
    if (currentUser) {
      loadData();
    }
  }, [loadData, currentUser]);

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
      const cloned = await api.cloneBudget(activeBudget.id, targetMonth, newName);
      await loadData();
      setActiveBudgetId(cloned.id);
      alert(`✓ Presupuesto duplicado como "${cloned.name}"`);
    } catch (err) {
      alert('Error duplicando presupuesto: ' + err.message);
    }
  };

  // Manejo de Partidas y Categorías dentro del presupuesto activo
  const handleAddItem = async (payload) => {
    if (!activeBudget) return;
    try {
      await api.saveItem({
        budgetId: activeBudget.id,
        ...payload
      });
      await loadData();
    } catch (err) {
      alert('Error guardando partida: ' + err.message);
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
      alert('Error actualizando partida: ' + err.message);
    }
  };

  const handleDeleteItem = async (payload) => {
    if (!activeBudget) return;
    try {
      await api.deleteItem(activeBudget.id, payload.categoryId, payload.itemId);
      await loadData();
    } catch (err) {
      alert('Error eliminando partida: ' + err.message);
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
    const created = await api.addManualVoucher(payload);
    if (created) {
      await api.classifyVoucher({
        voucherId: created.id,
        budgetId: payload.targetBudgetId,
        categoryId: payload.categoryId,
        itemId: payload.itemId,
        createRule: false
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

  const pendingVouchers = vouchers.filter(v => v.status === 'pending');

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
        pendingVouchersCount={pendingVouchers.length}
        onOpenVouchers={() => setShowVouchersModal(true)}
        onOpenRules={() => setShowRulesModal(true)}
        onOpenConnectSources={() => setShowConnectSourcesModal(true)}
        onOpenAddExpense={() => setShowAddExpenseModal(true)}
        currentUser={currentUser}
        onOpenChangePin={() => setShowChangePinModal(true)}
        onLogout={handleLogout}
        onSwitchUser={handleSwitchUser}
      />

      {/* Pestañas de Presupuestos Activos (Sin vista consolidada) */}
      <BudgetTabs
        budgets={budgets}
        activeBudgetId={activeBudgetId}
        onSelectBudget={handleSelectBudget}
        onOpenCreateBudget={() => setShowCreateBudgetModal(true)}
        onDeleteBudget={handleDeleteBudget}
      />

      {/* Banner de Notificación de Comprobantes Pendientes */}
      {pendingVouchers.length > 0 && (
        <div
          style={{
            marginBottom: '24px',
            padding: '16px 22px',
            background: 'linear-gradient(90deg, rgba(99, 102, 241, 0.18) 0%, rgba(16, 185, 129, 0.18) 100%)',
            border: '1px solid rgba(99, 102, 241, 0.4)',
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            boxShadow: '0 4px 20px rgba(99, 102, 241, 0.12)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '1rem',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)'
            }}>
              {pendingVouchers.length}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#f8fafc' }}>
                {pendingVouchers.length === 1 
                  ? `Voucher digital capturado: "${pendingVouchers[0].merchant}" (${pendingVouchers[0].currency === 'USD' ? '$' : '₡'} ${pendingVouchers[0].amount.toLocaleString('es-CR')})`
                  : `Tienes ${pendingVouchers.length} nuevos comprobantes digitales capturados listos para revisar`}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                Verifica los datos extraídos automáticamente del correo o Apple Pay y cárgalos a tu presupuesto con un clic.
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowVouchersModal(true)}
            style={{ padding: '9px 18px', gap: '8px', fontSize: '0.88rem' }}
          >
            <span>Verificar y Cargar Gastos</span>
            <span style={{ background: 'rgba(255,255,255,0.25)', padding: '1px 7px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 800 }}>
              {pendingVouchers.length}
            </span>
          </button>
        </div>
      )}

      {/* Contenido Principal: Tarjetas y Tabla si hay presupuestos, o pantalla de bienvenida si está vacío */}
      {budgets.length === 0 ? (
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
      ) : (
        <>
          {/* Tarjetas KPI de Resumen del Presupuesto Activo */}
          <BudgetSummaryCards
            budget={activeBudget}
            onUpdateIncome={handleUpdateIncome}
          />

          {/* Tabla de Categorías y Partidas del Presupuesto Activo */}
          <BudgetTable
            budget={activeBudget}
            currentMonth={currentMonth}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
            onAddItem={handleAddItem}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
            onCloneBudget={handleCloneBudget}
          />
        </>
      )}

      {/* MODAL CREAR NUEVO PRESUPUESTO */}
      {showCreateBudgetModal && (
        <CreateBudgetModal
          currentMonth={currentMonth}
          onClose={() => setShowCreateBudgetModal(false)}
          onCreateBudget={handleCreateBudget}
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

      {/* MODAL NUEVO GASTO MANUAL */}
      {showAddExpenseModal && (
        <AddExpenseModal
          budgets={budgets}
          activeBudgetId={activeBudgetId}
          currentMonth={currentMonth}
          onClose={() => setShowAddExpenseModal(false)}
          onAddManualExpense={handleAddManualExpense}
        />
      )}

      {/* MODAL CAMBIAR PIN */}
      {showChangePinModal && (
        <ChangePinModal onClose={() => setShowChangePinModal(false)} />
      )}
    </div>
  );
}

export default App;
