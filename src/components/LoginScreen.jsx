import React, { useState, useEffect } from 'react';
import { Wallet, Lock, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

const DEFAULT_PROFILES = [
  { id: 'usr_kevin', name: 'Kevin', avatar: '👨‍💼', role: 'admin', defaultPin: '1234' },
  { id: 'usr_esposa', name: 'Esposa', avatar: '👩‍💼', role: 'admin', defaultPin: '5678' }
];

export function LoginScreen({ onLoginSuccess }) {
  const [profiles, setProfiles] = useState(DEFAULT_PROFILES);
  const [selectedUser, setSelectedUser] = useState(null);
  const [pin, setPin] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Cargar perfiles configurados desde Sheets
    async function load() {
      try {
        const fetched = await api.getProfiles();
        if (fetched && fetched.length > 0) {
          setProfiles(fetched);
        }
      } catch (e) {
        // Mantiene perfiles por defecto
      }
    }
    load();
  }, []);

  // Manejo de teclado físico
  useEffect(() => {
    if (!selectedUser || isVerifying || success) return;

    const handleKeyDown = (e) => {
      if (/^[0-9]$/.test(e.key)) {
        if (pin.length < 4) {
          setPin(prev => prev + e.key);
        }
      } else if (e.key === 'Backspace') {
        setPin(prev => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        setSelectedUser(null);
        setPin('');
        setErrorMsg('');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedUser, pin, isVerifying, success]);

  // Verificación automática al completar 4 dígitos
  useEffect(() => {
    if (pin.length === 4 && selectedUser && !isVerifying) {
      handlePinSubmit(pin);
    }
  }, [pin, selectedUser]);

  const handleSelectProfile = (profile) => {
    setSelectedUser(profile);
    setPin('');
    setErrorMsg('');
  };

  const handleKeyPress = (num) => {
    if (pin.length < 4 && !isVerifying) {
      setPin(prev => prev + num);
      setErrorMsg('');
    }
  };

  const handleDeleteDigit = () => {
    setPin(prev => prev.slice(0, -1));
    setErrorMsg('');
  };

  const handleClearPin = () => {
    setPin('');
    setErrorMsg('');
  };

  const handlePinSubmit = async (pinToVerify) => {
    setIsVerifying(true);
    setErrorMsg('');
    try {
      const user = await api.loginWithPin(selectedUser.id, pinToVerify);
      setSuccess(true);
      setTimeout(() => {
        onLoginSuccess(user);
      }, 350);
    } catch (err) {
      setErrorMsg(err.message || 'Código incorrecto. Intenta de nuevo.');
      setPin('');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      position: 'relative'
    }}>
      <div className="glass-panel" style={{
        maxWidth: '420px',
        width: '100%',
        padding: '36px 30px',
        borderRadius: 'var(--radius-lg)',
        boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
        border: '1px solid var(--border-highlight)',
        textAlign: 'center'
      }}>
        {/* Encabezado */}
        <div style={{
          width: '60px',
          height: '60px',
          borderRadius: '20px',
          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px auto',
          color: '#ffffff',
          boxShadow: '0 8px 24px rgba(16, 185, 129, 0.35)'
        }}>
          <Wallet size={30} strokeWidth={2.5} />
        </div>

        <h1 style={{
          fontSize: '1.55rem',
          fontWeight: 800,
          letterSpacing: '-0.02em',
          marginBottom: '6px',
          color: 'var(--text-primary)'
        }}>
          Presupuesto Inteligente
        </h1>

        {!selectedUser ? (
          /* PASO 1: Selección de Perfil */
          <div>
            <p style={{
              fontSize: '0.88rem',
              color: 'var(--text-secondary)',
              marginBottom: '26px'
            }}>
              ¿Quién va a usar el presupuesto?
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {profiles.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectProfile(p)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 20px',
                    borderRadius: '16px',
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    transition: 'all 0.18s ease',
                    textAlign: 'left'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = 'rgba(16, 185, 129, 0.12)';
                    e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.35)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '14px',
                      background: p.id === 'usr_kevin' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.6rem'
                    }}>
                      {p.avatar || (p.id === 'usr_kevin' ? '👨‍💼' : '👩‍💼')}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                        {p.name}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Toca para ingresar con código
                      </div>
                    </div>
                  </div>

                  <Lock size={18} style={{ color: 'var(--text-muted)' }} />
                </button>
              ))}
            </div>

            <div style={{
              marginTop: '28px',
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.02)',
              fontSize: '0.78rem',
              color: 'var(--text-muted)'
            }}>
              🔒 Tu sesión se mantendrá activa automáticamente en este dispositivo.
            </div>
          </div>
        ) : (
          /* PASO 2: Ingreso de Código (PIN) */
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '8px' }}>
              <span style={{ fontSize: '1.8rem' }}>{selectedUser.avatar || '👤'}</span>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {selectedUser.name}
              </h2>
            </div>

            <p style={{
              fontSize: '0.84rem',
              color: 'var(--text-secondary)',
              marginBottom: '20px'
            }}>
              Ingresa tu código de 4 dígitos
            </p>

            {/* Círculos del PIN */}
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '14px',
              marginBottom: '22px'
            }}>
              {[0, 1, 2, 3].map(idx => (
                <div
                  key={idx}
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    background: idx < pin.length
                      ? (success ? '#10b981' : 'var(--accent-color)')
                      : 'rgba(255, 255, 255, 0.12)',
                    border: '2px solid ' + (idx < pin.length ? 'var(--accent-color)' : 'rgba(255, 255, 255, 0.25)'),
                    boxShadow: idx < pin.length ? '0 0 12px var(--accent-color)' : 'none',
                    transition: 'all 0.15s ease'
                  }}
                />
              ))}
            </div>

            {errorMsg && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '8px 12px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                color: '#fca5a5',
                fontSize: '0.82rem',
                marginBottom: '16px'
              }}>
                <AlertCircle size={15} />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Teclado Numérico */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '12px',
              maxWidth: '280px',
              margin: '0 auto 18px auto'
            }}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleKeyPress(num)}
                  disabled={isVerifying}
                  style={{
                    height: '56px',
                    borderRadius: '16px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#ffffff',
                    fontSize: '1.35rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.12s ease'
                  }}
                  onMouseDown={e => { e.currentTarget.style.background = 'rgba(16, 185, 129, 0.25)'; }}
                  onMouseUp={e => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'; }}
                >
                  {num}
                </button>
              ))}

              <button
                type="button"
                onClick={handleClearPin}
                disabled={isVerifying}
                style={{
                  height: '56px',
                  borderRadius: '16px',
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                C
              </button>

              <button
                type="button"
                onClick={() => handleKeyPress('0')}
                disabled={isVerifying}
                style={{
                  height: '56px',
                  borderRadius: '16px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#ffffff',
                  fontSize: '1.35rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                0
              </button>

              <button
                type="button"
                onClick={handleDeleteDigit}
                disabled={isVerifying}
                style={{
                  height: '56px',
                  borderRadius: '16px',
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  color: 'var(--text-secondary)',
                  fontSize: '1.1rem',
                  cursor: 'pointer'
                }}
              >
                ⌫
              </button>
            </div>

            {/* Botón para cambiar de perfil */}
            <button
              type="button"
              onClick={() => { setSelectedUser(null); setPin(''); setErrorMsg(''); }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '0.82rem',
                cursor: 'pointer',
                padding: '6px 12px'
              }}
            >
              <ArrowLeft size={14} />
              <span>Cambiar de usuario</span>
            </button>

            <div style={{
              marginTop: '16px',
              fontSize: '0.74rem',
              color: 'var(--text-muted)'
            }}>
              Código inicial: <strong>1234</strong> (Kevin) &bull; <strong>5678</strong> (Esposa)
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
