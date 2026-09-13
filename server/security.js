import crypto from 'crypto';

/**
 * Encripta un PIN o contraseña usando Scrypt con salt criptográfico de 16 bytes.
 * Estándar de la industria para prevenir ataques de diccionario y fuerza bruta con GPUs/ASICs.
 */
export function hashPassword(password) {
  if (!password) return '';
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password.toString().trim(), salt, 64);
  return `scrypt$${salt}$${derivedKey.toString('hex')}`;
}

/**
 * Verifica un PIN o contraseña contra el hash almacenado utilizando comparación
 * en tiempo constante (timing-safe) para mitigar ataques de temporización (timing attacks).
 */
export function verifyPassword(password, storedHash) {
  if (!password || !storedHash) return false;
  const strPass = password.toString().trim();

  // Si ya es un hash seguro scrypt
  if (storedHash.startsWith('scrypt$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;
    const salt = parts[1];
    const originalHashHex = parts[2];
    const derivedKey = crypto.scryptSync(strPass, salt, 64);
    const keyBuffer = Buffer.from(derivedKey.toString('hex'), 'hex');
    const originalBuffer = Buffer.from(originalHashHex, 'hex');
    if (keyBuffer.length !== originalBuffer.length) return false;
    return crypto.timingSafeEqual(keyBuffer, originalBuffer);
  }

  // Compatibilidad con contraseñas heredadas no encriptadas
  return strPass === storedHash.toString().trim();
}

/**
 * Verifica si un hash necesita ser actualizado a la versión moderna encriptada
 */
export function needsRehash(storedHash) {
  if (!storedHash) return true;
  return !storedHash.startsWith('scrypt$');
}
