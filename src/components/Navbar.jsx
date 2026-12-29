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
      {/* ZONA 1: Marca + Selector de Presupuesto */}
      <div className="navbar-top-bar">
        <div className="brand-section" ref={dropdownRef} style={{ position: 'relative' }}>
          <div className="brand-icon">
            <Wallet size={20} strokeWidth={2.25} />
          </div>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={(e) => {
                e.stopPropagation();
                setShowBudgetDropdown(prev => !prev);
              }}
              style={{
                height: '40px',
                padding: '0 12px 0 8px',
                gap: '8px',
                borderColor: showBudgetDropdown ? 'var(--accent-color)' : 'var(--border-subtle)',
                textAlign: 'left',
                maxWidth: '240px'
              }}
            >
              <div style={{
                width: '24px',
                height: '24px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-bg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent-color)',
                flexShrink: 0
              }}>
                <ActiveIcon size={14} />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                <span className="type-body" style={{ fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {activeBudget?.name || 'Seleccionar'}
                </span>
                <span className="type-overline font-mono" style={{ padding: '2px 4px', borderRadius: '4px', background: 'var(--accent-bg)', color: 'var(--accent-color)', flexShrink: 0 }}>
                  {activeBudget?.currency === 'USD' ? '$' : '₡'}
                </span>
              </div>

              <ChevronDown size={14} style={{ color: 'var(--text-muted)', transform: showBudgetDropdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease', flexShrink: 0 }} />
            </button>

            {/* Dropdown (Capa 3 Vidrio Flotante) */}
            {showBudgetDropdown && (
              <div
                className="glass-layer-3"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  left: 0,
                  width: '320px',
                  maxWidth: '90vw',
                  padding: '16px',
                  zIndex: 99999,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                <div className="type-overline" style={{ padding: '0 8px' }}>
                  Tus Presupuestos ({budgets.length})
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
                          padding: '8px 16px',
                          borderRadius: 'var(--radius-sm)',
                          background: isSelected ? 'var(--accent-bg)' : 'var(--bg-dropdown-item)',
                          border: `1px solid ${isSelected ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontFamily: 'inherit',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                          <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: 'var(--radius-sm)',
                            background: isSelected ? 'var(--accent-bg)' : 'var(--bg-subtle)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: isSelected ? 'var(--accent-color)' : 'var(--text-muted)',
                            flexShrink: 0
                          }}>
                            <ItemIcon size={16} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div className="type-body" style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {b.name}
                            </div>
                            <div className="type-caption font-mono" style={{ color: 'var(--text-muted)' }}>
                              {fund > 0
                                ? `${sym} ${budgeted.toLocaleString('es-CR')} / ${sym} ${fund.toLocaleString('es-CR')}`
                                : `${sym} ${budgeted.toLocaleString('es-CR')} presupuestado`}
                            </div>
                          </div>
                        </div>
                        {isSelected && <Check size={16} style={{ color: 'var(--accent-color)', strokeWidth: 3, flexShrink: 0 }} />}
                      </button>
                    );
                  })}
                </div>

                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: '100%' }}
                    onClick={() => {
                      setShowBudgetDropdown(false);
                      onOpenCreateBudget();
                    }}
                  >
                    <Plus size={16} />
                    <span>Crear Nuevo Presupuesto</span>
                  </button>

                  {onOpenCloneBudget && activeBudget && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ width: '100%' }}
                      onClick={() => {
                        setShowBudgetDropdown(false);
                        onOpenCloneBudget();
                      }}
                    >
                      <Copy size={14} style={{ color: 'var(--accent-indigo)' }} />
                      <span>Duplicar "{activeBudget.name}"</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Acciones Móviles en Top Bar */}
        <div className="mobile-only-row" style={{ alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={onToggleTheme}
            title={isLightMode ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
            style={{ borderRadius: 'var(--radius-full)' }}
          >
            {isLightMode ? <Moon size={16} /> : <Sun size={16} />}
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
                  style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <span style={{ fontSize: '1rem' }}>{currentUser.avatar || '👨‍💼'}</span>
              )}
              <Menu size={16} style={{ color: 'var(--text-secondary)' }} />
            </button>
          )}
        </div>
      </div>

      {/* ZONA 2: Ancla Temporal (Selector de Mes) */}
      <div className="month-selector" style={{ alignSelf: 'center', width: 'auto' }}>
        <button type="button" className="month-nav-btn" onClick={handlePrevMonth} title="Mes anterior">
          <ChevronLeft size={16} />
        </button>

        <div className="month-display">
          <Calendar size={14} style={{ color: 'var(--accent-color)' }} />
          <span>{currentMonthLabel}</span>
          {isCurrentMonth && <span className="current-month-chip">Actual</span>}
        </div>

        <button type="button" className="month-nav-btn" onClick={handleNextMonth} title="Mes siguiente">
          <ChevronRight size={16} />
        </button>
      </div>

      {/* ZONA 3: Utilidades Secundarias Silenciosas (Escritorio) */}
      <div className="desktop-only-group">
        {activeBudget && onOpenCloneBudget && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onOpenCloneBudget}
            title="Copiar este presupuesto para otro mes"
          >
            <Copy size={15} />
            <span>Duplicar</span>
          </button>
        )}

        {activeBudget && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onOpenShareBudget}
            title="Compartir este presupuesto con otra persona"
          >
            <Users size={15} />
            <span>Compartir</span>
            {activeBudget?.sharedWith?.length > 0 && (
              <span className="type-overline font-mono" style={{
                background: 'var(--accent-indigo-bg)',
                color: 'var(--accent-indigo)',
                padding: '2px 8px',
                borderRadius: 'var(--radius-full)'
              }}>
                {activeBudget.sharedWith.length}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={onToggleTheme}
          title={isLightMode ? 'Cambiar a Modo Oscuro' : 'Cambiar a Modo Claro'}
        >
          {isLightMode ? <Moon size={16} /> : <Sun size={16} />}
        </button>

        {currentUser && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '8px', borderLeft: '1px solid var(--border-subtle)', paddingLeft: '16px' }}>
            <button
              type="button"
              onClick={onOpenProfileCustomization}
              title="Personalizar tema, colores y perfil"
              style={{
                height: '40px',
                padding: '0 12px 0 8px',
                borderRadius: 'var(--radius-full)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'var(--glass-inset-bg)',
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
              <span className="type-caption" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                {currentUser.name ? currentUser.name.split(' ')[0] : 'Perfil'}
              </span>
              <Palette size={14} style={{ color: 'var(--accent-color)' }} />
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={onLogout}
              title="Cerrar sesión segura"
              style={{ color: 'var(--text-muted)' }}
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>

      {/* DRAWER MÓVIL (Capa 3 Vidrio) */}
      {showMobileMenu && (
        <div
          className="mobile-drawer-overlay"
          onClick={() => setShowMobileMenu(false)}
        >
          <div
            className="mobile-drawer-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '16px', borderBottom: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {currentUser?.picture ? (
                  <img
                    src={currentUser.picture}
                    alt={currentUser.name}
                    style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: 'var(--accent-bg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.25rem'
                  }}>
                    {currentUser?.avatar || '👨‍💼'}
                  </div>
                )}
                <div>
                  <div className="type-h3">{currentUser?.name || 'Mi Perfil'}</div>
                  <div className="type-caption" style={{ color: 'var(--text-muted)' }}>{currentUser?.email || ''}</div>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setShowMobileMenu(false)}
                style={{ borderRadius: 'var(--radius-full)' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div className="type-overline">Apariencia</div>

              <button
                type="button"
                className="mobile-menu-item"
                onClick={onToggleTheme}
              >
                {isLightMode ? (
                  <Moon size={18} style={{ color: 'var(--accent-indigo)' }} />
                ) : (
                  <Sun size={18} style={{ color: 'var(--accent-amber)' }} />
                )}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span>{isLightMode ? 'Cambiar a Modo Oscuro' : 'Cambiar a Modo Claro'}</span>
                  <span className="type-caption" style={{ color: 'var(--text-muted)' }}>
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
                style={{ background: 'var(--accent-bg)', borderColor: 'var(--accent-border)' }}
              >
                <Palette size={18} style={{ color: 'var(--accent-color)' }} />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span>Personalizar Estilo & Colores</span>
                  <span className="type-caption" style={{ color: 'var(--text-muted)' }}>
                    Tema claro/oscuro, acento y densidad
                  </span>
                </div>
              </button>

              {activeBudget && (
                <>
                  <div className="type-overline" style={{ marginTop: '8px' }}>Presupuesto</div>

                  {onOpenCloneBudget && (
                    <button
                      type="button"
                      className="mobile-menu-item"
                      onClick={() => {
                        setShowMobileMenu(false);
                        onOpenCloneBudget();
                      }}
                    >
                      <Copy size={18} style={{ color: 'var(--accent-color)' }} />
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span>Duplicar Presupuesto</span>
                        <span className="type-caption" style={{ color: 'var(--text-muted)' }}>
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
                    <Users size={18} style={{ color: 'var(--accent-indigo)' }} />
                    <span>Compartir este Presupuesto</span>
                  </button>
                </>
              )}

              <div className="type-overline" style={{ marginTop: '8px' }}>Cuenta</div>

              <button
                type="button"
                className="mobile-menu-item"
                onClick={() => {
                  setShowMobileMenu(false);
                  onLogout();
                }}
                style={{
                  background: 'var(--accent-rose-bg)',
                  borderColor: 'rgba(244, 63, 94, 0.28)',
                  color: 'var(--accent-rose)'
                }}
              >
                <LogOut size={18} />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
