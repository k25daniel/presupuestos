import React, { useState } from 'react';
import { Copy, Sparkles, Check } from 'lucide-react';

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

function getNextMonth(monthStr) {
  if (!monthStr) return '';
  const [y, m] = monthStr.split('-').map(Number);
  const nextDate = new Date(y, m, 1);
  return `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthName(monthStr) {
  if (!monthStr) return '';
  const [y, m] = monthStr.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function CloneBudgetModal({
  budget,
  currentMonth,
  onClose,
  onClone
}) {
  const nextMonth = getNextMonth(currentMonth);
  const [targetMonth, setTargetMonth] = useState(nextMonth);
  const [budgetName, setBudgetName] = useState(budget?.name || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!budgetName.trim() || !targetMonth) return;
    try {
      setIsSubmitting(true);
      await onClone(targetMonth, budgetName.trim());
      onClose();
    } catch (err) {
      alert('Error al duplicar: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content" 
        style={{ maxWidth: '520px', width: '92%' }} 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div 
              className="brand-icon" 
              style={{ 
                width: '42px', 
                height: '42px', 
                borderRadius: '12px',
                background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.25), rgba(16, 185, 129, 0.25))',
                color: 'var(--accent-indigo)' 
              }}
            >
              <Copy size={22} />
            </div>
            <div>
              <h3 className="modal-title" style={{ fontSize: '1.25rem' }}>
                Duplicar Presupuesto
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Copia "{budget?.name}" con sus categorías y metas intactas
              </p>
            </div>
          </div>
          <button className="delete-btn" onClick={onClose} title="Cerrar">✕</button>
        </div>

        <form onSubmit={handleSubmit} style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Nombre del nuevo presupuesto */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Nombre en el nuevo mes
            </label>
            <input
              type="text"
              className="form-input"
              value={budgetName}
              onChange={(e) => setBudgetName(e.target.value)}
              placeholder="Ej. Presupuesto Familiar"
              required
              style={{ width: '100%' }}
            />
          </div>

          {/* Mes Destino */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Mes destino
            </label>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '8px' }}>
              <button
                type="button"
                className={`btn ${targetMonth === nextMonth ? 'btn-primary' : 'btn-secondary'}`}
                style={{ flex: 1, fontSize: '0.85rem', padding: '8px 12px', gap: '6px' }}
                onClick={() => setTargetMonth(nextMonth)}
              >
                <Sparkles size={14} />
                <span>Próximo Mes ({formatMonthName(nextMonth)})</span>
              </button>
            </div>
            <input
              type="month"
              className="form-input"
              value={targetMonth}
              onChange={(e) => setTargetMonth(e.target.value)}
              style={{ width: '100%', fontSize: '0.9rem' }}
              required
            />
          </div>

          <div style={{
            background: 'rgba(255, 255, 255, 0.03)',
            padding: '12px 14px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.5
          }}>
            ℹ️ <strong style={{ color: 'var(--text-primary)' }}>¿Qué se conserva?</strong>
            <br />
            Se transferirán todas las categorías, subcategorías, montos proyectados y colaboradores compartidos. Los gastos del nuevo mes iniciarán en ₡0.
          </div>

          <div className="modal-footer" style={{ marginTop: '8px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting} style={{ gap: '6px' }}>
              <Check size={16} />
              <span>{isSubmitting ? 'Duplicando...' : 'Duplicar Presupuesto'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
