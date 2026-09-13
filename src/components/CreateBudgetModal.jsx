import React, { useState } from 'react';
import { 
  PlusCircle, 
  Home, 
  Plane, 
  User, 
  ShoppingCart, 
  Sparkles, 
  Car, 
  Hammer, 
  Gift, 
  Folder 
} from 'lucide-react';

const ICONS = [
  { id: 'Home', label: 'Hogar / Casa', icon: '🏠' },
  { id: 'Plane', label: 'Viaje / Vacaciones', icon: '✈️' },
  { id: 'User', label: 'Personal / Propio', icon: '👤' },
  { id: 'ShoppingCart', label: 'Compras / Tienda', icon: '🛒' },
  { id: 'Car', label: 'Vehículo / Auto', icon: '🚗' },
  { id: 'Hammer', label: 'Proyecto / Remodelación', icon: '🔨' },
  { id: 'Gift', label: 'Evento / Cumpleaños', icon: '🎁' },
  { id: 'Folder', label: 'General / Otro', icon: '📁' }
];

export function CreateBudgetModal({
  currentMonth,
  onClose,
  onCreateBudget
}) {
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('CRC');
  const [selectedIcon, setSelectedIcon] = useState('Home');
  const [template, setTemplate] = useState('hogar');
  const [incomeEstimate, setIncomeEstimate] = useState('');
  const [isProject, setIsProject] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    onCreateBudget({
      name: name.trim(),
      currency,
      icon: selectedIcon,
      month: isProject ? 'none' : currentMonth,
      incomeEstimate: Number(incomeEstimate) || 0,
      template
    });

    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '560px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="brand-icon" style={{ width: '38px', height: '38px' }}>
              <PlusCircle size={20} />
            </div>
            <div>
              <h3 className="modal-title" style={{ fontSize: '1.2rem' }}>
                Crear Nuevo Presupuesto
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Personaliza un presupuesto para tu hogar, un viaje específico o cualquier meta
              </p>
            </div>
          </div>
          <button className="delete-btn" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Nombre */}
            <div>
              <label className="form-label">Nombre del Presupuesto</label>
              <input
                type="text"
                className="input-text"
                placeholder="ej: Viaje a Cancún, Hogar Septiembre, Remodelación Cocina"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />
            </div>

            {/* Moneda y Monto Proyectado */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '12px' }}>
              <div>
                <label className="form-label">Moneda</label>
                <select
                  className="select-input"
                  value={currency}
                  onChange={(e) => {
                    setCurrency(e.target.value);
                    if (e.target.value === 'USD' && selectedIcon === 'Home') {
                      setSelectedIcon('Plane');
                      setTemplate('viaje');
                    }
                  }}
                >
                  <option value="CRC">Colones (₡ CRC)</option>
                  <option value="USD">Dólares ($ USD)</option>
                </select>
              </div>

              <div>
                <label className="form-label">Fondo / Meta Proyectada ({currency === 'USD' ? '$' : '₡'})</label>
                <input
                  type="number"
                  className="input-text"
                  placeholder={currency === 'USD' ? 'ej: 2500' : 'ej: 1200000'}
                  value={incomeEstimate}
                  onChange={(e) => setIncomeEstimate(e.target.value)}
                />
              </div>
            </div>

            {/* Icono */}
            <div>
              <label className="form-label">Ícono Representativo</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                {ICONS.map(ic => (
                  <button
                    key={ic.id}
                    type="button"
                    onClick={() => setSelectedIcon(ic.id)}
                    style={{
                      padding: '8px',
                      borderRadius: 'var(--radius-sm)',
                      background: selectedIcon === ic.id ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${selectedIcon === ic.id ? 'var(--accent-emerald)' : 'var(--border-subtle)'}`,
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '0.78rem'
                    }}
                  >
                    <span style={{ fontSize: '1.3rem' }}>{ic.icon}</span>
                    <span>{ic.label.split('/')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Plantilla Inicial */}
            <div>
              <label className="form-label">Plantilla de Categorías Inicial</label>
              <select
                className="select-input"
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
              >
                <option value="hogar">🏠 Hogar (Vivienda, Supermercado, Transporte, Salud)</option>
                <option value="viaje">✈️ Viaje (Vuelos & Hospedaje, Comidas en Viaje, Tours & Compras)</option>
                <option value="personal">👤 Personal (Restaurantes, Ocio, Suscripciones, Ropa)</option>
                <option value="empty">📁 En blanco (crear mis categorías desde cero)</option>
              </select>
            </div>

            {/* Tipo de Periodo */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
              <input
                type="checkbox"
                id="isProjectCheck"
                checked={isProject}
                onChange={(e) => setIsProject(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: 'var(--accent-emerald)' }}
              />
              <label htmlFor="isProjectCheck" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                Presupuesto de proyecto o evento fijo (sin fecha de expiración mensual)
              </label>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              <PlusCircle size={16} /> Crear Presupuesto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
