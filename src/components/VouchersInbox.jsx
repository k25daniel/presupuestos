import React, { useState } from 'react';
import { 
  Mail, 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  Trash2, 
  RefreshCw, 
  History, 
  Inbox, 
  Check, 
  Smartphone,
  Tag
} from 'lucide-react';
import confetti from 'canvas-confetti';

export function VouchersInbox({
  vouchers = [],
  budgets = [],
  activeBudgetId,
  onClose,
  onClassifyVoucher,
  onDismissVoucher,
  onDeleteVoucher,
  onSyncEmail,
  onSeedDemo,
  onOpenConnectSources
}) {
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'history'
  const [classificationState, setClassificationState] = useState({});
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState('');

  const pendingVouchers = vouchers.filter(v => v.status === 'pending');
  const historyVouchers = vouchers.filter(v => v.status === 'classified' || v.status === 'dismissed');

  const getVoucherForm = (voucher) => {
    if (classificationState[voucher.id]) {
      return classificationState[voucher.id];
    }
    // Presupuesto sugerido (por regla, por moneda o el activo)
    let initialBudgetId = voucher.suggestedBudgetId || activeBudgetId;
    if (voucher.currency === 'USD') {
      const usdBudget = budgets.find(b => b.currency === 'USD');
      if (usdBudget) initialBudgetId = usdBudget.id;
    }

    const selectedBudget = budgets.find(b => b.id === initialBudgetId) || budgets[0];
    const cats = selectedBudget?.categories || [];
    const matchedCat = cats.find(c => c.id === voucher.suggestedCategoryId) || cats[0];

    return {
      budgetId: selectedBudget?.id || '',
      categoryId: matchedCat?.id || '',
      itemId: voucher.suggestedItemId || '',
      createRule: true,
      ruleKeyword: voucher.merchant?.toLowerCase() || ''
    };
  };

  const updateFormState = (voucherId, updates) => {
    setClassificationState(prev => ({
      ...prev,
      [voucherId]: {
        ...getVoucherForm(vouchers.find(v => v.id === voucherId)),
        ...updates
      }
    }));
  };

  const handleClassify = async (voucher) => {
    const form = getVoucherForm(voucher);
    try {
      await onClassifyVoucher({
        voucherId: voucher.id,
        budgetId: form.budgetId,
        categoryId: form.categoryId,
        itemId: form.itemId || null,
        createRule: form.createRule,
        ruleKeyword: form.ruleKeyword
      });

      try {
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#10b981', '#34d399', '#6366f1']
        });
      } catch (e) {
        // Fallback
      }
    } catch (err) {
      alert('Error al clasificar: ' + err.message);
    }
  };

  const handleSyncClick = async () => {
    setIsSyncing(true);
    setSyncFeedback('');
    try {
      const res = await onSyncEmail();
      setSyncFeedback(`✓ Sincronizado: ${res?.syncedCount || 0} comprobantes nuevos.`);
    } catch (err) {
      setSyncFeedback(err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const formatMoney = (amount, curr = 'CRC') => {
    const sym = curr === 'USD' ? '$' : '₡';
    return `${sym} ${amount.toLocaleString('es-CR')}`;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '820px' }} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="brand-icon" style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>
              <Mail size={18} />
            </div>
            <div>
              <h2 className="modal-title" style={{ fontSize: '1.2rem' }}>
                Bandeja de Comprobantes & Apple Pay
              </h2>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Asigna cualquier pago recibido a tu presupuesto correspondiente
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button 
              className="btn btn-secondary" 
              style={{ fontSize: '0.82rem', padding: '6px 12px' }}
              onClick={handleSyncClick}
              disabled={isSyncing}
            >
              <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
              <span>{isSyncing ? 'Buscando...' : 'Sincronizar Correo'}</span>
            </button>
            <button className="delete-btn" onClick={onClose}>✕</button>
          </div>
        </div>

        {/* Feedback Banner */}
        {syncFeedback && (
          <div style={{
            padding: '8px 16px',
            background: syncFeedback.includes('✓') ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
            borderBottom: '1px solid var(--border-subtle)',
            fontSize: '0.82rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: syncFeedback.includes('✓') ? 'var(--accent-emerald-light)' : 'var(--accent-amber)'
          }}>
            <span>{syncFeedback}</span>
            {onOpenConnectSources && (
              <button 
                className="btn btn-secondary" 
                style={{ fontSize: '0.75rem', padding: '3px 8px' }}
                onClick={onOpenConnectSources}
              >
                Configurar Apple Pay / IMAP
              </button>
            )}
          </div>
        )}

        {/* Tabs: Pendientes vs Historial */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', background: 'rgba(0,0,0,0.1)' }}>
          <button
            style={{
              flex: 1,
              padding: '12px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'pending' ? '2px solid var(--accent-indigo)' : '2px solid transparent',
              color: activeTab === 'pending' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
            onClick={() => setActiveTab('pending')}
          >
            <Inbox size={16} />
            <span>Pendientes por Asignar</span>
            {pendingVouchers.length > 0 && (
              <span className="badge-counter">{pendingVouchers.length}</span>
            )}
          </button>

          <button
            style={{
              flex: 1,
              padding: '12px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'history' ? '2px solid var(--accent-indigo)' : '2px solid transparent',
              color: activeTab === 'history' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
            onClick={() => setActiveTab('history')}
          >
            <History size={16} />
            <span>Historial ({historyVouchers.length})</span>
          </button>
        </div>

        {/* Body */}
        <div className="modal-body" style={{ maxHeight: '65vh' }}>
          {activeTab === 'pending' ? (
            pendingVouchers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircle2 size={32} />
                </div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>¡Todo al día! No hay comprobantes pendientes</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', maxWidth: '440px' }}>
                  Todos los pagos han sido asignados a tus presupuestos. Cuando entre un correo nuevo de voucher digital o pagues con Apple Pay, aparecerá aquí automáticamente.
                </p>
                <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                  <button className="btn btn-secondary" onClick={onSeedDemo}>
                    <Sparkles size={16} style={{ color: 'var(--accent-amber)' }} />
                    <span>Cargar Comprobantes de Demostración</span>
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(99, 102, 241, 0.1)',
                  border: '1px solid rgba(99, 102, 241, 0.25)',
                  fontSize: '0.82rem',
                  color: '#cbd5e1',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  <Sparkles size={18} style={{ color: '#818cf8', flexShrink: 0 }} />
                  <span>
                    Comprobantes capturados automáticamente. Verifica el comercio, monto y la subcategoría propuesta, y haz clic en <strong>"Cargar Gasto"</strong> para asignarlo a tu presupuesto.
                  </span>
                </div>

                {pendingVouchers.map((voucher) => {
                const form = getVoucherForm(voucher);
                const currentBudget = budgets.find(b => b.id === form.budgetId) || budgets[0];
                const currentCats = currentBudget?.categories || [];
                const selectedCat = currentCats.find(c => c.id === form.categoryId);
                const currentCatItems = selectedCat?.items || [];

                return (
                  <div key={voucher.id} className="voucher-card">
                    {/* Top Row: Merchant + Amount */}
                    <div className="voucher-card-top">
                      <div className="voucher-merchant-info">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="voucher-merchant">{voucher.merchant}</span>
                          <span className="bank-tag" style={{
                            background: voucher.source === 'apple_pay' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(14, 165, 233, 0.15)',
                            color: voucher.source === 'apple_pay' ? '#34d399' : '#38bdf8',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            {voucher.source === 'apple_pay' && <Smartphone size={12} />}
                            {voucher.bank}
                          </span>
                        </div>
                        <div className="voucher-meta">
                          <span>Ref: {voucher.reference}</span>
                          <span>•</span>
                          <span>{new Date(voucher.date).toLocaleDateString('es-CR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>

                      <div className="voucher-amount-box">
                        <div className="voucher-amount">
                          {formatMoney(voucher.amount, voucher.currency)}
                        </div>
                      </div>
                    </div>

                    {/* Resumen del comprobante */}
                    {voucher.rawSnippet && (
                      <div className="voucher-snippet">
                        {voucher.rawSnippet}
                      </div>
                    )}

                    {/* Formulario de clasificación hacia CUALQUIER presupuesto */}
                    <div className="classification-form" style={{ gridTemplateColumns: '1.2fr 1fr 1fr' }}>
                      {/* Presupuesto Destino */}
                      <div>
                        <label className="form-label">¿A qué Presupuesto enviarlo?</label>
                        <select
                          className="select-input"
                          value={form.budgetId}
                          onChange={(e) => {
                            const newBgtId = e.target.value;
                            const bgt = budgets.find(b => b.id === newBgtId);
                            const bgtCats = bgt?.categories || [];
                            updateFormState(voucher.id, {
                              budgetId: newBgtId,
                              categoryId: bgtCats[0]?.id || '',
                              itemId: ''
                            });
                          }}
                        >
                          {budgets.map(b => (
                            <option key={b.id} value={b.id}>
                              {b.name} ({b.currency})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Categoría */}
                      <div>
                        <label className="form-label">Categoría</label>
                        <select
                          className="select-input"
                          value={form.categoryId}
                          onChange={(e) => {
                            updateFormState(voucher.id, {
                              categoryId: e.target.value,
                              itemId: ''
                            });
                          }}
                        >
                          {currentCats.map(cat => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                          ))}
                        </select>
                      </div>

                      {/* Subcategoría Específica */}
                      <div>
                        <label className="form-label">Subcategoría (Opcional)</label>
                        <select
                          className="select-input"
                          value={form.itemId}
                          onChange={(e) => updateFormState(voucher.id, { itemId: e.target.value })}
                        >
                          <option value="">General de la categoría</option>
                          {currentCatItems.map(item => (
                            <option key={item.id} value={item.id}>{item.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Checkbox para guardar regla y botones */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                      <label className="checkbox-group">
                        <input
                          type="checkbox"
                          checked={form.createRule}
                          onChange={(e) => updateFormState(voucher.id, { createRule: e.target.checked })}
                        />
                        <span>Recordar regla para futuros pagos que contengan:</span>
                        <input
                          type="text"
                          className="input-text"
                          style={{ padding: '3px 8px', fontSize: '0.78rem', maxWidth: '140px' }}
                          value={form.ruleKeyword}
                          onChange={(e) => updateFormState(voucher.id, { ruleKeyword: e.target.value })}
                        />
                      </label>

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '7px 12px', fontSize: '0.82rem' }}
                          onClick={() => onDismissVoucher(voucher.id)}
                        >
                          <XCircle size={15} /> Ignorar
                        </button>

                        <button
                          className="btn btn-primary"
                          style={{ padding: '7px 16px', fontSize: '0.82rem' }}
                          onClick={() => handleClassify(voucher)}
                        >
                          <Check size={16} /> Cargar Gasto a {currentBudget?.name}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            )
          ) : (
            /* Tab Historial */
            historyVouchers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                No hay historial de comprobantes procesados aún.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {historyVouchers.map((v) => {
                  const targetB = budgets.find(b => b.id === v.budgetId);
                  return (
                    <div 
                      key={v.id} 
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 16px',
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        gap: '12px'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                          {v.merchant}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', gap: '8px' }}>
                          <span>{new Date(v.date).toLocaleDateString('es-CR')}</span>
                          <span>•</span>
                          <span style={{ color: '#38bdf8' }}>
                            {v.status === 'classified' ? (targetB?.name || 'Asignado') : 'Descartado'}
                          </span>
                          <span>•</span>
                          <span>Ref: {v.reference}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <span className="font-mono" style={{ fontWeight: 700, color: v.status === 'classified' ? 'var(--accent-emerald-light)' : 'var(--text-muted)' }}>
                          {formatMoney(v.amount, v.currency)}
                        </span>

                        <button
                          className="delete-btn"
                          title="Eliminar registro"
                          onClick={() => onDeleteVoucher(v.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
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
