import { db, isFirebaseEnabled } from './firebase.js';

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

      // Si la colección de usuarios está vacía en Firestore, migramos los datos locales iniciales
      if (usersSnap.empty) {
        console.log('📦 Primera conexión a Firestore: Migrando datos locales existentes a la nube...');
        const batch = db.batch();
        let opCount = 0;

        // Migrar usuarios (filtrando cuentas temporales no autorizadas)
        const users = (localData.users || []).filter(u => u.email !== 'esposa@gmail.com');
        for (const user of users) {
          const ref = db.collection('users').doc(user.id);
          batch.set(ref, user);
          opCount++;
        }

        // Migrar presupuestos
        for (const b of (localData.budgets || [])) {
          const ref = db.collection('budgets').doc(b.id);
          batch.set(ref, b);
          opCount++;
        }

        // Migrar vouchers
        for (const v of (localData.vouchers || [])) {
          const ref = db.collection('vouchers').doc(v.id);
          batch.set(ref, v);
          opCount++;
        }

        // Migrar reglas
        for (const r of (localData.rules || [])) {
          const ref = db.collection('rules').doc(r.id);
          batch.set(ref, r);
          opCount++;
        }

        // Migrar configuración general
        if (localData.settings) {
          const ref = db.collection('settings').doc('general');
          batch.set(ref, localData.settings);
          opCount++;
        }

        if (opCount > 0) {
          await batch.commit();
          console.log(`✓ Migración completada exitosamente: ${opCount} documentos subidos a Firestore.`);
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
      await db.collection('users').doc(user.id).set(user, { merge: true });
    } catch (e) {
      console.error('Error guardando usuario en Firestore:', e.message);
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
      await db.collection('budgets').doc(budget.id).set(budget, { merge: true });
    } catch (e) {
      console.error('Error guardando presupuesto en Firestore:', e.message);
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
      await db.collection('vouchers').doc(voucher.id).set(voucher, { merge: true });
    } catch (e) {
      console.error('Error guardando voucher en Firestore:', e.message);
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
          batch.set(db.collection('rules').doc(r.id), r, { merge: true });
        }
      }
      await batch.commit();
    } catch (e) {
      console.error('Error guardando reglas en Firestore:', e.message);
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
      await db.collection('settings').doc('general').set(settings, { merge: true });
    } catch (e) {
      console.error('Error guardando ajustes en Firestore:', e.message);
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

      const users = usersSnap.docs.map(d => d.data());
      const budgets = budgetsSnap.docs.map(d => d.data());
      const vouchers = vouchersSnap.docs.map(d => d.data());
      const rules = rulesSnap.docs.map(d => d.data());
      const settings = settingsSnap.exists ? settingsSnap.data() : null;

      return { users, budgets, vouchers, rules, settings };
    } catch (e) {
      console.error('Error cargando datos de Firestore:', e.message);
      return null;
    }
  }
}

export const firestoreSync = new FirestoreSync();
