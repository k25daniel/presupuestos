import React from 'react';
import { Plus, Trash2, Home, Plane, User, ShoppingCart, Folder } from 'lucide-react';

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
              background: isActive ? 'rgba(16, 185, 129, 0.18)' : 'rgba(255, 255, 255, 0.04)',
              border: `1px solid ${isActive ? 'var(--accent-emerald)' : 'var(--border-subtle)'}`,
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: isActive ? 'var(--shadow-glow-emerald)' : 'none',
              flexShrink: 0,
              whiteSpace: 'nowrap'
            }}
          >
            <div style={{
              width: '30px',
              height: '30px',
              borderRadius: 'var(--radius-sm)',
              background: isActive ? 'rgba(16, 185, 129, 0.3)' : 'rgba(255,255,255,0.05)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isActive ? '#34d399' : 'var(--text-muted)'
            }}>
              <IconComponent size={16} />
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '0.92rem', color: isActive ? '#f8fafc' : 'inherit' }}>
                {b.name}
              </div>
              <div style={{ fontSize: '0.75rem', opacity: 0.85, fontFamily: 'monospace' }}>
                {sym} {(b.totalSpent || 0).toLocaleString('es-CR')} / {sym} {(b.totalBudgeted || 0).toLocaleString('es-CR')}
              </div>
            </div>

            {/* Eliminar presupuesto si hay más de 1 */}
            {budgets.length > 1 && (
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
        <Plus size={16} style={{ color: 'var(--accent-emerald)' }} />
        <span>Nuevo Presupuesto</span>
      </button>
    </div>
  );
}
