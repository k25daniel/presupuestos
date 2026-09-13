import { storage } from './storage.js';

/**
 * Middleware para obtener el usuario actual desde los headers o sesión activa
 */
export function authMiddleware(req, res, next) {
  // 1. Cabecera custom 'x-user-id' o 'x-user-email'
  const userIdHeader = req.headers['x-user-id'];
  const userEmailHeader = req.headers['x-user-email'];

  let user = null;
  if (userIdHeader) {
    user = storage.getUserById(userIdHeader);
  } else if (userEmailHeader) {
    user = storage.getUserByEmail(userEmailHeader);
  }

  // 2. Si no viene en header, usar la sesión activa guardada
  if (!user) {
    const activeId = storage.getActiveSessionUserId();
    user = storage.getUserById(activeId);
  }

  req.user = user;
  next();
}
