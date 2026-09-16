import React, { useState } from 'react';
import { DollarSign, TrendingDown, PiggyBank, Target, Edit2, Check, AlertTriangle } from 'lucide-react';
import { DailyAllowanceCard } from './DailyAllowanceCard';
import { CompletionRadialChart } from './CompletionRadialChart';

export function BudgetSummaryCards({
  budget,
  allBudgets = [],
  onUpdateIncome,
  onOpenExpenseHistory
}) {
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [incomeVal, setIncomeVal] = useState(budget?.incomeEstimate || 0);

  const currencySymbol = budget?.currency === 'USD' ? '$' : '₡';

  const formatMoney = (val) => {
    return `${currencySymbol} ${Math.round(val || 0).toLocaleString('es-CR')}`;
  };

  const budgeted = budget?.totalBudgeted || 0;
  const spent = budget?.totalSpent || 0;
  const remaining = budgeted - spent;
  const percentSpent = budgeted > 0 ? Math.round((spent / budgeted) * 100) : 0;
  const isOverbudget = remaining < 0;

  let progressColorClass = 'emerald';
  if (percentSpent > 85 && percentSpent <= 100) progressColorClass = 'amber';
  if (percentSpent > 100) progressColorClass = 'rose';

  const handleSaveIncome = () => {
    if (onUpdateIncome) {
      onUpdateIncome(Number(incomeVal));
    }
    setIsEditingIncome(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
      {/* Visual Data Dashboard: Radial Completion Chart + Dynamic Daily Allowance */}
      <div 
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '16px'
        }}
      >
        <CompletionRadialChart budget={budget} allBudgets={allBudgets} />
        <DailyAllowanceCard budget={budget} />
      </div>

      <div className="kpi-grid">
      {/* Fondo / Meta Proyectada */}
      <div className="glass-panel kpi-card" style={{ '--kpi-color': 'var(--accent-color)', '--kpi-bg': 'var(--accent-bg)' }}>
        <div className="kpi-header">
          <span className="kpi-title">Fondo / Meta Asignada</span>
          <div className="kpi-icon-wrap" style={{ background: 'var(--accent-bg)', color: 'var(--accent-color)' }}>
            <DollarSign size={18} />
          </div>
        </div>

        {isEditingIncome ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
            <input
              type="number"
              className="item-input-budgeted"
              value={incomeVal}
              onChange={(e) => setIncomeVal(e.target.value)}
              autoFocus
              style={{ width: '100%', maxWidth: '180px' }}
            />
            <button className="btn btn-primary" style={{ padding: '6px 10px' }} onClick={handleSaveIncome}>
              <Check size={16} />
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div className="kpi-value font-mono">
              {formatMoney(budget?.incomeEstimate)}
            </div>
            <button
              className="delete-btn"
              title="Modificar fondo asignado"
              onClick={() => {
                setIncomeVal(budget?.incomeEstimate || 0);
                setIsEditingIncome(true);
              }}
            >
              <Edit2 size={15} />
            </button>
          </div>
        )}

        <div className="kpi-footer">
          Moneda: {budget?.currency === 'USD' ? 'Dólares ($ USD)' : 'Colones (₡ CRC)'}
        </div>
      </div>

      {/* Total Presupuestado */}
      <div className="glass-panel kpi-card" style={{ '--kpi-color': '#0ea5e9', '--kpi-bg': 'rgba(14, 165, 233, 0.12)' }}>
        <div className="kpi-header">
          <span className="kpi-title">Total Presupuestado</span>
          <div className="kpi-icon-wrap">
            <Target size={18} />
          </div>
        </div>
        <div className="kpi-value font-mono">
          {formatMoney(budgeted)}
        </div>
        <div className="kpi-footer">
          Límite máximo definido en las subcategorías
        </div>
      </div>

      {/* Total Gastado Real - Clickeable para abrir historial */}
      <div 
        className="glass-panel kpi-card" 
        onClick={onOpenExpenseHistory}
        style={{ 
          '--kpi-color': 'var(--accent-color)', 
          '--kpi-bg': 'var(--accent-bg)',
          cursor: onOpenExpenseHistory ? 'pointer' : 'default',
          transition: 'all 0.15s ease'
        }}
        title="Haz clic para ver el historial detallado de gastos"
      >
        <div className="kpi-header">
          <span className="kpi-title">Gastado Real</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--accent-color)', fontWeight: 700 }}>
              Ver Historial ↗
            </span>
            <div className="kpi-icon-wrap" style={{ background: 'var(--accent-bg)', color: 'var(--accent-color)' }}>
              <TrendingDown size={18} />
            </div>
          </div>
        </div>
        <div className="kpi-value font-mono">
          {formatMoney(spent)}
        </div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Ejecución del presupuesto</span>
            <span style={{ fontWeight: 700, color: percentSpent > 100 ? 'var(--accent-rose)' : 'inherit' }}>
              {percentSpent}%
            </span>
          </div>
          <div className="progress-track">
            <div
              className={`progress-fill ${progressColorClass}`}
              style={{ width: `${Math.min(percentSpent, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Restante / Margen */}
      <div 
        className="glass-panel kpi-card" 
        style={{ 
          '--kpi-color': isOverbudget ? '#f43f5e' : '#10b981', 
          '--kpi-bg': isOverbudget ? 'rgba(244, 63, 94, 0.12)' : 'rgba(16, 185, 129, 0.12)' 
        }}
      >
        <div className="kpi-header">
          <span className="kpi-title">{isOverbudget ? 'Sobregiro' : 'Margen Disponible'}</span>
          <div className="kpi-icon-wrap">
            {isOverbudget ? <AlertTriangle size={18} /> : <PiggyBank size={18} />}
          </div>
        </div>
        <div 
          className="kpi-value font-mono"
          style={{ color: isOverbudget ? 'var(--accent-rose)' : 'var(--accent-emerald-light)' }}
        >
          {formatMoney(Math.abs(remaining))}
        </div>
        <div className="kpi-footer" style={{ color: isOverbudget ? 'var(--accent-rose)' : 'var(--text-secondary)' }}>
          {isOverbudget ? '⚠️ Se ha superado el monto asignado' : '✓ Disponible para este presupuesto'}
        </div>
      </div>
    </div>
  </div>
  );
}
