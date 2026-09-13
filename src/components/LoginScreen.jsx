import React, { useState } from 'react';
import { Wallet, ShieldCheck, Mail, Users, ArrowRight, Sparkles, ExternalLink } from 'lucide-react';

export function LoginScreen({ onLoginSuccess, onGetGoogleAuthUrl }) {
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMsg('');
    try {
      const { url } = await onGetGoogleAuthUrl();
      // Abrir ventana de Google OAuth
      window.open(url, '_blank', 'width=600,height=700');
    } catch (err) {
      setErrorMsg(err.message || 'Error al iniciar conexión con Google');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleDemoLogin = async (userId) => {
    setIsLoggingIn(true);
    setErrorMsg('');
    try {
      await onLoginSuccess(userId);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsLoggingIn(false);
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
        maxWidth: '540px',
        width: '100%',
        padding: '38px',
        borderRadius: 'var(--radius-lg)',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        border: '1px solid var(--border-highlight)'
      }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px auto',
            color: 'white',
            boxShadow: '0 8px 24px rgba(16, 185, 129, 0.35)'
          }}>
            <Wallet size={32} strokeWidth={2.5} />
          </div>

          <h1 style={{
            fontSize: '1.75rem',
            fontWeight: 800,
            letterSpacing: '-0.02em',
            marginBottom: '8px',
            color: 'var(--text-primary)'
          }}>
            Presupuesto Inteligente
          </h1>

          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Control financiero familiar compartido y presupuestos personales con lectura automática de comprobantes de Gmail.
          </p>
        </div>

        {errorMsg && (
          <div style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(244, 63, 94, 0.15)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            color: '#fb7185',
            fontSize: '0.85rem',
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            {errorMsg}
          </div>
        )}

        {/* Botón Principal: Login con Google */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '28px' }}>
          <button
            className="btn"
            onClick={handleGoogleLogin}
            disabled={isLoggingIn}
            style={{
              padding: '14px 20px',
              fontSize: '1rem',
              background: '#ffffff',
              color: '#1f2937',
              borderRadius: 'var(--radius-md)',
              fontWeight: 700,
              boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px'
            }}
          >
            {/* SVG Logo Google */}
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>{isLoggingIn ? 'Conectando...' : 'Iniciar Sesión con Google'}</span>
          </button>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
            justifyContent: 'center',
            lineHeight: 1.4
          }}>
            <ShieldCheck size={16} style={{ color: 'var(--accent-emerald)' }} />
            <span>Conexión segura oficial con Google OAuth 2.0 y Gmail API</span>
          </div>
        </div>

        {/* Separador */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          margin: '24px 0',
          color: 'var(--text-muted)',
          fontSize: '0.8rem'
        }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
          <span>O entra con cuenta de prueba</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
        </div>

        {/* Cuentas de Acceso Rápido / Demo Multi-Usuario */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Kevin */}
          <button
            className="btn btn-secondary"
            onClick={() => handleDemoLogin('usr_kevin')}
            style={{
              justifyContent: 'space-between',
              padding: '14px 18px',
              border: '1px solid rgba(14, 165, 233, 0.3)',
              background: 'rgba(14, 165, 233, 0.08)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left' }}>
              <div style={{ fontSize: '1.4rem' }}>👨‍💼</div>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                  Kevin Bagnarello (Esposo)
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)' }}>
                  k25daniel@gmail.com
                </div>
              </div>
            </div>
            <ArrowRight size={18} style={{ color: 'var(--accent-cyan)' }} />
          </button>

          {/* Esposa */}
          <button
            className="btn btn-secondary"
            onClick={() => handleDemoLogin('usr_esposa')}
            style={{
              justifyContent: 'space-between',
              padding: '14px 18px',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              background: 'rgba(99, 102, 241, 0.08)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left' }}>
              <div style={{ fontSize: '1.4rem' }}>👩‍💼</div>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                  Esposa (Miembro Familiar)
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-indigo-light)' }}>
                  esposa@gmail.com
                </div>
              </div>
            </div>
            <ArrowRight size={18} style={{ color: 'var(--accent-indigo-light)' }} />
          </button>
        </div>

        <div style={{
          marginTop: '24px',
          padding: '12px',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(255,255,255,0.02)',
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          textAlign: 'center'
        }}>
          💡 <strong>Presupuesto Compartido</strong>: Los gastos familiares que registre cualquiera de los dos impactan automáticamente la misma cuenta del hogar.
        </div>
      </div>
    </div>
  );
}
