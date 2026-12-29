import React, { useState, useEffect, useCallback } from 'react';
import { api } from './services/api';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { Navbar } from './components/Navbar';
import { BudgetTabs } from './components/BudgetTabs';
import { BudgetSummaryCards } from './components/BudgetSummaryCards';
import { BudgetTable } from './components/BudgetTable';
import { CreateBudgetModal } from './components/CreateBudgetModal';
import { ShareBudgetModal } from './components/ShareBudgetModal';
import { CloneBudgetModal } from './components/CloneBudgetModal';
import { LoginScreen } from './components/LoginScreen';
import { ProfileCustomizationModal } from './components/ProfileCustomizationModal';
import { useTheme } from './hooks/useTheme';
import { Loader2, Wallet, Plus, Copy, Sparkles } from 'lucide-react';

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
  const [isLoading, setIsLoading] = useState(true);
  const [prevMonthBudgets, setPrevMonthBudgets] = useState([]);

  // Estado de Autenticación con Firebase Google Sign-In
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState('');

  // Modales
  const [showCreateBudgetModal, setShowCreateBudgetModal] = useState(false);
  const [showShareBudgetModal, setShowShareBudgetModal] = useState(false);
  const [showCloneBudgetModal, setShowCloneBudgetModal] = useState(false);
  const [showProfileCustomizationModal, setShowProfileCustomizationModal] = useState(false);

  const themeState = useTheme(currentUser, setCurrentUser);

  // Carga de datos
  const loadData = useCallback(async () => {
    try {
      const budgetsRes = await api.getBudgets(currentMonth);
      const currentList = budgetsRes.budgets || [];
      setBudgets(currentList);
      const defaultId = budgetsRes.activeBudgetId || currentList[0]?.id;
      setActiveBudgetId(prev => prev && currentList.some(b => b.id === prev) ? prev : defaultId);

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

  // Escuchar sesión persistida de Firebase Authentication
  useEffect(() => {
    const unsubscribe = api.subscribeAuth(
      (user) => {
        setCurrentUser(user);
        setAuthChecking(false);
        if (user) {
          setAuthError('');
        }
      },
      (errMessage) => {
        setAuthError(errMessage);
        setAuthChecking(false);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadData();
    }
  }, [loadData, currentUser]);

  // Sincronización en tiempo real mediante Cloud Firestore
  useEffect(() => {
    if (!currentUser) return;
    const unsubscribe = api.subscribeRealtime(() => {
      loadData();
    });
    return () => unsubscribe();
  }, [currentUser, loadData]);

  const handleLoginSuccess = (user) => {
    setAuthError('');
    setCurrentUser(user);
  };

  const handleLogout = async () => {
    await api.logout();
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
      if (created && created.id) {
        setActiveBudgetId(created.id);
        await api.setActiveBudget(created.id).catch(console.error);
      }
      await loadData();
      if (created && created.id) {
        setActiveBudgetId(created.id);
      }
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
      alert('Error actualizando fondo: ' + err.message);
    }
  };

  if (authChecking) {
    return (
      <>
        <AmbientBackdrop />
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '16px', height: '100vh', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-color)' }}>
          <Loader2 className="animate-spin" size={40} />
          <span className="type-body" style={{ color: 'var(--text-secondary)' }}>Verificando sesión segura...</span>
        </div>
      </>
    );
  }

  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} externalError={authError} />;
  }

  if (isLoading && budgets.length === 0) {
    return (
      <>
        <AmbientBackdrop />
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-color)' }}>
          <Loader2 className="animate-spin" size={40} />
        </div>
      </>
    );
  }

  return (
    <>
      <AmbientBackdrop />
      <div className="app-container">
        {/* Barra de Navegación (Capa 2 Vidrio Flotante) */}
        <Navbar
          currentMonth={currentMonth}
          onMonthChange={setCurrentMonth}
          budgets={budgets}
          activeBudgetId={activeBudgetId}
          onSelectBudget={handleSelectBudget}
          onOpenCreateBudget={() => setShowCreateBudgetModal(true)}
          onOpenCloneBudget={() => setShowCloneBudgetModal(true)}
          onOpenShareBudget={() => setShowShareBudgetModal(true)}
          onOpenProfileCustomization={() => setShowProfileCustomizationModal(true)}
          isLightMode={themeState.isLightMode}
          onToggleTheme={themeState.toggleLightDark}
          currentUser={currentUser}
          onLogout={handleLogout}
        />

        {/* Pestañas de Presupuestos Activos */}
        <BudgetTabs
          budgets={budgets}
          activeBudgetId={activeBudgetId}
          onSelectBudget={handleSelectBudget}
          onOpenCreateBudget={() => setShowCreateBudgetModal(true)}
          onDeleteBudget={handleDeleteBudget}
        />

        {/* Contenido Principal */}
        {budgets.length === 0 ? (
          prevMonthBudgets.length > 0 ? (
            <div className="glass-layer-2" style={{ textAlign: 'center', padding: '48px 24px', margin: '24px 0', borderColor: 'var(--accent-border)' }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent-bg)',
                border: '1px solid var(--accent-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent-color)',
                margin: '0 auto 16px auto'
              }}>
                <Copy size={28} />
              </div>
              <h2 className="type-h1" style={{ marginBottom: '8px' }}>
                ¿Duplicar presupuesto de {formatMonthLabel(getPreviousMonth(currentMonth))}?
              </h2>
              <p className="type-body" style={{ color: 'var(--text-secondary)', maxWidth: '520px', margin: '0 auto 24px auto' }}>
                No tienes ningún presupuesto configurado para {formatMonthLabel(currentMonth)}. Puedes duplicar tu presupuesto anterior con todas sus categorías, montos y colaboradores listos para ajustar este mes.
              </p>
              <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
                {prevMonthBudgets.map(pb => (
                  <button
                    key={pb.id}
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleCloneFromPreviousMonth(pb.id, pb.name)}
                    style={{ height: '48px', padding: '0 24px' }}
                  >
                    <Sparkles size={16} />
                    <span>Duplicar "{pb.name}" para este mes</span>
                  </button>
                ))}
              </div>
              <div style={{ marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowCreateBudgetModal(true)}
                >
                  + O crear un presupuesto nuevo en blanco
                </button>
              </div>
            </div>
          ) : (
            <div className="glass-layer-2" style={{ textAlign: 'center', padding: '64px 24px', margin: '24px 0', borderStyle: 'dashed', borderColor: 'var(--accent-border)' }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent-bg)',
                border: '1px solid var(--accent-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent-color)',
                margin: '0 auto 16px auto'
              }}>
                <Wallet size={32} />
              </div>
              <h2 className="type-h1" style={{ marginBottom: '8px' }}>
                Crea tu presupuesto de {formatMonthLabel(currentMonth)}
              </h2>
              <p className="type-body" style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 24px auto' }}>
                Define cuánto dinero tienes disponible este mes y distribúyelo en tus categorías de forma clara y sencilla.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowCreateBudgetModal(true)}
                style={{ height: '48px', padding: '0 24px' }}
              >
                <Plus size={18} />
                <span>Crear Mi Primer Presupuesto</span>
              </button>
            </div>
          )
        ) : (
          <>
            {/* Punto Focal: Distribución + 3 KPIs Clave */}
            <BudgetSummaryCards
              budget={activeBudget}
              allBudgets={budgets}
              onUpdateIncome={handleUpdateIncome}
            />

            {/* Categorías y Partidas del Presupuesto Mensual */}
            <BudgetTable
              budget={activeBudget}
              onUpdateItem={handleUpdateItem}
              onDeleteItem={handleDeleteItem}
              onAddItem={handleAddItem}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
            />
          </>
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

        {/* MODAL PERSONALIZACIÓN DE PERFIL Y TEMA */}
        {showProfileCustomizationModal && (
          <ProfileCustomizationModal
            currentUser={currentUser}
            themeState={themeState}
            onClose={() => setShowProfileCustomizationModal(false)}
            onLogout={handleLogout}
            onUserUpdated={setCurrentUser}
          />
        )}
      </div>
    </>
  );
}

export default App;
