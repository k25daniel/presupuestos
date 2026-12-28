import React, { useState } from 'react';
import { Wallet, ShieldCheck, AlertCircle, Loader2, Lock } from 'lucide-react';
import { api } from '../services/api';

export function LoginScreen({ onLoginSuccess, externalError = '' }) {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const configured = api.isConfigured();
  const displayError = errorMsg || externalError;

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const user = await api.loginWithGooglePopup();
      if (user && onLoginSuccess) {
        onLoginSuccess(user);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo iniciar sesión con Google.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        position: 'relative',
        background: 'var(--bg-main)'
      }}
    >
      <div
        className="glass-panel"
        style={{
          maxWidth: '430px',
          width: '100%',
          padding: '38px 30px',
          borderRadius: 'var(--radius-lg)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.6)',
          border: '1px solid var(--border-highlight)',
          textAlign: 'center'
        }}
      >
        <div
          style={{
            width: '62px',
            height: '62px',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 18px auto',
            color: '#ffffff',
            boxShadow: '0 8px 24px rgba(16, 185, 129, 0.35)'
          }}
        >
          <Wallet size={30} />
        </div>

        <h1
          style={{
            fontSize: '1.55rem',
            fontWeight: 800,
            letterSpacing: '-0.02em',
            marginBottom: '8px',
            color: 'var(--text-primary)'
          }}
        >
          Presupuesto Inteligente
        </h1>

        <p
          style={{
            fontSize: '0.88rem',
            color: 'var(--text-secondary)',
            marginBottom: '26px',
            lineHeight: 1.5
          }}
        >
          Acceso privado protegido con tu cuenta de Google y Cloud Firestore.
        </p>

        {!configured ? (
          <div
            style={{
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              borderRadius: '12px',
              padding: '16px',
              textAlign: 'left',
              color: '#fcd34d',
              fontSize: '0.82rem',
              lineHeight: 1.5
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AlertCircle size={16} />
              <span>Configuración de Firebase pendiente</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              Agrega tus claves <code>VITE_FIREBASE_*</code> en los <strong>Secrets de GitHub</strong> (o en tu archivo local <code>.env</code>) para activar el inicio de sesión con Google.
            </p>
          </div>
        ) : (
          <>
            {displayError && (
              <div
                style={{
                  background: 'rgba(244, 63, 94, 0.12)',
                  border: '1px solid rgba(244, 63, 94, 0.35)',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  marginBottom: '20px',
                  color: '#fda4af',
                  fontSize: '0.82rem',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  lineHeight: 1.45
                }}
              >
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{displayError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoading}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                padding: '14px 18px',
                borderRadius: '12px',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                background: '#ffffff',
                color: '#0f172a',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: isLoading ? 'wait' : 'pointer',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                boxShadow: '0 8px 20px rgba(0, 0, 0, 0.28)',
                opacity: isLoading ? 0.75 : 1
              }}
            >
              {isLoading ? (
                <>
                  <Loader2 size={20} className="animate-spin" style={{ color: '#059669' }} />
                  <span>Verificando cuenta...</span>
                </>
              ) : (
                <>
                  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>Continuar con Google</span>
                </>
              )}
            </button>
          </>
        )}

        <div
          style={{
            marginTop: '24px',
            paddingTop: '18px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            fontSize: '0.76rem',
            color: 'var(--text-muted)'
          }}
        >
          <ShieldCheck size={15} style={{ color: '#10b981', flexShrink: 0 }} />
          <span>Acceso restringido exclusivamente a tu cuenta Gmail autorizada</span>
        </div>

        <div
          style={{
            marginTop: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px',
            fontSize: '0.72rem',
            color: 'var(--text-muted)',
            opacity: 0.75
          }}
        >
          <Lock size={12} />
          <span>Protegido por Reglas de Seguridad de Firebase</span>
        </div>
      </div>
    </div>
  );
}
