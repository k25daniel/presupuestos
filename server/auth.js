import { verifySessionToken } from './security.js';
import { storage } from './storage.js';

/**
 * Middleware para autenticar la petición a través de Token de Sesión Criptográfico (Bearer Token).
 * NO permite acceso por defecto ni caídas a usuarios predeterminados (Zero Trust).
 */
export function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  } else if (req.headers['x-session-token']) {
    token = req.headers['x-session-token'].trim();
  }

  req.user = null;

  if (token) {
    const payload = verifySessionToken(token);
    if (payload && payload.sub) {
      const user = storage.getUserById(payload.sub);
      if (user) {
        const safeUser = { ...user };
        delete safeUser.pin;
        delete safeUser.password;
        req.user = safeUser;
      }
    }
  }

  next();
}

/**
 * Middleware de protección de rutas privadas.
 * Bloquea estrictamente cualquier petición sin token criptográfico válido.
 */
export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: 'No autorizado. Tu sesión ha expirado o no es válida. Inicia sesión nuevamente.',
      code: 'UNAUTHORIZED'
    });
  }
  next();
}
