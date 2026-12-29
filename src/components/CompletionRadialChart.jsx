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

  // Cálculo SVG para medidor radial circular (144px = 18 * 8px)
  const radius = 60;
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

  // Desglose por naturaleza (Regla 50/30/20) basado en montos presupuestados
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

  const shareBase = hasFund ? fundTotal : totalBudgeted;

  return (
    <div className="glass-layer-2 completion-radial-card">
      {/* Cabecera */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--accent-bg)',
            border: '1px solid var(--accent-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-color)',
            flexShrink: 0
          }}>
            <PieChart size={18} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 className="type-h3" style={{ margin: 0 }}>
                Distribución del Presupuesto
              </h2>
              <InfoTooltip
                title="Distribución de tu Fondo"
                content="Muestra qué porcentaje de tu Fondo / Meta mensual ya repartiste entre tus categorías y cómo se divide según la regla 50/30/20."
              />
            </div>
            <p className="type-caption" style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
              Planificación mensual frente a tu fondo disponible
            </p>
          </div>
        </div>

        {budget.isMain && (
          <span
            className="type-overline"
            style={{
              padding: '4px 12px',
              borderRadius: 'var(--radius-full)',
              background: 'var(--accent-amber-bg)',
              color: 'var(--accent-amber)',
              border: '1px solid rgba(245, 158, 11, 0.3)'
            }}
          >
            ⭐ Principal
          </span>
        )}
      </div>

      {/* Cuerpo Principal: Medidor + Punto Focal Display + Regla 50/30/20 */}
      <div className="completion-radial-body">
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          {/* Medidor Radial SVG */}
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

              <circle
                cx="72"
                cy="72"
                r={radius}
                stroke="var(--bg-track)"
                strokeWidth="12"
                fill="transparent"
              />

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

            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                pointerEvents: 'none',
                gap: '4px'
              }}
            >
              <span
                className="type-h1 font-mono"
                style={{ color: hasFund ? gaugeColor : 'var(--text-muted)' }}
              >
                {hasFund ? `${percentAssigned}%` : '—'}
              </span>
              <span className="type-overline">
                {!hasFund ? 'Sin fondo' : isOverFund ? 'Excedido' : 'Asignado'}
              </span>
            </div>
          </div>

          {/* Cifra Focal Principal + Resumen Secundario */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
            <div>
              <div className="type-overline" style={{ marginBottom: '4px' }}>
                {!hasFund
                  ? 'Estado del Fondo'
                  : isOverFund
                    ? 'Te pasaste por'
                    : unallocated === 0
                      ? 'Estado del Presupuesto'
                      : 'Te queda por asignar'}
              </div>
              <div
                className="type-display font-mono"
                style={{
                  color: !hasFund
                    ? 'var(--text-muted)'
                    : isOverFund
                      ? 'var(--accent-rose)'
                      : 'var(--accent-emerald-light)'
                }}
              >
                {!hasFund ? (
                  'Sin definir'
                ) : unallocated === 0 ? (
                  'Cuadrado'
                ) : (
                  <CompactMoney
                    val={Math.abs(unallocated)}
                    currency={budget.currency}
                    prefix={isOverFund ? '-' : ''}
                  />
                )}
              </div>
            </div>

            {/* Datos de contexto agrupados horizontalmente */}
            <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
              <div>
                <div className="type-caption" style={{ color: 'var(--text-muted)' }}>Fondo / Meta</div>
                <div className="type-h3 font-mono" style={{ marginTop: '4px' }}>
                  <CompactMoney val={fundTotal} currency={budget.currency} />
                </div>
              </div>

              <div>
                <div className="type-caption" style={{ color: 'var(--text-muted)' }}>Presupuestado</div>
                <div className="type-h3 font-mono" style={{ marginTop: '4px', color: 'var(--text-secondary)' }}>
                  <CompactMoney val={totalBudgeted} currency={budget.currency} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Desglose 50/30/20 en Contenedores Glass Inset */}
        <div className="completion-radial-breakdown">
          {Object.entries(natureBreakdown).map(([key, item]) => {
            const ItemIcon = item.icon;
            const sharePercent = shareBase > 0 ? Math.round((item.budgeted / shareBase) * 100) : 0;
            return (
              <div
                key={key}
                className="glass-inset"
                style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <ItemIcon size={14} style={{ color: item.color, flexShrink: 0 }} />
                  <span className="type-overline" style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {item.label}
                  </span>
                </div>
                <div className="type-h3 font-mono" style={{ color: item.color }}>
                  <CompactMoney val={item.budgeted} currency={budget.currency} />
                </div>
                <div className="type-caption font-mono" style={{ color: 'var(--text-muted)' }}>
                  {sharePercent}% · meta {item.target}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
