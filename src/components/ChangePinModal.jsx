import React, { useState } from 'react';
import { Lock, ShieldCheck, Check, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

export function ChangePinModal({ onClose }) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (newPin !== confirmPin) {
      setErrorMsg('El nuevo PIN y la confirmación no coinciden.');
      return;
    }
    if (newPin.length < 4) {
      setErrorMsg('El nuevo PIN debe tener al menos 4 caracteres.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.changePin(currentPin, newPin);
      setSuccessMsg('PIN actualizado correctamente.');
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      setErrorMsg(err.message || 'Error al cambiar PIN');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '420px' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">
            <ShieldCheck size={20} style={{ color: 'var(--accent-emerald)' }} />
            Cambiar PIN de Seguridad
          </h3>
        </div>

        {successMsg ? (
          <div className="modal-body" style={{ textAlign: 'center', padding: '30px 20px' }}>
            <div style={{
              width: '60px', height: '60px', borderRadius: '50%',
              background: 'rgba(16,185,129,0.15)', color: 'var(--accent-emerald)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto'
            }}>
              <Check size={30} />
            </div>
            <h4 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>¡Éxito!</h4>
            <p style={{ color: 'var(--text-secondary)' }}>{successMsg}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {errorMsg && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '12px 16px', borderRadius: 'var(--radius-sm)',
                  background: 'rgba(244, 63, 94, 0.15)', color: '#fb7185',
                  border: '1px solid rgba(244, 63, 94, 0.3)', fontSize: '0.85rem'
                }}>
                  <AlertCircle size={18} />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="form-label">PIN Actual</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    className="input-field"
                    placeholder="Ingresa tu PIN actual"
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value)}
                    required
                    style={{ paddingLeft: '40px', width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Nuevo PIN</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    className="input-field"
                    placeholder="Al menos 4 caracteres"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    required
                    style={{ paddingLeft: '40px', width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Confirmar Nuevo PIN</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    className="input-field"
                    placeholder="Repite el nuevo PIN"
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value)}
                    required
                    style={{ paddingLeft: '40px', width: '100%' }}
                  />
                </div>
              </div>
            </div>
            
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? 'Guardando...' : 'Cambiar PIN'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
