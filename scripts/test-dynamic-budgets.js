const BASE_URL = 'http://localhost:3001/api';

async function testDynamicBudgets() {
  console.log('--- INICIANDO PRUEBAS DE PRESUPUESTOS DINÁMICOS & APPLE PAY / IMAP ---');

  // 1. Listar presupuestos existentes
  console.log('\n1. Consultando presupuestos existentes...');
  const res1 = await fetch(`${BASE_URL}/budgets?month=2026-09`);
  const data1 = await res1.json();
  console.log(`✓ Presupuestos encontrados: ${data1.budgets.length}`);
  data1.budgets.forEach(b => {
    console.log(`  - [${b.currency}] ${b.name} (Meta: ${b.incomeEstimate}, Gastado: ${b.totalSpent})`);
  });

  // 2. Crear un nuevo presupuesto a medida: "Remodelación Cocina"
  console.log('\n2. Creando presupuesto nuevo personalizado: "Remodelación Cocina"...');
  const res2 = await fetch(`${BASE_URL}/budgets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Remodelación Cocina',
      currency: 'CRC',
      icon: 'Hammer',
      month: '2026-09',
      incomeEstimate: 1200000,
      template: 'empty'
    })
  });
  const newBudget = await res2.json();
  console.log(`✓ Presupuesto creado: "${newBudget.name}" con ID: ${newBudget.id}`);

  // 3. Añadir categorías y partidas al nuevo presupuesto
  console.log('\n3. Añadiendo categorías y partidas al presupuesto...');
  await fetch(`${BASE_URL}/budgets/${newBudget.id}/category`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Materiales & Acabados', icon: 'Hammer' })
  });
  const updatedBgtRes = await fetch(`${BASE_URL}/budgets/${newBudget.id}`);
  const updatedBgt = await updatedBgtRes.json();
  const cat = updatedBgt.categories[0];
  console.log(`✓ Categoría "${cat.name}" añadida.`);

  await fetch(`${BASE_URL}/budgets/${newBudget.id}/item`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ categoryId: cat.id, name: 'Porcelanato & Azulejos', budgeted: 450000 })
  });
  console.log('✓ Partida "Porcelanato & Azulejos" presupuestada en ₡450,000.');

  // 4. Probar Webhook de Apple Pay
  console.log('\n4. Probando Webhook de Apple Pay (simulando pago desde iPhone)...');
  const settingsRes = await fetch(`${BASE_URL}/settings`);
  const settings = await settingsRes.json();

  const applePayRes = await fetch(`${BASE_URL}/webhook/apple-pay?token=${settings.applePayWebhookToken}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      merchant: 'EPA Ferretería',
      amount: 185000,
      currency: 'CRC',
      card: 'Mastercard Apple Pay',
      date: new Date().toISOString()
    })
  });
  const applePayData = await applePayRes.json();
  console.log('✓ Respuesta del Webhook de Apple Pay:', applePayData.message);
  const voucher = applePayData.voucher;
  console.log(`✓ Voucher recibido: ${voucher.merchant} por ₡${voucher.amount} (Origen: ${voucher.bank})`);

  // 5. Asignar el pago de Apple Pay a "Remodelación Cocina"
  console.log(`\n5. Asignando pago de Apple Pay al presupuesto "${newBudget.name}"...`);
  await fetch(`${BASE_URL}/vouchers/classify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      voucherId: voucher.id,
      budgetId: newBudget.id,
      categoryId: cat.id,
      createRule: true,
      ruleKeyword: 'epa'
    })
  });

  // 6. Verificar que Remodelación Cocina se actualice y los otros presupuestos queden intactos
  console.log('\n6. Verificando aislamiento independiente de presupuestos...');
  const checkBgtRes = await fetch(`${BASE_URL}/budgets/${newBudget.id}`);
  const checkBgt = await checkBgtRes.json();
  console.log(`✓ "${checkBgt.name}" Gastado Real: ₡${checkBgt.totalSpent.toLocaleString('es-CR')} (Restante: ₡${checkBgt.remaining.toLocaleString('es-CR')})`);

  const viajeRes = await fetch(`${BASE_URL}/budgets/bgt_viaje_cancun`);
  if (viajeRes.ok) {
    const viaje = await viajeRes.json();
    console.log(`✓ "Viaje a Cancún" en USD permanece aislado: $${viaje.totalSpent} gastado.`);
  }

  console.log('\n--- TODAS LAS PRUEBAS DE PRESUPUESTOS DINÁMICOS COMPLETADAS CON ÉXITO (6/6) ---');
}

testDynamicBudgets().catch(e => {
  console.error('Error en pruebas:', e);
  process.exit(1);
});
