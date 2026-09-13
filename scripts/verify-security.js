import { generateSessionToken, verifySessionToken, createRateLimiter, hashPassword, verifyPassword } from '../server/security.js';
import { storage } from '../server/storage.js';

console.log('==============================================');
console.log('🔒 INICIANDO VERIFICACIÓN DE SEGURIDAD');
console.log('==============================================\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName) {
  totalTests++;
  if (condition) {
    console.log(`✓ [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`✗ [FAIL] ${testName}`);
    process.exitCode = 1;
  }
}

// 1. Prueba de Criptografía de Contraseñas / Scrypt
console.log('--- 1. Pruebas de Hashing Scrypt & Timing-Safe ---');
const plainSecret = '9876';
const hashed = hashPassword(plainSecret);
assert(hashed.startsWith('scrypt$'), 'El hash utiliza el estándar scrypt con salt');
assert(verifyPassword(plainSecret, hashed), 'Verificación correcta con clave válida');
assert(!verifyPassword('0000', hashed), 'Rechazo seguro con clave inválida');

// 2. Prueba de Tokens de Sesión HMAC-SHA256
console.log('\n--- 2. Pruebas de Tokens de Sesión Criptográficos ---');
const mockUser = { id: 'usr_test123', email: 'test@pasmed-ia.com', role: 'user' };
const token = generateSessionToken(mockUser);
assert(typeof token === 'string' && token.split('.').length === 3, 'El token tiene formato JWT HMAC (header.payload.signature)');

const verified = verifySessionToken(token);
assert(verified && verified.sub === mockUser.id, 'Token válido verificado correctamente por firma HMAC');

// Prueba de alteración (Tampering)
const tamperedToken = token.slice(0, -4) + 'abcd';
const tamperedResult = verifySessionToken(tamperedToken);
assert(tamperedResult === null, 'Token alterado es rechazado inmediatamente (Integridad garantizada)');

// Prueba de token expirado
const expiredToken = generateSessionToken(mockUser, -10); // Expirado hace 10s
const expiredResult = verifySessionToken(expiredToken);
assert(expiredResult === null, 'Token expirado es rechazado inmediatamente');

// 3. Prueba de Rate Limiter
console.log('\n--- 3. Pruebas de Rate Limiting (Anti-Fuerza Bruta) ---');
const limiter = createRateLimiter({ windowMs: 10000, max: 3, message: 'Límite alcanzado' });
const mockReq = { headers: { 'x-forwarded-for': '192.168.1.50' }, socket: {} };
let blocked = false;
const mockRes = {
  setHeader: () => {},
  status: (code) => ({
    json: (body) => {
      if (code === 429) blocked = true;
    }
  })
};

limiter(mockReq, mockRes, () => {}); // 1
limiter(mockReq, mockRes, () => {}); // 2
limiter(mockReq, mockRes, () => {}); // 3
limiter(mockReq, mockRes, () => {}); // 4 (debe bloquearse)
assert(blocked, 'El 4to intento en la ventana fue bloqueado con HTTP 429 (Rate Limiter activo)');

// 4. Prueba de IDOR y Aislamiento de Datos Multi-Inquilino
console.log('\n--- 4. Pruebas de Prevención de IDOR / BOLA ---');
const userA = 'usr_alice';
const userB = 'usr_bob';

const budgetA = storage.createBudget({
  name: 'Presupuesto de Alice',
  month: '2026-09',
  userId: userA
});

// Bob intenta consultar el presupuesto de Alice por ID
const fetchedByBob = storage.getBudgetById(budgetA.id, userB);
assert(fetchedByBob === null, 'Bob NO puede leer el presupuesto de Alice (Aislamiento verificado)');

// Bob intenta modificar el presupuesto de Alice
const updatedByBob = storage.updateBudget(budgetA.id, { name: 'Hackeado por Bob' }, userB);
assert(updatedByBob === null, 'Bob NO puede modificar el presupuesto de Alice');

// Bob intenta eliminar el presupuesto de Alice
let deleteFailed = false;
try {
  storage.deleteBudget(budgetA.id, userB);
} catch (e) {
  deleteFailed = true;
}
assert(deleteFailed, 'Bob NO puede eliminar el presupuesto de Alice');

// Limpieza del presupuesto de prueba
try {
  // Para poder borrarlo, agregamos otro temporal para que userA mantenga al menos 1
  storage.createBudget({ name: 'Presupuesto 2', month: '2026-09', userId: userA });
  storage.deleteBudget(budgetA.id, userA);
} catch (e) {}

console.log('\n==============================================');
console.log(`🛡️ RESULTADO: ${passedTests}/${totalTests} PRUEBAS DE SEGURIDAD EXITOSAS`);
console.log('==============================================\n');
