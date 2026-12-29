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
    border: 'rgba(16, 185, 129, 0.28)'
  },
  no_esencial: {
    bg: 'var(--accent-amber-bg)',
    color: 'var(--accent-amber)',
    border: 'rgba(245, 158, 11, 0.28)'
  },
  ahorro: {
    bg: 'var(--accent-indigo-bg)',
    color: 'var(--accent-indigo)',
    border: 'rgba(99, 102, 241, 0.28)'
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
  const percentBase = fundTotal > 0 ? fundTotal : grandTotalBudgeted;
  const percentLabel = fundTotal > 0 ? '% del Fondo' : '% del Total';

  return (
    <section className="categories-container" aria-label="Categorías del presupuesto">
      {/* Cabecera de Sección con Acción Principal Destacada */}
      <div className="section-header-bar">
        <div>
          <h2 className="type-h2">Categorías del Presupuesto</h2>
          <p className="type-caption" style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
            {categories.length === 0
              ? 'Agrega categorías para distribuir tu fondo mensual'
              : `${categories.length} ${categories.length === 1 ? 'categoría configurada' : 'categorías configuradas'} en "${budget?.name}"`}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowAddCategoryModal(true)}
        >
          <FolderPlus size={16} />
          <span>Nueva Categoría</span>
        </button>
      </div>

      {/* Estado vacío cuando no hay categorías */}
      {categories.length === 0 && (
        <div
          className="glass-layer-1"
          style={{
            textAlign: 'center',
            padding: '48px 24px',
            borderStyle: 'dashed',
            borderColor: 'var(--border-highlight)'
          }}
        >
          <Folder size={40} style={{ color: 'var(--text-muted)', marginBottom: '16px', opacity: 0.6 }} />
          <h3 className="type-h2" style={{ marginBottom: '8px' }}>
            Presupuesto en Blanco
          </h3>
          <p className="type-body" style={{ color: 'var(--text-secondary)', maxWidth: '440px', margin: '0 auto 24px auto' }}>
            Este presupuesto no tiene categorías todavía. Comienza creando una categoría para organizar las partidas de tu mes.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowAddCategoryModal(true)}
          >
            <FolderPlus size={16} />
            <span>Agregar Primera Categoría</span>
          </button>
        </div>
      )}

      {/* Lista de Categorías (Capa 1 Vidrio) */}
      {categories.map((category) => {
        const IconComponent = ICON_MAP[category.icon] || Folder;
        const items = category.items || category.subcategories || [];
        const totalBudgeted = Number(category.totalBudgeted) || 0;
        const catPercent = percentBase > 0 ? Math.round((totalBudgeted / percentBase) * 100) : 0;

        return (
          <article key={category.id} className="glass-layer-1 category-card">
            {/* Cabecera de Categoría */}
            <div className="category-header">
              <div className="category-title-group">
                <div className="category-icon-box">
                  <IconComponent size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <h3 className="category-name">{category.name}</h3>
                  <div className="type-caption" style={{ color: 'var(--text-muted)' }}>
                    {items.length} {items.length === 1 ? 'partida' : 'partidas'}
                  </div>
                </div>
              </div>

              {/* Totales de Categoría */}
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

            {/* Barra de proporción */}
            <div style={{ padding: '0 24px', marginTop: '4px' }}>
              <div className="progress-track">
                <div
                  className="progress-fill accent"
                  style={{ width: `${Math.min(catPercent, 100)}%` }}
                />
              </div>
            </div>

            {/* Lista de Partidas */}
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
                <div className="type-body" style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)' }}>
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
                      {/* Nombre + Clasificación 50/30/20 */}
                      <div className="item-name-cell" style={{ justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0 }}>
                          <span className="type-body" style={{ fontWeight: 600 }}>{item.name}</span>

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
                            className="type-overline"
                            style={{
                              borderRadius: 'var(--radius-full)',
                              padding: '4px 8px',
                              cursor: 'pointer',
                              border: `1px solid ${natStyle.border}`,
                              background: natStyle.bg,
                              color: natStyle.color,
                              outline: 'none',
                              textTransform: 'none',
                              letterSpacing: '0.01em'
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

                        <div className="mobile-only-row">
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

                      {/* Monto Presupuestado Editable + % */}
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

                        <div className="item-progress-wrap" style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '88px' }}>
                          <div className="type-caption font-mono" style={{ fontWeight: 700, color: 'var(--text-secondary)', textAlign: 'right' }}>
                            {itemPercent}%
                          </div>
                          <div className="progress-track" style={{ margin: 0 }}>
                            <div
                              className="progress-fill accent"
                              style={{ width: `${Math.min(itemPercent, 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Acción Secundaria Silenciosa (Desktop) */}
                      <div className="item-action-cell desktop-action-cell">
                        <button
                          type="button"
                          className="delete-btn row-quiet-action"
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

            {/* Footer: Añadir Subcategoría */}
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
                    style={{ width: 'auto', minWidth: '144px' }}
                  >
                    <option value="esencial">🛡️ Esencial</option>
                    <option value="no_esencial">✨ No Esencial</option>
                    <option value="ahorro">🌱 Ahorro</option>
                  </select>
                  <button type="submit" className="btn btn-primary">
                    <Check size={16} />
                    <span>Guardar</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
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
                  className="btn btn-ghost btn-sm"
                  onClick={() => setAddingItemInCat(category.id)}
                  style={{ color: 'var(--accent-color)', fontWeight: 700 }}
                >
                  <Plus size={14} />
                  <span>Añadir Subcategoría</span>
                </button>
              )}
            </div>
          </article>
        );
      })}

      {/* Modal para Nueva Categoría (Capa 3 Vidrio) */}
      {showAddCategoryModal && (
        <div className="modal-overlay" onClick={() => setShowAddCategoryModal(false)}>
          <div className="modal-content" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                <FolderPlus size={20} style={{ color: 'var(--accent-color)' }} />
                Nueva Categoría
              </h3>
              <button type="button" className="delete-btn" onClick={() => setShowAddCategoryModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddCategorySubmit}>
              <div className="modal-body">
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
    </section>
  );
}
