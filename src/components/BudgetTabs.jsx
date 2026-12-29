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
    <div className="budget-tabs-container">
      {budgets.map((b) => {
        const isActive = b.id === activeBudgetId;
        const sym = b.currency === 'USD' ? '$' : '₡';
        const IconComponent = ICON_MAP[b.icon] || Folder;
        const fund = Number(b.incomeEstimate) || 0;
        const budgeted = Number(b.totalBudgeted) || 0;

        return (
          <div
            key={b.id}
            onClick={() => onSelectBudget(b.id)}
            className={`budget-tab-pill${isActive ? ' active' : ''}`}
          >
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-sm)',
              background: isActive ? 'var(--accent-bg)' : 'var(--bg-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isActive ? 'var(--accent-color)' : 'var(--text-muted)',
              flexShrink: 0
            }}>
              <IconComponent size={16} />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="type-body" style={{ fontWeight: 700, color: isActive ? 'var(--text-primary)' : 'inherit' }}>
                  {b.name}
                </span>

                {b.isMain && (
                  <span
                    title="Presupuesto Principal"
                    className="type-overline"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-full)',
                      background: 'var(--accent-amber-bg)',
                      color: 'var(--accent-amber)'
                    }}
                  >
                    <Star size={10} fill="currentColor" />
                    <span>Principal</span>
                  </span>
                )}

                {(b.isShared || (b.sharedWith && b.sharedWith.length > 0)) && (
                  <span
                    title={b.isOwner === false ? `Compartido por ${b.ownerName || 'Propietario'}` : `Compartido con ${b.sharedWith?.length} personas`}
                    className="type-overline"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-full)',
                      background: 'var(--accent-indigo-bg)',
                      color: 'var(--accent-indigo)'
                    }}
                  >
                    <Users size={10} />
                    <span>Compartido</span>
                  </span>
                )}
              </div>

              <div className="type-caption font-mono" style={{ color: 'var(--text-muted)' }}>
                {fund > 0
                  ? `${sym} ${budgeted.toLocaleString('es-CR')} / ${sym} ${fund.toLocaleString('es-CR')}`
                  : `${sym} ${budgeted.toLocaleString('es-CR')} presupuestado`}
              </div>
            </div>

            {budgets.length > 1 && b.isOwner !== false && (
              <button
                type="button"
                className="delete-btn row-quiet-action"
                style={{ marginLeft: '4px' }}
                title="Eliminar este presupuesto"
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm(`¿Estás seguro de eliminar el presupuesto "${b.name}"?`)) {
                    onDeleteBudget(b.id);
                  }
                }}
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        );
      })}

      {/* Botón silencioso para crear nuevo presupuesto */}
      <button
        type="button"
        className="btn btn-secondary"
        onClick={onOpenCreateBudget}
        style={{
          borderStyle: 'dashed',
          borderColor: 'var(--border-highlight)',
          flexShrink: 0
        }}
      >
        <Plus size={16} style={{ color: 'var(--accent-color)' }} />
        <span>Nuevo Presupuesto</span>
      </button>
    </div>
  );
}
