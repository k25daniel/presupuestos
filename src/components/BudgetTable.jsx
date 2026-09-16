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
  Users,
  Receipt,
  Calendar,
  User,
  Loader2,
  Sparkles
} from 'lucide-react';
import { api } from '../services/api';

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
  onOpenShareBudget,
  onOpenCloneBudget,
  onExpenseDeleted,
  currentUser
}) {
  const [addingItemInCat, setAddingItemInCat] = useState(null);
  const [newItemName, setNewItemName] = useState('');
  const [newItemBudgeted, setNewItemBudgeted] = useState('');
  const [newItemNature, setNewItemNature] = useState('esencial');

  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Folder');

  const [selectedItemForVouchers, setSelectedItemForVouchers] = useState(null);
  const [deletingVoucherId, setDeletingVoucherId] = useState(null);

  const currencySymbol = budget?.currency === 'USD' ? '$' : '₡';

  const formatMoney = (val) => {
    return `${currencySymbol} ${(Math.round(val || 0)).toLocaleString('es-CR')}`;
  };

  const handleDeleteVoucherFromItem = async (voucherId, merchant, amount) => {
    if (!window.confirm(`¿Eliminar el gasto "${merchant}" por ${currencySymbol} ${Number(amount).toLocaleString('es-CR')}?`)) {
      return;
    }
    try {
      setDeletingVoucherId(voucherId);
      await api.deleteExpense(voucherId);
      setSelectedItemForVouchers(prev => {
        if (!prev) return null;
        const updatedVouchers = (prev.vouchers || []).filter(v => v.id !== voucherId);
        const newSpent = updatedVouchers.reduce((acc, v) => acc + (Number(v.amount) || 0), 0);
        return {
          ...prev,
          vouchers: updatedVouchers,
          vouchersCount: updatedVouchers.length,
          spent: newSpent,
          remaining: (prev.budgeted || 0) - newSpent
        };
      });
      if (onExpenseDeleted) onExpenseDeleted();
    } catch (err) {
      alert('Error eliminando el gasto: ' + err.message);
    } finally {
      setDeletingVoucherId(null);
    }
  };

  const handleAddItemSubmit = (catId) => {
    if (!newItemName.trim()) return;
    onAddItem({
      categoryId: catId,
      name: newItemName.trim(),
      budgeted: Number(newItemBudgeted) || 0,
      nature: newItemNature || 'esencial'
    });
    setNewItemName('');
    setNewItemBudgeted('');
    setNewItemNature('esencial');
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
  const daysInMonth = budget?.daysInMonth || 30;
  const currentDay = budget?.currentDay || new Date().getDate();
  const daysRemaining = budget?.daysRemaining !== undefined 
    ? budget.daysRemaining 
    : Math.max(daysInMonth - currentDay + 1, 1);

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
            onClick={onOpenCloneBudget}
            title="Duplicar este presupuesto a otro mes"
            style={{ gap: '6px' }}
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
            Este presupuesto no tiene categorías todavía. Comienza creando una categoría para organizar y registrar tus subcategorías y gastos.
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
        const catDailyAllowance = (daysRemaining > 0 && remaining > 0)
          ? Math.round(remaining / daysRemaining)
          : 0;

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
                    {(category.subcategories || category.items)?.length || 0} subcategorías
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
                  {daysRemaining > 0 && remaining > 0 && (
                    <span 
                      className="stat-pill-subtle-daily font-mono"
                      title={`Prorrateo diario disponible: ${formatMoney(catDailyAllowance)}/día (${daysRemaining} días restantes del mes)`}
                    >
                      ~{formatMoney(catDailyAllowance)}/d
                    </span>
                  )}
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

            {/* Lista de Subcategorías */}
            <div className="items-list">
              {((category.subcategories || category.items)?.length > 0) && (
                <div className="desktop-only-group" style={{
                  display: 'grid',
                  gridTemplateColumns: '2fr 3.4fr 1fr 40px',
                  gap: '12px',
                  padding: '6px 14px',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  borderBottom: '1px solid var(--border-subtle)',
                  marginBottom: '4px'
                }}>
                  <div>Subcategoría</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 1fr', gap: '12px' }}>
                    <div>Presupuestado</div>
                    <div>Gastado Real</div>
                    <div>Disponible</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>% Ejecución</div>
                  <div></div>
                </div>
              )}

              {((category.subcategories || category.items)?.length === 0) ? (
                <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  No hay subcategorías en esta categoría aún. Agrega una abajo.
                </div>
              ) : (
                category.items.map((item) => {
                    const itemBudgeted = item.budgeted || 0;
                    const itemSpent = item.spent || 0;
                    const itemRemaining = itemBudgeted - itemSpent;
                    const itemPercent = itemBudgeted > 0 ? Math.round((itemSpent / itemBudgeted) * 100) : 0;
                    const itemDailyAllowance = (daysRemaining > 0 && itemRemaining > 0)
                      ? Math.round(itemRemaining / daysRemaining)
                      : 0;
                    const vCount = item.vouchersCount || item.vouchers?.length || 0;
                    const hasExpenses = vCount > 0 || itemSpent > 0;

                    return (
                      <div key={item.id} className="item-row">
                        {/* Nombre y Tag de Vouchers */}
                        <div className="item-name-cell">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0 }}>
                            <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>{item.name}</span>

                            {/* Selector de Naturaleza de la Subcategoría */}
                            <select
                              value={item.nature || 'esencial'}
                              onChange={(e) => {
                                onUpdateItem({
                                  categoryId: category.id,
                                  itemId: item.id,
                                  subcategoryId: item.id,
                                  name: item.name,
                                  budgeted: item.budgeted,
                                  nature: e.target.value
                                });
                              }}
                              style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                borderRadius: '12px',
                                padding: '2px 8px',
                                cursor: 'pointer',
                                border: '1px solid',
                                background: (item.nature || 'esencial') === 'ahorro'
                                  ? 'rgba(99, 102, 241, 0.18)'
                                  : (item.nature === 'no_esencial' ? 'rgba(245, 158, 11, 0.18)' : 'rgba(16, 185, 129, 0.18)'),
                                color: (item.nature || 'esencial') === 'ahorro'
                                  ? '#a5b4fc'
                                  : (item.nature === 'no_esencial' ? '#fcd34d' : '#6ee7b7'),
                                borderColor: (item.nature || 'esencial') === 'ahorro'
                                  ? 'rgba(99, 102, 241, 0.4)'
                                  : (item.nature === 'no_esencial' ? 'rgba(245, 158, 11, 0.4)' : 'rgba(16, 185, 129, 0.4)'),
                                outline: 'none'
                              }}
                              title="Clasificar subcategoría: Esencial (50%), No Esencial (30%), Ahorro (20%)"
                            >
                              <option value="esencial" style={{ background: '#0f172a', color: '#6ee7b7' }}>🛡️ Esencial</option>
                              <option value="no_esencial" style={{ background: '#0f172a', color: '#fcd34d' }}>✨ No Esencial</option>
                              <option value="ahorro" style={{ background: '#0f172a', color: '#a5b4fc' }}>🌱 Ahorro</option>
                            </select>

                            {hasExpenses && (
                              <button 
                                type="button"
                                className="voucher-tag" 
                                title="Ver gastos asignados a esta subcategoría"
                                onClick={() => setSelectedItemForVouchers({
                                  ...item,
                                  categoryName: category.name,
                                  categoryId: category.id
                                })}
                                style={{ 
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px'
                                }}
                              >
                                <span>{vCount} gasto{vCount > 1 ? 's' : ''}</span>
                                <span style={{ fontSize: '0.7rem' }}>↗</span>
                              </button>
                            )}
                          </div>

                          {/* Botón eliminar en cabecera móvil */}
                          <div className="mobile-only-row">
                            <button
                              className="delete-btn"
                              title="Eliminar subcategoría"
                              onClick={() => onDeleteItem({
                                categoryId: category.id,
                                itemId: item.id
                              })}
                              style={{ padding: '4px' }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        {/* Bloque de estadísticas y montos */}
                        <div className="item-stats-grid">
                          {/* Presupuestado Editable */}
                          <div className="item-cell-wrap">
                            <span className="mobile-stat-label mobile-only-row">Presupuestado</span>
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
                          <div className="item-cell-wrap">
                            <span className="mobile-stat-label mobile-only-row">Gastado</span>
                            <div 
                              className="item-spent-cell"
                              onClick={() => {
                                if (hasExpenses) {
                                  setSelectedItemForVouchers({
                                    ...item,
                                    categoryName: category.name,
                                    categoryId: category.id
                                  });
                                }
                              }}
                              style={{
                                cursor: hasExpenses ? 'pointer' : 'default',
                                textDecoration: hasExpenses ? 'underline dotted var(--accent-color)' : 'none',
                                color: hasExpenses ? 'var(--accent-color-light)' : 'inherit'
                              }}
                              title={hasExpenses ? 'Haz clic para ver qué compras componen esta subcategoría' : ''}
                            >
                              {formatMoney(itemSpent)}
                            </div>
                          </div>

                          {/* Restante */}
                          <div className="item-cell-wrap">
                            <span className="mobile-stat-label mobile-only-row">Disponible</span>
                            <div className={`item-remaining-cell ${itemRemaining < 0 ? 'negative' : 'positive'}`}>
                              {formatMoney(itemRemaining)}
                            </div>
                            {daysRemaining > 0 && itemRemaining > 0 && (
                              <span 
                                className="item-daily-subtle font-mono"
                                title={`Prorrateo diario disponible: ${formatMoney(itemDailyAllowance)} por día (${daysRemaining} días restantes del mes)`}
                              >
                                ~{formatMoney(itemDailyAllowance)}/d
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Mini Barra de Porcentaje */}
                        <div className="item-progress-wrap" style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                            {itemPercent}%
                          </div>
                          <div className="progress-track" style={{ height: '4px', margin: 0 }}>
                            <div 
                              className={`progress-fill ${itemPercent > 100 ? 'rose' : itemPercent > 85 ? 'amber' : 'accent'}`}
                              style={{ width: `${Math.min(itemPercent, 100)}%` }}
                            />
                          </div>
                        </div>

                        {/* Botón Eliminar Desktop */}
                        <div className="desktop-only-group">
                          <button
                            className="delete-btn"
                            title="Eliminar subcategoría"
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

            {/* Footer: Formulario para añadir subcategoría */}
            <div className="category-footer">
              {addingItemInCat === category.id ? (
                <div className="add-item-form">
                  <input
                    type="text"
                    className="input-text"
                    placeholder="Nombre de la subcategoría (ej: Tiquetes, Alquiler, Gasolina)"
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
                  <select
                    className="select-input"
                    value={newItemNature}
                    onChange={(e) => setNewItemNature(e.target.value)}
                    style={{ minWidth: '130px', padding: '7px 10px', borderRadius: '8px', fontSize: '0.85rem' }}
                  >
                    <option value="esencial">🛡️ Esencial</option>
                    <option value="no_esencial">✨ No Esencial</option>
                    <option value="ahorro">🌱 Ahorro</option>
                  </select>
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
                      setNewItemNature('esencial');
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
                  <span>Añadir Subcategoría</span>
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
      {/* Modal para Detalles de Gastos de la Subcategoría */}
      {selectedItemForVouchers && (
        <div className="modal-overlay" onClick={() => setSelectedItemForVouchers(null)}>
          <div 
            className="modal-content" 
            style={{ maxWidth: '640px', width: '95%', maxHeight: '88vh', display: 'flex', flexDirection: 'column' }} 
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header del Modal */}
            <div className="modal-header" style={{ paddingBottom: '14px', borderBottom: '1px solid var(--border-subtle)' }}>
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
                  <Receipt size={22} />
                </div>
                <div>
                  <h3 className="modal-title" style={{ fontSize: '1.2rem' }}>
                    Gastos en "{selectedItemForVouchers.name}"
                  </h3>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    Categoría: <strong style={{ color: 'var(--text-primary)' }}>{selectedItemForVouchers.categoryName || 'General'}</strong>
                  </p>
                </div>
              </div>
              <button className="delete-btn" onClick={() => setSelectedItemForVouchers(null)} title="Cerrar">✕</button>
            </div>

            {/* Strip Resumen de la Subcategoría */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '8px',
              padding: '12px 0',
              borderBottom: '1px solid var(--border-subtle)'
            }}>
              <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '8px 10px', borderRadius: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>PRESUPUESTADO</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                  {formatMoney(selectedItemForVouchers.budgeted || 0)}
                </div>
              </div>
              <div style={{ background: 'rgba(99, 102, 241, 0.1)', padding: '8px 10px', borderRadius: '8px', textAlign: 'center', border: '1px solid rgba(99, 102, 241, 0.25)' }}>
                <div style={{ fontSize: '0.7rem', color: '#a5b4fc' }}>GASTADO REAL</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#818cf8', fontFamily: 'monospace' }}>
                  {formatMoney(selectedItemForVouchers.spent || 0)}
                </div>
              </div>
              <div style={{ background: (selectedItemForVouchers.remaining || 0) < 0 ? 'rgba(244, 63, 94, 0.1)' : 'rgba(16, 185, 129, 0.1)', padding: '8px 10px', borderRadius: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: (selectedItemForVouchers.remaining || 0) < 0 ? 'var(--accent-rose)' : 'var(--accent-emerald)' }}>
                  {(selectedItemForVouchers.remaining || 0) < 0 ? 'SOBREGIRO' : 'DISPONIBLE'}
                </div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: (selectedItemForVouchers.remaining || 0) < 0 ? 'var(--accent-rose)' : 'var(--accent-emerald-light)', fontFamily: 'monospace' }}>
                  {formatMoney(Math.abs(selectedItemForVouchers.remaining || 0))}
                </div>
              </div>
            </div>

            {/* Lista con Scroll de los Vouchers */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '14px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {!selectedItemForVouchers.vouchers || selectedItemForVouchers.vouchers.length === 0 ? (
                <div style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <Receipt size={36} style={{ margin: '0 auto 10px auto', opacity: 0.35 }} />
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    No hay comprobantes asignados a esta subcategoría
                  </div>
                  <div style={{ fontSize: '0.78rem' }}>
                    Puedes registrar compras usando el botón "+ Nuevo Gasto" asignándolo a esta subcategoría.
                  </div>
                </div>
              ) : (
                selectedItemForVouchers.vouchers.map(v => {
                  const vDate = v.date ? new Date(v.date) : new Date();
                  const dateStr = vDate.toLocaleDateString('es-CR', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  });
                  const isMine = currentUser?.id && (v.userId === currentUser.id);
                  const isDeleting = deletingVoucherId === v.id;

                  return (
                    <div 
                      key={v.id} 
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(255, 255, 255, 0.04)',
                        border: '1px solid var(--border-subtle)',
                        gap: '12px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                        <div style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '10px',
                          background: 'rgba(99, 102, 241, 0.18)',
                          color: '#a5b4fc',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          <ShoppingBag size={18} />
                        </div>

                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {v.merchant || 'Gasto'}
                          </div>
                          
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '3px', fontSize: '0.74rem' }}>
                            <span style={{ color: 'var(--text-muted)' }}>
                              📅 {dateStr}
                            </span>
                            
                            {/* Quién lo registró */}
                            <span style={{
                              color: isMine ? 'var(--accent-emerald-light)' : 'var(--accent-indigo)',
                              fontWeight: 700,
                              background: isMine ? 'rgba(16, 185, 129, 0.12)' : 'rgba(99, 102, 241, 0.15)',
                              padding: '1px 6px',
                              borderRadius: '4px'
                            }}>
                              👤 {isMine ? 'Tú' : (v.authorName || 'Colaborador')}
                            </span>

                            {v.bank && (
                              <span style={{ color: 'var(--text-secondary)' }}>
                                • {v.bank}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '1rem', color: '#f8fafc', fontFamily: 'monospace' }}>
                          {currencySymbol} {Number(v.amount).toLocaleString('es-CR')}
                        </div>

                        <button
                          type="button"
                          className="delete-btn"
                          title="Eliminar este gasto"
                          disabled={isDeleting}
                          onClick={() => handleDeleteVoucherFromItem(v.id, v.merchant, v.amount)}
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
            <div className="modal-footer" style={{ paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => setSelectedItemForVouchers(null)}
                style={{ width: '100%' }}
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
