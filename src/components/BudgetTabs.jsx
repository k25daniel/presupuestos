import React from 'react';
import { Plus, Trash2, Home, Plane, User, ShoppingCart, Folder, Users, Star } from 'lucide-react';

const ICON_MAP = {
  Home,
  Plane,
  User,
  ShoppingCart,
  Folder
};

export function BudgetTabs({
  budgets = [],
  activeBudgetId,
  onSelectBudget,
  onOpenCreateBudget,
  onDeleteBudget
}) {
  return (
    <div 
      className="budget-tabs-container"
      style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '10px', 
        marginBottom: '20px', 
        overflowX: 'auto', 
        flexWrap: 'nowrap',
        paddingBottom: '6px',
        WebkitOverflowScrolling: 'touch'
      }}
    >
      {budgets.map((b) => {
        const isActive = b.id === activeBudgetId;
        const sym = b.currency === 'USD' ? '$' : '₡';
        const IconComponent = ICON_MAP[b.icon] || Folder;

        return (
          <div
            key={b.id}
            onClick={() => onSelectBudget(b.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 16px',
              borderRadius: 'var(--radius-md)',
              background: isActive ? 'var(--accent-bg)' : 'var(--bg-card)',
              border: `1px solid ${isActive ? 'var(--accent-color)' : 'var(--border-subtle)'}`,
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: isActive ? 'var(--shadow-glow-accent)' : 'none',
              flexShrink: 0,
              whiteSpace: 'nowrap'
            }}
          >
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: 'var(--radius-sm)',
              background: isActive ? 'var(--accent-bg)' : 'rgba(255,255,255,0.04)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isActive ? 'var(--accent-color)' : 'var(--text-muted)'
            }}>
              <IconComponent size={16} />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontWeight: 800, fontSize: '0.92rem', color: isActive ? '#f8fafc' : 'inherit' }}>
                  {b.name}
                </span>

                {b.isMain && (
                  <span
                    title="Presupuesto Principal"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '2px',
                      padding: '1px 6px',
                      borderRadius: '8px',
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      backgroundColor: 'rgba(245, 158, 11, 0.2)',
                      color: '#fbbf24',
                      border: '1px solid rgba(245, 158, 11, 0.35)'
                    }}
                  >
                    <Star size={10} fill="#fbbf24" />
                    <span>Principal</span>
                  </span>
                )}

                <span
                  style={{
                    padding: '1px 5px',
                    borderRadius: '6px',
                    fontSize: '0.64rem',
                    fontWeight: 600,
                    textTransform: 'capitalize',
                    backgroundColor: b.nature === 'ahorro' ? 'rgba(99, 102, 241, 0.15)' : b.nature === 'no_esencial' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                    color: b.nature === 'ahorro' ? '#818cf8' : b.nature === 'no_esencial' ? '#fbbf24' : '#34d399'
                  }}
                >
                  {b.nature === 'no_esencial' ? 'No esencial' : b.nature || 'Esencial'}
                </span>

                {(b.isShared || (b.sharedWith && b.sharedWith.length > 0)) && (
                  <span
                    title={b.isOwner === false ? `Compartido por ${b.ownerName || 'Propietario'}` : `Compartido con ${b.sharedWith?.length} personas`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      padding: '1px 6px',
                      borderRadius: '8px',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      backgroundColor: 'rgba(99, 102, 241, 0.25)',
                      color: 'var(--accent-indigo)',
                      border: '1px solid rgba(99, 102, 241, 0.4)'
                    }}
                  >
                    <Users size={10} />
                    <span>Compartido</span>
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.75rem', opacity: 0.85, fontFamily: 'monospace' }}>
                {sym} {(b.totalSpent || 0).toLocaleString('es-CR')} / {sym} {(b.totalBudgeted || 0).toLocaleString('es-CR')}
              </div>
            </div>

            {/* Eliminar presupuesto si es el propietario y hay más de 1 */}
            {budgets.length > 1 && b.isOwner !== false && (
              <button
                className="delete-btn"
                style={{ padding: '4px', marginLeft: '4px', opacity: isActive ? 0.8 : 0.4 }}
                title="Eliminar este presupuesto"
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm(`¿Estás seguro de eliminar el presupuesto "${b.name}"?`)) {
                    onDeleteBudget(b.id);
                  }
                }}
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        );
      })}

      {/* Botón para añadir nuevo presupuesto */}
      <button
        type="button"
        className="btn btn-secondary"
        onClick={onOpenCreateBudget}
        style={{
          padding: '10px 16px',
          borderStyle: 'dashed',
          borderColor: 'var(--border-highlight)',
          fontSize: '0.85rem',
          flexShrink: 0,
          whiteSpace: 'nowrap'
        }}
      >
        <Plus size={16} style={{ color: 'var(--accent-color)' }} />
        <span>Nuevo Presupuesto</span>
      </button>
    </div>
  );
}
