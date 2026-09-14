import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const SECRET_FILE = path.join(DATA_DIR, '.session_secret');
const DB_KEY_FILE = path.join(DATA_DIR, '.db_key');

/**
 * Obtiene o crea la clave secreta persistente para la firma criptográfica HMAC de sesiones.
 */
let cachedSecret = null;
export function getSecretKey() {
  if (cachedSecret) return cachedSecret;
  if (process.env.SESSION_SECRET) {
    cachedSecret = process.env.SESSION_SECRET;
    return cachedSecret;
  }
  try {
    if (fs.existsSync(SECRET_FILE)) {
      cachedSecret = fs.readFileSync(SECRET_FILE, 'utf-8').trim();
      if (cachedSecret.length >= 32) return cachedSecret;
    }
    const newSecret = crypto.randomBytes(32).toString('hex');
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(SECRET_FILE, newSecret, { encoding: 'utf-8', mode: 0o600 });
    cachedSecret = newSecret;
    return cachedSecret;
  } catch (e) {
    cachedSecret = 'insecure_fallback_secret_' + (process.pid || 'pid');
    return cachedSecret;
  }
}

/**
 * Obtiene o inicializa la clave maestra de cifrado simétrico AES-256 (32 bytes).
 * Usada para cifrar en reposo todos los datos de Firestore y almacenamiento local.
 */
let cachedDbKey = null;
export function getDbEncryptionKey() {
  if (cachedDbKey) return cachedDbKey;
  if (process.env.DB_ENCRYPTION_KEY) {
    const raw = process.env.DB_ENCRYPTION_KEY.trim();
    if (raw.length === 64) {
      cachedDbKey = Buffer.from(raw, 'hex');
    } else {
      cachedDbKey = crypto.createHash('sha256').update(raw).digest();
    }
    return cachedDbKey;
  }
  try {
    if (fs.existsSync(DB_KEY_FILE)) {
      const stored = fs.readFileSync(DB_KEY_FILE, 'utf-8').trim();
      if (stored.length === 64) {
        cachedDbKey = Buffer.from(stored, 'hex');
        return cachedDbKey;
      }
    }
    const newKeyBuffer = crypto.randomBytes(32);
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_KEY_FILE, newKeyBuffer.toString('hex'), { encoding: 'utf-8', mode: 0o600 });
    cachedDbKey = newKeyBuffer;
    return cachedDbKey;
  } catch (e) {
    // Derivación determinista basada en el secreto de sesión como fallback
    cachedDbKey = crypto.createHash('sha256').update(getSecretKey() + '_db_master_key').digest();
    return cachedDbKey;
  }
}

/**
 * Verifica si un objeto es un sobre cifrado con AES-256-GCM.
 */
export function isEncrypted(obj) {
  return !!(obj && typeof obj === 'object' && obj._enc === true && obj.data && obj.iv && obj.tag);
}

/**
 * Encripta un registro de base de datos con AES-256-GCM.
 * Preserva campos de indexación/enrutamiento en texto plano (como 'id') si se especifican.
 */
export function encryptDbRecord(record, preserveFields = ['id']) {
  if (!record || typeof record !== 'object') return record;
  if (isEncrypted(record)) return record;

  const key = getDbEncryptionKey();
  const iv = crypto.randomBytes(12); // Vector de inicialización estándar GCM (96 bits)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const payloadToEncrypt = { ...record };
  const preserved = {};
  for (const field of preserveFields) {
    if (field in payloadToEncrypt) {
      preserved[field] = payloadToEncrypt[field];
    }
  }

  const jsonStr = JSON.stringify(payloadToEncrypt);
  let encrypted = cipher.update(jsonStr, 'utf-8', 'base64');
  encrypted += cipher.final('base64');
  const tag = cipher.getAuthTag();

  return {
    ...preserved,
    _enc: true,
    v: 1,
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
    data: encrypted
  };
}

/**
 * Descifra un registro encriptado con AES-256-GCM y valida su autenticidad.
 * Si el registro no está cifrado (datos legacy), lo retorna intacto sin error.
 */
export function decryptDbRecord(envelope) {
  if (!envelope || typeof envelope !== 'object') return envelope;
  if (!isEncrypted(envelope)) return envelope;

  try {
    const key = getDbEncryptionKey();
    const iv = Buffer.from(envelope.iv, 'hex');
    const tag = Buffer.from(envelope.tag, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);

    let decrypted = decipher.update(envelope.data, 'base64', 'utf-8');
    decrypted += decipher.final('utf-8');
    const parsed = JSON.parse(decrypted);

    if (envelope.id && !parsed.id) {
      parsed.id = envelope.id;
    }
    return parsed;
  } catch (err) {
    console.error('⚠️ Error crítico al descifrar registro (violación de integridad o clave incorrecta):', err.message);
    throw new Error('Integrity check failed: data corrupted or tampered');
  }
}

/**
 * Cifra un objeto o arreglo completo para persistencia en disco en formato JSON cifrado.
 */
export function encryptJSON(obj) {
  if (obj === undefined || obj === null) return obj;
  const key = getDbEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const jsonStr = JSON.stringify(obj);
  let encrypted = cipher.update(jsonStr, 'utf-8', 'base64');
  encrypted += cipher.final('base64');
  const tag = cipher.getAuthTag();

  return {
    _enc: true,
    v: 1,
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
    data: encrypted
  };
}

/**
 * Descifra un objeto o archivo en disco en formato JSON cifrado.
 */
export function decryptJSON(rawOrObj, defaultValue) {
  if (rawOrObj === undefined || rawOrObj === null) return defaultValue;
  let envelope = rawOrObj;
  if (typeof rawOrObj === 'string') {
    try {
      envelope = JSON.parse(rawOrObj);
    } catch (e) {
      return defaultValue;
    }
  }
  if (!envelope || typeof envelope !== 'object' || !envelope._enc) {
    return envelope ?? defaultValue;
  }
  try {
    const key = getDbEncryptionKey();
    const iv = Buffer.from(envelope.iv, 'hex');
    const tag = Buffer.from(envelope.tag, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);

    let decrypted = decipher.update(envelope.data, 'base64', 'utf-8');
    decrypted += decipher.final('utf-8');
    return JSON.parse(decrypted);
  } catch (err) {
    console.error('⚠️ Error descifrando archivo JSON (integridad comprometida):', err.message);
    return defaultValue;
  }
}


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

/**
 * Genera un token de sesión criptográficamente firmado (HMAC-SHA256).
 * Validez por defecto: 30 días.
 */
export function generateSessionToken(user, ttlSeconds = 60 * 60 * 24 * 30) {
  if (!user || !user.id) throw new Error('Usuario inválido para generar sesión');
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({
    sub: user.id,
    email: user.email,
    role: user.role || 'user',
    iat: now,
    exp: now + ttlSeconds
  })).toString('base64url');

  const secret = getSecretKey();
  const signature = crypto.createHmac('sha256', secret)
    .update(`${header}.${payload}`)
    .digest('base64url');

  return `${header}.${payload}.${signature}`;
}

/**
 * Valida un token de sesión HMAC-SHA256 con verificación timing-safe.
 */
export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signature] = parts;
  const secret = getSecretKey();

  const expectedSignature = crypto.createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');

  const sigBuffer = Buffer.from(signature);
  const expBuffer = Buffer.from(expectedSignature);
  if (sigBuffer.length !== expBuffer.length || !crypto.timingSafeEqual(sigBuffer, expBuffer)) {
    return null; // Firma alterada o no válida
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return null; // Token expirado
    }
    return payload;
  } catch (e) {
    return null;
  }
}

/**
 * Rate Limiter en memoria con ventana deslizante (sliding window)
 * Mitiga ataques de fuerza bruta, credential stuffing y DoS.
 */
export function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 5, message = 'Demasiados intentos. Intenta nuevamente en unos minutos.' }) {
  const hits = new Map();

  // Limpieza periódica de entradas expiradas para prevenir fugas de memoria
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of hits.entries()) {
      if (now - record.startTime > windowMs) {
        hits.delete(key);
      }
    }
  }, Math.min(windowMs, 60000)).unref();

  return (req, res, next) => {
    const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress || 'unknown-ip';
    const now = Date.now();
    const record = hits.get(ip);

    if (!record) {
      hits.set(ip, { count: 1, startTime: now });
      return next();
    }

    if (now - record.startTime > windowMs) {
      hits.set(ip, { count: 1, startTime: now });
      return next();
    }

    record.count++;
    if (record.count > max) {
      const retryAfterSec = Math.ceil((record.startTime + windowMs - now) / 1000);
      res.setHeader('Retry-After', retryAfterSec);
      return res.status(429).json({
        error: message,
        retryAfter: retryAfterSec
      });
    }

    next();
  };
}
