import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { 
  getDbEncryptionKey, 
  encryptDbRecord, 
  decryptDbRecord, 
  encryptJSON, 
  decryptJSON,
  isEncrypted 
} from '../server/security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('====================================================');
console.log('🔒 INICIANDO VERIFICACIÓN DE ENCRIPTACIÓN DE BASE DE DATOS');
console.log('====================================================');

let testsPassed = 0;
let testsFailed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    testsPassed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    Error: ${err.message}`);
    testsFailed++;
  }
}

// 1. Clave de Cifrado
test('Obtención de clave maestra AES-256 (32 bytes)', () => {
  const key = getDbEncryptionKey();
  assert(Buffer.isBuffer(key), 'La clave debe ser un Buffer');
  assert.strictEqual(key.length, 32, 'La clave debe tener exactamente 32 bytes (256 bits)');
});

// 2. Cifrado de Presupuesto con Preservación de ID para Firestore
const mockBudget = {
  id: 'bgt_test_familia_2026',
  name: 'Presupuesto Familiar Secreto',
  userId: 'usr_kevin',
  currency: 'CRC',
  totalIncome: 2500000,
  categories: [
    {
      id: 'cat_ahorros',
      name: 'Fondo de Emergencia',
      items: [
        { id: 'it_ahorro_1', name: 'Depósito a Plazo', budgeted: 500000 }
      ]
    }
  ]
};

let encryptedBudget;
test('Cifrado de documento Presupuesto (AES-256-GCM)', () => {
  encryptedBudget = encryptDbRecord(mockBudget, ['id']);
  assert.strictEqual(encryptedBudget.id, 'bgt_test_familia_2026', 'El ID debe preservarse para Firestore doc(id)');
  assert.strictEqual(encryptedBudget._enc, true, 'Debe marcar _enc: true');
  assert.strictEqual(encryptedBudget.v, 1, 'Versión debe ser 1');
  assert(typeof encryptedBudget.iv === 'string' && encryptedBudget.iv.length === 24, 'IV debe ser 24 hex chars (12 bytes)');
  assert(typeof encryptedBudget.tag === 'string' && encryptedBudget.tag.length === 32, 'AuthTag debe ser 32 hex chars (16 bytes)');
  assert(typeof encryptedBudget.data === 'string' && encryptedBudget.data.length > 20, 'Data debe ser base64 cifrado');

  // Asegurar que NO haya campos sensibles en texto plano
  assert.strictEqual(encryptedBudget.name, undefined, 'El nombre no debe estar en texto plano');
  assert.strictEqual(encryptedBudget.totalIncome, undefined, 'El totalIncome no debe estar en texto plano');
  assert.strictEqual(encryptedBudget.categories, undefined, 'Las categorías no deben estar en texto plano');

  const rawJson = JSON.stringify(encryptedBudget);
  assert(!rawJson.includes('Presupuesto Familiar Secreto'), 'El nombre secreto no debe existir en el JSON cifrado');
  assert(!rawJson.includes('2500000'), 'El monto 2500000 no debe existir en texto plano');
});

// 3. Descifrado transparente de Presupuesto
test('Descifrado y verificación de datos exactos', () => {
  const decrypted = decryptDbRecord(encryptedBudget);
  assert.deepStrictEqual(decrypted, mockBudget, 'El presupuesto descifrado debe coincidir 100% con el original');
});

// 4. Cifrado de Vouchers / Transacciones Bancarias
const mockVoucher = {
  id: 'vch_banco_123',
  merchant: 'Supermercado Automercado VIP',
  amount: 87450.50,
  currency: 'CRC',
  date: '2026-09-14T08:00:00Z',
  rawBody: 'Compra con tarjeta terminada en 4421 por CRC 87,450.50 en Automercado',
  rawSubject: 'Notificación de Transacción Bancaria BAC',
  userId: 'usr_kevin',
  status: 'pending'
};

let encryptedVoucher;
test('Cifrado de comprobantes/vouchers bancarios', () => {
  encryptedVoucher = encryptDbRecord(mockVoucher, ['id']);
  const serialized = JSON.stringify(encryptedVoucher);
  assert(!serialized.includes('Automercado'), 'El comercio no debe ser visible');
  assert(!serialized.includes('4421'), 'El número de tarjeta no debe ser visible');
  assert(!serialized.includes('87450'), 'El monto no debe ser visible');

  const decryptedVoucher = decryptDbRecord(encryptedVoucher);
  assert.deepStrictEqual(decryptedVoucher, mockVoucher, 'El voucher descifrado debe coincidir exactamente');
});

// 5. Cifrado de Credenciales y Ajustes IMAP
const mockSettings = {
  id: 'general',
  currency: 'CRC',
  exchangeRate: 515,
  emailImapConfig: {
    host: 'imap.gmail.com',
    user: 'k25daniel@gmail.com',
    password: 'super_secret_app_password_1234'
  }
};

test('Cifrado de credenciales y contraseñas de aplicación de correo', () => {
  const encryptedSettings = encryptDbRecord(mockSettings, ['id']);
  const serialized = JSON.stringify(encryptedSettings);
  assert(!serialized.includes('super_secret_app_password_1234'), 'La contraseña de correo no debe ser visible');

  const decryptedSettings = decryptDbRecord(encryptedSettings);
  assert.deepStrictEqual(decryptedSettings, mockSettings, 'Los ajustes deben descifrarse sin pérdidas');
});

// 6. Prueba de Resistencia a Manipulación (AEAD Tampering)
test('Detección de alteración (Tamper Proofing / AuthTag invalido)', () => {
  const tampered = { ...encryptedBudget };
  // Modificar un solo caracter del texto cifrado
  const lastChar = tampered.data.slice(-1);
  const replacementChar = lastChar === 'A' ? 'B' : 'A';
  tampered.data = tampered.data.slice(0, -1) + replacementChar;

  let threw = false;
  try {
    decryptDbRecord(tampered);
  } catch (err) {
    threw = true;
    assert(err.message.includes('Integrity check failed'), 'Debe arrojar fallo de integridad');
  }
  assert(threw, 'Descifrar datos alterados debe fallar');
});

test('Detección de alteración de tag', () => {
  const tamperedTag = { ...encryptedBudget, tag: '00000000000000000000000000000000' };
  let threw = false;
  try {
    decryptDbRecord(tamperedTag);
  } catch (err) {
    threw = true;
  }
  assert(threw, 'Descifrar con tag falso debe fallar');
});

// 7. Compatibilidad Retroactiva con Datos No Cifrados
test('Manejo seguro y transparente de documentos heredados (legacy) sin cifrar', () => {
  const legacyDoc = { id: 'bgt_legacy', name: 'Presupuesto Antiguo', totalIncome: 100000 };
  const result = decryptDbRecord(legacyDoc);
  assert.deepStrictEqual(result, legacyDoc, 'Documentos legacy no deben fallar y deben devolverse intactos');
});

// 8. Cifrado y Descifrado de Archivos en Disco (encryptJSON / decryptJSON)
test('Cifrado completo de almacenamiento local (JSON files at rest)', () => {
  const sampleArray = [{ id: 1, name: 'Kevin' }, { id: 2, name: 'Daniel' }];
  const encryptedFileObj = encryptJSON(sampleArray);
  assert.strictEqual(encryptedFileObj._enc, true);
  assert(!JSON.stringify(encryptedFileObj).includes('Kevin'));

  const decryptedFileObj = decryptJSON(encryptedFileObj);
  assert.deepStrictEqual(decryptedFileObj, sampleArray);

  // Probar con string serializado
  const stringified = JSON.stringify(encryptedFileObj);
  const decryptedFromString = decryptJSON(stringified);
  assert.deepStrictEqual(decryptedFromString, sampleArray);
});

console.log('----------------------------------------------------');
console.log(`RESULTADO: ${testsPassed} pruebas pasadas, ${testsFailed} falladas.`);
if (testsFailed > 0) {
  process.exit(1);
} else {
  console.log('✨ TODAS LAS PRUEBAS DE ENCRIPTACIÓN PASARON EXITOSAMENTE.');
}
