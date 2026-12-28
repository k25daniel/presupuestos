import React, { useState, useRef, useEffect } from 'react';
import {
  Wallet,
  ChevronLeft,
  ChevronRight,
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
  Menu,
  X,
  Users,
  Palette,
  Copy,
  Sun,
  Moon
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
  onOpenShareBudget,
  onOpenProfileCustomization,
  isLightMode,
  onToggleTheme,
  currentUser,
  onLogout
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
      {/* 1. FILA SUPERIOR: Logo + Presupuesto Activo + Tema/Menú Móvil */}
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
                background: showBudgetDropdown ? 'var(--bg-card-hover)' : 'var(--bg-input)',
                borderColor: showBudgetDropdown ? 'var(--accent-color)' : 'var(--border-highlight)',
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
                  background: 'var(--accent-bg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-color)',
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
                    <span style={{ fontSize: '0.68rem', padding: '1px 5px', borderRadius: '5px', background: 'var(--accent-bg)', color: 'var(--accent-color)', flexShrink: 0 }}>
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
                  backgroundColor: 'var(--bg-dropdown)',
                  border: '1px solid var(--border-highlight)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-md)',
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
                    const fund = Number(b.incomeEstimate) || 0;
                    const budgeted = Number(b.totalBudgeted) || 0;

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
                          backgroundColor: isSelected ? 'var(--accent-bg)' : 'var(--bg-dropdown-item)',
                          border: `1px solid ${isSelected ? 'var(--accent-color)' : 'var(--border-subtle)'}`,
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
                            backgroundColor: isSelected ? 'var(--accent-bg)' : 'var(--bg-subtle)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: isSelected ? 'var(--accent-color)' : 'var(--text-muted)'
                          }}>
                            <ItemIcon size={16} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                              {b.name}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                              {fund > 0
                                ? `${sym} ${budgeted.toLocaleString('es-CR')} / ${sym} ${fund.toLocaleString('es-CR')}`
                                : `${sym} ${budgeted.toLocaleString('es-CR')} presupuestado`}
                            </div>
                          </div>
                        </div>
                        {isSelected && <Check size={17} style={{ color: 'var(--accent-color)', strokeWidth: 3 }} />}
                      </button>
                    );
                  })}
                </div>

                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '8px', marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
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
                      <span>Duplicar "{activeBudget.name}" a otro mes</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Acciones Móviles en Top Bar: Toggle Claro/Oscuro + Menú */}
        <div className="mobile-only-row" style={{ alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onToggleTheme}
            title={isLightMode ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
            style={{ width: '40px', height: '40px', padding: 0, borderRadius: 'var(--radius-full)' }}
          >
            {isLightMode ? <Moon size={18} /> : <Sun size={18} />}
          </button>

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
              <Menu size={18} style={{ color: 'var(--text-secondary)' }} />
            </button>
          )}
        </div>
      </div>

      {/* 2. SELECTOR DE MES */}
      <div className="month-selector" style={{ alignSelf: 'center', width: 'auto' }}>
        <button type="button" className="month-nav-btn" onClick={handlePrevMonth} title="Mes anterior">
          <ChevronLeft size={18} />
        </button>

        <div className="month-display">
          <Calendar size={15} style={{ color: 'var(--accent-cyan)' }} />
          <span>{currentMonthLabel}</span>
          {isCurrentMonth && <span className="current-month-chip">Actual</span>}
        </div>

        <button type="button" className="month-nav-btn" onClick={handleNextMonth} title="Mes siguiente">
          <ChevronRight size={18} />
        </button>
      </div>

      {/* 3. BOTONES DE ACCIÓN ESCRITORIO */}
      <div className="desktop-only-group">
        {/* Botón rápido Modo Claro / Modo Oscuro */}
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onToggleTheme}
          title={isLightMode ? 'Cambiar a Modo Oscuro' : 'Cambiar a Modo Claro'}
          style={{ gap: '6px' }}
        >
          {isLightMode ? (
            <>
              <Moon size={16} style={{ color: 'var(--accent-indigo)' }} />
              <span>Oscuro</span>
            </>
          ) : (
            <>
              <Sun size={16} style={{ color: 'var(--accent-amber)' }} />
              <span>Claro</span>
            </>
          )}
        </button>

        {/* Duplicar Presupuesto a otro mes */}
        {activeBudget && onOpenCloneBudget && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onOpenCloneBudget}
            title="Copiar este presupuesto para otro mes"
            style={{ gap: '7px' }}
          >
            <Copy size={15} style={{ color: 'var(--accent-color)' }} />
            <span>Duplicar Mes</span>
          </button>
        )}

        {/* Compartir Presupuesto */}
        {activeBudget && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onOpenShareBudget}
            title="Compartir este presupuesto con otra persona"
            style={{ gap: '7px' }}
          >
            <Users size={16} style={{ color: 'var(--accent-indigo)' }} />
            <span>Compartir</span>
            {activeBudget?.sharedWith?.length > 0 && (
              <span style={{
                background: 'var(--accent-indigo-bg)',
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
        )}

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
                background: 'var(--accent-rose-bg)',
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

      {/* 4. DRAWER / HOJA DESLIZABLE MÓVIL */}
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
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-subtle)' }}>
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
                    background: 'var(--accent-bg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.4rem'
                  }}>
                    {currentUser?.avatar || '👨‍💼'}
                  </div>
                )}
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)' }}>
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
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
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
                Apariencia
              </div>

              <button
                type="button"
                className="mobile-menu-item"
                onClick={() => {
                  onToggleTheme();
                }}
              >
                {isLightMode ? (
                  <Moon size={20} style={{ color: 'var(--accent-indigo)' }} />
                ) : (
                  <Sun size={20} style={{ color: 'var(--accent-amber)' }} />
                )}
                <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                  <span style={{ fontWeight: 700 }}>
                    {isLightMode ? 'Cambiar a Modo Oscuro' : 'Cambiar a Modo Claro'}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Actualmente en {isLightMode ? 'Modo Claro' : 'Modo Oscuro'}
                  </span>
                </div>
              </button>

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
                    Elige tema claro/oscuro, acento y espaciado
                  </span>
                </div>
              </button>

              {activeBudget && (
                <>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '8px', marginBottom: '2px' }}>
                    Acciones del Presupuesto
                  </div>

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
                          Copiar categorías y montos a otro mes
                        </span>
                      </div>
                    </button>
                  )}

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
                </>
              )}

              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '10px', marginBottom: '2px' }}>
                Cuenta
              </div>

              <button
                type="button"
                className="mobile-menu-item"
                onClick={() => {
                  setShowMobileMenu(false);
                  onLogout();
                }}
                style={{
                  background: 'var(--accent-rose-bg)',
                  borderColor: 'rgba(244, 63, 94, 0.3)',
                  color: 'var(--accent-rose)',
                  marginTop: '4px'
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
