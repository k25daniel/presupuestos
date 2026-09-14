import React, { useState } from 'react';
import { 
  Plus, 
  Trash2, 
  Copy, 
  FolderPlus, 
  Check, 
  ShoppingBag, 
  Home, 
  ShoppingCart, 
  Car, 
  HeartPulse, 
  PiggyBank, 
  Utensils, 
  Tv, 
  Navigation, 
  TrendingUp,
  Folder,
  Plane,
  Sparkles,
  Users
} from 'lucide-react';

const ICON_MAP = {
  Home,
  Plane,
  Sparkles,
  ShoppingCart,
  Car,
  HeartPulse,
  PiggyBank,
  Utensils,
  Tv,
  ShoppingBag,
  Navigation,
  TrendingUp,
  Folder
};

export function BudgetTable({
  budget,
  currentMonth,
  onUpdateItem,
  onDeleteItem,
  onAddItem,
  onAddCategory,
  onDeleteCategory,
  onCloneBudget,
  onOpenShareBudget
}) {
  const [addingItemInCat, setAddingItemInCat] = useState(null);
  const [newItemName, setNewItemName] = useState('');
  const [newItemBudgeted, setNewItemBudgeted] = useState('');

  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Folder');

  const [selectedItemForVouchers, setSelectedItemForVouchers] = useState(null);

  const currencySymbol = budget?.currency === 'USD' ? '$' : '₡';

  const formatMoney = (val) => {
    return `${currencySymbol} ${(Math.round(val || 0)).toLocaleString('es-CR')}`;
  };

  const handleAddItemSubmit = (catId) => {
    if (!newItemName.trim()) return;
    onAddItem({
      categoryId: catId,
      name: newItemName.trim(),
      budgeted: Number(newItemBudgeted) || 0
    });
    setNewItemName('');
    setNewItemBudgeted('');
    setAddingItemInCat(null);
  };

  const handleAddCategorySubmit = (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    onAddCategory({
      name: newCatName.trim(),
      icon: newCatIcon
    });
    setNewCatName('');
    setShowAddCategoryModal(false);
  };

  const categories = budget?.categories || [];

  return (
    <div className="categories-container">
      {/* Banner para duplicar presupuesto si aplica */}
      <div className="clone-banner">
        <div className="clone-banner-info">
          <div className="clone-banner-icon">
            <Copy size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
              ¿Deseas duplicar este presupuesto para otro mes o evento?
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Crea una copia de "{budget?.name}" con sus categorías y límites intactos.
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button 
            type="button"
            className="btn btn-secondary"
            onClick={onOpenShareBudget}
            style={{ gap: '6px', color: 'var(--accent-indigo)' }}
            title="Compartir este presupuesto"
          >
            <Users size={15} />
            <span>Compartir</span>
          </button>
          <button 
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              const nextMonth = prompt('Ingresa el mes o nombre para la copia:', `${budget?.name} - Copia`);
              if (nextMonth) {
                onCloneBudget(currentMonth, nextMonth);
              }
            }}
          >
            <Copy size={15} />
            <span>Duplicar Presupuesto</span>
          </button>
        </div>
      </div>

      {/* Estado vacío cuando no hay categorías */}
      {categories.length === 0 && (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '48px 24px', margin: '20px 0', border: '1px dashed rgba(255,255,255,0.15)' }}>
          <Folder size={44} style={{ color: 'var(--text-muted)', marginBottom: '12px', opacity: 0.6 }} />
          <h4 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Presupuesto en Blanco
          </h4>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', maxWidth: '440px', margin: '0 auto 20px auto', lineHeight: 1.5 }}>
            Este presupuesto no tiene categorías todavía. Comienza creando una categoría para organizar y registrar tus partidas y gastos.
          </p>
          <button 
            type="button"
            className="btn btn-primary"
            style={{ padding: '10px 22px', fontSize: '0.92rem' }}
            onClick={() => setShowAddCategoryModal(true)}
          >
            <FolderPlus size={16} />
            <span>Agregar Primera Categoría</span>
          </button>
        </div>
      )}

      {/* Lista de Categorías */}
      {categories.map((category) => {
        const IconComponent = ICON_MAP[category.icon] || Folder;
        const totalBudgeted = category.totalBudgeted || 0;
        const totalSpent = category.totalSpent || 0;
        const remaining = totalBudgeted - totalSpent;
        const percentSpent = totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : 0;

        let barClass = 'emerald';
        if (percentSpent > 85 && percentSpent <= 100) barClass = 'amber';
        if (percentSpent > 100) barClass = 'rose';

        return (
          <div key={category.id} className="glass-panel category-card">
            {/* Header de Categoría */}
            <div className="category-header">
              <div className="category-title-group">
                <div className="category-icon-box">
                  <IconComponent size={20} />
                </div>
                <div>
                  <h3 className="category-name">{category.name}</h3>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {category.items?.length || 0} partidas
                  </div>
                </div>
              </div>

              {/* Estadísticas de la categoría */}
              <div className="category-stats">
                <div className="stat-pill">
                  <span className="stat-pill-label">Presupuestado</span>
                  <span className="stat-pill-val font-mono">{formatMoney(totalBudgeted)}</span>
                </div>

                <div className="stat-pill">
                  <span className="stat-pill-label">Gastado Real</span>
                  <span className="stat-pill-val font-mono" style={{ color: 'var(--accent-indigo-light)' }}>
                    {formatMoney(totalSpent)}
                  </span>
                </div>

                <div className="stat-pill">
                  <span className="stat-pill-label">Restante</span>
                  <span 
                    className="stat-pill-val font-mono" 
                    style={{ color: remaining < 0 ? 'var(--accent-rose)' : 'var(--accent-emerald-light)' }}
                  >
                    {formatMoney(remaining)}
                  </span>
                </div>

                <button
                  className="delete-btn"
                  title="Eliminar categoría"
                  onClick={() => {
                    if (window.confirm(`¿Eliminar la categoría "${category.name}"?`)) {
                      onDeleteCategory(category.id);
                    }
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            {/* Barra de progreso de la categoría */}
            <div style={{ padding: '0 24px', marginTop: '4px' }}>
              <div className="progress-track" style={{ height: '6px' }}>
                <div 
                  className={`progress-fill ${barClass}`}
                  style={{ width: `${Math.min(percentSpent, 100)}%` }}
                />
              </div>
            </div>

            {/* Lista de Partidas */}
            <div className="items-list">
              {category.items?.length === 0 ? (
                <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  No hay partidas en esta categoría aún. Agrega una abajo.
                </div>
              ) : (
                category.items.map((item) => {
                  const itemBudgeted = item.budgeted || 0;
                  const itemSpent = item.spent || 0;
                  const itemRemaining = itemBudgeted - itemSpent;
                  const itemPercent = itemBudgeted > 0 ? Math.round((itemSpent / itemBudgeted) * 100) : 0;

                  return (
                    <div key={item.id} className="item-row">
                      {/* Nombre y Tag de Vouchers */}
                      <div className="item-name-cell">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>{item.name}</span>
                          {item.voucherCount > 0 && (
                            <span 
                              className="voucher-tag" 
                              title="Ver detalles de gastos"
                              onClick={() => setSelectedItemForVouchers(item)}
                              style={{ cursor: 'pointer' }}
                            >
                              {item.voucherCount} gasto{item.voucherCount > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Presupuestado Editable */}
                      <div>
                        <input
                          type="number"
                          className="item-input-budgeted"
                          defaultValue={itemBudgeted}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== itemBudgeted) {
                              onUpdateItem({
                                categoryId: category.id,
                                itemId: item.id,
                                budgeted: val
                              });
                            }
                          }}
                        />
                      </div>

                      {/* Gastado Real */}
                      <div className="item-spent-cell">
                        {formatMoney(itemSpent)}
                      </div>

                      {/* Restante */}
                      <div className={`item-remaining-cell ${itemRemaining < 0 ? 'negative' : 'positive'}`}>
                        {formatMoney(itemRemaining)}
                      </div>

                      {/* Mini Barra de Porcentaje */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                          {itemPercent}%
                        </div>
                        <div className="progress-track" style={{ height: '4px', margin: 0 }}>
                          <div 
                            className={`progress-fill ${itemPercent > 100 ? 'rose' : itemPercent > 85 ? 'amber' : 'emerald'}`}
                            style={{ width: `${Math.min(itemPercent, 100)}%` }}
                          />
                        </div>
                      </div>

                      {/* Botón Eliminar */}
                      <div>
                        <button
                          className="delete-btn"
                          title="Eliminar partida"
                          onClick={() => onDeleteItem({
                            categoryId: category.id,
                            itemId: item.id
                          })}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer: Formulario para añadir partida */}
            <div className="category-footer">
              {addingItemInCat === category.id ? (
                <div className="add-item-form">
                  <input
                    type="text"
                    className="input-text"
                    placeholder="Nombre de la partida (ej: Tiquetes, Alquiler, Gasolina)"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    autoFocus
                  />
                  <input
                    type="number"
                    className="input-text"
                    placeholder={`Monto (${currencySymbol})`}
                    style={{ maxWidth: '160px' }}
                    value={newItemBudgeted}
                    onChange={(e) => setNewItemBudgeted(e.target.value)}
                  />
                  <button 
                    className="btn btn-primary"
                    onClick={() => handleAddItemSubmit(category.id)}
                  >
                    <Check size={16} /> Guardar
                  </button>
                  <button 
                    className="btn btn-secondary"
                    onClick={() => {
                      setAddingItemInCat(null);
                      setNewItemName('');
                      setNewItemBudgeted('');
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  className="btn btn-secondary"
                  style={{ fontSize: '0.82rem', padding: '6px 14px' }}
                  onClick={() => setAddingItemInCat(category.id)}
                >
                  <Plus size={14} />
                  <span>Añadir Partida</span>
                </button>
              )}
            </div>
          </div>
        );
      })}

      {/* Botón para añadir nueva categoría */}
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px' }}>
        <button 
          className="btn btn-secondary"
          style={{ padding: '12px 28px', fontSize: '0.95rem' }}
          onClick={() => setShowAddCategoryModal(true)}
        >
          <FolderPlus size={18} />
          <span>Crear Nueva Categoría en "{budget?.name}"</span>
        </button>
      </div>

      {/* Modal para Nueva Categoría */}
      {showAddCategoryModal && (
        <div className="modal-overlay" onClick={() => setShowAddCategoryModal(false)}>
          <div className="modal-content" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                <FolderPlus size={20} style={{ color: 'var(--accent-cyan)' }} />
                Nueva Categoría
              </h3>
            </div>
            <form onSubmit={handleAddCategorySubmit}>
              <div className="modal-body">
                <div>
                  <label className="form-label">Nombre de la Categoría</label>
                  <input
                    type="text"
                    className="input-text"
                    placeholder="Ej: Hospedaje, Tours, Supermercado, etc."
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                <div>
                  <label className="form-label">Ícono Representativo</label>
                  <select 
                    className="select-input"
                    value={newCatIcon}
                    onChange={(e) => setNewCatIcon(e.target.value)}
                  >
                    <option value="Home">🏠 Vivienda / Hogar</option>
                    <option value="Plane">✈️ Vuelos / Viajes</option>
                    <option value="ShoppingCart">🛒 Supermercado / Compras</option>
                    <option value="Car">🚗 Auto / Gasolina</option>
                    <option value="HeartPulse">🩺 Salud / Farmacia</option>
                    <option value="Utensils">🍽️ Restaurantes / Comida</option>
                    <option value="Sparkles">✨ Tours / Atracciones</option>
                    <option value="Tv">📺 Suscripciones</option>
                    <option value="ShoppingBag">🛍️ Tienda / Ropa</option>
                    <option value="PiggyBank">🐖 Ahorro / Metas</option>
                    <option value="Folder">📁 General</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowAddCategoryModal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Crear Categoría
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal para Detalles de Gastos (Vouchers) */}
      {selectedItemForVouchers && (
        <div className="modal-overlay" onClick={() => setSelectedItemForVouchers(null)}>
          <div className="modal-content" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                <ShoppingBag size={20} style={{ color: 'var(--accent-indigo)' }} />
                Gastos en "{selectedItemForVouchers.name}"
              </h3>
            </div>
            <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              {!selectedItemForVouchers.vouchers || selectedItemForVouchers.vouchers.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  No hay gastos registrados en esta partida.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {selectedItemForVouchers.vouchers.map(v => (
                    <div key={v.id} className="glass-panel" style={{ padding: '12px', border: '1px solid var(--border-highlight)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{v.merchant}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {new Date(v.date).toLocaleString('es-CR')}
                          </div>
                        </div>
                        <div style={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                          {v.currency === 'USD' ? '$' : '₡'} {v.amount.toLocaleString('es-CR')}
                        </div>
                      </div>
                      <div style={{ marginTop: '8px', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: '12px' }}>
                        <span><strong>Banco:</strong> {v.bank}</span>
                        <span><strong>Ref:</strong> {v.reference}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={() => setSelectedItemForVouchers(null)}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
