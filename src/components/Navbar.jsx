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
  Users,
  Shield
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
  pendingVouchersCount = 0,
  onOpenVouchers,
  onOpenRules,
  onOpenConnectSources,
  onOpenAddExpense,
  currentUser,
  onLogout,
  onSwitchUser
}) {
  const [showBudgetDropdown, setShowBudgetDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const userDropdownRef = useRef(null);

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
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target)) {
        setShowUserDropdown(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowBudgetDropdown(false);
        setShowUserDropdown(false);
      }
    };

    if (showBudgetDropdown || showUserDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showBudgetDropdown, showUserDropdown]);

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
      {/* Brand & Selector de Presupuesto */}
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
              padding: '6px 14px',
              gap: '12px',
              background: showBudgetDropdown ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.06)',
              borderColor: showBudgetDropdown ? 'var(--accent-emerald)' : 'var(--border-highlight)',
              textAlign: 'left',
              cursor: 'pointer'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '28px',
                height: '28px',
                borderRadius: '6px',
                background: 'rgba(16, 185, 129, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#34d399'
              }}>
                <ActiveIcon size={16} />
              </div>
              <div>
                <div style={{ fontSize: '0.70rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Presupuesto Activo
                </div>
                <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>{activeBudget?.name || 'Seleccionar Presupuesto'}</span>
                  <span style={{ fontSize: '0.72rem', padding: '1px 6px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399' }}>
                    {activeBudget?.currency === 'USD' ? '$ USD' : '₡ CRC'}
                  </span>
                </div>
              </div>
            </div>
            <ChevronDown size={16} style={{ color: 'var(--text-secondary)', transform: showBudgetDropdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }} />
          </button>

          {/* Menú de Presupuestos Desplegable (Sólido y en Primer Plano) */}
          {showBudgetDropdown && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                left: 0,
                width: '340px',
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

              <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '8px', marginTop: '4px' }}>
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
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Selector de Mes */}
      <div className="month-selector">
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

      {/* Botones de acción principales */}
      <div className="nav-actions">
        {/* Vouchers */}
        <button 
          className="btn btn-vouchers"
          onClick={onOpenVouchers}
          title="Bandeja de comprobantes recibidos"
        >
          <Mail size={17} />
          <span>Vouchers</span>
          {pendingVouchersCount > 0 && (
            <span className="badge-counter">{pendingVouchersCount}</span>
          )}
        </button>

        {/* Reglas */}
        <button 
          className="btn btn-secondary"
          onClick={onOpenRules}
          title="Reglas de auto-categorización"
        >
          <Zap size={16} style={{ color: 'var(--accent-amber)' }} />
          <span>Reglas</span>
        </button>

        {/* Nuevo Gasto Manual */}
        <button 
          className="btn btn-primary"
          onClick={onOpenAddExpense}
          title="Registrar gasto manual"
        >
          <PlusCircle size={16} />
          <span>Nuevo Gasto</span>
        </button>

        {/* Conectar Apple Pay / Correo */}
        <button 
          className="btn btn-secondary"
          onClick={onOpenConnectSources}
          title="Conectar Apple Pay o Correo sin Google Cloud"
          style={{ gap: '6px' }}
        >
          <Smartphone size={16} style={{ color: 'var(--accent-emerald-light)' }} />
          <span>Apple Pay / Correo</span>
        </button>

        {/* Perfil de Usuario Gmail y Logout */}
        {currentUser && (
          <div ref={userDropdownRef} style={{ position: 'relative' }}>
            <button
              className="btn btn-secondary"
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              style={{
                padding: '5px 10px',
                borderRadius: '9999px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-subtle)'
              }}
              title={`Sesión iniciada como ${currentUser.name} (${currentUser.email})`}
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
              <span style={{ fontSize: '0.82rem', fontWeight: 600, maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {currentUser.name ? currentUser.name.split(' ')[0] : 'Usuario'}
              </span>
              <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
            </button>

            {/* Menú desplegable de usuario */}
            {showUserDropdown && (
              <div style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                width: '240px',
                background: '#131b2e',
                border: '1px solid var(--border-highlight)',
                borderRadius: 'var(--radius-md)',
                boxShadow: '0 16px 40px rgba(0,0,0,0.6)',
                zIndex: 1000,
                padding: '12px'
              }}>
                <div style={{ paddingBottom: '10px', borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: '8px' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                    {currentUser.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', wordBreak: 'break-all' }}>
                    {currentUser.email}
                  </div>
                  <div style={{ marginTop: '6px', display: 'inline-block', fontSize: '0.68rem', padding: '2px 8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-emerald)' }}>
                    {currentUser.role === 'admin' ? '🛡️ Administrador' : '👤 Miembro Familiar'}
                  </div>
                </div>

                {onSwitchUser && (
                  <button
                    onClick={() => {
                      setShowUserDropdown(false);
                      onSwitchUser();
                    }}
                    className="btn-ghost"
                    style={{ width: '100%', justifyContent: 'flex-start', padding: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}
                  >
                    <Users size={14} />
                    <span>Cambiar Perfil</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setShowUserDropdown(false);
                    onLogout();
                  }}
                  className="btn-ghost"
                  style={{ width: '100%', justifyContent: 'flex-start', padding: '8px', fontSize: '0.8rem', color: '#fb7185' }}
                >
                  <LogOut size={14} />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
