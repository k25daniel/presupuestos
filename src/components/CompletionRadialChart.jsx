import React from 'react';
import { PieChart, Shield, Sparkles, Sprout } from 'lucide-react';
import { InfoTooltip } from './InfoTooltip';
import { CompactMoney } from './CompactMoney';

export function CompletionRadialChart({ budget }) {
  if (!budget) return null;

  const fundTotal = Number(budget.incomeEstimate) || 0;
  const totalBudgeted = Number(budget.totalBudgeted) || 0;
  const hasFund = fundTotal > 0;
  const unallocated = fundTotal - totalBudgeted;
  const percentAssigned = hasFund ? Math.round((totalBudgeted / fundTotal) * 100) : 0;
  const isOverFund = hasFund && unallocated < 0;

  // Cálculo SVG para medidor radial circular
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = hasFund
    ? circumference - (Math.min(percentAssigned, 100) / 100) * circumference
    : circumference;

  let gaugeColor = 'var(--accent-emerald)';
  let gaugeGradient = 'url(#emeraldGradient)';
  if (isOverFund) {
    gaugeColor = 'var(--accent-rose)';
    gaugeGradient = 'url(#roseGradient)';
  } else if (hasFund && percentAssigned >= 90 && percentAssigned < 100) {
    gaugeColor = 'var(--accent-amber)';
    gaugeGradient = 'url(#amberGradient)';
  }

  // Desglose por naturaleza (Regla 50/30/20) basado en los montos presupuestados
  const natureBreakdown = {
    esencial: { budgeted: 0, label: 'Esencial', target: '50%', icon: Shield, color: 'var(--accent-emerald)' },
    no_esencial: { budgeted: 0, label: 'No Esencial', target: '30%', icon: Sparkles, color: 'var(--accent-amber)' },
    ahorro: { budgeted: 0, label: 'Ahorro', target: '20%', icon: Sprout, color: 'var(--accent-indigo)' }
  };

  if (budget.categories && Array.isArray(budget.categories)) {
    budget.categories.forEach(cat => {
      const items = cat.items || cat.subcategories || [];
      items.forEach(item => {
        const natKey = item.nature || 'esencial';
        if (natureBreakdown[natKey]) {
          natureBreakdown[natKey].budgeted += (Number(item.budgeted) || 0);
        }
      });
    });
  } else if (budget.natureBreakdown) {
    Object.keys(natureBreakdown).forEach(k => {
      if (budget.natureBreakdown[k]) {
        natureBreakdown[k].budgeted = budget.natureBreakdown[k].budgeted || 0;
      }
    });
  }

  // Base para porcentajes de la regla 50/30/20: el Fondo si existe, sino el Total Presupuestado
  const shareBase = hasFund ? fundTotal : totalBudgeted;

  return (
    <div
      className="glass-panel completion-radial-card"
      style={{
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
              background: 'var(--accent-bg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-color)'
            }}
          >
            <PieChart size={17} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              Distribución del Presupuesto
            </h4>
            <InfoTooltip
              title="Distribución de tu Fondo"
              content="Muestra qué porcentaje de tu Fondo / Meta mensual ya repartiste entre tus categorías y cómo se divide según la regla 50/30/20."
            />
          </div>
        </div>

        {budget.isMain && (
          <span
            style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '12px',
              background: 'var(--accent-amber-bg)',
              color: 'var(--accent-amber)',
              border: '1px solid rgba(245, 158, 11, 0.3)'
            }}
          >
            ⭐ Principal
          </span>
        )}
      </div>

      {/* Main Layout: Radial Chart + Values + Nature Breakdown */}
      <div className="completion-radial-body">
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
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
                stroke="var(--bg-track)"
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
                  color: hasFund ? gaugeColor : 'var(--text-muted)',
                  lineHeight: 1
                }}
              >
                {hasFund ? `${percentAssigned}%` : '—'}
              </span>
              <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)', marginTop: '3px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {!hasFund ? 'Sin fondo' : isOverFund ? 'Excedido' : 'Asignado'}
              </span>
            </div>
          </div>

          {/* Legend / Key Figures */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Fondo / Meta disponible</div>
              <div className="font-mono" style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                <CompactMoney val={fundTotal} currency={budget.currency} />
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Total presupuestado</div>
              <div className="font-mono" style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                <CompactMoney val={totalBudgeted} currency={budget.currency} />
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {!hasFund
                  ? 'Por asignar'
                  : isOverFund
                    ? 'Te pasaste por'
                    : unallocated === 0
                      ? 'Estado'
                      : 'Te queda por asignar'}
              </div>
              <div
                className="font-mono"
                style={{
                  fontSize: '0.98rem',
                  fontWeight: 800,
                  color: !hasFund
                    ? 'var(--text-muted)'
                    : isOverFund
                      ? 'var(--accent-rose)'
                      : 'var(--accent-emerald-light)'
                }}
              >
                {!hasFund ? (
                  'Define tu fondo'
                ) : unallocated === 0 ? (
                  '¡Cuadrado al 100%!'
                ) : (
                  <CompactMoney
                    val={Math.abs(unallocated)}
                    currency={budget.currency}
                    prefix={isOverFund ? '-' : ''}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Nature Breakdown Mini-Pills (Regla 50/30/20) */}
        <div className="completion-radial-breakdown">
          {Object.entries(natureBreakdown).map(([key, item]) => {
            const ItemIcon = item.icon;
            const sharePercent = shareBase > 0 ? Math.round((item.budgeted / shareBase) * 100) : 0;
            return (
              <div
                key={key}
                style={{
                  background: 'var(--bg-subtle)',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  border: '1px solid var(--border-subtle)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
                  <ItemIcon size={13} style={{ color: item.color, flexShrink: 0 }} />
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {item.label}
                  </span>
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: item.color, fontFamily: 'monospace' }}>
                  <CompactMoney val={item.budgeted} currency={budget.currency} />
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {sharePercent}% (meta {item.target})
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
