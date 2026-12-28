import React, { useState } from 'react';
import { Users, UserPlus, Trash2, Crown, ShieldCheck, Mail, LogOut, Check } from 'lucide-react';

export function ShareBudgetModal({
  budget,
  currentUser,
  onClose,
  onShare,
  onUnshare
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!budget) return null;

  const isOwner = budget.isOwner !== false; // por defecto true si no viene especificado
  const sharedWith = Array.isArray(budget.sharedWith) ? budget.sharedWith : [];

  const handleShareSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    const cleanEmail = email.toLowerCase().trim();

    if (!cleanEmail) {
      setError('Por favor ingresa un correo electrónico.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('El formato de correo no es válido.');
      return;
    }

    if (currentUser?.email && cleanEmail === currentUser.email.toLowerCase().trim()) {
      setError('No puedes compartir el presupuesto contigo mismo.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onShare(budget.id, cleanEmail, role);
      setEmail('');
      setSuccessMsg(`✓ Presupuesto compartido exitosamente con ${cleanEmail}`);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Error al compartir presupuesto');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveMember = async (targetEmail) => {
    if (!window.confirm(`¿Seguro que deseas revocar el acceso a "${targetEmail}"?`)) return;
    try {
      setError('');
      await onUnshare(budget.id, targetEmail);
      setSuccessMsg(`✓ Se revocó el acceso a ${targetEmail}`);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Error al revocar acceso');
    }
  };

  const handleLeaveBudget = async () => {
    if (!currentUser?.email) return;
    if (!window.confirm(`¿Estás seguro de que deseas salir de "${budget.name}"? Ya no podrás ver sus subcategorías ni gastos.`)) return;
    try {
      setError('');
      await onUnshare(budget.id, currentUser.email);
      onClose();
    } catch (err) {
      setError(err.message || 'Error al salir del presupuesto');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content" 
        style={{ maxWidth: '540px' }} 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div 
              className="brand-icon" 
              style={{ 
                width: '40px', 
                height: '40px', 
                borderRadius: '12px',
                background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.25), rgba(79, 70, 229, 0.35))',
                color: 'var(--accent-indigo)' 
              }}
            >
              <Users size={20} />
            </div>
            <div>
              <h3 className="modal-title" style={{ fontSize: '1.25rem' }}>
                Compartir Presupuesto
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                "{budget.name}" • Solo las personas que invites tendrán acceso a este presupuesto
              </p>
            </div>
          </div>
          <button className="delete-btn" onClick={onClose} title="Cerrar">✕</button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {error && (
            <div style={{
              padding: '10px 14px',
              backgroundColor: 'var(--accent-rose-bg)',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--accent-rose)',
              fontSize: '0.85rem'
            }}>
              ⚠️ {error}
            </div>
          )}

          {successMsg && (
            <div style={{
              padding: '10px 14px',
              backgroundColor: 'var(--accent-emerald-bg)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--accent-emerald)',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <Check size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Formulario de Invitación: Solo si es el Propietario */}
          {isOwner ? (
            <form onSubmit={handleShareSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label className="form-label" style={{ fontSize: '0.86rem' }}>
                Invitar a otra persona por su correo electrónico (Google / Gmail):
              </label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
                  <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    className="form-input"
                    placeholder="ejemplo@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{ paddingLeft: '38px', width: '100%' }}
                    disabled={isSubmitting}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                  style={{ gap: '6px', padding: '9px 18px', whiteSpace: 'nowrap' }}
                >
                  <UserPlus size={16} />
                  <span>{isSubmitting ? 'Invitando...' : 'Compartir'}</span>
                </button>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                💡 La persona invitada podrá iniciar sesión con su cuenta de Google y ver únicamente este presupuesto. Tus otros presupuestos permanecen completamente privados.
              </div>
            </form>
          ) : (
            <div style={{
              padding: '14px 16px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(99, 102, 241, 0.1)',
              border: '1px solid rgba(99, 102, 241, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px'
            }}>
              <div>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Presupuesto Compartido Contigo
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  Creado por: {budget.ownerName || 'Propietario'} ({budget.ownerEmail || 'Email'})
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleLeaveBudget}
                style={{ color: '#fb7185', borderColor: 'rgba(251, 113, 133, 0.3)', padding: '6px 12px', fontSize: '0.8rem', gap: '6px' }}
              >
                <LogOut size={14} />
                <span>Salir</span>
              </button>
            </div>
          )}

          {/* Lista de Miembros con Acceso */}
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Personas con Acceso ({sharedWith.length + 1})
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {/* Fila del Propietario */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: 'var(--accent-amber-bg)',
                    color: 'var(--accent-amber)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Crown size={16} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {isOwner ? (currentUser?.name || 'Tú') : (budget.ownerName || 'Propietario')}
                      {isOwner && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '6px' }}>(Tú)</span>}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {isOwner ? (currentUser?.email || '') : (budget.ownerEmail || '')}
                    </div>
                  </div>
                </div>
                <span style={{
                  padding: '3px 9px',
                  borderRadius: '12px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  backgroundColor: 'var(--accent-amber-bg)',
                  color: 'var(--accent-amber)',
                  border: '1px solid rgba(245, 158, 11, 0.3)'
                }}>
                  Propietario
                </span>
              </div>

              {/* Miembros Invitados */}
              {sharedWith.map((member) => {
                const memberEmail = typeof member === 'string' ? member : member.email;
                const memberRole = typeof member === 'string' ? 'editor' : (member.role || 'editor');

                return (
                  <div
                    key={memberEmail}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: 'var(--accent-indigo-bg)',
                        color: 'var(--accent-indigo)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <ShieldCheck size={16} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {memberEmail}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--accent-emerald)' }}>
                          Editor • Puede ver y editar el presupuesto
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {isOwner && (
                        <button
                          type="button"
                          className="delete-btn"
                          title="Revocar acceso"
                          onClick={() => handleRemoveMember(memberEmail)}
                          style={{ padding: '6px' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {sharedWith.length === 0 && (
                <div style={{
                  padding: '14px',
                  textAlign: 'center',
                  fontSize: '0.82rem',
                  color: 'var(--text-muted)',
                  border: '1px dashed var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)'
                }}>
                  Este presupuesto aún no está compartido con nadie. Solo tú puedes verlo.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="modal-footer" style={{ marginTop: '16px' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose} style={{ width: '100%' }}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
