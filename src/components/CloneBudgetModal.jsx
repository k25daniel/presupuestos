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
        style={{ maxWidth: '520px' }} 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="brand-icon">
              <Copy size={20} />
            </div>
            <div>
              <h3 className="modal-title">
                Duplicar Presupuesto
              </h3>
              <p className="type-caption" style={{ color: 'var(--text-muted)' }}>
                Copia "{budget?.name}" con sus categorías y montos
              </p>
            </div>
          </div>
          <button type="button" className="delete-btn" onClick={onClose} title="Cerrar">✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div>
              <label className="form-label">Nombre en el nuevo mes</label>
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

            <div>
              <label className="form-label">Mes destino</label>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                <button
                  type="button"
                  className={`btn ${targetMonth === nextMonth ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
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
                style={{ width: '100%' }}
                required
              />
            </div>

            <div className="glass-inset type-caption" style={{ padding: '16px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              ℹ️ <strong style={{ color: 'var(--text-primary)' }}>¿Qué se conserva?</strong>
              <br />
              Se copiarán tu Fondo / Meta, todas las categorías, subcategorías, montos presupuestados y colaboradores compartidos para el nuevo mes.
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              <Check size={16} />
              <span>{isSubmitting ? 'Duplicando...' : 'Duplicar Presupuesto'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
