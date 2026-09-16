import React from 'react';
import { Zap, AlertCircle, CheckCircle2, TrendingUp } from 'lucide-react';

export function DailyAllowanceCard({ budget }) {
  if (!budget) return null;

  const currencySymbol = budget.currency === 'USD' ? '$' : '₡';
  const formatMoney = (val) => {
    return `${currencySymbol} ${Math.round(val || 0).toLocaleString('es-CR')}`;
  };

  const totalBudgeted = budget.totalBudgeted || 0;
  const totalSpent = budget.totalSpent || 0;
  const remaining = budget.remaining !== undefined ? budget.remaining : (totalBudgeted - totalSpent);
  const isOverbudget = remaining < 0;

  // Parámetros calculados desde el backend (o cálculo reactivo en caso de fallback)
  const daysInMonth = budget.daysInMonth || 30;
  const currentDay = budget.currentDay || new Date().getDate();
  const daysRemaining = budget.daysRemaining !== undefined ? budget.daysRemaining : Math.max(daysInMonth - currentDay + 1, 1);
  const dailyAllowance = budget.dailyAllowance !== undefined 
    ? budget.dailyAllowance 
    : (remaining > 0 && daysRemaining > 0 ? remaining / daysRemaining : 0);

  const timeElapsedPercent = budget.timeElapsedPercent || Math.round((currentDay / daysInMonth) * 100);
  const consumptionPercent = budget.consumptionPercent || (totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : 0);

  // Status visual
  let statusBadge = {
    label: 'Ritmo Saludable',
    color: 'var(--accent-emerald)',
    bg: 'rgba(16, 185, 129, 0.12)',
    border: 'rgba(16, 185, 129, 0.3)',
    icon: CheckCircle2
  };

  if (isOverbudget) {
    statusBadge = {
      label: 'Límite Excedido',
      color: 'var(--accent-rose)',
      bg: 'rgba(244, 63, 94, 0.12)',
      border: 'rgba(244, 63, 94, 0.3)',
      icon: AlertCircle
    };
  } else if (consumptionPercent > (timeElapsedPercent + 15) || consumptionPercent >= 85) {
    statusBadge = {
      label: 'Consumo Acelerado',
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.12)',
      border: 'rgba(245, 158, 11, 0.3)',
      icon: TrendingUp
    };
  }

  const StatusIcon = statusBadge.icon;

  return (
    <div 
      className="glass-panel daily-allowance-card"
      style={{
        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.01) 100%)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        padding: '18px 20px',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Background Glow */}
      <div 
        style={{
          position: 'absolute',
          top: '-40px',
          right: '-40px',
          width: '140px',
          height: '140px',
          borderRadius: '50%',
          background: isOverbudget ? 'rgba(244, 63, 94, 0.15)' : 'var(--accent-bg)',
          filter: 'blur(35px)',
          pointerEvents: 'none',
          zIndex: 0
        }}
      />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div 
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(16, 185, 129, 0.25))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#f59e0b'
            }}
          >
            <Zap size={17} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              Presupuesto Diario Restante
            </h4>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              Prorrateo dinámico al día de hoy
            </span>
          </div>
        </div>

        <div 
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '4px 9px',
            borderRadius: '20px',
            fontSize: '0.72rem',
            fontWeight: 700,
            background: statusBadge.bg,
            color: statusBadge.color,
            border: `1px solid ${statusBadge.border}`
          }}
        >
          <StatusIcon size={12} />
          <span>{statusBadge.label}</span>
        </div>
      </div>

      {/* Main Metric Value */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '8px 0 14px 0', position: 'relative', zIndex: 1 }}>
        <div 
          className="font-mono"
          style={{
            fontSize: '1.9rem',
            fontWeight: 900,
            color: isOverbudget ? 'var(--accent-rose)' : 'var(--text-primary)',
            letterSpacing: '-0.02em',
            lineHeight: 1
          }}
        >
          {isOverbudget ? '₡0' : formatMoney(dailyAllowance)}
        </div>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
          / por día
        </span>
      </div>

      {/* Formula & Breakdown strip */}
      <div 
        style={{
          background: 'rgba(0, 0, 0, 0.25)',
          borderRadius: 'var(--radius-sm)',
          padding: '10px 12px',
          border: '1px solid rgba(255, 255, 255, 0.05)',
          marginBottom: '12px',
          fontSize: '0.78rem',
          position: 'relative',
          zIndex: 1
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
          <span style={{ color: 'var(--text-muted)' }}>Fórmula aplicada:</span>
          <span style={{ color: 'var(--text-primary)', fontFamily: 'monospace', fontWeight: 700 }}>
            {formatMoney(Math.max(remaining, 0))} ÷ {daysRemaining} días
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)' }}>
          <span>Días restantes en el mes:</span>
          <strong style={{ color: '#38bdf8' }}>{daysRemaining} días (día {currentDay} de {daysInMonth})</strong>
        </div>
      </div>

      {/* Comparison: Month Progress vs Spending Progress */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
          <span>Mes transcurrido: <strong style={{ color: 'var(--text-primary)' }}>{timeElapsedPercent}%</strong></span>
          <span>Presupuesto gastado: <strong style={{ color: consumptionPercent > 100 ? 'var(--accent-rose)' : 'var(--text-primary)' }}>{consumptionPercent}%</strong></span>
        </div>
        <div style={{ position: 'relative', height: '8px', background: 'rgba(255, 255, 255, 0.06)', borderRadius: '4px', overflow: 'hidden' }}>
          {/* Marcador del tiempo */}
          <div 
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${Math.min(timeElapsedPercent, 100)}%`,
              background: 'rgba(255, 255, 255, 0.15)',
              borderRadius: '4px'
            }}
            title={`Tiempo transcurrido: ${timeElapsedPercent}%`}
          />
          {/* Barra de gasto */}
          <div 
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${Math.min(consumptionPercent, 100)}%`,
              background: isOverbudget ? 'var(--accent-rose)' : (consumptionPercent > timeElapsedPercent ? '#f59e0b' : 'var(--accent-emerald)'),
              borderRadius: '4px',
              transition: 'width 0.4s ease'
            }}
            title={`Gasto acumulado: ${consumptionPercent}%`}
          />
        </div>
      </div>
    </div>
  );
}
