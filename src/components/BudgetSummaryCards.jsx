import React, { useState } from 'react';
import { Wallet, Target, PiggyBank, Edit2, Check, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { CompletionRadialChart } from './CompletionRadialChart';
import { InfoTooltip } from './InfoTooltip';
import { CompactMoney } from './CompactMoney';

export function BudgetSummaryCards({
  budget,
  allBudgets = [],
  onUpdateIncome
}) {
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [incomeVal, setIncomeVal] = useState(budget?.incomeEstimate || 0);

  const fundTotal = Number(budget?.incomeEstimate) || 0;
  const budgeted = Number(budget?.totalBudgeted) || 0;
  const unallocated = fundTotal - budgeted;
  const hasFund = fundTotal > 0;
  const percentAssigned = hasFund ? Math.round((budgeted / fundTotal) * 100) : 0;
  const isOverFund = hasFund && unallocated < 0;
  const isExact = hasFund && unallocated === 0;

  let progressColorClass = 'emerald';
  if (percentAssigned > 100) progressColorClass = 'rose';
  else if (percentAssigned >= 90 && percentAssigned < 100) progressColorClass = 'amber';

  const handleSaveIncome = () => {
    if (onUpdateIncome) {
      onUpdateIncome(Math.max(0, Number(incomeVal) || 0));
    }
    setIsEditingIncome(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSaveIncome();
    if (e.key === 'Escape') setIsEditingIncome(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
      {/* Gráfico de Distribución del Presupuesto */}
      <CompletionRadialChart budget={budget} allBudgets={allBudgets} />

      {/* 3 Tarjetas Claras del Presupuesto Mensual */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
        {/* 1. Fondo / Meta Total del Mes */}
        <div className="glass-panel kpi-card">
          <div className="kpi-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="kpi-title">Fondo / Meta del Mes</span>
              <InfoTooltip
                title="Tu Fondo Total"
                content="Es el dinero total que tienes disponible este mes para repartir entre todas tus categorías."
              />
            </div>
            <div className="kpi-icon-wrap" style={{ background: 'var(--accent-bg)', color: 'var(--accent-color)' }}>
              <Wallet size={18} />
            </div>
          </div>

          {isEditingIncome ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
              <input
                type="number"
                className="item-input-budgeted"
                value={incomeVal}
                onChange={(e) => setIncomeVal(e.target.value)}
                onKeyDown={handleKeyDown}
                autoFocus
                style={{ width: '100%', maxWidth: '190px' }}
              />
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '6px 10px' }}
                onClick={handleSaveIncome}
                title="Guardar fondo"
              >
                <Check size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div className="kpi-value font-mono">
                <CompactMoney val={fundTotal} currency={budget?.currency} />
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                title="Editar tu fondo total del mes"
                onClick={() => {
                  setIncomeVal(fundTotal || '');
                  setIsEditingIncome(true);
                }}
                style={{ padding: '5px 10px', fontSize: '0.76rem', gap: '5px' }}
              >
                <Edit2 size={13} />
                <span>{hasFund ? 'Editar' : 'Definir'}</span>
              </button>
            </div>
          )}

          <div className="kpi-footer">
            <span>Total disponible para presupuestar</span>
          </div>
        </div>

        {/* 2. Total Presupuestado */}
        <div className="glass-panel kpi-card">
          <div className="kpi-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="kpi-title">Total Presupuestado</span>
              <InfoTooltip
                title="Total Asignado"
                content="Suma de todos los montos que ya asignaste en tus categorías y subcategorías."
              />
            </div>
            <div className="kpi-icon-wrap" style={{ background: 'var(--accent-cyan-bg)', color: 'var(--accent-cyan)' }}>
              <Target size={18} />
            </div>
          </div>

          <div className="kpi-value font-mono">
            <CompactMoney val={budgeted} currency={budget?.currency} />
          </div>

          {hasFund ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: '4px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Del fondo asignado</span>
                <span style={{ fontWeight: 700, color: isOverFund ? 'var(--accent-rose)' : 'var(--text-primary)' }}>
                  {percentAssigned}%
                </span>
              </div>
              <div className="progress-track">
                <div
                  className={`progress-fill ${progressColorClass}`}
                  style={{ width: `${Math.min(percentAssigned, 100)}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="kpi-footer">
              <span>Suma de todas tus categorías</span>
            </div>
          )}
        </div>

        {/* 3. Disponible por Asignar / Excedido */}
        <div className="glass-panel kpi-card">
          <div className="kpi-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="kpi-title">
                {!hasFund
                  ? 'Sin Asignar'
                  : isOverFund
                    ? 'Excedido del Fondo'
                    : isExact
                      ? 'Presupuesto Cuadrado'
                      : 'Te Falta por Asignar'}
              </span>
              <InfoTooltip
                title={isOverFund ? 'Te pasaste de tu fondo' : 'Dinero Libre por Asignar'}
                content={
                  !hasFund
                    ? 'Define tu Fondo / Meta del Mes para ver cuánto dinero te queda libre por repartir.'
                    : isOverFund
                      ? 'La suma de tus categorías supera tu Fondo / Meta del mes. Reduce alguna partida o ajusta tu fondo.'
                      : isExact
                        ? '¡Excelente! Ya repartiste el 100% de tu fondo mensual.'
                        : 'Es el dinero de tu Fondo / Meta que todavía no has asignado a ninguna categoría.'
                }
              />
            </div>
            <div
              className="kpi-icon-wrap"
              style={{
                background: isOverFund ? 'var(--accent-rose-bg)' : 'var(--accent-emerald-bg)',
                color: isOverFund ? 'var(--accent-rose)' : 'var(--accent-emerald)'
              }}
            >
              {isOverFund ? (
                <AlertTriangle size={18} />
              ) : isExact ? (
                <CheckCircle2 size={18} />
              ) : (
                <PiggyBank size={18} />
              )}
            </div>
          </div>

          <div
            className="kpi-value font-mono"
            style={{
              color: !hasFund
                ? 'var(--text-muted)'
                : isOverFund
                  ? 'var(--accent-rose)'
                  : 'var(--accent-emerald-light)'
            }}
          >
            {hasFund ? (
              <CompactMoney
                val={Math.abs(unallocated)}
                currency={budget?.currency}
                prefix={isOverFund ? '-' : ''}
              />
            ) : (
              '—'
            )}
          </div>

          <div className="kpi-footer">
            <span>
              {!hasFund
                ? 'Define tu Fondo / Meta para calcularlo'
                : isOverFund
                  ? 'Superaste tu fondo disponible este mes'
                  : isExact
                    ? '100% de tu fondo ya está distribuido'
                    : 'Disponible para repartir en categorías'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
