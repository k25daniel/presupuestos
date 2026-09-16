import React from 'react';
import { Plus, Home, Plane, User, ShoppingCart, Folder, Star, Shield, Sparkles, Sprout } from 'lucide-react';

const ICON_MAP = {
  Home,
  Plane,
  User,
  ShoppingCart,
  Folder
};

export function BudgetStoriesBar({
  budgets = [],
  activeBudgetId,
  onSelectBudget,
  onOpenCreateBudget
}) {
  if (!budgets || budgets.length === 0) return null;

  return (
    <div 
      className="budget-stories-bar"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        overflowX: 'auto',
        padding: '6px 4px 14px 4px',
        margin: '0 0 16px 0',
        WebkitOverflowScrolling: 'touch',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none'
      }}
    >
      {/* Botón "+ Nuevo" al estilo Instagram Stories */}
      <div 
        onClick={onOpenCreateBudget}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '6px',
          cursor: 'pointer',
          flexShrink: 0,
          userSelect: 'none'
        }}
      >
        <div 
          style={{
            width: '58px',
            height: '58px',
            borderRadius: '50%',
            border: '2px dashed var(--border-highlight)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(255, 255, 255, 0.03)',
            color: 'var(--accent-emerald)',
            transition: 'all 0.2s ease'
          }}
        >
          <Plus size={22} />
        </div>
        <span 
          style={{
            fontSize: '0.74rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            maxWidth: '64px',
            textAlign: 'center',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          + Crear
        </span>
      </div>

      {/* Lista de Presupuestos como Stories */}
      {budgets.map((b) => {
        const isActive = b.id === activeBudgetId;
        const IconComponent = ICON_MAP[b.icon] || Folder;
        const totalBudgeted = b.totalBudgeted || 0;
        const totalSpent = b.totalSpent || 0;
        const percent = totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : 0;
        const isOver = percent > 100;

        // Anillo de progreso degradado estilo Instagram / WhatsApp
        let ringGradient = 'linear-gradient(45deg, #10b981, #06b6d4)';
        if (percent > 85 && percent <= 100) {
          ringGradient = 'linear-gradient(45deg, #f59e0b, #fbbf24)';
        } else if (isOver) {
          ringGradient = 'linear-gradient(45deg, #f43f5e, #fda4af)';
        }

        const ringStyle = isActive
          ? {
              background: ringGradient,
              padding: '2.5px',
              boxShadow: isOver 
                ? '0 0 12px rgba(244, 63, 94, 0.5)' 
                : '0 0 12px rgba(16, 185, 129, 0.5)'
            }
          : {
              background: 'rgba(255, 255, 255, 0.12)',
              padding: '2px'
            };

        return (
          <div
            key={b.id}
            onClick={() => onSelectBudget(b.id)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              flexShrink: 0,
              userSelect: 'none',
              transform: isActive ? 'scale(1.04)' : 'scale(1)',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
          >
            {/* Story Circle Container */}
            <div 
              style={{
                position: 'relative',
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                ...ringStyle,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {/* Inner Circle */}
              <div 
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  background: isActive ? '#0f172a' : 'var(--bg-card)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: isActive ? 'var(--accent-emerald)' : 'var(--text-secondary)'
                }}
              >
                <IconComponent size={22} />
              </div>

              {/* Star Badge if isMain */}
              {b.isMain && (
                <div 
                  style={{
                    position: 'absolute',
                    top: '-3px',
                    right: '-3px',
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    background: '#f59e0b',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.4)',
                    border: '1.5px solid var(--bg-main)'
                  }}
                  title="Presupuesto Principal"
                >
                  <Star size={10} fill="#fff" />
                </div>
              )}

              {/* Nature Pill / Percentage Indicator at the bottom */}
              <div 
                style={{
                  position: 'absolute',
                  bottom: '-5px',
                  padding: '1px 5px',
                  borderRadius: '10px',
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  fontFamily: 'monospace',
                  background: isOver ? '#f43f5e' : (isActive ? '#10b981' : 'rgba(15, 23, 42, 0.95)'),
                  color: '#fff',
                  border: '1.5px solid var(--bg-main)',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
                }}
              >
                {percent}%
              </div>
            </div>

            {/* Label */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', maxWidth: '72px' }}>
              <span 
                style={{
                  fontSize: '0.74rem',
                  fontWeight: isActive ? 800 : 500,
                  color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                  textAlign: 'center',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  width: '100%'
                }}
              >
                {b.name}
              </span>
              <span 
                style={{
                  fontSize: '0.64rem',
                  color: b.nature === 'ahorro' ? '#818cf8' : b.nature === 'no_esencial' ? '#fbbf24' : '#34d399',
                  fontWeight: 600,
                  textTransform: 'capitalize'
                }}
              >
                {b.nature === 'no_esencial' ? 'No Esencial' : b.nature || 'Esencial'}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
