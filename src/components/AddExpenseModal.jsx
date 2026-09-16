import React, { useState } from 'react';
import { PlusCircle, Check } from 'lucide-react';

export function AddExpenseModal({
  budgets = [],
  activeBudgetId,
  currentMonth,
  onClose,
  onAddManualExpense
}) {
  const [selectedBudgetId, setSelectedBudgetId] = useState(activeBudgetId || budgets[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [itemId, setItemId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().substring(0, 10));

  const currentBudget = budgets.find(b => b.id === selectedBudgetId) || budgets[0];
  const currentCats = currentBudget?.categories || [];
  const selectedCat = currentCats.find(c => c.id === categoryId) || currentCats[0];
  const currentItems = selectedCat?.subcategories || selectedCat?.items || [];
  const currency = currentBudget?.currency || 'CRC';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!amount || !merchant.trim()) return;

    onAddManualExpense({
      customAmount: amount,
      customMerchant: merchant.trim(),
      customCurrency: currency,
      date,
      targetBudgetId: selectedBudgetId,
      categoryId: categoryId || currentCats[0]?.id,
      itemId: itemId || null,
      subcategoryId: itemId || null
    });

    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="brand-icon" style={{ width: '36px', height: '36px' }}>
              <PlusCircle size={18} />
            </div>
            <div>
              <h3 className="modal-title" style={{ fontSize: '1.2rem' }}>
                Registrar Gasto Manual
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Ingresa compras en efectivo o pagos sin comprobante digital
              </p>
            </div>
          </div>
          <button className="delete-btn" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* 1. Presupuesto Destino */}
            <div>
              <label className="form-label">¿A cuál Presupuesto pertenece?</label>
              <select
                className="select-input"
                value={selectedBudgetId}
                onChange={(e) => {
                  setSelectedBudgetId(e.target.value);
                  const bgt = budgets.find(b => b.id === e.target.value);
                  const cats = bgt?.categories || [];
                  setCategoryId(cats[0]?.id || '');
                  setItemId('');
                }}
              >
                {budgets.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.currency}) {b.isMain ? '⭐ Principal' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Fecha del Gasto */}
            <div>
              <label className="form-label">Fecha del Gasto</label>
              <input
                type="date"
                className="input-text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            {/* 3. Categoría y Subcategoría */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label className="form-label">Categoría</label>
                <select
                  className="select-input"
                  value={categoryId || currentCats[0]?.id}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setItemId('');
                  }}
                >
                  {currentCats.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Subcategoría (Opcional)</label>
                <select
                  className="select-input"
                  value={itemId}
                  onChange={(e) => setItemId(e.target.value)}
                >
                  <option value="">General</option>
                  {currentItems.map(i => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4. Monto */}
            <div>
              <label className="form-label">Monto ({currency === 'USD' ? '$ USD' : '₡ CRC'})</label>
              <input
                type="number"
                step="any"
                className="input-text"
                placeholder={currency === 'USD' ? 'ej: 45.50' : 'ej: 18000'}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                autoFocus
              />
            </div>

            {/* 5. Comercio / Descripción */}
            <div>
              <label className="form-label">Comercio o Detalle de Compra</label>
              <input
                type="text"
                className="input-text"
                placeholder="ej: Restaurante, Gasolinera, Farmacia, Souvenirs"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              <Check size={16} /> Guardar en {currentBudget?.name}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
