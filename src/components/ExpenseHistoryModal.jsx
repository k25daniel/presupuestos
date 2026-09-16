import React, { useState, useEffect } from 'react';
import { 
  Receipt, 
  Trash2, 
  Search, 
  Filter, 
  Calendar, 
  User, 
  Folder, 
  DollarSign, 
  Loader2,
  AlertCircle,
  Pencil
} from 'lucide-react';
import { api } from '../services/api';
import { AddExpenseModal } from './AddExpenseModal';
import { CompactMoney } from './CompactMoney';

export function ExpenseHistoryModal({
  budget,
  currentUser,
  onClose,
  onExpenseDeleted
}) {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [deletingId, setDeletingId] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);

  const sym = budget?.currency === 'USD' ? '$' : '₡';

  const loadExpenses = async () => {
    if (!budget?.id) return;
    try {
      setLoading(true);
      setError('');
      const data = await api.getBudgetExpenses(budget.id);
      setExpenses(data || []);
    } catch (err) {
      setError(err.message || 'Error al cargar los gastos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, [budget?.id]);

  const handleDelete = async (voucherId, merchant, amount) => {
    if (!window.confirm(`¿Estás seguro de eliminar el gasto "${merchant}" por ${sym} ${Number(amount).toLocaleString('es-CR')}?`)) {
      return;
    }
    try {
      setDeletingId(voucherId);
      await api.deleteExpense(voucherId);
      setExpenses(prev => prev.filter(e => e.id !== voucherId));
      if (onExpenseDeleted) onExpenseDeleted();
    } catch (err) {
      alert('Error eliminando el gasto: ' + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const categories = budget?.categories || [];

  const filteredExpenses = expenses.filter(exp => {
    const matchesSearch = 
      (exp.merchant || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (exp.itemName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (exp.categoryName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(exp.amount || '').includes(searchTerm);

    const matchesCategory = selectedCategory === 'all' || exp.categoryId === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const totalFiltered = filteredExpenses.reduce((acc, exp) => acc + (Number(exp.amount) || 0), 0);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content" 
        style={{ maxWidth: '680px', width: '95%', maxHeight: '88vh', display: 'flex', flexDirection: 'column' }} 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header" style={{ paddingBottom: '16px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div 
              className="brand-icon" 
              style={{ 
                width: '42px', 
                height: '42px', 
                borderRadius: '12px',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(6, 95, 70, 0.4))',
                color: 'var(--accent-emerald)' 
              }}
            >
              <Receipt size={22} />
            </div>
            <div>
              <h3 className="modal-title" style={{ fontSize: '1.25rem' }}>
                Historial de Gastos
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {budget?.name} • {expenses.length} {expenses.length === 1 ? 'gasto registrado' : 'gastos registrados'}
              </p>
            </div>
          </div>
          <button className="delete-btn" onClick={onClose} title="Cerrar">✕</button>
        </div>

        {/* Barra de Filtros y Búsqueda */}
        <div style={{ padding: '16px 0 12px 0', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '180px' }}>
            <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-input"
              placeholder="Buscar comercio, subcategoría o monto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '36px', width: '100%', fontSize: '0.85rem' }}
            />
          </div>

          <div style={{ minWidth: '160px' }}>
            <select
              className="select-input"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{ width: '100%', fontSize: '0.85rem' }}
            >
              <option value="all">Todas las Categorías</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Resumen del Filtro */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '8px 14px',
          background: 'rgba(255, 255, 255, 0.03)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-subtle)',
          marginBottom: '14px',
          fontSize: '0.82rem'
        }}>
          <span style={{ color: 'var(--text-secondary)' }}>
            Mostrando {filteredExpenses.length} de {expenses.length} gastos
          </span>
          <span style={{ fontWeight: 800, color: '#34d399', fontFamily: 'monospace' }}>
            <CompactMoney val={totalFiltered} currency={budget?.currency} prefix="Subtotal: " />
          </span>
        </div>

        {/* Lista con Scroll */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '4px' }}>
          {loading ? (
            <div style={{ display: 'flex', height: '160px', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-emerald)' }}>
              <Loader2 className="animate-spin" size={32} />
            </div>
          ) : error ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#f87171' }}>
              <AlertCircle size={32} style={{ margin: '0 auto 8px auto', opacity: 0.8 }} />
              <div>{error}</div>
            </div>
          ) : filteredExpenses.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Receipt size={40} style={{ margin: '0 auto 10px auto', opacity: 0.4 }} />
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                {searchTerm || selectedCategory !== 'all' ? 'No se encontraron gastos con estos filtros' : 'No hay gastos registrados todavía'}
              </div>
              <div style={{ fontSize: '0.8rem' }}>
                Registra compras usando el botón "+ Nuevo Gasto" para que aparezcan aquí.
              </div>
            </div>
          ) : (
            filteredExpenses.map((exp) => {
              const expDate = exp.date ? new Date(exp.date) : new Date();
              const dateFormatted = expDate.toLocaleDateString('es-CR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
              });
              const isDeleting = deletingId === exp.id;
              const isMine = currentUser?.id && (exp.userId === currentUser.id);

              return (
                <div
                  key={exp.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid var(--border-subtle)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      background: 'rgba(16, 185, 129, 0.15)',
                      color: 'var(--accent-emerald)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <DollarSign size={18} />
                    </div>

                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#ffffff' }}>
                        {exp.merchant || 'Gasto'}
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '2px', fontSize: '0.74rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>
                          📅 {dateFormatted}
                        </span>
                        
                        <span style={{
                          padding: '1px 7px',
                          borderRadius: '6px',
                          background: 'rgba(255, 255, 255, 0.06)',
                          color: 'var(--text-secondary)'
                        }}>
                          📁 {exp.categoryName} • {exp.itemName}
                        </span>

                        {/* Indicador de quién registró el gasto */}
                        <span style={{
                          color: isMine ? 'var(--accent-emerald-light)' : 'var(--accent-indigo)',
                          fontWeight: 600
                        }}>
                          👤 {isMine ? 'Tú' : (exp.authorName || 'Colaborador')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <div style={{ textAlign: 'right' }}>
                      <CompactMoney
                        val={exp.amount}
                        currency={exp.currency || budget?.currency}
                        className="font-mono"
                        style={{ fontWeight: 800, fontSize: '1rem', color: '#f8fafc' }}
                      />
                    </div>

                    <button
                      type="button"
                      className="delete-btn"
                      title="Editar este gasto"
                      onClick={() => setEditingExpense(exp)}
                      style={{ padding: '6px', color: 'var(--accent-cyan)' }}
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      title="Eliminar este gasto"
                      disabled={isDeleting}
                      onClick={() => handleDelete(exp.id, exp.merchant, exp.amount)}
                      style={{ padding: '6px', opacity: isDeleting ? 0.3 : 0.7 }}
                    >
                      {isDeleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="modal-footer" style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose} style={{ width: '100%' }}>
            Cerrar
          </button>
        </div>
      </div>

      {/* Modal para Editar Gasto */}
      {editingExpense && (
        <AddExpenseModal
          budgets={[budget]}
          activeBudgetId={budget.id}
          isEditing={true}
          expenseToEdit={editingExpense}
          onClose={() => setEditingExpense(null)}
          onExpenseUpdated={() => {
            setEditingExpense(null);
            loadExpenses();
            if (onExpenseDeleted) onExpenseDeleted();
          }}
        />
      )}
    </div>
  );
}
