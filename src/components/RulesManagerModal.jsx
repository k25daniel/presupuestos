import React, { useState, useEffect } from 'react';
import { 
  Zap, 
  Plus, 
  Trash2, 
  Tag, 
  Check, 
  Mail, 
  ShieldCheck, 
  Clock, 
  Sliders, 
  CheckCircle2, 
  X
} from 'lucide-react';
import { api } from '../services/api';

export function RulesManagerModal({
  rules = [],
  budgets = [],
  activeBudgetId,
  onClose,
  onAddRule,
  onDeleteRule
}) {
  const [activeTab, setActiveTab] = useState('categories'); // 'categories' | 'email_filters'

  // Formulario Categorización
  const [keyword, setKeyword] = useState('');
  const [selectedBudgetId, setSelectedBudgetId] = useState(activeBudgetId || budgets[0]?.id || '');
  const [categoryId, setCategoryId] = useState('');

  // Filtros de Correo IMAP
  const [emailFilters, setEmailFilters] = useState({
    allowedSenders: [],
    subjectKeywords: [],
    autoSyncEnabled: true,
    autoSyncIntervalMinutes: 5
  });
  const [newSenderInput, setNewSenderInput] = useState('');
  const [newKeywordInput, setNewKeywordInput] = useState('');
  const [isSavingFilters, setIsSavingFilters] = useState(false);
  const [filtersFeedback, setFiltersFeedback] = useState('');

  useEffect(() => {
    api.getEmailFilters()
      .then(filters => {
        if (filters) setEmailFilters(filters);
      })
      .catch(console.error);
  }, []);

  const currentBudget = budgets.find(b => b.id === selectedBudgetId) || budgets[0];
  const currentCats = currentBudget?.categories || [];

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!keyword.trim() || !categoryId) return;

    const cat = currentCats.find(c => c.id === categoryId);
    onAddRule({
      keyword: keyword.trim().toLowerCase(),
      budgetId: selectedBudgetId,
      budgetName: currentBudget?.name || 'Presupuesto',
      categoryId,
      categoryName: cat ? cat.name : 'Categoría'
    });

    setKeyword('');
  };

  const handleAddSender = async (e) => {
    e.preventDefault();
    if (!newSenderInput.trim()) return;
    try {
      const updated = await api.addAllowedSender(newSenderInput.trim());
      setEmailFilters(updated);
      setNewSenderInput('');
      setFiltersFeedback('✓ Remitente agregado con éxito');
      setTimeout(() => setFiltersFeedback(''), 3000);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleRemoveSender = async (sender) => {
    try {
      const updated = await api.removeAllowedSender(sender);
      setEmailFilters(updated);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleAddKeyword = async (e) => {
    e.preventDefault();
    if (!newKeywordInput.trim()) return;
    try {
      const updated = await api.addSubjectKeyword(newKeywordInput.trim());
      setEmailFilters(updated);
      setNewKeywordInput('');
      setFiltersFeedback('✓ Palabra clave de asunto agregada');
      setTimeout(() => setFiltersFeedback(''), 3000);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleRemoveKeyword = async (kw) => {
    try {
      const updated = await api.removeSubjectKeyword(kw);
      setEmailFilters(updated);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleToggleAutoSync = async (enabled) => {
    try {
      setIsSavingFilters(true);
      const updated = await api.saveEmailFilters({
        ...emailFilters,
        autoSyncEnabled: enabled
      });
      setEmailFilters(updated);
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setIsSavingFilters(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="brand-icon" style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
              <Zap size={18} />
            </div>
            <div>
              <h3 className="modal-title" style={{ fontSize: '1.2rem' }}>
                Reglas & Filtros de Automatización
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Configura qué correos debe leer el sistema y a qué presupuesto asignar cada gasto
              </p>
            </div>
          </div>
          <button className="delete-btn" onClick={onClose}>✕</button>
        </div>

        {/* Pestañas de Reglas */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', background: 'rgba(0,0,0,0.1)' }}>
          <button
            style={{
              flex: 1,
              padding: '12px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'categories' ? '2px solid var(--accent-amber)' : '2px solid transparent',
              color: activeTab === 'categories' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              fontSize: '0.9rem'
            }}
            onClick={() => setActiveTab('categories')}
          >
            <Zap size={16} style={{ color: 'var(--accent-amber)' }} />
            <span>Asignación de Comercios ({rules.length})</span>
          </button>

          <button
            style={{
              flex: 1,
              padding: '12px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'email_filters' ? '2px solid var(--accent-cyan)' : '2px solid transparent',
              color: activeTab === 'email_filters' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              fontSize: '0.9rem'
            }}
            onClick={() => setActiveTab('email_filters')}
          >
            <Mail size={16} style={{ color: 'var(--accent-cyan)' }} />
            <span>Filtros de Correos a Leer ({emailFilters.allowedSenders?.length || 0})</span>
          </button>
        </div>

        <div className="modal-body" style={{ maxHeight: '68vh', overflowY: 'auto' }}>
          {/* TAB 1: ASIGNACIÓN DE COMERCIOS */}
          {activeTab === 'categories' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Formulario para nueva regla */}
              <form 
                onSubmit={handleAddSubmit}
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Plus size={16} style={{ color: 'var(--accent-amber)' }} />
                  <span>Crear regla de detección automática para comercios</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 1.2fr auto', gap: '10px', alignItems: 'flex-end' }}>
                  <div>
                    <label className="form-label">Nombre o palabra clave</label>
                    <input
                      type="text"
                      className="input-text"
                      placeholder="ej: vindi, automercado, uber"
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label">Presupuesto Destino</label>
                    <select
                      className="select-input"
                      value={selectedBudgetId}
                      onChange={(e) => {
                        setSelectedBudgetId(e.target.value);
                        const bgt = budgets.find(b => b.id === e.target.value);
                        setCategoryId(bgt?.categories[0]?.id || '');
                      }}
                    >
                      {budgets.map(b => (
                        <option key={b.id} value={b.id}>{b.name} ({b.currency})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label">Categoría / Subcategoría</label>
                    <select
                      className="select-input"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      required
                    >
                      <option value="">Selecciona categoría</option>
                      {currentCats.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ padding: '9px 14px' }}>
                    <Check size={16} /> Guardar
                  </button>
                </div>
              </form>

              {/* Lista de reglas existentes */}
              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '10px' }}>
                  REGLAS ACTIVAS DE COMERCIOS ({rules.length})
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '35vh', overflowY: 'auto' }}>
                  {rules.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                      No hay reglas de comercios configuradas aún.
                    </div>
                  ) : (
                    rules.map(rule => (
                      <div
                        key={rule.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 14px',
                          background: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-sm)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <Tag size={15} style={{ color: 'var(--accent-amber)' }} />
                          <div>
                            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>"{rule.keyword}"</span>
                            <span style={{ margin: '0 8px', color: 'var(--text-muted)' }}>➔</span>
                            {rule.budgetName && (
                              <span style={{ 
                                fontSize: '0.78rem', 
                                padding: '2px 8px', 
                                borderRadius: 'var(--radius-full)', 
                                background: 'rgba(16, 185, 129, 0.15)',
                                color: '#34d399',
                                fontWeight: 700,
                                marginRight: '6px'
                              }}>
                                {rule.budgetName}
                              </span>
                            )}
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                              {rule.categoryName}
                            </span>
                          </div>
                        </div>

                        <button
                          className="delete-btn"
                          title="Eliminar regla"
                          onClick={() => onDeleteRule(rule.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FILTROS DE CORREO IMAP */}
          {activeTab === 'email_filters' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Banner de Sincronización Automática */}
              <div style={{
                background: 'rgba(14, 165, 233, 0.08)',
                border: '1px solid rgba(14, 165, 233, 0.25)',
                borderRadius: 'var(--radius-md)',
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Clock size={22} style={{ color: 'var(--accent-cyan)' }} />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                      Captura Automática en Segundo Plano
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      El servidor consulta periódicamente tu correo y agrega automáticamente los comprobantes a la bandeja de pendientes.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={emailFilters.autoSyncEnabled}
                      onChange={(e) => handleToggleAutoSync(e.target.checked)}
                      disabled={isSavingFilters}
                      style={{ width: '18px', height: '18px', accentColor: 'var(--accent-cyan)' }}
                    />
                    <span>{emailFilters.autoSyncEnabled ? 'Activo (cada 5 min)' : 'Desactivado'}</span>
                  </label>
                </div>
              </div>

              {filtersFeedback && (
                <div style={{ padding: '8px 12px', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', borderRadius: '6px', fontSize: '0.82rem' }}>
                  {filtersFeedback}
                </div>
              )}

              {/* Remitentes Permitidos */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                      1. Remitentes de Correo Permitidos
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                      El sistema solo leerá correos que provengan de estas direcciones o dominios:
                    </div>
                  </div>
                </div>

                {/* Formulario agregar remitente */}
                <form onSubmit={handleAddSender} style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                  <input
                    type="text"
                    className="input-text"
                    placeholder="ej: NotificacionBAC@baccredomatic.cr o @baccredomatic.cr"
                    value={newSenderInput}
                    onChange={(e) => setNewSenderInput(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-secondary" style={{ padding: '8px 14px' }}>
                    <Plus size={15} /> <span>Agregar</span>
                  </button>
                </form>

                {/* Chips de remitentes */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {emailFilters.allowedSenders?.map((sender, idx) => (
                    <span
                      key={idx}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: 'var(--radius-full)',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid var(--border-highlight)',
                        fontSize: '0.82rem',
                        fontFamily: 'monospace'
                      }}
                    >
                      <span>{sender}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSender(sender)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0 2px' }}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Palabras Clave en el Asunto */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                      2. Títulos / Asuntos de Correo Monitoreados
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                      Solo se capturarán los correos cuyo título contenga alguna de estas frases:
                    </div>
                  </div>
                </div>

                {/* Formulario agregar palabra clave */}
                <form onSubmit={handleAddKeyword} style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                  <input
                    type="text"
                    className="input-text"
                    placeholder="ej: Notificación de transacción, Voucher Digital, Comprobante"
                    value={newKeywordInput}
                    onChange={(e) => setNewKeywordInput(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-secondary" style={{ padding: '8px 14px' }}>
                    <Plus size={15} /> <span>Agregar</span>
                  </button>
                </form>

                {/* Chips de palabras clave */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {emailFilters.subjectKeywords?.map((kw, idx) => (
                    <span
                      key={idx}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: 'var(--radius-full)',
                        background: 'rgba(14, 165, 233, 0.12)',
                        border: '1px solid rgba(14, 165, 233, 0.3)',
                        color: '#38bdf8',
                        fontSize: '0.82rem',
                        fontWeight: 600
                      }}
                    >
                      <span>"{kw}"</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveKeyword(kw)}
                        style={{ background: 'transparent', border: 'none', color: '#38bdf8', cursor: 'pointer', padding: '0 2px' }}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

