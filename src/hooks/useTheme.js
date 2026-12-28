import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

export const PALETTES = [
  { id: 'emerald', name: 'Esmeralda', hex: '#10b981', desc: 'Fresco y financiero' },
  { id: 'indigo', name: 'Zafiro Índigo', hex: '#6366f1', desc: 'Moderno y profesional' },
  { id: 'cyan', name: 'Océano Cyan', hex: '#0ea5e9', desc: 'Cristalino y ágil' },
  { id: 'monochrome', name: 'Monocromo', hex: '#64748b', desc: 'Ultra minimalista y sobrio' },
  { id: 'rose', name: 'Rosa Atardecer', hex: '#f43f5e', desc: 'Vibrante y dinámico' },
  { id: 'amber', name: 'Ámbar Dorado', hex: '#f59e0b', desc: 'Cálido y distinguido' },
  { id: 'violet', name: 'Amatista', hex: '#a855f7', desc: 'Distinguido y elegante' },
];

export const THEMES = [
  { id: 'light', name: 'Modo Claro', desc: 'Limpio y luminoso', hex: '#f4f6f9', isLight: true },
  { id: 'slate', name: 'Oscuro Grafito', desc: 'Gris oscuro refinado', hex: '#090d16', isLight: false },
  { id: 'oled', name: 'Negro OLED', desc: 'Negro puro para celulares', hex: '#000000', isLight: false },
  { id: 'navy', name: 'Noche Marina', desc: 'Azul medianoche profundo', hex: '#080e1a', isLight: false },
];

export const DENSITIES = [
  { id: 'comfortable', name: 'Cómoda', desc: 'Espaciosa y táctil' },
  { id: 'compact', name: 'Compacta', desc: 'Más datos por pantalla' },
];

const STORAGE_KEY = 'budget_app_theme_prefs';

export function useTheme(currentUser, onUserUpdated) {
  const [accent, setAccent] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).accent || 'emerald';
    } catch (e) {}
    return currentUser?.preferences?.accent || 'emerald';
  });

  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).theme || 'slate';
    } catch (e) {}
    return currentUser?.preferences?.theme || 'slate';
  });

  const [density, setDensity] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).density || 'comfortable';
    } catch (e) {}
    return currentUser?.preferences?.density || 'comfortable';
  });

  const [lastDarkTheme, setLastDarkTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.theme && parsed.theme !== 'light') return parsed.theme;
        if (parsed.lastDarkTheme) return parsed.lastDarkTheme;
      }
    } catch (e) {}
    return 'slate';
  });

  const isLightMode = theme === 'light';

  // Aplicar inmediatamente atributos CSS en document.documentElement
  const applyDOMTheme = useCallback((currentTheme, currentAccent, currentDensity) => {
    const root = document.documentElement;
    root.setAttribute('data-theme', currentTheme);
    root.setAttribute('data-accent', currentAccent);
    root.setAttribute('data-density', currentDensity);
    root.style.colorScheme = currentTheme === 'light' ? 'light' : 'dark';
  }, []);

  // Efecto inicial y reactivo
  useEffect(() => {
    applyDOMTheme(theme, accent, density);
  }, [theme, accent, density, applyDOMTheme]);

  // Si el usuario cambia o inicia sesión, sincronizar preferencias del servidor
  useEffect(() => {
    if (currentUser?.preferences) {
      const { accent: uAccent, theme: uTheme, density: uDensity } = currentUser.preferences;
      if (uAccent && uAccent !== accent) setAccent(uAccent);
      if (uTheme && uTheme !== theme) setTheme(uTheme);
      if (uDensity && uDensity !== density) setDensity(uDensity);
    }
  }, [currentUser]);

  // Actualizar y persistir
  const updateSettings = async (newPrefs) => {
    const nextAccent = newPrefs.accent !== undefined ? newPrefs.accent : accent;
    const nextTheme = newPrefs.theme !== undefined ? newPrefs.theme : theme;
    const nextDensity = newPrefs.density !== undefined ? newPrefs.density : density;
    const nextLastDark = nextTheme !== 'light' ? nextTheme : lastDarkTheme;

    setAccent(nextAccent);
    setTheme(nextTheme);
    setDensity(nextDensity);
    if (nextTheme !== 'light') setLastDarkTheme(nextTheme);
    applyDOMTheme(nextTheme, nextAccent, nextDensity);

    // Guardar en localStorage de inmediato
    const payload = { accent: nextAccent, theme: nextTheme, density: nextDensity, lastDarkTheme: nextLastDark };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {}

    // Sincronizar con servidor si hay usuario activo
    if (currentUser) {
      try {
        const updated = await api.updateUserPreferences({
          preferences: { accent: nextAccent, theme: nextTheme, density: nextDensity }
        });
        if (onUserUpdated && updated) {
          onUserUpdated(updated);
        }
      } catch (err) {
        console.warn('No se pudo sincronizar el tema en el servidor:', err);
      }
    }
  };

  const toggleLightDark = () => {
    updateSettings({ theme: isLightMode ? (lastDarkTheme || 'slate') : 'light' });
  };

  return {
    accent,
    theme,
    density,
    isLightMode,
    toggleLightDark,
    updateSettings,
    palettes: PALETTES,
    themes: THEMES,
    densities: DENSITIES
  };
}
