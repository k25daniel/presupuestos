import React, { useState, useEffect } from 'react';
import { 
  Smartphone, 
  Copy, 
  Check, 
  Sparkles, 
  ShieldCheck, 
  Zap, 
  ChevronDown, 
  ChevronUp, 
  Send,
  HelpCircle,
  Flame,
  ArrowRight,
  RefreshCw,
  Lock,
  List,
  Download,
  Link2
} from 'lucide-react';

export function ConnectSourcesModal({
  onClose,
  settings
}) {
  // Opciones: 'background' | 'quicklink' | 'simulator'
  const [openOption, setOpenOption] = useState('background');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedListUrl, setCopiedListUrl] = useState(false);
  const [copiedQuickUrl, setCopiedQuickUrl] = useState(false);
  const [currentToken, setCurrentToken] = useState(settings?.applePayWebhookToken || '');
  const [isRegenerating, setIsRegenerating] = useState(false);

  useEffect(() => {
    if (settings?.applePayWebhookToken) {
      setCurrentToken(settings.applePayWebhookToken);
    }
  }, [settings?.applePayWebhookToken]);

  // Estados del simulador
  const [simMerchant, setSimMerchant] = useState('Automercado Escazú');
  const [simCard, setSimCard] = useState('Visa BAC');
  const [simAmount, setSimAmount] = useState('14500');
  const [simFeedback, setSimFeedback] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const quickOpenUrl = `${window.location.origin}/?shortcut=1&amount=[Importe]&merchant=[Comercio]&card=[Tarjeta]`;
  const backgroundUrl = `${window.location.origin}/api/webhook/apple-pay?token=${currentToken}&amount=[Importe]&merchant=[Comercio]&card=[Tarjeta]&autoClassify=true`;


  const [copiedBackgroundUrl, setCopiedBackgroundUrl] = useState(false);

  const handleCopyQuickUrl = () => {
    navigator.clipboard.writeText(quickOpenUrl);
    setCopiedQuickUrl(true);
    setTimeout(() => setCopiedQuickUrl(false), 2000);
  };

  const handleCopyBackgroundUrl = () => {
    navigator.clipboard.writeText(backgroundUrl);
    setCopiedBackgroundUrl(true);
    setTimeout(() => setCopiedBackgroundUrl(false), 2000);
  };

  const handleRegenerateToken = async () => {
    if (!window.confirm('¿Deseas generar un nuevo token privado? Si lo haces, deberás actualizar la URL en los Atajos de tu celular.')) return;
    setIsRegenerating(true);
    try {
      const token = localStorage.getItem('budget_app_token') || '';
      const userRaw = localStorage.getItem('budget_app_user');
      const userId = userRaw ? (JSON.parse(userRaw)?.id || '') : '';
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (userId) headers['x-user-id'] = userId;

      const res = await fetch('/api/settings/regenerate-token', { method: 'POST', headers });
      const data = await res.json();
      if (data.applePayWebhookToken) {
        setCurrentToken(data.applePayWebhookToken);
      } else if (data.error) {
        alert('Error: ' + data.error);
      }
    } catch (e) {
      alert('Error regenerando token: ' + e.message);
    } finally {
      setIsRegenerating(false);
    }
  };

  const toggleOption = (opt) => {
    setOpenOption(prev => prev === opt ? null : opt);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content" 
        style={{ maxWidth: '680px' }} 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#34d399'
            }}>
              <Smartphone size={20} />
            </div>
            <div>
              <h3 className="modal-title" style={{ fontSize: '1.15rem', lineHeight: 1.2 }}>
                Conectar Atajos de Apple (Apple Pay)
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Selecciona cómo deseas registrar tus transacciones en tu iPhone
              </p>
            </div>
          </div>
          <button className="delete-btn" onClick={onClose} title="Cerrar modal">✕</button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          
          {/* BLOQUE DE ENLACES PARA EL ATAJO */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            marginBottom: '4px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-color)', fontWeight: 700, fontSize: '0.95rem' }}>
                <Link2 size={20} />
                <span>Enlaces para tu Atajo de Apple</span>
              </div>
              <button 
                className="btn btn-secondary" 
                onClick={async () => {
                  setIsRegenerating(true);
                  try {
                    const token = localStorage.getItem('session_token');
                    const res = await fetch('/api/settings/apple-pay-token', {
                      method: 'POST',
                      headers: { 'Authorization': `Bearer ${token}` }
                    });
                    const data = await res.json();
                    if (data.success) {
                      setCurrentToken(data.applePayWebhookToken);
                    }
                  } finally {
                    setIsRegenerating(false);
                  }
                }}
                disabled={isRegenerating}
                style={{ padding: '6px 10px', fontSize: '0.75rem' }}
              >
                <RefreshCw size={14} className={isRegenerating ? "animate-spin" : ""} />
                Nueva Clave
              </button>
            </div>
            
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              Copia y pega estos enlaces en las acciones de tu atajo en el iPhone. Cada enlace contiene tu token personal único.
            </div>

            {/* GET URL */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>1. ENLACE PARA CONSULTAR CATEGORÍAS</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--accent-indigo)', fontWeight: 700 }}>GET /list</div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="input-text font-mono"
                  readOnly
                  value={`${window.location.origin}/api/shortcuts/list?token=${currentToken}`}
                  style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', padding: '10px' }}
                />
                <button 
                  className="btn btn-secondary" 
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/api/shortcuts/list?token=${currentToken}`);
                    setCopiedListUrl(true);
                    setTimeout(() => setCopiedListUrl(false), 2000);
                  }}
                  style={{ padding: '8px 14px', fontSize: '0.82rem', flexShrink: 0 }}
                >
                  {copiedListUrl ? <Check size={16} color="#10b981" /> : <Copy size={16} />}
                  <span>{copiedListUrl ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            {/* POST URL */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>2. ENLACE PARA REGISTRAR EL GASTO</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--accent-emerald)', fontWeight: 700 }}>POST /webhook</div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="input-text font-mono"
                  readOnly
                  value={`${window.location.origin}/api/webhook/apple-pay?token=${currentToken}`}
                  style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', padding: '10px' }}
                />
                <button 
                  className="btn btn-secondary" 
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/api/webhook/apple-pay?token=${currentToken}`);
                    setCopiedUrl(true);
                    setTimeout(() => setCopiedUrl(false), 2000);
                  }}
                  style={{ padding: '8px 14px', fontSize: '0.82rem', flexShrink: 0 }}
                >
                  {copiedUrl ? <Check size={16} color="#10b981" /> : <Copy size={16} />}
                  <span>{copiedUrl ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            <div style={{ width: '100%', marginTop: '6px' }}>
              <a
                href="https://www.icloud.com/shortcuts/fe5b7ea72a4e4becbf446f0a8e6983e4"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: '#0ea5e9', color: 'white', padding: '12px' }}
              >
                <Download size={18} />
                <span>Descargar Plantilla del Atajo</span>
              </a>
            </div>
          </div>

          {/* BOTÓN / OPCIÓN 1: AUTOMATIZACIÓN EN SEGUNDO PLANO */}
          <div style={{
            borderRadius: 'var(--radius-md)',
            border: openOption === 'background' ? '1px solid var(--accent-emerald)' : '1px solid var(--border-subtle)',
            background: openOption === 'background' ? 'rgba(16, 185, 129, 0.05)' : 'rgba(255, 255, 255, 0.02)',
            overflow: 'hidden',
            transition: 'all 0.2s ease'
          }}>
            {/* Botón activador */}
            <button
              type="button"
              onClick={() => toggleOption('background')}
              style={{
                width: '100%',
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(16, 185, 129, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#34d399',
                  flexShrink: 0
                }}>
                  <Zap size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                    Opción 2: Modo Silencioso (Segundo Plano)
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Guarda automáticamente sin abrir la app. Los gastos dudosos van a "Pendientes".
                  </div>
                </div>
              </div>
              <div style={{ color: 'var(--text-secondary)', paddingLeft: '8px' }}>
                {openOption === 'background' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
            </button>

            {/* Contenido desplegable Opción 2 */}
            {openOption === 'background' && (
              <div style={{
                padding: '0 16px 16px 16px',
                borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                animation: 'fadeIn 0.2s ease'
              }}>
                <div style={{
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.2)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px'
                }}>
                  <ShieldCheck size={20} color="#10b981" style={{ marginTop: '2px', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#10b981', marginBottom: '4px' }}>
                      Enlace Privado y Personal
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                      Cada usuario tiene su propio token en el enlace. Nunca lo compartas.
                    </div>
                  </div>
                  <button 
                    className="btn btn-secondary" 
                    onClick={async () => {
                      setIsRegenerating(true);
                      try {
                        const token = localStorage.getItem('session_token');
                        const res = await fetch('/api/settings/apple-pay-token', {
                          method: 'POST',
                          headers: { 'Authorization': `Bearer ${token}` }
                        });
                        const data = await res.json();
                        if (data.success) {
                          setCurrentToken(data.applePayWebhookToken);
                        }
                      } finally {
                        setIsRegenerating(false);
                      }
                    }}
                    disabled={isRegenerating}
                    style={{ padding: '6px 10px', fontSize: '0.75rem', marginLeft: 'auto' }}
                  >
                    <RefreshCw size={14} className={isRegenerating ? "animate-spin" : ""} />
                    Nueva Clave
                  </button>
                </div>

                <div>
                  <label className="stat-pill-label" style={{ marginBottom: '4px', display: 'block' }}>
                    ENLACE WEBHOOK AUTOMÁTICO (MÉTODO POST)
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="input-text font-mono"
                      readOnly
                      value={backgroundUrl}
                      style={{ fontSize: '0.75rem', color: '#10b981' }}
                    />
                    <button 
                      className="btn btn-secondary" 
                      onClick={() => {
                        navigator.clipboard.writeText(backgroundUrl);
                        setCopiedBackgroundUrl(true);
                        setTimeout(() => setCopiedBackgroundUrl(false), 2000);
                      }}
                      style={{ padding: '8px 16px', fontSize: '0.84rem' }}
                    >
                      {copiedBackgroundUrl ? <Check size={16} style={{ color: '#10b981' }} /> : <Copy size={16} />}
                      <span>{copiedBackgroundUrl ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                </div>

                <div style={{
                  background: 'rgba(0, 0, 0, 0.25)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '12px 14px',
                  fontSize: '0.8rem',
                  lineHeight: 1.5,
                  color: 'var(--text-secondary)'
                }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                    Pasos en la app Atajos (Shortcuts):
                  </div>
                  <ol style={{ paddingLeft: '18px', margin: 0, display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <li>Crea una <strong>Automatización</strong> con disparador <strong>Transacción (Transaction)</strong>.</li>
                    <li>Agrega la acción <strong>"Obtener contenido de URL"</strong>.</li>
                    <li>Pega el enlace de arriba. Cambia Método a <strong>POST</strong> y Solicitar cuerpo a <strong>JSON</strong>.</li>
                    <li>¡Listo! El servidor detectará automáticamente la categoría y el presupuesto correcto basado en tus gastos anteriores.</li>
                  </ol>
                </div>
              </div>
            )}
          </div>

          {/* BOTÓN / OPCIÓN 2: MODO INTERACTIVO */}
          <div style={{
            borderRadius: 'var(--radius-md)',
            border: openOption === 'quicklink' ? '1px solid var(--accent-color)' : '1px solid var(--border-subtle)',
            background: openOption === 'quicklink' ? 'rgba(14, 165, 233, 0.05)' : 'rgba(255, 255, 255, 0.02)',
            overflow: 'hidden',
            transition: 'all 0.2s ease'
          }}>
            <button
              type="button"
              onClick={() => toggleOption('quicklink')}
              style={{
                width: '100%',
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(14, 165, 233, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#38bdf8',
                  flexShrink: 0
                }}>
                  <Smartphone size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                    Opción 1: Modo Interactivo (Recomendado)
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Abre la app lista para confirmar categoría. Soporta presupuestos compartidos.
                  </div>
                </div>
              </div>
              <div style={{ color: 'var(--text-secondary)', paddingLeft: '8px' }}>
                {openOption === 'quicklink' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
            </button>

            {/* Contenido desplegable Opción 1 */}
            {openOption === 'quicklink' && (
              <div style={{
                padding: '0 16px 16px 16px',
                borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                animation: 'fadeIn 0.2s ease'
              }}>
                <div style={{ marginTop: '12px' }}>
                  <label className="stat-pill-label" style={{ marginBottom: '4px', display: 'block' }}>
                    Enlace de Apertura Rápida
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="input-text font-mono"
                      readOnly
                      value={quickOpenUrl}
                      style={{ fontSize: '0.75rem', color: '#38bdf8' }}
                    />
                    <button 
                      className="btn btn-secondary" 
                      onClick={handleCopyQuickUrl}
                      style={{ padding: '8px 16px', fontSize: '0.84rem' }}
                    >
                      {copiedQuickUrl ? <Check size={16} style={{ color: '#10b981' }} /> : <Copy size={16} />}
                      <span>{copiedQuickUrl ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                </div>

                <div style={{
                  background: 'rgba(0, 0, 0, 0.25)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '12px 14px',
                  fontSize: '0.8rem',
                  lineHeight: 1.5,
                  color: 'var(--text-secondary)'
                }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                    Pasos en la app Atajos (Shortcuts) de tu iPhone:
                  </div>
                  <ol style={{ paddingLeft: '18px', margin: 0, display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <li>Crea una <strong>Automatización</strong> con el disparador <strong>Transacción (Transaction)</strong>.</li>
                    <li>Añade <strong>1 Sola Acción</strong>: Buscar la acción <strong>"Abrir URL"</strong> (Open URL).</li>
                    <li>Pega el enlace azul de arriba. <em>(Reemplaza [Importe] y [Comercio] con las variables del atajo)</em>.</li>
                    <li>¡Listo! Al pagar, se abrirá esta App mostrando todos tus presupuestos (personales y compartidos) para guardar el gasto con un toque.</li>
                  </ol>
                </div>
              </div>
            )}
          </div>

          {/* BOTÓN / OPCIÓN 2: ATAJO EN SEGUNDO PLANO */}
          <div style={{
            borderRadius: 'var(--radius-md)',
            border: openOption === 'background' ? '1px solid var(--accent-emerald-light)' : '1px solid var(--border-subtle)',
            background: openOption === 'background' ? 'rgba(16, 185, 129, 0.05)' : 'rgba(255, 255, 255, 0.02)',
            overflow: 'hidden',
            transition: 'all 0.2s ease'
          }}>
            <button
              type="button"
              onClick={() => toggleOption('background')}
              style={{
                width: '100%',
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(16, 185, 129, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#34d399',
                  flexShrink: 0
                }}>
                  <Zap size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                    Opción 2: Modo Silencioso (Segundo Plano)
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Guarda automáticamente sin abrir la app. Los gastos dudosos van a "Pendientes".
                  </div>
                </div>
              </div>
              <div style={{ color: 'var(--text-secondary)', paddingLeft: '8px' }}>
                {openOption === 'background' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
            </button>

            {/* Contenido desplegable Opción 2 */}
            {openOption === 'background' && (
              <div style={{
                padding: '0 16px 16px 16px',
                borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                animation: 'fadeIn 0.2s ease'
              }}>
                {/* Banner de Seguridad y Privacidad */}
                <div style={{
                  marginTop: '12px',
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '10px'
                }}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                    <Lock size={16} style={{ color: '#34d399', marginTop: '2px', flexShrink: 0 }} />
                    <div style={{ fontSize: '0.78rem', color: '#e2e8f0', lineHeight: 1.45 }}>
                      <strong style={{ color: '#34d399' }}>Enlace Privado y Personal:</strong> Cada usuario tiene su propio token en el enlace.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRegenerateToken}
                    disabled={isRegenerating}
                    title="Regenerar tu clave privada si deseas revocar el acceso anterior"
                    style={{
                      background: 'rgba(255, 255, 255, 0.06)',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      borderRadius: '6px',
                      padding: '4px 8px',
                      fontSize: '0.72rem',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      whiteSpace: 'nowrap',
                      flexShrink: 0
                    }}
                  >
                    <RefreshCw size={12} style={{ animation: isRegenerating ? 'spin 1s linear infinite' : 'none' }} />
                    <span>{isRegenerating ? 'Nueva Clave' : 'Nueva Clave'}</span>
                  </button>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label className="stat-pill-label" style={{ fontWeight: 600 }}>
                      Enlace Webhook Automático (Método GET)
                    </label>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="input-text font-mono"
                      readOnly
                      value={backgroundUrl}
                      style={{ fontSize: '0.73rem', color: 'var(--accent-emerald-light)', background: 'rgba(15, 23, 42, 0.6)' }}
                    />
                    <button 
                      className="btn btn-primary" 
                      onClick={handleCopyBackgroundUrl}
                      style={{ padding: '8px 14px', fontSize: '0.82rem', flexShrink: 0 }}
                    >
                      {copiedBackgroundUrl ? <Check size={16} /> : <Copy size={16} />}
                      <span>{copiedBackgroundUrl ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                    Guarda la compra silenciosamente. Si no detecta la categoría automáticamente, lo envía a tu "Bandeja de Pendientes" en la app.
                  </div>
                </div>

                {/* Guía paso a paso */}
                <div style={{
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '12px 14px',
                  fontSize: '0.8rem',
                  lineHeight: 1.5,
                  color: 'var(--text-secondary)'
                }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Smartphone size={16} style={{ color: '#34d399' }} />
                    <span>Pasos en la app Atajos de tu iPhone:</span>
                  </div>
                  <ol style={{ paddingLeft: '18px', margin: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <li>Crea una <strong>Automatización</strong> con el disparador <strong>Transacción (Transaction)</strong>.</li>
                    <li>Añade <strong>1 Sola Acción</strong>: Buscar la acción <strong>"Obtener contenido de URL"</strong> (Get Contents of URL).</li>
                    <li>Pega el enlace verde de arriba.</li>
                    <li>Dentro del enlace, borra los corchetes y usa las <strong>Variables del Atajo</strong> para rellenar Importe, Comercio y Tarjeta.</li>
                    <li>Asegúrate de que el Método diga <strong>GET</strong>. <em>¡No cambies nada más! No hay que configurar ningún cuerpo ni JSON.</em></li>
                  </ol>
                </div>
              </div>
            )}
          </div>

          {/* BOTÓN / OPCIÓN 3: SIMULADOR Y PRUEBA EN VIVO */}
          <div style={{
            borderRadius: 'var(--radius-md)',
            border: openOption === 'simulator' ? '1px solid var(--accent-indigo)' : '1px solid var(--border-subtle)',
            background: openOption === 'simulator' ? 'rgba(99, 102, 241, 0.05)' : 'rgba(255, 255, 255, 0.02)',
            overflow: 'hidden',
            transition: 'all 0.2s ease'
          }}>
            {/* Botón activador */}
            <button
              type="button"
              onClick={() => toggleOption('simulator')}
              style={{
                width: '100%',
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(99, 102, 241, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#a5b4fc',
                  flexShrink: 0
                }}>
                  <Sparkles size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                    Opción 3: Probar y Simular Atajo en Vivo
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Comprueba la detección inteligente de comercios o simula un envío real
                  </div>
                </div>
              </div>
              <div style={{ color: 'var(--text-secondary)', paddingLeft: '8px' }}>
                {openOption === 'simulator' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
            </button>

            {/* Contenido desplegable */}
            {openOption === 'simulator' && (
              <div style={{
                padding: '0 16px 16px 16px',
                borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                animation: 'fadeIn 0.2s ease'
              }}>
                <div style={{ marginTop: '12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px' }}>
                  <div>
                    <label className="stat-pill-label" style={{ marginBottom: '3px', display: 'block' }}>Comercio</label>
                    <input
                      type="text"
                      className="input-text"
                      placeholder="ej: Automercado"
                      value={simMerchant}
                      onChange={(e) => setSimMerchant(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="stat-pill-label" style={{ marginBottom: '3px', display: 'block' }}>Tarjeta</label>
                    <input
                      type="text"
                      className="input-text"
                      placeholder="ej: Visa BAC"
                      value={simCard}
                      onChange={(e) => setSimCard(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="stat-pill-label" style={{ marginBottom: '3px', display: 'block' }}>Monto (₡)</label>
                    <input
                      type="number"
                      className="input-text"
                      placeholder="ej: 14500"
                      value={simAmount}
                      onChange={(e) => setSimAmount(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button 
                    type="button" 
                    className="btn btn-secondary"
                    disabled={isSimulating}
                    onClick={async () => {
                      setIsSimulating(true);
                      setSimFeedback(null);
                      try {
                        const res = await fetch(`/api/shortcuts/suggest?token=${currentToken || settings?.applePayWebhookToken || ''}&merchant=${encodeURIComponent(simMerchant)}&card=${encodeURIComponent(simCard)}`);
                        const data = await res.json();
                        setSimFeedback(data);
                      } catch (err) {
                        setSimFeedback({ error: err.message });
                      } finally {
                        setIsSimulating(false);
                      }
                    }}
                  >
                    {isSimulating ? 'Consultando...' : '🔍 Probar Detección'}
                  </button>

                  <button 
                    type="button" 
                    className="btn btn-primary" 
                    disabled={isSimulating}
                    onClick={async () => {
                      setIsSimulating(true);
                      setSimFeedback(null);
                      try {
                        const res = await fetch(`/api/shortcuts/expense?token=${currentToken || settings?.applePayWebhookToken || ''}`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            merchant: simMerchant,
                            card: simCard,
                            amount: Number(simAmount) || 1000,
                            currency: 'CRC',
                            autoClassify: true
                          })
                        });
                        const data = await res.json();
                        setSimFeedback(data);
                      } catch (err) {
                        setSimFeedback({ error: err.message });
                      } finally {
                        setIsSimulating(false);
                      }
                    }}
                  >
                    <Smartphone size={15} />
                    <span>{isSimulating ? 'Enviando...' : 'Simular Pago Apple Pay'}</span>
                  </button>
                </div>

                {simFeedback && (
                  <div style={{ 
                    padding: '10px 12px', 
                    borderRadius: 'var(--radius-md)', 
                    background: simFeedback.hasSuggestion || simFeedback.classified ? 'rgba(16, 185, 129, 0.12)' : 'rgba(255, 255, 255, 0.04)',
                    border: `1px solid ${simFeedback.hasSuggestion || simFeedback.classified ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-subtle)'}`,
                    fontSize: '0.8rem'
                  }}>
                    {simFeedback.hasSuggestion && (
                      <div style={{ color: '#34d399', fontWeight: 700 }}>
                        ✓ Sugerencia detectada: {simFeedback.suggestion.budgetName} › {simFeedback.suggestion.categoryName} {simFeedback.suggestion.itemName ? `› ${simFeedback.suggestion.itemName}` : ''} ({simFeedback.suggestion.reason})
                      </div>
                    )}
                    {!simFeedback.hasSuggestion && simFeedback.hasSuggestion !== undefined && (
                      <div style={{ color: 'var(--text-secondary)' }}>
                        ℹ️ No se detectaron compras previas para este comercio y tarjeta (Sin sugerencia automática, para elección manual).
                      </div>
                    )}
                    {simFeedback.message && (
                      <div style={{ marginTop: '4px', color: 'var(--text-primary)' }}>
                        {simFeedback.message}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
