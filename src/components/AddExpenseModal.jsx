import React, { useState, useEffect, useRef } from 'react';
import { 
  PlusCircle, 
  Check, 
  Sparkles, 
  CreditCard, 
  DollarSign, 
  Calendar, 
  Folder, 
  Smartphone,
  Info,
  Pencil,
  Loader2
} from 'lucide-react';
import { api } from '../services/api';

const QUICK_CARDS = [
  'Apple Pay',
  'Visa BAC',
  'Mastercard',
  'Efectivo',
  'Transferencia'
];

export function AddExpenseModal({
  budgets = [],
  activeBudgetId,
  currentMonth,
  initialData = null,
  isEditing = false,
  expenseToEdit = null,
  onClose,
  onAddManualExpense,
  onExpenseUpdated
}) {
  const targetData = expenseToEdit || initialData;
  const isEditMode = isEditing || !!expenseToEdit;

  const [selectedBudgetId, setSelectedBudgetId] = useState(
    targetData?.budgetId || activeBudgetId || budgets[0]?.id || ''
  );
  const [amount, setAmount] = useState(targetData?.amount !== undefined ? String(targetData.amount) : '');
  const [merchant, setMerchant] = useState(targetData?.merchant || '');
  const [card, setCard] = useState(targetData?.bank || targetData?.card || '');
  const [categoryId, setCategoryId] = useState(targetData?.categoryId || '');
  const [itemId, setItemId] = useState(targetData?.itemId || '');
  const [date, setDate] = useState(
    targetData?.date ? new Date(targetData.date).toISOString().substring(0, 10) : new Date().toISOString().substring(0, 10)
  );
  const [createRule, setCreateRule] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sugerencia inteligente (solo si no es modo edición)
  const [suggestion, setSuggestion] = useState(null);
  const [isLoadingSuggestion, setIsLoadingSuggestion] = useState(false);
  const [suggestionApplied, setSuggestionApplied] = useState(false);

  const currentBudget = budgets.find(b => b.id === selectedBudgetId) || budgets[0];
  const [currency, setCurrency] = useState(targetData?.currency || currentBudget?.currency || 'CRC');
  const currentCats = currentBudget?.categories || [];
  const selectedCat = currentCats.find(c => c.id === categoryId) || currentCats[0];
  const currentItems = selectedCat?.subcategories || selectedCat?.items || [];

  // Al cambiar el presupuesto activo, ajustar moneda si es nuevo gasto
  useEffect(() => {
    if (currentBudget && !targetData?.currency) {
      setCurrency(currentBudget.currency);
    }
  }, [currentBudget]);

  // Si cambia el presupuesto, asegurar que la categoría seleccionada pertenezca a él
  useEffect(() => {
    if (currentCats.length > 0) {
      const exists = currentCats.some(c => c.id === categoryId);
      if (!exists && !suggestionApplied && !isEditMode) {
        setCategoryId(currentCats[0]?.id || '');
        setItemId('');
      }
    }
  }, [selectedBudgetId, currentCats]);

  // Debounce para consultar sugerencias inteligentes al escribir el comercio o seleccionar tarjeta
  const searchTimeoutRef = useRef(null);
  useEffect(() => {
    if (isEditMode) return;
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    const query = merchant.trim();
    if (!query && !card.trim()) {
      setSuggestion(null);
      return;
    }

    setIsLoadingSuggestion(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await api.getExpenseSuggestion({
          merchant: query,
          card: card.trim()
        });

        if (res && res.hasSuggestion && res.suggestion) {
          setSuggestion(res.suggestion);
          if (!suggestionApplied && res.suggestion.budgetId) {
            setSelectedBudgetId(res.suggestion.budgetId);
            setCategoryId(res.suggestion.categoryId);
            setItemId(res.suggestion.itemId || '');
            setSuggestionApplied(true);
          }
        } else {
          setSuggestion(null);
        }
      } catch (err) {
        console.warn('Error obteniendo sugerencia:', err);
        setSuggestion(null);
      } finally {
        setIsLoadingSuggestion(false);
      }
    }, 280);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [merchant, card, isEditMode]);

  const applySuggestion = (sug) => {
    if (!sug) return;
    if (sug.budgetId) setSelectedBudgetId(sug.budgetId);
    if (sug.categoryId) setCategoryId(sug.categoryId);
    if (sug.itemId) setItemId(sug.itemId);
    setSuggestionApplied(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !merchant.trim()) return;

    const payload = {
      customAmount: amount,
      amount: Number(amount),
      customMerchant: merchant.trim(),
      merchant: merchant.trim(),
      customCurrency: currency,
      currency,
      card: card.trim() || 'Atajo / Manual',
      bank: card.trim() || 'Atajo / Manual',
      date,
      targetBudgetId: selectedBudgetId,
      budgetId: selectedBudgetId,
      categoryId: categoryId || currentCats[0]?.id,
      itemId: itemId || null,
      subcategoryId: itemId || null,
      createRule
    };

    if (isEditMode && targetData?.id) {
      try {
        setIsSubmitting(true);
        await api.updateExpense(targetData.id, payload);
        if (onExpenseUpdated) onExpenseUpdated();
        onClose();
      } catch (err) {
        alert('Error al actualizar gasto: ' + err.message);
      } finally {
        setIsSubmitting(false);
      }
    } else {
      if (onAddManualExpense) {
        onAddManualExpense(payload);
      }
      onClose();
    }
  };

  const currencySymbol = currency === 'USD' ? '$' : '₡';

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content" 
        style={{ 
          maxWidth: '560px',
          borderRadius: 'var(--radius-lg)'
        }} 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="modal-header" style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div 
              className="brand-icon" 
              style={{ 
                width: '38px', 
                height: '38px',
                background: isEditMode 
                  ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(99, 102, 241, 0.2))' 
                  : 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(99, 102, 241, 0.2))',
                color: isEditMode ? 'var(--accent-amber)' : 'var(--accent-color)'
              }}
            >
              {isEditMode ? <Pencil size={19} /> : <Smartphone size={19} />}
            </div>
            <div>
              <h3 className="modal-title" style={{ fontSize: '1.15rem' }}>
                {isEditMode ? 'Editar Gasto' : 'Registrar Gasto'}
              </h3>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                {isEditMode 
                  ? 'Modifica el monto, comercio, fecha o partida asignada' 
                  : 'Atajos de Apple, compras con tarjeta o registro manual'}
              </p>
            </div>
          </div>
          <button className="delete-btn" onClick={onClose} style={{ fontSize: '1.2rem', padding: '6px' }}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '20px' }}>
            
            {/* 1. Monto y Moneda */}
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Monto del Gasto</span>
                <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-input)', padding: '2px', borderRadius: 'var(--radius-full)' }}>
                  <button
                    type="button"
                    onClick={() => setCurrency('CRC')}
                    style={{
                      padding: '3px 10px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      borderRadius: 'var(--radius-full)',
                      border: 'none',
                      cursor: 'pointer',
                      background: currency === 'CRC' ? 'var(--accent-emerald)' : 'transparent',
                      color: currency === 'CRC' ? '#fff' : 'var(--text-secondary)'
                    }}
                  >
                    ₡ CRC
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrency('USD')}
                    style={{
                      padding: '3px 10px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      borderRadius: 'var(--radius-full)',
                      border: 'none',
                      cursor: 'pointer',
                      background: currency === 'USD' ? 'var(--accent-emerald)' : 'transparent',
                      color: currency === 'USD' ? '#fff' : 'var(--text-secondary)'
                    }}
                  >
                    $ USD
                  </button>
                </div>
              </label>

              <div style={{ position: 'relative', width: '100%' }}>
                <span 
                  style={{ 
                    position: 'absolute', 
                    left: '14px', 
                    top: '50%', 
                    transform: 'translateY(-50%)', 
                    fontSize: '1.25rem', 
                    fontWeight: 800, 
                    color: 'var(--accent-color)',
                    fontFamily: 'monospace'
                  }}
                >
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  step="any"
                  className="input-text font-mono"
                  placeholder={currency === 'USD' ? '0.00' : '0'}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  autoFocus
                  style={{
                    fontSize: '1.35rem',
                    fontWeight: 800,
                    paddingLeft: '38px',
                    height: '52px',
                    width: '100%',
                    borderRadius: 'var(--radius-md)'
                  }}
                />
              </div>
            </div>

            {/* 2. Comercio y Tarjeta */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div className="form-group">
                <label className="form-label">Comercio / Detalle</label>
                <input
                  type="text"
                  className="input-text"
                  placeholder="ej: Automercado, Uber, Gasolinera..."
                  value={merchant}
                  onChange={(e) => {
                    setMerchant(e.target.value);
                    setSuggestionApplied(false);
                  }}
                  required
                  style={{ height: '46px', width: '100%' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Tarjeta / Cuenta Usada</label>
                <input
                  type="text"
                  className="input-text"
                  placeholder="ej: Visa BAC, Mastercard..."
                  value={card}
                  onChange={(e) => {
                    setCard(e.target.value);
                    setSuggestionApplied(false);
                  }}
                  style={{ height: '46px', width: '100%' }}
                />
              </div>
            </div>

            {/* Accesos rápidos de Tarjeta */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '-4px' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', alignSelf: 'center', marginRight: '4px' }}>
                Atajo rápido:
              </span>
              {QUICK_CARDS.map(qc => (
                <button
                  key={qc}
                  type="button"
                  onClick={() => {
                    setCard(qc);
                    setSuggestionApplied(false);
                  }}
                  style={{
                    padding: '4px 10px',
                    fontSize: '0.72rem',
                    borderRadius: 'var(--radius-full)',
                    background: card.toLowerCase().includes(qc.toLowerCase()) ? 'var(--accent-color-light)' : 'rgba(255, 255, 255, 0.05)',
                    color: card.toLowerCase().includes(qc.toLowerCase()) ? '#090d16' : 'var(--text-secondary)',
                    border: '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    fontWeight: 600,
                    transition: 'all 0.15s ease'
                  }}
                >
                  {qc}
                </button>
              ))}
            </div>

            {/* 3. Bloque de Sugerencia Inteligente (si aplica y no es edición) */}
            {!isEditMode && suggestion && (
              <div 
                style={{
                  background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(16, 185, 129, 0.12))',
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Sparkles size={15} style={{ color: 'var(--accent-amber)' }} />
                    <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--accent-amber)' }}>
                      Sugerencia Automática Detectada
                    </span>
                  </div>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    {suggestion.reason}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginTop: '2px' }}>
                  <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {suggestion.budgetName} <span style={{ color: 'var(--text-muted)' }}>›</span> {suggestion.categoryName} {suggestion.itemName ? <><span style={{ color: 'var(--text-muted)' }}>›</span> {suggestion.itemName}</> : ''}
                  </div>

                  <button
                    type="button"
                    onClick={() => applySuggestion(suggestion)}
                    style={{
                      padding: '4px 12px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      borderRadius: 'var(--radius-full)',
                      background: 'var(--accent-emerald)',
                      color: '#ffffff',
                      border: 'none',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Check size={13} />
                    <span>Usar sugerencia</span>
                  </button>
                </div>
              </div>
            )}

            {/* 4. Selectores en Cascada Interactivos */}
            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              
              {/* Presupuesto (Botones) */}
              <div className="form-group">
                <label className="form-label">1. Presupuesto Destino</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {budgets.map(b => {
                    const isSelected = selectedBudgetId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setSelectedBudgetId(b.id);
                          const cats = b.categories || [];
                          setCategoryId(cats[0]?.id || '');
                          setItemId('');
                        }}
                        style={{
                          padding: '10px 14px',
                          borderRadius: '12px',
                          border: isSelected ? '2px solid var(--accent-amber)' : '1px solid var(--border-subtle)',
                          background: isSelected ? 'rgba(245, 158, 11, 0.1)' : 'rgba(255,255,255,0.03)',
                          color: isSelected ? 'var(--accent-amber)' : 'var(--text-secondary)',
                          fontSize: '0.85rem',
                          fontWeight: isSelected ? '700' : '500',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <span>{b.isMain ? '⭐' : '📁'}</span>
                        <span>{b.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Categoría (Botones) */}
              <div className="form-group">
                <label className="form-label">2. Categoría</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {currentCats.map(c => {
                    const isSelected = categoryId === c.id || (!categoryId && currentCats[0]?.id === c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setCategoryId(c.id);
                          setItemId(''); // Limpiar subcategoría al cambiar categoría
                        }}
                        style={{
                          padding: '8px 14px',
                          borderRadius: '20px',
                          border: isSelected ? 'none' : '1px solid var(--border-subtle)',
                          background: isSelected ? 'var(--accent-indigo)' : 'rgba(255,255,255,0.03)',
                          color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                          fontSize: '0.82rem',
                          fontWeight: isSelected ? '600' : '400',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          boxShadow: isSelected ? '0 2px 8px rgba(99, 102, 241, 0.3)' : 'none'
                        }}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subcategoría (Botones, solo aparece tras elegir categoría) */}
              {(categoryId || currentCats[0]?.id) && currentItems.length > 0 && (
                <div className="form-group" style={{ animation: 'fadeIn 0.3s ease' }}>
                  <label className="form-label">3. Subcategoría</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '8px' }}>
                    {currentItems.map(i => {
                      const isSelected = itemId === i.id;
                      const natEmoji = i.nature === 'ahorro' ? '🌱' : (i.nature === 'no_esencial' ? '✨' : '🛡️');
                      return (
                        <button
                          key={i.id}
                          type="button"
                          onClick={() => setItemId(i.id === itemId ? '' : i.id)} // Permite deseleccionar
                          style={{
                            padding: '10px 10px',
                            borderRadius: '12px',
                            border: isSelected ? '1px solid var(--accent-cyan)' : '1px solid var(--border-subtle)',
                            background: isSelected ? 'rgba(14, 165, 233, 0.12)' : 'rgba(255,255,255,0.02)',
                            color: isSelected ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                            fontSize: '0.78rem',
                            textAlign: 'left',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            lineHeight: 1.2
                          }}
                        >
                          <span style={{ fontSize: '1rem' }}>{natEmoji}</span>
                          <span style={{ fontWeight: isSelected ? '600' : '400' }}>{i.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

              {/* Fecha y Recordar Regla */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', alignItems: 'center' }}>
                <div className="form-group">
                  <label className="form-label">Fecha del Gasto</label>
                  <input
                    type="date"
                    className="input-text"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    style={{ height: '46px', width: '100%' }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '16px' }}>
                  <input
                    type="checkbox"
                    id="createRuleCheck"
                    checked={createRule}
                    onChange={(e) => setCreateRule(e.target.checked)}
                    style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--accent-color)' }}
                  />
                  <label htmlFor="createRuleCheck" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    Recordar esta asignación para futuras compras en este comercio
                  </label>
                </div>
              </div>
            </div>

          </div>

          {/* Footer Modal */}
          <div className="modal-footer" style={{ padding: '14px 20px', gap: '10px' }}>
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={onClose} 
              disabled={isSubmitting}
              style={{ height: '46px' }}
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={isSubmitting}
              style={{ 
                height: '46px', 
                padding: '0 24px', 
                fontSize: '0.92rem',
                flex: 1,
                maxWidth: '360px'
              }}
            >
              {isSubmitting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Check size={18} />
              )}
              <span>
                {isEditMode 
                  ? 'Guardar Cambios' 
                  : `Guardar en ${currentBudget?.name || 'Presupuesto'}`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
