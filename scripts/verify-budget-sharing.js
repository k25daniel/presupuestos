import assert from 'assert';
import { storage } from '../server/storage.js';

console.log('====================================================');
console.log('👥 INICIANDO VERIFICACIÓN DE PRESUPUESTOS COMPARTIDOS');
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

// Configurar dos usuarios de prueba
const userAlice = storage.saveUser({
  id: 'usr_alice_' + Date.now(),
  email: 'alice@gmail.com',
  name: 'Alice Cooper'
});

const userBob = storage.saveUser({
  id: 'usr_bob_' + Date.now(),
  email: 'bob@gmail.com',
  name: 'Bob Marley'
});

let budgetPrivateAlice;
let budgetShared;

test('Alice crea un presupuesto privado y un presupuesto compartido', () => {
  budgetPrivateAlice = storage.createBudget({
    name: 'Presupuesto Secreto Alice',
    month: '2026-09',
    currency: 'CRC',
    userId: userAlice.id
  });

  budgetShared = storage.createBudget({
    name: 'Gastos de Hogar Compartidos',
    month: '2026-09',
    currency: 'CRC',
    userId: userAlice.id
  });

  assert(budgetPrivateAlice && budgetPrivateAlice.id);
  assert(budgetShared && budgetShared.id);
});

test('Bob no puede ver inicialmente el presupuesto privado ni el compartido', () => {
  const bobBudgets = storage.getBudgetsByMonth('2026-09', userBob.id);
  const foundShared = bobBudgets.find(b => b.id === budgetShared.id);
  const foundPrivate = bobBudgets.find(b => b.id === budgetPrivateAlice.id);
  assert.strictEqual(foundShared, undefined, 'Bob no debe ver el presupuesto antes de ser compartido');
  assert.strictEqual(foundPrivate, undefined, 'Bob no debe ver el presupuesto privado de Alice');
});

test('Alice comparte el presupuesto con Bob usando su correo', () => {
  const updated = storage.shareBudget(budgetShared.id, 'bob@gmail.com', 'editor', userAlice.id);
  assert(Array.isArray(updated.sharedWith));
  assert(updated.sharedWith.some(s => s.email === 'bob@gmail.com'));
});

test('Bob ahora ve el presupuesto compartido pero NO el privado de Alice', () => {
  const bobBudgets = storage.getBudgetsByMonth('2026-09', userBob.id);
  const foundShared = bobBudgets.find(b => b.id === budgetShared.id);
  const foundPrivate = bobBudgets.find(b => b.id === budgetPrivateAlice.id);

  assert(foundShared, 'Bob debe ver el presupuesto compartido');
  assert.strictEqual(foundShared.name, 'Gastos de Hogar Compartidos');
  assert.strictEqual(foundPrivate, undefined, 'Bob sigue sin poder ver el presupuesto privado de Alice');
});

test('Bob puede colaborar agregando una categoría y una partida al presupuesto compartido', () => {
  const newCat = storage.addCategory(budgetShared.id, 'Supermercado Compartido', 'ShoppingCart', userBob.id);
  assert(newCat, 'Bob debe poder crear categorías en el presupuesto compartido');

  const newItem = storage.addBudgetItem(budgetShared.id, newCat.id, 'Compras Semanales', 85000, userBob.id);
  assert(newItem, 'Bob debe poder agregar partidas en el presupuesto compartido');
  assert.strictEqual(newItem.budgeted, 85000);
});

test('Bob NO puede eliminar el presupuesto compartido (solo el propietario Alice)', () => {
  let threw = false;
  try {
    storage.deleteBudget(budgetShared.id, userBob.id);
  } catch (err) {
    threw = true;
    assert(err.message.includes('Solo el creador'));
  }
  assert(threw, 'Bob no debe poder eliminar un presupuesto que no creó');
});

test('Alice puede revocar el acceso a Bob', () => {
  storage.unshareBudget(budgetShared.id, 'bob@gmail.com', userAlice.id);
  const bobBudgets = storage.getBudgetsByMonth('2026-09', userBob.id);
  const foundShared = bobBudgets.find(b => b.id === budgetShared.id);
  assert.strictEqual(foundShared, undefined, 'Bob ya no debe tener acceso tras ser revocado');
});

// Limpieza de prueba
try {
  storage.deleteBudget(budgetPrivateAlice.id, userAlice.id);
  storage.deleteBudget(budgetShared.id, userAlice.id);
} catch (e) {}

console.log('----------------------------------------------------');
console.log(`RESULTADO: ${testsPassed} pruebas pasadas, ${testsFailed} falladas.`);
if (testsFailed > 0) {
  process.exit(1);
} else {
  console.log('✨ TODAS LAS PRUEBAS DE PRESUPUESTOS COMPARTIDOS PASARON EXITOSAMENTE.');
}
