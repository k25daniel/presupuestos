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
  List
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

  const webhookUrl = settings?.applePayWebhookUrl?.replace(/token=[^&]+/, `token=${currentToken}`) 
    || `${window.location.origin}/api/webhook/apple-pay?token=${currentToken}`;
  const shortcutsListUrl = settings?.shortcutsListUrl?.replace(/token=[^&]+/, `token=${currentToken}`) 
    || `${window.location.origin}/api/shortcuts/list?token=${currentToken}`;
  const quickOpenUrl = `${window.location.origin}/?shortcut=1&amount=[Importe]&merchant=[Comercio]&card=[Tarjeta]`;

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleCopyListUrl = () => {
    navigator.clipboard.writeText(shortcutsListUrl);
    setCopiedListUrl(true);
    setTimeout(() => setCopiedListUrl(false), 2000);
  };

  const handleCopyQuickUrl = () => {
    navigator.clipboard.writeText(quickOpenUrl);
    setCopiedQuickUrl(true);
    setTimeout(() => setCopiedQuickUrl(false), 2000);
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
                    Opción 1: Automatización al Pagar (Segundo Plano)
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Se registra automáticamente sin abrir la app al pagar con Apple Pay
                  </div>
                </div>
              </div>
              <div style={{ color: 'var(--text-secondary)', paddingLeft: '8px' }}>
                {openOption === 'background' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
            </button>

            {/* Contenido desplegable */}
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
                      <strong style={{ color: '#34d399' }}>Enlace Privado y Personal:</strong> Cada usuario cuenta con su propia clave única. Ningún otro usuario puede acceder a tus presupuestos ni registrar gastos en tu cuenta.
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
                    <span>{isRegenerating ? 'Regenerando...' : 'Nueva Clave'}</span>
                  </button>
                </div>

                {/* URL 1: Consulta de Categorías (GET) */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label className="stat-pill-label" style={{ fontWeight: 600 }}>
                      1. Enlace para consultar tus categorías (GET)
                    </label>
                    <span style={{ fontSize: '0.7rem', color: '#a5b4fc', fontFamily: 'JetBrains Mono, monospace' }}>
                      GET /api/shortcuts/list
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="input-text font-mono"
                      readOnly
                      value={shortcutsListUrl}
                      style={{ fontSize: '0.78rem', color: '#818cf8', background: 'rgba(15, 23, 42, 0.6)' }}
                    />
                    <button 
                      className="btn btn-secondary" 
                      onClick={handleCopyListUrl}
                      style={{ padding: '8px 14px', fontSize: '0.82rem', flexShrink: 0 }}
                    >
                      {copiedListUrl ? <Check size={16} style={{ color: '#10b981' }} /> : <Copy size={16} />}
                      <span>{copiedListUrl ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                    Devuelve tus presupuestos y subcategorías para que el atajo te pregunte en cuál meter el gasto.
                  </div>
                </div>

                {/* URL 2: Registro de Gasto (POST) */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label className="stat-pill-label" style={{ fontWeight: 600 }}>
                      2. Enlace para registrar el gasto en tu cuenta (POST)
                    </label>
                    <span style={{ fontSize: '0.7rem', color: '#34d399', fontFamily: 'JetBrains Mono, monospace' }}>
                      POST /api/webhook/apple-pay
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="input-text font-mono"
                      readOnly
                      value={webhookUrl}
                      style={{ fontSize: '0.78rem', color: 'var(--accent-emerald-light)', background: 'rgba(15, 23, 42, 0.6)' }}
                    />
                    <button 
                      className="btn btn-primary" 
                      onClick={handleCopyWebhook}
                      style={{ padding: '8px 14px', fontSize: '0.82rem', flexShrink: 0 }}
                    >
                      {copiedUrl ? <Check size={16} /> : <Copy size={16} />}
                      <span>{copiedUrl ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                    Guarda la compra en tu cuenta y en la categoría que hayas elegido (o la auto-clasifica).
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
                    <Smartphone size={16} style={{ color: '#38bdf8' }} />
                    <span>Cómo configurarlo en tu iPhone (Español / English):</span>
                  </div>
                  
                  <div style={{ marginBottom: '8px' }}>
                    <div style={{ color: '#e2e8f0', fontWeight: 600, fontSize: '0.78rem', marginBottom: '4px' }}>
                      Opción A: Preguntarme la categoría al pagar
                    </div>
                    <ol style={{ paddingLeft: '18px', margin: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <li>Crea una <strong>Automatización</strong> con el disparador <strong>Transacción (Transaction)</strong>.</li>
                      <li>Acción 1: <strong>"Obtener contenido de URL"</strong> (Método <strong>GET</strong>) pegando el <strong>Enlace 1</strong>.</li>
                      <li>Acción 2: <strong>"Elegir de la lista"</strong> (Choose from List), seleccionando el resultado anterior.</li>
                      <li>Acción 3: <strong>"Obtener contenido de URL"</strong> (Método <strong>POST</strong>) pegando el <strong>Enlace 2</strong>, en <em>Solicitar cuerpo</em> elige <strong>JSON</strong> y agrega estos campos con <em>"+ Agregar nuevo campo"</em>:</li>
                    </ol>
                    <div style={{ 
                      background: 'rgba(15, 23, 42, 0.8)', 
                      padding: '8px 12px', 
                      borderRadius: '6px', 
                      margin: '6px 0', 
                      fontFamily: 'JetBrains Mono, monospace', 
                      fontSize: '0.73rem', 
                      color: '#a5b4fc',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px'
                    }}>
                      <div>• <strong>amount</strong> : Importe (o Amount)</div>
                      <div>• <strong>merchant</strong> : Comercio (o Merchant)</div>
                      <div>• <strong>card</strong> : Tarjeta (o Card)</div>
                      <div>• <strong>category</strong> : Elegir de la lista</div>
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.07)', paddingTop: '8px', marginTop: '8px' }}>
                    <div style={{ color: '#e2e8f0', fontWeight: 600, fontSize: '0.78rem', marginBottom: '4px' }}>
                      Opción B: 100% automático en segundo plano (sin tocar la pantalla)
                    </div>
                    <p style={{ margin: 0, fontSize: '0.76rem' }}>
                      Solo agrega la acción <strong>"Obtener contenido de URL"</strong> (Método <strong>POST</strong>) con el <strong>Enlace 2</strong>, <em>Solicitar cuerpo: JSON</em> y agrega estos campos:
                    </p>
                    <div style={{ 
                      background: 'rgba(15, 23, 42, 0.8)', 
                      padding: '8px 12px', 
                      borderRadius: '6px', 
                      margin: '6px 0', 
                      fontFamily: 'JetBrains Mono, monospace', 
                      fontSize: '0.73rem', 
                      color: '#34d399',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px'
                    }}>
                      <div>• <strong>amount</strong> : Importe (o Amount)</div>
                      <div>• <strong>merchant</strong> : Comercio (o Merchant)</div>
                      <div>• <strong>card</strong> : Tarjeta (o Card)</div>
                      <div>• <strong>autoClassify</strong> : Verdadero (o true)</div>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.72rem', color: '#93c5fd', marginTop: '6px' }}>
                    🌐 <em>Acepta variables en español (Importe, Comercio, Tarjeta) o en inglés (Amount, Merchant, Card).</em>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* BOTÓN / OPCIÓN 2: ATAJO RÁPIDO CON PANTALLA PRE-LLENADA */}
          <div style={{
            borderRadius: 'var(--radius-md)',
            border: openOption === 'quicklink' ? '1px solid var(--accent-cyan)' : '1px solid var(--border-subtle)',
            background: openOption === 'quicklink' ? 'rgba(14, 165, 233, 0.05)' : 'rgba(255, 255, 255, 0.02)',
            overflow: 'hidden',
            transition: 'all 0.2s ease'
          }}>
            {/* Botón activador */}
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
                    Opción 2: Atajo Rápido en Pantalla de Inicio (1 Toque)
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Abre la app web lista para confirmar con un solo toque
                  </div>
                </div>
              </div>
              <div style={{ color: 'var(--text-secondary)', paddingLeft: '8px' }}>
                {openOption === 'quicklink' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
            </button>

            {/* Contenido desplegable */}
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
                      style={{ fontSize: '0.8rem', color: '#38bdf8' }}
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
                    Pasos en tu iPhone:
                  </div>
                  <ol style={{ paddingLeft: '18px', margin: 0, display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <li>En la app <strong>Atajos</strong>, crea un nuevo atajo llamado *"Registrar Gasto"*.</li>
                    <li>Añade la acción <strong>"Abrir URL"</strong> y pega este enlace configurado.</li>
                    <li>Toca el botón <strong>Compartir</strong> ➔ <strong>"Añadir a pantalla de inicio"</strong>.</li>
                    <li>Al tocar el icono, se abrirá la aplicación en tu celular con el comercio y monto listos para guardar.</li>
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
