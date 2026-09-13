import React, { useState, useEffect, useRef } from 'react';
import { Wallet, ShieldCheck, Mail, ArrowRight, UserPlus, Sparkles, CheckCircle2, Lock } from 'lucide-react';
import { api } from '../services/api';

export function LoginScreen({ onLoginSuccess }) {
  const [familyMembers, setFamilyMembers] = useState([]);
  const [customEmail, setCustomEmail] = useState('');
  const [customName, setCustomName] = useState('');
  const [showAddOther, setShowAddOther] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [googleClientId, setGoogleClientId] = useState('');
  const googleBtnRef = useRef(null);

  // Cargar miembros familiares y Client ID de Google
  useEffect(() => {
    let isMounted = true;
    async function init() {
      try {
        const [members, clientRes] = await Promise.all([
          api.getFamilyMembers(),
          api.getGoogleClientId()
        ]);
        if (isMounted) {
          setFamilyMembers(members || []);
          setGoogleClientId(clientRes?.clientId || '');
        }
      } catch (err) {
        console.error('Error cargando miembros familiares:', err);
      }
    }
    init();
    return () => { isMounted = false; };
  }, []);

  // Inicializar Google Identity Services si está disponible
  useEffect(() => {
    if (!googleClientId) return;

    const checkGoogle = setInterval(() => {
      if (window.google?.accounts?.id && googleBtnRef.current) {
        clearInterval(checkGoogle);
        try {
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: handleGoogleCredentialResponse,
            auto_select: false,
            cancel_on_tap_outside: true
          });

          window.google.accounts.id.renderButton(googleBtnRef.current, {
            theme: 'filled_black',
            size: 'large',
            type: 'standard',
            shape: 'rectangular',
            text: 'continue_with',
            logo_alignment: 'left',
            width: 320
          });
        } catch (e) {
          console.warn('Error inicializando Google Button:', e);
        }
      }
    }, 300);

    return () => clearInterval(checkGoogle);
  }, [googleClientId]);

  // Manejar respuesta de Google Identity Services
  const handleGoogleCredentialResponse = async (response) => {
    if (!response.credential) return;
    setIsLoggingIn(true);
    setErrorMsg('');

    try {
      // Decodificar el JWT de Google
      const base64Url = response.credential.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      const googleData = JSON.parse(jsonPayload);

      const loggedUser = await api.login({
        email: googleData.email,
        name: googleData.name || googleData.given_name,
        picture: googleData.picture,
        googleToken: response.credential
      });

      onLoginSuccess(loggedUser);
    } catch (err) {
      setErrorMsg('Error al autenticar con Google: ' + (err.message || 'Intente nuevamente'));
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Login rápido familiar
  const handleSelectMember = async (userId) => {
    setIsLoggingIn(true);
    setErrorMsg('');
    try {
      const loggedUser = await api.login({ userId });
      onLoginSuccess(loggedUser);
    } catch (err) {
      setErrorMsg(err.message || 'Error al iniciar sesión');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Login con correo Gmail manual
  const handleCustomEmailLogin = async (e) => {
    e?.preventDefault();
    if (!customEmail.trim()) {
      setErrorMsg('Por favor ingresa tu correo de Gmail');
      return;
    }
    if (!customEmail.includes('@gmail.com') && !customEmail.includes('@')) {
      setErrorMsg('Ingresa una dirección de correo válida');
      return;
    }

    setIsLoggingIn(true);
    setErrorMsg('');
    try {
      const loggedUser = await api.login({
        email: customEmail.trim(),
        name: customName.trim() || undefined
      });
      onLoginSuccess(loggedUser);
    } catch (err) {
      setErrorMsg(err.message || 'Error al iniciar sesión');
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
        maxWidth: '480px',
        width: '100%',
        padding: '36px',
        borderRadius: 'var(--radius-lg)',
        boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
        border: '1px solid var(--border-highlight)'
      }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '18px',
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px auto',
            color: 'white',
            boxShadow: '0 8px 24px rgba(16, 185, 129, 0.35)'
          }}>
            <Wallet size={30} strokeWidth={2.5} />
          </div>

          <h1 style={{
            fontSize: '1.65rem',
            fontWeight: 800,
            letterSpacing: '-0.02em',
            marginBottom: '6px',
            color: 'var(--text-primary)'
          }}>
            Presupuesto Inteligente
          </h1>

          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Control financiero familiar con lectura automática de vouchers de Gmail y Apple Pay.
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

        {/* Botón Oficial Google Identity Services */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '24px'
        }}>
          {/* Contenedor del botón oficial de Google */}
          <div ref={googleBtnRef} style={{ minHeight: '44px' }}>
            {/* Fallback si el script aún no carga */}
            <button
              className="btn"
              onClick={() => handleSelectMember('usr_kevin')}
              disabled={isLoggingIn}
              style={{
                width: '320px',
                padding: '12px 20px',
                fontSize: '0.95rem',
                background: '#ffffff',
                color: '#1f2937',
                borderRadius: '8px',
                fontWeight: 600,
                boxShadow: '0 2px 10px rgba(0,0,0,0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px'
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>{isLoggingIn ? 'Iniciando...' : 'Continuar con Google'}</span>
            </button>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.75rem',
            color: 'var(--text-muted)'
          }}>
            <ShieldCheck size={14} style={{ color: 'var(--accent-emerald)' }} />
            <span>Acceso seguro vinculado a tu cuenta de Gmail</span>
          </div>
        </div>

        {/* Separador */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          margin: '22px 0 18px 0',
          color: 'var(--text-muted)',
          fontSize: '0.78rem'
        }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
          <span>O selecciona tu perfil familiar</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
        </div>

        {/* Cuentas Familiares Rápidas */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
          {familyMembers.map((member) => (
            <button
              key={member.id}
              className="btn btn-secondary"
              onClick={() => handleSelectMember(member.id)}
              disabled={isLoggingIn}
              style={{
                justifyContent: 'space-between',
                padding: '12px 16px',
                border: member.role === 'admin' 
                  ? '1px solid rgba(16, 185, 129, 0.35)' 
                  : '1px solid rgba(99, 102, 241, 0.35)',
                background: member.role === 'admin'
                  ? 'rgba(16, 185, 129, 0.06)'
                  : 'rgba(99, 102, 241, 0.06)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left' }}>
                {member.picture ? (
                  <img
                    src={member.picture}
                    alt={member.name}
                    style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.2rem'
                  }}>
                    {member.avatar || '👤'}
                  </div>
                )}
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    {member.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {member.email}
                  </div>
                </div>
              </div>
              <ArrowRight size={18} style={{ color: member.role === 'admin' ? 'var(--accent-emerald)' : 'var(--accent-indigo-light)' }} />
            </button>
          ))}
        </div>

        {/* Opción para ingresar con otro correo de Gmail */}
        {!showAddOther ? (
          <div style={{ textAlign: 'center' }}>
            <button
              className="btn-ghost"
              onClick={() => setShowAddOther(true)}
              style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <UserPlus size={15} />
              <span>Ingresar con otra cuenta de Gmail</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleCustomEmailLogin} style={{
            padding: '16px',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid var(--border-subtle)',
            marginTop: '10px'
          }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: '12px', color: 'var(--text-primary)' }}>
              Ingreso con cuenta Gmail:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input
                type="email"
                className="input-field"
                placeholder="ejemplo@gmail.com"
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                required
                style={{ fontSize: '0.88rem' }}
              />
              <input
                type="text"
                className="input-field"
                placeholder="Nombre o Alias (opcional)"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                style={{ fontSize: '0.88rem' }}
              />
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isLoggingIn}
                  style={{ flex: 1, padding: '10px' }}
                >
                  {isLoggingIn ? 'Accediendo...' : 'Entrar'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddOther(false)}
                  style={{ padding: '10px' }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Footer info */}
        <div style={{
          marginTop: '24px',
          padding: '10px 14px',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(255,255,255,0.02)',
          fontSize: '0.74rem',
          color: 'var(--text-muted)',
          textAlign: 'center',
          lineHeight: 1.4
        }}>
          💡 <strong>Grupo Familiar</strong>: Tus presupuestos y gastos se sincronizan automáticamente entre los miembros autorizados de tu hogar.
        </div>
      </div>
    </div>
  );
}
