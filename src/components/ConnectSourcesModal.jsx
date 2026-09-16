import React, { useState, useEffect } from 'react';
import { 
  Smartphone, 
  Mail, 
  ClipboardPaste, 
  Copy, 
  Check, 
  ExternalLink, 
  RefreshCw, 
  Sparkles, 
  ShieldCheck, 
  HelpCircle,
  QrCode
} from 'lucide-react';

export function ConnectSourcesModal({
  onClose,
  settings,
  onSaveEmailConfig,
  onTestEmailConfig,
  onSyncEmail,
  onPasteManualVoucher,
  onSeedDemo
}) {
  const [activeTab, setActiveTab] = useState('applepay'); // 'applepay' | 'imap' | 'paste'
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedQuickUrl, setCopiedQuickUrl] = useState(false);
  const [simMerchant, setSimMerchant] = useState('Automercado Escazú');
  const [simCard, setSimCard] = useState('Visa BAC');
  const [simAmount, setSimAmount] = useState('14500');
  const [simFeedback, setSimFeedback] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // IMAP form
  const [emailUser, setEmailUser] = useState(settings?.emailImapConfig?.user || '');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailHost, setEmailHost] = useState(settings?.emailImapConfig?.host || 'imap.gmail.com');
  const [isTestingImap, setIsTestingImap] = useState(false);
  const [isSyncingImap, setIsSyncingImap] = useState(false);
  const [imapFeedback, setImapFeedback] = useState('');

  // Paste voucher form
  const [pastedText, setPastedText] = useState('');
  const [pastedSubject, setPastedSubject] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const webhookUrl = settings?.applePayWebhookUrl || `http://${window.location.hostname}:3001/api/webhook/apple-pay?token=${settings?.applePayWebhookToken || ''}`;

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleTestOnlyImap = async () => {
    if (!emailUser || !emailPassword) return;
    setIsTestingImap(true);
    setImapFeedback('Probando conexión con el servidor de correo...');
    try {
      const res = await onTestEmailConfig({
        host: emailHost,
        user: emailUser,
        password: emailPassword
      });
      setImapFeedback(res.message || '✓ Conexión establecida con éxito con tu cuenta de correo.');
    } catch (err) {
      setImapFeedback(`Error: ${err.message}`);
    } finally {
      setIsTestingImap(false);
    }
  };

  const handleSaveAndSyncImap = async (e) => {
    e.preventDefault();
    if (!emailUser || !emailPassword) return;
    setIsTestingImap(true);
    setImapFeedback('');
    try {
      await onSaveEmailConfig({
        host: emailHost,
        user: emailUser,
        password: emailPassword
      });
      setImapFeedback('✓ Configuración guardada. Sincronizando correos...');
      setIsSyncingImap(true);
      const res = await onSyncEmail();
      setImapFeedback(`✓ Sincronización exitosa: ${res.syncedCount} comprobantes encontrados en tu bandeja.`);
    } catch (err) {
      setImapFeedback(`Error: ${err.message}`);
    } finally {
      setIsTestingImap(false);
      setIsSyncingImap(false);
    }
  };

  const handleProcessPasted = async () => {
    if (!pastedText.trim() && !pastedSubject.trim()) return;
    setIsProcessing(true);
    try {
      await onPasteManualVoucher({
        subject: pastedSubject.trim(),
        text: pastedText.trim()
      });
      setPastedText('');
      setPastedSubject('');
      alert('✓ Comprobante analizado con éxito y añadido a tu bandeja');
    } catch (err) {
      alert('Error procesando texto: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  // Simular envío de Apple Pay para prueba instantánea
  const handleSimulateApplePay = async () => {
    try {
      const res = await fetch(`/api/webhook/apple-pay?token=${settings.applePayWebhookToken}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant: 'Starbucks Escazú',
          amount: 3950,
          currency: 'CRC',
          card: 'Visa Apple Pay',
          date: new Date().toISOString()
        })
      });
      const data = await res.json();
      if (data.success) {
        alert('✓ Simulación exitosa: El pago de Apple Pay apareció en tu bandeja de Vouchers.');
      }
    } catch (err) {
      alert('Error simulando: ' + err.message);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 className="modal-title" style={{ fontSize: '1.2rem' }}>
              Conectar Fuentes de Pago & Comprobantes
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Elige cómo capturar tus gastos automáticamente sin configuraciones complejas de Google Cloud
            </p>
          </div>
          <button className="delete-btn" onClick={onClose}>✕</button>
        </div>

        {/* Pestañas de Métodos */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', background: 'rgba(0,0,0,0.1)' }}>
          <button
            style={{
              flex: 1,
              padding: '12px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'applepay' ? '2px solid var(--accent-emerald)' : '2px solid transparent',
              color: activeTab === 'applepay' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              fontSize: '0.9rem'
            }}
            onClick={() => setActiveTab('applepay')}
          >
            <Smartphone size={16} style={{ color: 'var(--accent-emerald)' }} />
            <span>📱 Apple Pay (Atajos iOS)</span>
          </button>

          <button
            style={{
              flex: 1,
              padding: '12px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'imap' ? '2px solid var(--accent-cyan)' : '2px solid transparent',
              color: activeTab === 'imap' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              fontSize: '0.9rem'
            }}
            onClick={() => setActiveTab('imap')}
          >
            <Mail size={16} style={{ color: 'var(--accent-cyan)' }} />
            <span>📧 Correo Directo (IMAP)</span>
          </button>

          <button
            style={{
              flex: 1,
              padding: '12px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'paste' ? '2px solid var(--accent-indigo)' : '2px solid transparent',
              color: activeTab === 'paste' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              fontSize: '0.9rem'
            }}
            onClick={() => setActiveTab('paste')}
          >
            <ClipboardPaste size={16} style={{ color: 'var(--accent-indigo-light)' }} />
            <span>📋 Pegar / Cargar</span>
          </button>
        </div>

        <div className="modal-body">
          {/* TAB 1: APPLE SHORTCUTS / APPLE PAY */}
          {activeTab === 'applepay' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                borderRadius: 'var(--radius-md)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div style={{ fontWeight: 800, color: 'var(--accent-emerald-light)', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={18} />
                  <span>Atajos de Apple (iOS Shortcuts) & Sugerencias Inteligentes</span>
                </div>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Puedes capturar tus gastos en el iPhone de dos formas: mediante <strong>Automatización en Segundo Plano</strong> (Apple Pay al pagar) o mediante un <strong>Atajo Rápido en tu Pantalla de Inicio</strong>. El sistema analiza automáticamente el <strong>comercio</strong> y la <strong>tarjeta</strong> para sugerir el presupuesto y partida correcta; si no hay información previa, te permitirá elegirlo libremente.
                </p>
              </div>

              {/* OPCIÓN 1: ATAJO AUTOMÁTICO EN SEGUNDO PLANO */}
              <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '8px', color: 'var(--accent-emerald-light)' }}>
                  Opción 1: Webhook para Transacción Apple Pay (Segundo Plano)
                </div>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                  <input
                    type="text"
                    className="input-text font-mono"
                    readOnly
                    value={webhookUrl}
                    style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)' }}
                  />
                  <button className="btn btn-secondary" onClick={handleCopyWebhook}>
                    {copiedUrl ? <Check size={16} style={{ color: '#10b981' }} /> : <Copy size={16} />}
                    <span>{copiedUrl ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  En la app <strong>Atajos de iOS</strong> ➔ pestaña <strong>Automatización</strong> ➔ <strong>Transacción (Apple Pay)</strong> ➔ Acción <strong>"Obtener contenido de URL"</strong> en método <strong>POST</strong> enviando:
                  <code style={{ display: 'block', background: 'rgba(0,0,0,0.3)', padding: '6px 10px', borderRadius: '6px', margin: '6px 0', fontFamily: 'monospace', fontSize: '0.75rem', color: '#a5b4fc' }}>
                    {`{"amount": Importe, "merchant": Comercio, "card": Tarjeta, "autoClassify": true}`}
                  </code>
                </div>
              </div>

              {/* OPCIÓN 2: ATAJO RÁPIDO CON PANTALLA PRE-LLENADA */}
              <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '8px', color: 'var(--accent-cyan)' }}>
                  Opción 2: Atajo para Abrir la App con Datos Listos
                </div>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                  <input
                    type="text"
                    className="input-text font-mono"
                    readOnly
                    value={`${window.location.origin}/?shortcut=1&amount=...&merchant=...&card=...`}
                    style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)' }}
                  />
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/?shortcut=1&amount=[Importe]&merchant=[Comercio]&card=[Tarjeta]`);
                      setCopiedQuickUrl(true);
                      setTimeout(() => setCopiedQuickUrl(false), 2000);
                    }}
                  >
                    {copiedQuickUrl ? <Check size={16} style={{ color: '#10b981' }} /> : <Copy size={16} />}
                    <span>{copiedQuickUrl ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Al usar la acción <strong>"Abrir URL"</strong> en Atajos, abre inmediatamente el formulario responsive en tu celular con el comercio, monto y tarjeta listos para confirmar con un toque.
                </div>
              </div>

              {/* PROBADOR / SIMULADOR EN VIVO */}
              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={16} style={{ color: 'var(--accent-amber)' }} />
                  <span>Probar Sugerencia de Atajo en Vivo</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px', marginBottom: '10px' }}>
                  <input
                    type="text"
                    className="input-text"
                    placeholder="Comercio (ej: Automercado)"
                    value={simMerchant}
                    onChange={(e) => setSimMerchant(e.target.value)}
                  />
                  <input
                    type="text"
                    className="input-text"
                    placeholder="Tarjeta (ej: Visa BAC)"
                    value={simCard}
                    onChange={(e) => setSimCard(e.target.value)}
                  />
                  <input
                    type="number"
                    className="input-text"
                    placeholder="Monto"
                    value={simAmount}
                    onChange={(e) => setSimAmount(e.target.value)}
                  />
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
                        const res = await fetch(`/api/shortcuts/suggest?token=${settings.applePayWebhookToken}&merchant=${encodeURIComponent(simMerchant)}&card=${encodeURIComponent(simCard)}`);
                        const data = await res.json();
                        setSimFeedback(data);
                      } catch (err) {
                        setSimFeedback({ error: err.message });
                      } finally {
                        setIsSimulating(false);
                      }
                    }}
                  >
                    {isSimulating ? 'Consultando...' : '🔍 Probar Detección de Sugerencia'}
                  </button>

                  <button 
                    type="button" 
                    className="btn btn-primary"
                    disabled={isSimulating}
                    onClick={async () => {
                      setIsSimulating(true);
                      setSimFeedback(null);
                      try {
                        const res = await fetch(`/api/shortcuts/expense?token=${settings.applePayWebhookToken}`, {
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
                    <span>Simular Envío Completo de Atajo</span>
                  </button>
                </div>

                {simFeedback && (
                  <div style={{ 
                    marginTop: '10px', 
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
                        ℹ️ No se detectaron compras previas para este comercio y tarjeta (Sin sugerencia, para elección manual).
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
            </div>
          )}

          {/* TAB 2: CORREO DIRECTO IMAP */}
          {activeTab === 'imap' && (
            <form onSubmit={handleSaveAndSyncImap} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{
                background: 'rgba(14, 165, 233, 0.08)',
                border: '1px solid rgba(14, 165, 233, 0.25)',
                borderRadius: 'var(--radius-md)',
                padding: '14px',
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.5
              }}>
                💡 <strong>Sin Google Cloud Console</strong>: Funciona conectando directamente por el protocolo estándar de correo (IMAP). Solo ingresas tu correo y una <em>Contraseña de Aplicación</em> de 16 letras.
              </div>

              <div>
                <label className="form-label">Servidor IMAP</label>
                <input
                  type="text"
                  className="input-text"
                  value={emailHost}
                  onChange={(e) => setEmailHost(e.target.value)}
                  placeholder="imap.gmail.com o imap-mail.outlook.com"
                  required
                />
              </div>

              <div>
                <label className="form-label">Tu Correo Electrónico</label>
                <input
                  type="email"
                  className="input-text"
                  value={emailUser}
                  onChange={(e) => setEmailUser(e.target.value)}
                  placeholder="ej: k25daniel@gmail.com o esposa@gmail.com"
                  required
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="form-label">Contraseña de Aplicación (16 letras)</label>
                  <a 
                    href="https://myaccount.google.com/apppasswords" 
                    target="_blank" 
                    rel="noreferrer"
                    style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <span>Generar en Google</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
                <input
                  type="password"
                  className="input-text"
                  value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)}
                  placeholder="xxxx xxxx xxxx xxxx"
                  required
                />
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                  Google genera 16 letras en 4 grupos (ej: <code>abcd efgh ijkl mnop</code>). Puedes pegarla tal cual o sin espacios, el sistema la limpiará automáticamente. Requiere tener <em>Verificación en 2 pasos</em> activada en Google.
                </span>
              </div>

              {imapFeedback && (
                <div style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.82rem',
                  background: imapFeedback.includes('✓') ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
                  color: imapFeedback.includes('✓') ? '#34d399' : '#fb7185',
                  border: `1px solid ${imapFeedback.includes('✓') ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`
                }}>
                  {imapFeedback}
                </div>
              )}

              <div style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                padding: '12px 14px',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.5
              }}>
                <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={15} style={{ color: 'var(--accent-cyan)' }} />
                  <span>Privacidad & Reglas de Lectura Activas:</span>
                </div>
                <div>
                  El sistema <strong>solo lee correos de tus bancos y transacciones</strong> (como <code>NotificacionBAC@baccredomatic.cr</code> con asuntos de <code>Notificación de transacción</code> o <code>Voucher Digital</code>), ignorando por completo cualquier correo personal. Puedes personalizar los remitentes y títulos en el menú <strong>Reglas</strong>.
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleTestOnlyImap}
                  disabled={isTestingImap || isSyncingImap || !emailUser || !emailPassword}
                  style={{ gap: '6px' }}
                >
                  <ShieldCheck size={15} style={{ color: 'var(--accent-cyan)' }} />
                  <span>{isTestingImap ? 'Verificando...' : 'Probar Credenciales'}</span>
                </button>

                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={isTestingImap || isSyncingImap || !emailUser || !emailPassword}
                  style={{ gap: '6px' }}
                >
                  <RefreshCw size={15} className={isSyncingImap ? 'animate-spin' : ''} />
                  <span>{isSyncingImap ? 'Buscando...' : 'Conectar y Buscar Comprobantes'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: PEGAR / CARGAR TEXTO */}
          {activeTab === 'paste' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Copia y pega cualquier notificación de compra recibida en tu correo o teléfono:
                </p>
                <button className="btn btn-secondary" style={{ fontSize: '0.75rem', padding: '4px 10px' }} onClick={onSeedDemo}>
                  <Sparkles size={14} style={{ color: 'var(--accent-amber)' }} />
                  <span>Cargar Vouchers Demo</span>
                </button>
              </div>

              <input
                type="text"
                className="input-text"
                placeholder="Asunto (opcional, ej: BAC Notificación de Compra)"
                value={pastedSubject}
                onChange={(e) => setPastedSubject(e.target.value)}
              />

              <textarea
                className="input-text"
                rows={4}
                placeholder="Pega el texto aquí... (ej: 'Compra en AUTOMERCADO por ₡38,450.00 con tarjeta débito el 13/09/2026. Ref: AUT-912')"
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  className="btn btn-primary"
                  onClick={handleProcessPasted}
                  disabled={isProcessing || (!pastedText && !pastedSubject)}
                >
                  <Sparkles size={15} />
                  <span>{isProcessing ? 'Analizando...' : 'Procesar y Extraer'}</span>
                </button>
              </div>
            </div>
          )}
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
