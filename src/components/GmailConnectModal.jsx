import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  ClipboardPaste, 
  ExternalLink, 
  KeyRound, 
  RefreshCw,
  HelpCircle
} from 'lucide-react';

export function GmailConnectModal({
  onClose,
  gmailStatus = {},
  onSaveCredentials,
  onGetAuthUrl,
  onPasteManualEmail,
  onSeedDemo
}) {
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  // Estado para pegar correo de prueba
  const [pastedText, setPastedText] = useState('');
  const [pastedSubject, setPastedSubject] = useState('');
  const [isProcessingText, setIsProcessingText] = useState(false);

  const handleConnectOAuth = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (clientId && clientSecret) {
        await onSaveCredentials({ clientId, clientSecret });
      }
      const { url } = await onGetAuthUrl();
      // Abrir ventana emergente de Google
      window.open(url, '_blank', 'width=600,height=700');
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleProcessPasted = async () => {
    if (!pastedText.trim() && !pastedSubject.trim()) return;
    setIsProcessingText(true);
    try {
      await onPasteManualEmail({
        subject: pastedSubject.trim() || 'Comprobante pegado',
        text: pastedText.trim()
      });
      setPastedText('');
      setPastedSubject('');
      alert('✓ Comprobante analizado con éxito y añadido a tu bandeja de vouchers');
    } catch (err) {
      alert('Error al analizar texto: ' + err.message);
    } finally {
      setIsProcessingText(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="brand-icon" style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, #0ea5e9, #0284c7)' }}>
              <Settings size={18} />
            </div>
            <div>
              <h3 className="modal-title" style={{ fontSize: '1.2rem' }}>
                Conexión con Gmail & Vouchers
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Recibe comprobantes automáticamente desde tu cuenta de correo de Google
              </p>
            </div>
          </div>
          <button className="delete-btn" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {/* Tarjeta de Estado Actual */}
          <div 
            style={{
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              background: gmailStatus.hasTokens ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
              border: `1px solid ${gmailStatus.hasTokens ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {gmailStatus.hasTokens ? (
                <CheckCircle2 size={24} style={{ color: 'var(--accent-emerald)' }} />
              ) : (
                <AlertCircle size={24} style={{ color: 'var(--accent-amber)' }} />
              )}
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                  {gmailStatus.hasTokens ? 'Gmail Conectado Exitosamente' : 'Gmail No Conectado'}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {gmailStatus.userEmail ? `Cuenta vinculada: ${gmailStatus.userEmail}` : 'Vincule su cuenta de Google o use el analizador de comprobantes.'}
                </div>
              </div>
            </div>

            {gmailStatus.hasTokens && (
              <span className="current-month-chip">Activo</span>
            )}
          </div>

          {/* Opción Rápida: Probar sin esperar a Google Cloud */}
          <div 
            style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ClipboardPaste size={18} style={{ color: 'var(--accent-cyan)' }} />
                <span>Prueba Inmediata: Pegar Notificación de Correo</span>
              </div>
              <button 
                className="btn btn-secondary" 
                style={{ fontSize: '0.78rem', padding: '5px 10px' }}
                onClick={onSeedDemo}
              >
                <Sparkles size={14} style={{ color: 'var(--accent-amber)' }} />
                <span>Cargar Vouchers Demo</span>
              </button>
            </div>

            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Copia el texto de cualquier correo de compra que hayas recibido (BAC, BCR, BNCR, Uber, Kolbi, etc.) y el sistema extraerá el comercio, monto y fecha automáticamente:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input
                type="text"
                className="input-text"
                placeholder="Asunto del correo (opcional, ej: Notificación de compra BAC)"
                value={pastedSubject}
                onChange={(e) => setPastedSubject(e.target.value)}
              />
              <textarea
                className="input-text"
                rows={3}
                placeholder="Pega aquí el contenido del correo recibido (ej: 'Estimado cliente, se realizó una compra en AUTOMERCADO por ₡24,500 el 13/09...')"
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  className="btn btn-primary"
                  style={{ fontSize: '0.82rem', padding: '8px 16px' }}
                  onClick={handleProcessPasted}
                  disabled={isProcessingText || (!pastedText && !pastedSubject)}
                >
                  <Sparkles size={15} />
                  <span>{isProcessingText ? 'Extrayendo...' : 'Procesar Comprobante'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Configuración Google OAuth 2.0 */}
          <div 
            style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <KeyRound size={18} style={{ color: 'var(--accent-indigo)' }} />
                <span>Credenciales de Google OAuth (Conexión Continua)</span>
              </div>
              <button
                className="delete-btn"
                onClick={() => setShowGuide(!showGuide)}
                style={{ fontSize: '0.78rem', color: 'var(--accent-cyan)' }}
              >
                <HelpCircle size={15} /> ¿Cómo obtenerlas?
              </button>
            </div>

            {showGuide && (
              <div 
                style={{
                  background: 'rgba(14, 165, 233, 0.08)',
                  border: '1px solid rgba(14, 165, 233, 0.2)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '12px 14px',
                  fontSize: '0.8rem',
                  lineHeight: '1.5',
                  color: 'var(--text-secondary)'
                }}
              >
                <ol style={{ paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <li>Ve a <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-cyan)' }}>Google Cloud Console</a>.</li>
                  <li>Crea un proyecto y habilita la API <strong>Gmail API</strong>.</li>
                  <li>Crea credenciales de tipo <strong>ID de cliente OAuth (Aplicación web)</strong>.</li>
                  <li>En "URIs de redireccionamiento autorizados" coloca: <code style={{ color: '#f8fafc', background: 'rgba(0,0,0,0.3)', padding: '2px 4px' }}>http://localhost:3001/api/gmail/oauth2callback</code></li>
                  <li>Copia el Client ID y Client Secret aquí abajo.</li>
                </ol>
              </div>
            )}

            <form onSubmit={handleConnectOAuth} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label className="form-label">Client ID de Google</label>
                <input
                  type="text"
                  className="input-text"
                  placeholder="ej: 123456789-abc.apps.googleusercontent.com"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label">Client Secret de Google</label>
                <input
                  type="password"
                  className="input-text"
                  placeholder="GOCSPX-..."
                  value={clientSecret}
                  onChange={(e) => setClientSecret(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={isSaving}
                  style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}
                >
                  <ExternalLink size={15} />
                  <span>{isSaving ? 'Conectando...' : 'Iniciar Vinculación con Gmail'}</span>
                </button>
              </div>
            </form>
          </div>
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
