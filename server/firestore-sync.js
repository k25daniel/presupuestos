import { db, isFirebaseEnabled } from './firebase.js';
import { encryptDbRecord, decryptDbRecord } from './security.js';

class FirestoreSync {
  constructor() {
    this.enabled = isFirebaseEnabled && db !== null;
    this.isInitialized = false;
  }

  async init(localData = {}) {
    if (!this.enabled) return false;
    try {
      console.log('🔄 Verificando estado de Firebase Cloud Firestore...');
      const usersSnap = await db.collection('users').limit(1).get();

      // Si la colección de usuarios está vacía en Firestore, migramos los datos locales iniciales encriptados
      if (usersSnap.empty) {
        console.log('📦 Primera conexión a Firestore: Migrando y encriptando datos locales a la nube...');
        const batch = db.batch();
        let opCount = 0;

        // Migrar usuarios (filtrando cuentas temporales no autorizadas)
        const users = (localData.users || []).filter(u => u.email !== 'esposa@gmail.com');
        for (const user of users) {
          const ref = db.collection('users').doc(user.id);
          batch.set(ref, encryptDbRecord(user, ['id', 'email', 'name', 'role', 'createdAt', 'familyGroupId']));
          opCount++;
        }

        // Migrar presupuestos cifrados
        for (const b of (localData.budgets || [])) {
          const ref = db.collection('budgets').doc(b.id);
          batch.set(ref, encryptDbRecord(b, ['id']));
          opCount++;
        }

        // Migrar vouchers cifrados
        for (const v of (localData.vouchers || [])) {
          const ref = db.collection('vouchers').doc(v.id);
          batch.set(ref, encryptDbRecord(v, ['id']));
          opCount++;
        }

        // Migrar reglas cifradas
        for (const r of (localData.rules || [])) {
          const ref = db.collection('rules').doc(r.id);
          batch.set(ref, encryptDbRecord(r, ['id']));
          opCount++;
        }

        // Migrar configuración general cifrada
        if (localData.settings) {
          const ref = db.collection('settings').doc('general');
          batch.set(ref, encryptDbRecord(localData.settings, ['id']));
          opCount++;
        }

        if (opCount > 0) {
          await batch.commit();
          console.log(`✓ Migración completada exitosamente: ${opCount} documentos cifrados con AES-256-GCM subidos a Firestore.`);
        }
      } else {
        console.log('✓ Conexión establecida: Firestore ya cuenta con datos en la nube.');
      }

      this.isInitialized = true;
      return true;
    } catch (err) {
      console.error('⚠️ Error al sincronizar con Firestore:', err.message);
      return false;
    }
  }

  async saveUser(user) {
    if (!this.enabled || !user?.id) return;
    try {
      const encrypted = encryptDbRecord(user, ['id', 'email', 'name', 'role', 'createdAt', 'familyGroupId']);
      await db.collection('users').doc(user.id).set(encrypted, { merge: true });
    } catch (e) {
      console.error('Error guardando usuario cifrado en Firestore:', e.message);
    }
  }

  async deleteUser(userId) {
    if (!this.enabled || !userId) return;
    try {
      await db.collection('users').doc(userId).delete();
    } catch (e) {
      console.error('Error eliminando usuario en Firestore:', e.message);
    }
  }

  async saveBudget(budget) {
    if (!this.enabled || !budget?.id) return;
    try {
      const encrypted = encryptDbRecord(budget, ['id']);
      await db.collection('budgets').doc(budget.id).set(encrypted, { merge: true });
    } catch (e) {
      console.error('Error guardando presupuesto cifrado en Firestore:', e.message);
    }
  }

  async deleteBudget(budgetId) {
    if (!this.enabled || !budgetId) return;
    try {
      await db.collection('budgets').doc(budgetId).delete();
    } catch (e) {
      console.error('Error eliminando presupuesto en Firestore:', e.message);
    }
  }

  async saveVoucher(voucher) {
    if (!this.enabled || !voucher?.id) return;
    try {
      const encrypted = encryptDbRecord(voucher, ['id']);
      await db.collection('vouchers').doc(voucher.id).set(encrypted, { merge: true });
    } catch (e) {
      console.error('Error guardando voucher cifrado en Firestore:', e.message);
    }
  }

  async deleteVoucher(voucherId) {
    if (!this.enabled || !voucherId) return;
    try {
      await db.collection('vouchers').doc(voucherId).delete();
    } catch (e) {
      console.error('Error eliminando voucher en Firestore:', e.message);
    }
  }

  async saveRules(rules) {
    if (!this.enabled) return;
    try {
      const batch = db.batch();
      for (const r of rules) {
        if (r.id) {
          const encrypted = encryptDbRecord(r, ['id']);
          batch.set(db.collection('rules').doc(r.id), encrypted, { merge: true });
        }
      }
      await batch.commit();
    } catch (e) {
      console.error('Error guardando reglas cifradas en Firestore:', e.message);
    }
  }

  async deleteRule(ruleId) {
    if (!this.enabled || !ruleId) return;
    try {
      await db.collection('rules').doc(ruleId).delete();
    } catch (e) {
      console.error('Error eliminando regla en Firestore:', e.message);
    }
  }

  async saveSettings(settings) {
    if (!this.enabled) return;
    try {
      const encrypted = encryptDbRecord(settings, ['id']);
      await db.collection('settings').doc('general').set(encrypted, { merge: true });
    } catch (e) {
      console.error('Error guardando ajustes cifrados en Firestore:', e.message);
    }
  }

  async fetchAll() {
    if (!this.enabled) return null;
    try {
      const [usersSnap, budgetsSnap, vouchersSnap, rulesSnap, settingsSnap] = await Promise.all([
        db.collection('users').get(),
        db.collection('budgets').get(),
        db.collection('vouchers').get(),
        db.collection('rules').get(),
        db.collection('settings').doc('general').get()
      ]);

      const safeDecrypt = (data) => {
        try {
          return decryptDbRecord(data);
        } catch (err) {
          console.warn('⚠️ Documento ignorado por error al descifrar:', err.message);
          return null;
        }
      };

      const users = usersSnap.docs.map(d => safeDecrypt(d.data())).filter(Boolean);
      const budgets = budgetsSnap.docs.map(d => safeDecrypt(d.data())).filter(Boolean);
      const vouchers = vouchersSnap.docs.map(d => safeDecrypt(d.data())).filter(Boolean);
      const rules = rulesSnap.docs.map(d => safeDecrypt(d.data())).filter(Boolean);
      const settings = settingsSnap.exists ? safeDecrypt(settingsSnap.data()) : null;

      return { users, budgets, vouchers, rules, settings };
    } catch (e) {
      console.error('Error cargando y descifrando datos de Firestore:', e.message);
      return null;
    }
  }
}

export const firestoreSync = new FirestoreSync();

