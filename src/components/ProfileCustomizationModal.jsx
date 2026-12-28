import React, { useState } from 'react';
import { 
  X, 
  Palette, 
  Moon, 
  Smartphone, 
  Lock, 
  LogOut, 
  Check, 
  Sparkles, 
  User, 
  Sliders,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { api } from '../services/api';

const AVATARS = ['👨‍💼', '👩‍💼', '💼', '💎', '🚀', '🏠', '🌿', '⭐', '🎯', '🦁'];

export function ProfileCustomizationModal({
  currentUser,
  themeState,
  onClose,
  onOpenChangePin,
  onLogout,
  onUserUpdated
}) {
  const { accent, theme, density, updateSettings, palettes, themes, densities } = themeState;
  const [selectedAvatar, setSelectedAvatar] = useState(currentUser?.avatar || '👨‍💼');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSelectAccent = (palId) => {
    updateSettings({ accent: palId });
    flashSaved();
  };

  const handleSelectTheme = (thmId) => {
    updateSettings({ theme: thmId });
    flashSaved();
  };

  const handleSelectDensity = (denId) => {
    updateSettings({ density: denId });
    flashSaved();
  };

  const handleSelectAvatar = async (av) => {
    setSelectedAvatar(av);
    try {
      const updated = await api.updateUserPreferences({ avatar: av });
      if (onUserUpdated && updated) onUserUpdated(updated);
      flashSaved();
    } catch (e) {
      console.warn('Error guardando avatar:', e);
    }
  };

  const flashSaved = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div 
        className="modal-content profile-customization-sheet"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '540px',
          width: '95%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-md)'
        }}
      >
        {/* Cabecera Minimalista */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '18px 22px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-glass)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'var(--accent-bg)',
              color: 'var(--accent-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Palette size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                Perfil & Personalización
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                Ajusta el estilo y colores a tu gusto
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {savedSuccess && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '0.72rem',
                color: 'var(--accent-color)',
                background: 'var(--accent-bg)',
                padding: '3px 8px',
                borderRadius: 'var(--radius-full)',
                fontWeight: 600
              }}>
                <CheckCircle2 size={13} /> Guardado
              </span>
            )}
            <button
              type="button"
              className="delete-btn"
              onClick={onClose}
              title="Cerrar"
              style={{ padding: '6px' }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Contenido con Scroll */}
        <div style={{
          padding: '20px 22px',
          overflowY: 'auto',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '22px'
        }}>
          {/* Tarjeta de Usuario */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 16px',
            background: 'var(--bg-input)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
              {currentUser?.picture ? (
                <img
                  src={currentUser.picture}
                  alt={currentUser.name}
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '2px solid var(--accent-color)',
                    flexShrink: 0
                  }}
                />
              ) : (
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '50%',
                  background: 'var(--accent-bg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.6rem',
                  border: '2px solid var(--accent-color)',
                  flexShrink: 0
                }}>
                  {selectedAvatar}
                </div>
              )}

              <div style={{ minWidth: 0 }}>
                <div style={{
                  fontWeight: 800,
                  fontSize: '0.98rem',
                  color: 'var(--text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  {currentUser?.name || 'Usuario'}
                </div>
                <div style={{
                  fontSize: '0.78rem',
                  color: 'var(--text-muted)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  {currentUser?.email || ''}
                </div>
              </div>
            </div>

            <span style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '3px 9px',
              borderRadius: 'var(--radius-full)',
              background: 'var(--accent-bg)',
              color: 'var(--accent-color)',
              flexShrink: 0
            }}>
              {currentUser?.role === 'admin' ? 'Administrador' : 'Miembro'}
            </span>
          </div>

          {/* Selector de Icono / Avatar si no tiene foto de Google */}
          {!currentUser?.picture && (
            <div>
              <label style={{
                display: 'block',
                fontSize: '0.78rem',
                fontWeight: 700,
                color: 'var(--text-secondary)',
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}>
                Elige tu Ícono
              </label>
              <div style={{
                display: 'flex',
                gap: '8px',
                flexWrap: 'wrap'
              }}>
                {AVATARS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => handleSelectAvatar(av)}
                    style={{
                      width: '40px',
                      height: '40px',
                      fontSize: '1.25rem',
                      borderRadius: '10px',
                      border: selectedAvatar === av ? '2px solid var(--accent-color)' : '1px solid var(--border-subtle)',
                      background: selectedAvatar === av ? 'var(--accent-bg)' : 'var(--bg-input)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 1. SELECCIÓN DE PALETA DE COLORES (Color de Acento) */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                color: 'var(--text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}>
                Color de Acento Principal
              </label>
              <span style={{ fontSize: '0.74rem', color: 'var(--accent-color)', fontWeight: 700 }}>
                {palettes.find(p => p.id === accent)?.name}
              </span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(64px, 1fr))',
              gap: '10px'
            }}>
              {palettes.map((p) => {
                const isSelected = accent === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectAccent(p.id)}
                    title={p.desc}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '10px 4px',
                      borderRadius: 'var(--radius-md)',
                      background: isSelected ? 'var(--bg-card-hover)' : 'var(--bg-input)',
                      border: isSelected ? `2px solid ${p.hex}` : '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: p.hex,
                      boxShadow: isSelected ? `0 0 12px ${p.hex}88` : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: p.id === 'monochrome' ? '#000000' : '#ffffff'
                    }}>
                      {isSelected && <Check size={14} strokeWidth={3} />}
                    </div>
                    <span style={{
                      fontSize: '0.68rem',
                      fontWeight: isSelected ? 700 : 500,
                      color: isSelected ? 'var(--text-primary)' : 'var(--text-muted)',
                      textAlign: 'center',
                      lineHeight: 1.1
                    }}>
                      {p.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. MODO DE PANTALLA (Claro / Oscuro) */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: 'var(--text-secondary)',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}>
              Modo de Pantalla (Claro / Oscuro)
            </label>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '10px'
            }}>
              {themes.map((t) => {
                const isSelected = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectTheme(t.id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-md)',
                      background: t.hex,
                      border: isSelected ? '2px solid var(--accent-color)' : `1px solid ${t.isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.14)'}`,
                      cursor: 'pointer',
                      textAlign: 'left',
                      position: 'relative',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '4px' }}>
                      <span style={{
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        color: isSelected ? 'var(--accent-color)' : (t.isLight ? '#0f172a' : '#f8fafc')
                      }}>
                        {t.name}
                      </span>
                      {isSelected && <Check size={14} style={{ color: 'var(--accent-color)' }} strokeWidth={3} />}
                    </div>
                    <span style={{ fontSize: '0.68rem', color: t.isLight ? '#475569' : '#94a3b8', lineHeight: 1.2 }}>
                      {t.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. DENSIDAD DE LA INTERFAZ */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: 'var(--text-secondary)',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}>
              Espaciado & Densidad
            </label>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '10px'
            }}>
              {densities.map((d) => {
                const isSelected = density === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleSelectDensity(d.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-md)',
                      background: isSelected ? 'var(--bg-card-hover)' : 'var(--bg-input)',
                      border: isSelected ? '2px solid var(--accent-color)' : '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div>
                      <div style={{
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        color: isSelected ? 'var(--accent-color)' : 'var(--text-primary)'
                      }}>
                        {d.name}
                      </div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                        {d.desc}
                      </div>
                    </div>
                    {isSelected && <Check size={15} style={{ color: 'var(--accent-color)' }} strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. SEGURIDAD Y CUENTA */}
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
            <label style={{
              display: 'block',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: 'var(--text-secondary)',
              marginBottom: '10px',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}>
              Cuenta & Seguridad
            </label>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--accent-emerald-bg)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  color: 'var(--accent-emerald)',
                  fontSize: '0.84rem'
                }}
              >
                <ShieldCheck size={17} style={{ flexShrink: 0 }} />
                <span>Sesión protegida con Google Auth & Firebase</span>
              </div>

              <button
                type="button"
                className="btn"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                style={{
                  width: '100%',
                  justifyContent: 'flex-start',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.88rem',
                  background: 'var(--accent-rose-bg)',
                  border: '1px solid rgba(244, 63, 94, 0.25)',
                  color: 'var(--accent-rose)'
                }}
              >
                <LogOut size={16} />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 22px',
          borderTop: '1px solid var(--border-subtle)',
          background: 'var(--bg-glass)',
          display: 'flex',
          justifyContent: 'flex-end'
        }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onClose}
            style={{ width: '100%', padding: '12px' }}
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
