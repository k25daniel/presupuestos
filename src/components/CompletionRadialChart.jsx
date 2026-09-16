import React from 'react';
import { PieChart, Shield, Sparkles, Sprout } from 'lucide-react';
import { InfoTooltip } from './InfoTooltip';
import { CompactMoney } from './CompactMoney';

export function CompletionRadialChart({ budget, allBudgets = [] }) {
  if (!budget) return null;

  const currencySymbol = budget.currency === 'USD' ? '$' : '₡';
  const formatMoney = (val) => {
    return `${currencySymbol} ${Math.round(val || 0).toLocaleString('es-CR')}`;
  };

  const totalBudgeted = budget.totalBudgeted || 0;
  const totalSpent = budget.totalSpent || 0;
  const remaining = budget.remaining !== undefined ? budget.remaining : (totalBudgeted - totalSpent);
  const percentSpent = totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : 0;
  const isOverbudget = remaining < 0;

  // Cálculo SVG para medidor radial circular
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = totalBudgeted > 0 
    ? circumference - (Math.min(percentSpent, 100) / 100) * circumference 
    : circumference;

  let gaugeColor = '#10b981';
  let gaugeGradient = 'url(#emeraldGradient)';
  if (percentSpent > 85 && percentSpent <= 100) {
    gaugeColor = '#f59e0b';
    gaugeGradient = 'url(#amberGradient)';
  } else if (percentSpent > 100) {
    gaugeColor = '#f43f5e';
    gaugeGradient = 'url(#roseGradient)';
  }

  // Desglose de subcategorías por naturaleza (Regla 50/30/20) dentro del presupuesto activo
  const natureBreakdown = {
    esencial: { budgeted: 0, spent: 0, label: 'Esencial (50%)', icon: Shield, color: '#10b981' },
    no_esencial: { budgeted: 0, spent: 0, label: 'No Esencial (30%)', icon: Sparkles, color: '#f59e0b' },
    ahorro: { budgeted: 0, spent: 0, label: 'Ahorro / Metas (20%)', icon: Sprout, color: '#6366f1' }
  };

  if (budget.categories && Array.isArray(budget.categories)) {
    budget.categories.forEach(cat => {
      const items = cat.items || cat.subcategories || [];
      items.forEach(item => {
        const natKey = item.nature || 'esencial';
        if (natureBreakdown[natKey]) {
          natureBreakdown[natKey].budgeted += (Number(item.budgeted) || 0);
          natureBreakdown[natKey].spent += (Number(item.spent) || 0);
        }
      });
    });
  } else if (budget.natureBreakdown) {
    Object.keys(natureBreakdown).forEach(k => {
      if (budget.natureBreakdown[k]) {
        natureBreakdown[k].budgeted = budget.natureBreakdown[k].budgeted || 0;
        natureBreakdown[k].spent = budget.natureBreakdown[k].spent || 0;
      }
    });
  }

  const grandTotalBudgeted = Object.values(natureBreakdown).reduce((acc, n) => acc + n.budgeted, 0) || totalBudgeted;

  return (
    <div 
      className="glass-panel completion-radial-card"
      style={{
        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.01) 100%)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div 
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.25), rgba(99, 102, 241, 0.25))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-emerald)'
            }}
          >
            <PieChart size={17} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                Avance del Presupuesto
              </h4>
              <InfoTooltip
                title="Avance del Presupuesto"
                content="Muestra el consumo acumulado de todos tus gastos frente al límite presupuestado del mes."
              />
            </div>
          </div>
        </div>

        {budget.isMain && (
          <span 
            style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '12px',
              background: 'rgba(245, 158, 11, 0.15)',
              color: '#fbbf24',
              border: '1px solid rgba(245, 158, 11, 0.3)'
            }}
          >
            ⭐ Principal
          </span>
        )}
      </div>

      {/* Main Center Layout: Radial Chart + Values */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px', margin: '4px 0 16px 0' }}>
        {/* Radial SVG Gauge */}
        <div style={{ position: 'relative', width: '144px', height: '144px', flexShrink: 0 }}>
          <svg width="144" height="144" viewBox="0 0 144 144" style={{ transform: 'rotate(-90deg)' }}>
            <defs>
              <linearGradient id="emeraldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#34d399" />
              </linearGradient>
              <linearGradient id="amberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#fbbf24" />
              </linearGradient>
              <linearGradient id="roseGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f43f5e" />
                <stop offset="100%" stopColor="#fb7185" />
              </linearGradient>
            </defs>

            {/* Background Track */}
            <circle
              cx="72"
              cy="72"
              r={radius}
              stroke="rgba(255, 255, 255, 0.07)"
              strokeWidth="12"
              fill="transparent"
            />

            {/* Progress Arc */}
            <circle
              cx="72"
              cy="72"
              r={radius}
              stroke={gaugeGradient}
              strokeWidth="12"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.4, 0, 0.2, 1)' }}
            />
          </svg>

          {/* Center text inside radial donut */}
          <div 
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              pointerEvents: 'none'
            }}
          >
            <span 
              className="font-mono"
              style={{
                fontSize: '1.45rem',
                fontWeight: 900,
                color: gaugeColor,
                lineHeight: 1
              }}
            >
              {percentSpent}%
            </span>
            <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)', marginTop: '2px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isOverbudget ? 'Sobregiro' : 'Consumido'}
            </span>
          </div>
        </div>

        {/* Legend / Key Figures */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Gastado a la fecha</div>
            <div className="font-mono" style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              <CompactMoney val={totalSpent} currency={budget.currency} />
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Límite presupuestado</div>
            <div className="font-mono" style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              <CompactMoney val={totalBudgeted} currency={budget.currency} />
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {isOverbudget ? 'Monto Excedido' : 'Saldo Restante'}
            </div>
            <div 
              className="font-mono" 
              style={{ 
                fontSize: '0.98rem', 
                fontWeight: 800, 
                color: isOverbudget ? 'var(--accent-rose)' : 'var(--accent-emerald-light)' 
              }}
            >
              <CompactMoney val={Math.abs(remaining)} currency={budget.currency} prefix={isOverbudget ? '-' : ''} />
            </div>
          </div>
        </div>
      </div>

      {/* Nature Breakdown Mini-Pills (Regla 50/30/20) */}
      <div 
        style={{
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          paddingTop: '12px',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '8px'
        }}
      >
        {Object.entries(natureBreakdown).map(([key, item]) => {
          const ItemIcon = item.icon;
          const sharePercent = totalBudgeted > 0 ? Math.round((item.budgeted / totalBudgeted) * 100) : 0;
          return (
            <div 
              key={key} 
              style={{
                background: 'rgba(0, 0, 0, 0.2)',
                borderRadius: '8px',
                padding: '6px 8px',
                border: `1px solid rgba(255, 255, 255, 0.04)`
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
                <ItemIcon size={12} style={{ color: item.color }} />
                <span style={{ fontSize: '0.66rem', color: 'var(--text-secondary)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {key === 'no_esencial' ? 'No Esencial' : key === 'ahorro' ? 'Ahorro' : 'Esencial'}
                </span>
                {totalBudgeted > 0 && (
                  <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                    {sharePercent}%
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: item.color, fontFamily: 'monospace' }}>
                <CompactMoney val={item.spent} currency={budget.currency} />
              </div>
              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>
                de <CompactMoney val={item.budgeted} currency={budget.currency} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
