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
  const [template, setTemplate] = useState('empty');
  const [incomeEstimate, setIncomeEstimate] = useState('');
  const [isProject, setIsProject] = useState(false);
  const [nature, setNature] = useState('esencial');
  const [isMain, setIsMain] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    onCreateBudget({
      name: name.trim(),
      currency,
      icon: selectedIcon,
      month: isProject ? 'none' : currentMonth,
      incomeEstimate: Number(incomeEstimate) || 0,
      template,
      nature,
      isMain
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
                  onChange={(e) => setCurrency(e.target.value)}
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
                <option value="empty">📁 En blanco (crear mis categorías desde cero)</option>
                <option value="hogar">🏠 Hogar (Vivienda, Supermercado, Transporte, Salud)</option>
                <option value="viaje">✈️ Viaje (Vuelos & Hospedaje, Comidas en Viaje, Tours & Compras)</option>
                <option value="personal">👤 Personal (Restaurantes, Ocio, Suscripciones, Ropa)</option>
              </select>
            </div>

            {/* Naturaleza del Gasto (Obligatorio) */}
            <div>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Naturaleza del Presupuesto</span>
                <span style={{ fontSize: '0.72rem', color: 'var(--accent-color)', fontWeight: 700 }}>* Obligatorio</span>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {[
                  { id: 'esencial', label: 'Esencial', desc: 'Regla 50%', icon: '🛡️', color: '#10b981' },
                  { id: 'no_esencial', label: 'No Esencial', desc: 'Regla 30%', icon: '✨', color: '#f59e0b' },
                  { id: 'ahorro', label: 'Ahorro', desc: 'Regla 20%', icon: '🌱', color: '#6366f1' }
                ].map(nat => (
                  <button
                    key={nat.id}
                    type="button"
                    onClick={() => setNature(nat.id)}
                    style={{
                      padding: '10px 6px',
                      borderRadius: 'var(--radius-sm)',
                      background: nature === nat.id ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.02)',
                      border: `1px solid ${nature === nat.id ? nat.color : 'var(--border-subtle)'}`,
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '3px'
                    }}
                  >
                    <span style={{ fontSize: '1.2rem' }}>{nat.icon}</span>
                    <span style={{ fontWeight: 700, fontSize: '0.8rem', color: nature === nat.id ? nat.color : 'inherit' }}>
                      {nat.label}
                    </span>
                    <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>{nat.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Jerarquía: Presupuesto Principal vs Secundario */}
            <div 
              style={{
                background: isMain ? 'rgba(245, 158, 11, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                border: `1px solid ${isMain ? 'rgba(245, 158, 11, 0.4)' : 'var(--border-subtle)'}`,
                borderRadius: 'var(--radius-sm)',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer'
              }} 
              onClick={() => setIsMain(!isMain)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '1.2rem' }}>⭐</span>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Establecer como Presupuesto Principal
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                    Los demás presupuestos actuarán como presupuestos secundarios vinculados.
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isMain}
                onChange={(e) => setIsMain(e.target.checked)}
                onClick={(e) => e.stopPropagation()}
                style={{ width: '18px', height: '18px', accentColor: '#f59e0b' }}
              />
            </div>

            {/* Tipo de Periodo */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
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
