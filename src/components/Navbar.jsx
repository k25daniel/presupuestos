import React, { useState, useRef, useEffect } from 'react';
import { 
  Wallet, 
  ChevronLeft, 
  ChevronRight, 
  Mail, 
  Zap, 
  PlusCircle, 
  Smartphone, 
  Calendar,
  ChevronDown,
  Plus,
  Plane,
  Home,
  User,
  Folder,
  Check,
  ShoppingCart,
  Car,
  Hammer,
  Gift,
  LogOut,
  Lock,
  Menu,
  X,
  Sparkles,
  Users,
  Receipt,
  Palette,
  Copy
} from 'lucide-react';

const ICON_MAP = {
  Home,
  Plane,
  User,
  ShoppingCart,
  Folder,
  Car,
  Hammer,
  Gift
};

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export function Navbar({
  currentMonth,
  onMonthChange,
  budgets = [],
  activeBudgetId,
  onSelectBudget,
  onOpenCreateBudget,
  onOpenCloneBudget,
  onOpenAddExpense,
  onOpenShareBudget,
  onOpenExpenseHistory,
  onOpenConnectSources,
  onOpenChangePin,
  onOpenProfileCustomization,
  currentUser,
  onLogout,
  onSwitchUser
}) {
  const [showBudgetDropdown, setShowBudgetDropdown] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const dropdownRef = useRef(null);

  const [yearStr, monthStr] = currentMonth.split('-');
  const year = parseInt(yearStr, 10);
  const monthIdx = parseInt(monthStr, 10) - 1;

  const currentMonthLabel = `${MONTH_NAMES[monthIdx]} ${year}`;
  const todayMonth = new Date().toISOString().substring(0, 7);
  const isCurrentMonth = currentMonth === todayMonth;

  const activeBudget = budgets.find(b => b.id === activeBudgetId) || budgets[0];
  const ActiveIcon = activeBudget ? (ICON_MAP[activeBudget.icon] || Folder) : Folder;

  // Cerrar el dropdown al hacer click afuera o presionar Escape
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowBudgetDropdown(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowBudgetDropdown(false);
        setShowMobileMenu(false);
      }
    };

    if (showBudgetDropdown || showMobileMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showBudgetDropdown, showMobileMenu]);

  const handlePrevMonth = () => {
    let newYear = year;
    let newMonthIdx = monthIdx - 1;
    if (newMonthIdx < 0) {
      newMonthIdx = 11;
      newYear--;
    }
    onMonthChange(`${newYear}-${String(newMonthIdx + 1).padStart(2, '0')}`);
  };

  const handleNextMonth = () => {
    let newYear = year;
    let newMonthIdx = monthIdx + 1;
    if (newMonthIdx > 11) {
      newMonthIdx = 0;
      newYear++;
    }
    onMonthChange(`${newYear}-${String(newMonthIdx + 1).padStart(2, '0')}`);
  };

  return (
    <header className="navbar">
      {/* 1. FILA SUPERIOR: Logo + Presupuesto Activo + Perfil/Menú Móvil */}
      <div className="navbar-top-bar">
        <div className="brand-section" ref={dropdownRef} style={{ position: 'relative' }}>
          <div className="brand-icon">
            <Wallet size={22} strokeWidth={2.5} />
          </div>

          {/* Dropdown Selector de Presupuesto Activo */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={(e) => {
                e.stopPropagation();
                setShowBudgetDropdown(prev => !prev);
              }}
              style={{
                padding: '6px 12px',
                gap: '8px',
                background: showBudgetDropdown ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.06)',
                borderColor: showBudgetDropdown ? 'var(--accent-emerald)' : 'var(--border-highlight)',
                textAlign: 'left',
                cursor: 'pointer',
                maxWidth: '220px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '6px',
                  background: 'rgba(16, 185, 129, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#34d399',
                  flexShrink: 0
                }}>
                  <ActiveIcon size={16} />
                </div>
                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                    Presupuesto Activo
                  </div>
                  <div style={{ fontSize: '0.90rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {activeBudget?.name || 'Seleccionar'}
                    </span>
                    <span style={{ fontSize: '0.68rem', padding: '1px 5px', borderRadius: '5px', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', flexShrink: 0 }}>
                      {activeBudget?.currency === 'USD' ? '$' : '₡'}
                    </span>
                  </div>
                </div>
              </div>
              <ChevronDown size={15} style={{ color: 'var(--text-secondary)', transform: showBudgetDropdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease', flexShrink: 0 }} />
            </button>

            {/* Menú de Presupuestos Desplegable */}
            {showBudgetDropdown && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  left: 0,
                  width: '320px',
                  maxWidth: '90vw',
                  backgroundColor: '#0f172a',
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: '0 25px 60px rgba(0, 0, 0, 0.95), 0 0 0 1px rgba(255, 255, 255, 0.08)',
                  padding: '10px',
                  zIndex: 99999,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <div style={{ padding: '6px 8px', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                  TUS PRESUPUESTOS ({budgets.length})
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '280px', overflowY: 'auto' }}>
                  {budgets.map((b) => {
                    const isSelected = b.id === activeBudgetId;
                    const ItemIcon = ICON_MAP[b.icon] || Folder;
                    const sym = b.currency === 'USD' ? '$' : '₡';

                    return (
                      <button
                        type="button"
                        key={b.id}
                        onClick={() => {
                          onSelectBudget(b.id);
                          setShowBudgetDropdown(false);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 12px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: isSelected ? 'rgba(16, 185, 129, 0.18)' : '#172238',
                          border: `1px solid ${isSelected ? 'var(--accent-emerald)' : 'rgba(255, 255, 255, 0.06)'}`,
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontFamily: 'inherit',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '6px',
                            backgroundColor: isSelected ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255, 255, 255, 0.05)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: isSelected ? '#34d399' : 'var(--text-muted)'
                          }}>
                            <ItemIcon size={16} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: isSelected ? '#ffffff' : 'var(--text-primary)' }}>
                              {b.name}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                              {sym} {(b.totalSpent || 0).toLocaleString('es-CR')} / {sym} {(b.totalBudgeted || 0).toLocaleString('es-CR')}
                            </div>
                          </div>
                        </div>
                        {isSelected && <Check size={17} style={{ color: 'var(--accent-emerald)', strokeWidth: 3 }} />}
                      </button>
                    );
                  })}
                </div>

                <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '8px', marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: '100%', fontSize: '0.85rem', padding: '9px 12px' }}
                    onClick={() => {
                      setShowBudgetDropdown(false);
                      onOpenCreateBudget();
                    }}
                  >
                    <Plus size={15} />
                    <span>Crear Nuevo Presupuesto</span>
                  </button>

                  {onOpenCloneBudget && activeBudget && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ width: '100%', fontSize: '0.82rem', padding: '7px 12px', gap: '6px' }}
                      onClick={() => {
                        setShowBudgetDropdown(false);
                        onOpenCloneBudget();
                      }}
                    >
                      <Copy size={14} style={{ color: 'var(--accent-indigo)' }} />
                      <span>Duplicar Presupuesto "{activeBudget.name}"</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Botón Móvil: Acceso a Menú y Perfil (Solo en Mobile) */}
        {currentUser && (
          <button
            type="button"
            className="mobile-menu-toggle-btn"
            onClick={() => setShowMobileMenu(true)}
            title="Abrir menú de usuario y ajustes"
          >
            {currentUser.picture ? (
              <img
                src={currentUser.picture}
                alt={currentUser.name}
                style={{ width: '26px', height: '26px', borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              <span style={{ fontSize: '1.1rem' }}>{currentUser.avatar || '👨‍💼'}</span>
            )}
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>
              {currentUser.name ? currentUser.name.split(' ')[0] : 'Menú'}
            </span>
            <Menu size={18} style={{ color: 'var(--text-secondary)' }} />
          </button>
        )}
      </div>

      {/* 2. SELECTOR DE MES (Responsivo y Limpio) */}
      <div className="month-selector" style={{ alignSelf: 'center', width: 'auto' }}>
        <button className="month-nav-btn" onClick={handlePrevMonth} title="Mes anterior">
          <ChevronLeft size={18} />
        </button>

        <div className="month-display">
          <Calendar size={15} style={{ color: 'var(--accent-cyan)' }} />
          <span>{currentMonthLabel}</span>
          {isCurrentMonth && <span className="current-month-chip">Actual</span>}
        </div>

        <button className="month-nav-btn" onClick={handleNextMonth} title="Mes siguiente">
          <ChevronRight size={18} />
        </button>
      </div>

      {/* 3. BOTONES DE ACCIÓN MÓVIL (Grid 50% / 50% Perfecto y Fácil de Tocar) */}
      <div className="mobile-only-row mobile-actions-grid">
        <button 
          type="button"
          className="btn btn-primary"
          onClick={onOpenAddExpense}
          title="Registrar gasto manual"
        >
          <PlusCircle size={18} />
          <span>+ Nuevo Gasto</span>
        </button>

        <button 
          type="button"
          className="btn btn-secondary"
          onClick={onOpenShareBudget}
          title="Compartir este presupuesto"
          style={{ gap: '8px' }}
        >
          <Users size={18} style={{ color: 'var(--accent-indigo)' }} />
          <span>Compartir</span>
          {activeBudget?.sharedWith?.length > 0 && (
            <span style={{
              background: 'rgba(99, 102, 241, 0.25)',
              color: 'var(--accent-indigo)',
              padding: '1px 7px',
              borderRadius: '10px',
              fontSize: '0.72rem',
              fontWeight: 800
            }}>
              {activeBudget.sharedWith.length}
            </span>
          )}
        </button>
      </div>

      {/* 4. BOTONES DE ACCIÓN ESCRITORIO (Solo visible en pantallas >= 1024px) */}
      <div className="desktop-only-group">
        {/* Nuevo Gasto Manual */}
        <button 
          type="button"
          className="btn btn-primary"
          onClick={onOpenAddExpense}
          title="Registrar gasto"
        >
          <PlusCircle size={16} />
          <span>+ Nuevo Gasto</span>
        </button>

        {/* Historial de Gastos */}
        <button 
          type="button"
          className="btn btn-secondary"
          onClick={onOpenExpenseHistory}
          title="Ver historial detallado de gastos"
          style={{ gap: '7px' }}
        >
          <Receipt size={16} style={{ color: 'var(--accent-emerald)' }} />
          <span>Historial</span>
        </button>

        {/* Compartir Presupuesto */}
        <button 
          type="button"
          className="btn btn-secondary"
          onClick={onOpenShareBudget}
          title="Compartir este presupuesto con otra persona"
          style={{ gap: '7px' }}
        >
          <Users size={16} style={{ color: 'var(--accent-indigo)' }} />
          <span>Compartir Presupuesto</span>
          {activeBudget?.sharedWith?.length > 0 && (
            <span style={{
              background: 'rgba(99, 102, 241, 0.25)',
              color: 'var(--accent-indigo)',
              padding: '1px 7px',
              borderRadius: '10px',
              fontSize: '0.72rem',
              fontWeight: 800
            }}>
              {activeBudget.sharedWith.length}
            </span>
          )}
        </button>

        {/* Atajos de Apple */}
        <button 
          type="button"
          className="btn btn-secondary"
          onClick={onOpenConnectSources}
          title="Configurar Atajos de Apple (iOS Shortcuts)"
          style={{ gap: '7px' }}
        >
          <Smartphone size={16} style={{ color: 'var(--accent-cyan)' }} />
          <span>Atajos Apple</span>
        </button>

        {/* Perfil de Usuario en Escritorio */}
        {currentUser && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '6px', borderLeft: '1px solid var(--border-subtle)', paddingLeft: '12px' }}>
            <button
              type="button"
              onClick={onOpenProfileCustomization}
              title="Personalizar tema, colores y perfil"
              style={{
                padding: '5px 12px 5px 8px',
                borderRadius: 'var(--radius-full)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              {currentUser.picture ? (
                <img
                  src={currentUser.picture}
                  alt={currentUser.name}
                  style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <span style={{ fontSize: '1rem' }}>{currentUser.avatar || '👨‍💼'}</span>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', lineHeight: 1.1 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {currentUser.name ? currentUser.name.split(' ')[0] : 'Usuario'}
                </span>
                <span style={{ fontSize: '0.68rem', color: 'var(--accent-color)', fontWeight: 600 }}>
                  Personalizar
                </span>
              </div>
              <Palette size={14} style={{ color: 'var(--accent-color)', marginLeft: '2px' }} />
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={onLogout}
              title="Cerrar sesión segura"
              style={{
                color: 'var(--accent-rose)',
                borderColor: 'rgba(244, 63, 94, 0.3)',
                background: 'rgba(244, 63, 94, 0.08)',
                padding: '8px 12px',
                fontSize: '0.82rem'
              }}
            >
              <LogOut size={14} />
              <span>Salir</span>
            </button>
          </div>
        )}
      </div>

      {/* 5. DRAWER / HOJA DESLIZABLE MÓVIL (Para opciones secundarias en Celular) */}
      {showMobileMenu && (
        <div 
          className="mobile-drawer-overlay"
          onClick={() => setShowMobileMenu(false)}
        >
          <div 
            className="mobile-drawer-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera del Drawer */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {currentUser?.picture ? (
                  <img
                    src={currentUser.picture}
                    alt={currentUser.name}
                    style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    background: 'rgba(16, 185, 129, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.4rem'
                  }}>
                    {currentUser?.avatar || '👨‍💼'}
                  </div>
                )}
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem', color: '#f8fafc' }}>
                    {currentUser?.name || 'Mi Perfil'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {currentUser?.email || ''}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowMobileMenu(false)}
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Opciones del Menú Móvil */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '2px' }}>
                Personalización & Estilo
              </div>

              <button
                type="button"
                className="mobile-menu-item"
                onClick={() => {
                  setShowMobileMenu(false);
                  onOpenProfileCustomization();
                }}
                style={{
                  background: 'var(--accent-bg)',
                  borderColor: 'var(--accent-border)',
                  color: 'var(--text-primary)'
                }}
              >
                <Palette size={20} style={{ color: 'var(--accent-color)' }} />
                <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                  <span style={{ fontWeight: 700 }}>Personalizar Estilo & Colores</span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Elige colores, negro OLED y espaciado
                  </span>
                </div>
              </button>

              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '8px', marginBottom: '2px' }}>
                Acciones del Presupuesto
              </div>

              <button
                type="button"
                className="mobile-menu-item"
                onClick={() => {
                  setShowMobileMenu(false);
                  onOpenExpenseHistory();
                }}
              >
                <Receipt size={20} style={{ color: 'var(--accent-emerald)' }} />
                <span>Historial de Gastos</span>
              </button>

              <button
                type="button"
                className="mobile-menu-item"
                onClick={() => {
                  setShowMobileMenu(false);
                  onOpenShareBudget();
                }}
              >
                <Users size={20} style={{ color: 'var(--accent-indigo)' }} />
                <span>Compartir este Presupuesto</span>
              </button>

              {onOpenCloneBudget && (
                <button
                  type="button"
                  className="mobile-menu-item"
                  onClick={() => {
                    setShowMobileMenu(false);
                    onOpenCloneBudget();
                  }}
                >
                  <Copy size={20} style={{ color: 'var(--accent-color)' }} />
                  <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                    <span style={{ fontWeight: 700 }}>Duplicar Presupuesto</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Copiar categorías y límites a otro mes
                    </span>
                  </div>
                </button>
              )}

              <button
                type="button"
                className="mobile-menu-item"
                onClick={() => {
                  setShowMobileMenu(false);
                  if (onOpenConnectSources) onOpenConnectSources();
                }}
              >
                <Smartphone size={20} style={{ color: 'var(--accent-cyan)' }} />
                <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                  <span style={{ fontWeight: 700 }}>Atajos de Apple (iOS)</span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Webhook y accesos directos para iPhone
                  </span>
                </div>
              </button>

              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '10px', marginBottom: '2px' }}>
                Seguridad y Cuenta
              </div>

              <button
                type="button"
                className="mobile-menu-item"
                onClick={() => {
                  setShowMobileMenu(false);
                  onOpenChangePin();
                }}
              >
                <Lock size={20} style={{ color: 'var(--accent-cyan)' }} />
                <span>Cambiar PIN / Clave de Seguridad</span>
              </button>

              <button
                type="button"
                className="mobile-menu-item"
                onClick={() => {
                  setShowMobileMenu(false);
                  onLogout();
                }}
                style={{
                  background: 'rgba(244, 63, 94, 0.08)',
                  borderColor: 'rgba(244, 63, 94, 0.3)',
                  color: '#fb7185',
                  marginTop: '8px'
                }}
              >
                <LogOut size={20} />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
