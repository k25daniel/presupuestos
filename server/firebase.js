import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const keyPath = path.resolve(__dirname, '../serviceAccountKey.json');

let db = null;
let isFirebaseEnabled = false;

try {
  let credential = null;

  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    credential = cert(parsed);
  } else if (fs.existsSync(keyPath)) {
    const rawKey = fs.readFileSync(keyPath, 'utf8');
    const serviceAccount = JSON.parse(rawKey);
    credential = cert(serviceAccount);
  }

  if (credential) {
    if (!getApps().length) {
      initializeApp({ credential });
    }
    db = getFirestore();
    db.settings({ ignoreUndefinedProperties: true });
    isFirebaseEnabled = true;
    console.log('✓ Conectado exitosamente a Firebase Cloud Firestore (Proyecto: presupuestos-869b0)');
  } else {
    console.warn('⚠️ No se encontró serviceAccountKey.json ni FIREBASE_SERVICE_ACCOUNT. Operando con almacenamiento local temporal.');
  }
} catch (error) {
  console.error('❌ Error inicializando Firebase Admin SDK:', error.message);
}

export { db, isFirebaseEnabled };
