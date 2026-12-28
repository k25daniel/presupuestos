import React, { useState } from 'react';
import {
  Plus,
  Trash2,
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
  Sparkles
} from 'lucide-react';
import { formatCompactNumber } from './CompactMoney';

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

const NATURE_STYLES = {
  esencial: {
    bg: 'var(--accent-emerald-bg)',
    color: 'var(--accent-emerald)',
    border: 'rgba(16, 185, 129, 0.35)'
  },
  no_esencial: {
    bg: 'var(--accent-amber-bg)',
    color: 'var(--accent-amber)',
    border: 'rgba(245, 158, 11, 0.35)'
  },
  ahorro: {
    bg: 'var(--accent-indigo-bg)',
    color: 'var(--accent-indigo)',
    border: 'rgba(99, 102, 241, 0.35)'
  }
};

export function BudgetTable({
  budget,
  onUpdateItem,
  onDeleteItem,
  onAddItem,
  onAddCategory,
  onDeleteCategory
}) {
  const [addingItemInCat, setAddingItemInCat] = useState(null);
  const [newItemName, setNewItemName] = useState('');
  const [newItemBudgeted, setNewItemBudgeted] = useState('');
  const [newItemNature, setNewItemNature] = useState('esencial');

  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Folder');

  const currencySymbol = budget?.currency === 'USD' ? '$' : '₡';

  const formatMoney = (val) => {
    return formatCompactNumber(val, budget?.currency);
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
  const fundTotal = Number(budget?.incomeEstimate) || 0;
  const grandTotalBudgeted = Number(budget?.totalBudgeted) || 0;
  // Base para porcentajes: tu Fondo / Meta si está definido, o el total presupuestado
  const percentBase = fundTotal > 0 ? fundTotal : grandTotalBudgeted;
  const percentLabel = fundTotal > 0 ? '% del Fondo' : '% del Total';

  return (
    <div className="categories-container">
      {/* Estado vacío cuando no hay categorías */}
      {categories.length === 0 && (
        <div
          className="glass-panel"
          style={{
            textAlign: 'center',
            padding: '48px 24px',
            margin: '12px 0',
            border: '1px dashed var(--border-highlight)'
          }}
        >
          <Folder size={44} style={{ color: 'var(--text-muted)', marginBottom: '12px', opacity: 0.6 }} />
          <h4 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Presupuesto en Blanco
          </h4>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', maxWidth: '440px', margin: '0 auto 20px auto', lineHeight: 1.5 }}>
            Este presupuesto no tiene categorías todavía. Comienza creando una categoría para organizar las partidas de tu mes.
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
        const items = category.items || category.subcategories || [];
        const totalBudgeted = Number(category.totalBudgeted) || 0;
        const catPercent = percentBase > 0 ? Math.round((totalBudgeted / percentBase) * 100) : 0;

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
                    {items.length} {items.length === 1 ? 'partida' : 'partidas'}
                  </div>
                </div>
              </div>

              {/* Estadísticas de la categoría */}
              <div className="category-stats">
                <div className="stat-pill">
                  <span className="stat-pill-label">Presupuestado</span>
                  <span className="stat-pill-val font-mono" style={{ color: 'var(--text-primary)' }}>
                    {formatMoney(totalBudgeted)}
                  </span>
                </div>

                <div className="stat-pill">
                  <span className="stat-pill-label">{percentLabel}</span>
                  <span className="stat-pill-val font-mono" style={{ color: 'var(--accent-color)' }}>
                    {catPercent}%
                  </span>
                </div>

                <button
                  type="button"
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

            {/* Barra de proporción de la categoría */}
            <div style={{ padding: '0 20px', marginTop: '4px' }}>
              <div className="progress-track" style={{ height: '5px' }}>
                <div
                  className="progress-fill accent"
                  style={{ width: `${Math.min(catPercent, 100)}%` }}
                />
              </div>
            </div>

            {/* Lista de Subcategorías */}
            <div className="items-list">
              {items.length > 0 && (
                <div className="items-table-header">
                  <div>Subcategoría</div>
                  <div>Monto Presupuestado</div>
                  <div style={{ textAlign: 'right' }}>{percentLabel}</div>
                  <div></div>
                </div>
              )}

              {items.length === 0 ? (
                <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  No hay subcategorías en esta categoría aún. Agrega una abajo.
                </div>
              ) : (
                items.map((item) => {
                  const itemBudgeted = Number(item.budgeted) || 0;
                  const itemPercent = percentBase > 0 ? Math.round((itemBudgeted / percentBase) * 100) : 0;
                  const natKey = item.nature || 'esencial';
                  const natStyle = NATURE_STYLES[natKey] || NATURE_STYLES.esencial;

                  return (
                    <div key={item.id} className="item-row">
                      {/* Nombre y Clasificación 50/30/20 */}
                      <div className="item-name-cell" style={{ justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0 }}>
                          <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>{item.name}</span>

                          <select
                            value={natKey}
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
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              borderRadius: '12px',
                              padding: '2px 8px',
                              cursor: 'pointer',
                              border: `1px solid ${natStyle.border}`,
                              background: natStyle.bg,
                              color: natStyle.color,
                              outline: 'none'
                            }}
                            title="Clasificar partida: Esencial (50%), No Esencial (30%), Ahorro (20%)"
                          >
                            <option value="esencial" style={{ background: 'var(--bg-dropdown)', color: 'var(--text-primary)' }}>
                              🛡️ Esencial
                            </option>
                            <option value="no_esencial" style={{ background: 'var(--bg-dropdown)', color: 'var(--text-primary)' }}>
                              ✨ No Esencial
                            </option>
                            <option value="ahorro" style={{ background: 'var(--bg-dropdown)', color: 'var(--text-primary)' }}>
                              🌱 Ahorro
                            </option>
                          </select>
                        </div>

                        {/* Botón eliminar en móvil */}
                        <div className="mobile-only-row">
                          <button
                            type="button"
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

                      {/* Monto Presupuestado Editable */}
                      <div className="item-stats-group">
                        <div className="item-cell-wrap">
                          <span className="mobile-stat-label mobile-only-row">Monto ({currencySymbol})</span>
                          <input
                            key={`${item.id}-${itemBudgeted}`}
                            type="number"
                            className="item-input-budgeted"
                            defaultValue={itemBudgeted}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.currentTarget.blur();
                              }
                            }}
                            onBlur={(e) => {
                              const val = Number(e.target.value) || 0;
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

                        {/* % del Total / Fondo */}
                        <div className="item-progress-wrap" style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '84px' }}>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', textAlign: 'right' }} className="font-mono">
                            {itemPercent}%
                          </div>
                          <div className="progress-track" style={{ height: '4px', margin: 0 }}>
                            <div
                              className="progress-fill accent"
                              style={{ width: `${Math.min(itemPercent, 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Botón Eliminar Desktop */}
                      <div className="item-action-cell desktop-action-cell">
                        <button
                          type="button"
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
                <form
                  className="add-item-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAddItemSubmit(category.id);
                  }}
                >
                  <input
                    type="text"
                    className="input-text"
                    placeholder="Nombre de la partida (ej: Alquiler, Supermercado, Gasolina)"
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
                    style={{ width: 'auto', minWidth: '140px', padding: '8px 34px 8px 10px', fontSize: '0.85rem' }}
                  >
                    <option value="esencial">🛡️ Esencial</option>
                    <option value="no_esencial">✨ No Esencial</option>
                    <option value="ahorro">🌱 Ahorro</option>
                  </select>
                  <button type="submit" className="btn btn-primary">
                    <Check size={16} /> Guardar
                  </button>
                  <button
                    type="button"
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
                </form>
              ) : (
                <button
                  type="button"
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
          type="button"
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
              <button type="button" className="delete-btn" onClick={() => setShowAddCategoryModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddCategorySubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label className="form-label">Nombre de la Categoría</label>
                  <input
                    type="text"
                    className="input-text"
                    style={{ width: '100%' }}
                    placeholder="Ej: Vivienda, Supermercado, Ahorro, etc."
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
                    <option value="Sparkles">✨ Ocio / Gustos</option>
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
    </div>
  );
}
