import React, { useState, useEffect } from 'react';
import { Wallet, Lock, Mail, Eye, EyeOff, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

export function LoginScreen({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');

  useEffect(() => {
    let timer;
    const renderGoogleBtn = () => {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: '1088321946301-8a9huo7astcriftg9ikr4u1nh86kv9ob.apps.googleusercontent.com',
          callback: async (response) => {
            if (!response.credential) return;
            setIsLoggingIn(true);
            setErrorMsg('');
            try {
              const loggedUser = await api.loginWithGoogle(response.credential);
              onLoginSuccess(loggedUser);
            } catch (err) {
              setErrorMsg(err.message || 'Error al iniciar sesión con Google');
            } finally {
              setIsLoggingIn(false);
            }
          }
        });

        const container = document.getElementById('g-signin-btn-container');
        if (container) {
          container.innerHTML = '';
          window.google.accounts.id.renderButton(container, {
            theme: 'filled_black',
            size: 'large',
            width: '100%',
            text: 'continue_with',
            shape: 'pill'
          });
        }
      } else {
        timer = setTimeout(renderGoogleBtn, 300);
      }
    };

    renderGoogleBtn();
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Por favor ingresa tu correo');
      return;
    }
    if (!pin.trim()) {
      setErrorMsg('Por favor ingresa tu PIN');
      return;
    }

    setIsLoggingIn(true);
    setErrorMsg('');

    try {
      let loggedUser;
      if (mode === 'login') {
        loggedUser = await api.login({ email: email.trim(), pin: pin.trim() });
      } else {
        loggedUser = await api.register({ name: name.trim(), email: email.trim(), pin: pin.trim() });
      }
      onLoginSuccess(loggedUser);
    } catch (err) {
      setErrorMsg(err.message || 'Error en autenticación');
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
        maxWidth: '440px',
        width: '100%',
        padding: '38px',
        borderRadius: 'var(--radius-lg)',
        boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
        border: '1px solid var(--border-highlight)'
      }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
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
            fontSize: '1.7rem',
            fontWeight: 800,
            letterSpacing: '-0.02em',
            marginBottom: '8px',
            color: 'var(--text-primary)'
          }}>
            Presupuesto Inteligente
          </h1>

          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Acceso privado y seguro para la gestión financiera familiar.
          </p>
        </div>

        {/* Botón de Google Sign-In */}
        <div style={{ marginBottom: '22px' }}>
          <div 
            id="g-signin-btn-container" 
            style={{ 
              width: '100%', 
              minHeight: '44px', 
              display: 'flex', 
              justifyContent: 'center' 
            }}
          />
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginTop: '20px',
            color: 'var(--text-muted)',
            fontSize: '0.8rem'
          }}>
            <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.1)' }} />
            <span>o con correo y PIN</span>
            <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.1)' }} />
          </div>
        </div>

        {/* Tabs Iniciar Sesion / Registro */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
          <button 
            type="button"
            style={{
              flex: 1, padding: '10px', borderRadius: '8px', border: 'none',
              background: mode === 'login' ? 'var(--accent-emerald)' : 'rgba(255,255,255,0.05)',
              color: mode === 'login' ? 'white' : 'var(--text-secondary)',
              fontWeight: 600, cursor: 'pointer'
            }}
            onClick={() => { setMode('login'); setErrorMsg(''); }}
          >
            Iniciar Sesión
          </button>
          <button 
            type="button"
            style={{
              flex: 1, padding: '10px', borderRadius: '8px', border: 'none',
              background: mode === 'register' ? 'var(--accent-emerald)' : 'rgba(255,255,255,0.05)',
              color: mode === 'register' ? 'white' : 'var(--text-secondary)',
              fontWeight: 600, cursor: 'pointer'
            }}
            onClick={() => { setMode('register'); setErrorMsg(''); }}
          >
            Crear Cuenta
          </button>
        </div>

        {/* Mensaje de Error */}

        {errorMsg && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '12px 16px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(244, 63, 94, 0.15)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            color: '#fb7185',
            fontSize: '0.85rem',
            marginBottom: '20px'
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Formulario de Login Seguro */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Nombre (solo en registro) */}
          {mode === 'register' && (
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>Nombre</label>
              <input type="text" className="input-field" placeholder="Tu nombre" value={name} onChange={(e) => setName(e.target.value)} required style={{ width: '100%', height: '46px', paddingLeft: '14px' }} />
            </div>
          )}

          {/* Correo */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '6px'
            }}>
              Correo Electrónico (Gmail)
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{
                position: 'absolute',
                left: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)'
              }} />
              <input
                type="email"
                className="input-field"
                placeholder="tu-correo@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                style={{
                  width: '100%',
                  paddingLeft: '42px',
                  paddingRight: '14px',
                  height: '46px',
                  fontSize: '0.92rem'
                }}
              />
            </div>
          </div>

          {/* PIN o Contraseña */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '6px'
            }}>
              PIN o Contraseña de Seguridad
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{
                position: 'absolute',
                left: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)'
              }} />
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="Ingresa tu PIN o clave"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                autoComplete="current-password"
                required
                style={{
                  width: '100%',
                  paddingLeft: '42px',
                  paddingRight: '42px',
                  height: '46px',
                  fontSize: '0.92rem'
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Botón Iniciar Sesión */}
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isLoggingIn}
            style={{
              marginTop: '8px',
              height: '48px',
              fontSize: '0.95rem',
              fontWeight: 700,
              borderRadius: 'var(--radius-md)',
              boxShadow: '0 4px 16px rgba(16, 185, 129, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}
          >
            <span>{isLoggingIn ? 'Verificando...' : (mode === 'login' ? 'Iniciar Sesión' : 'Crear mi cuenta')}</span>
            {!isLoggingIn && <ArrowRight size={18} />}
          </button>
        </form>

        {/* Seguridad */}
        <div style={{
          marginTop: '26px',
          padding: '12px 14px',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(255,255,255,0.02)',
          border: '1px solid rgba(255,255,255,0.05)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '0.76rem',
          color: 'var(--text-muted)',
          lineHeight: 1.4
        }}>
          <ShieldCheck size={20} style={{ color: 'var(--accent-emerald)', flexShrink: 0 }} />
          <span>
            <strong>Acceso Restringido</strong>: Solo los correos familiares autorizados con su PIN correspondiente pueden ver los presupuestos y comprobantes.
          </span>
        </div>
      </div>
    </div>
  );
}
