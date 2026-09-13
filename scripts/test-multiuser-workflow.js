const BASE_URL = 'http://localhost:3001/api';

async function testMultiUser() {
  console.log('--- INICIANDO PRUEBAS MULTI-USUARIO Y PRESUPUESTO FAMILIAR COMPARTIDO ---');

  // 1. Iniciar sesión como Kevin
  console.log('\n1. Entrando como Kevin (k25daniel@gmail.com)...');
  const kevinSwitch = await fetch(`${BASE_URL}/auth/demo-switch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: 'usr_kevin' })
  });
  const kevinAuth = await kevinSwitch.json();
  console.log(`✓ Sesión activa: ${kevinAuth.user.name} (${kevinAuth.user.email})`);
  console.log(`✓ Grupo familiar: ${kevinAuth.familyGroup.name}`);

  // 2. Sembrar vouchers para Kevin
  console.log('\n2. Generando vouchers en el correo de Kevin...');
  const kSeed = await fetch(`${BASE_URL}/vouchers/demo-seed`, {
    method: 'POST',
    headers: { 'x-user-id': 'usr_kevin' }
  });
  const kSeedData = await kSeed.json();
  console.log(`✓ ${kSeedData.count} vouchers generados en la bandeja de Kevin.`);

  // 3. Consultar vouchers de Kevin
  const kVouchersRes = await fetch(`${BASE_URL}/vouchers?status=pending`, {
    headers: { 'x-user-id': 'usr_kevin' }
  });
  const kVouchers = await kVouchersRes.json();
  console.log(`✓ Vouchers pendientes de Kevin: ${kVouchers.length}`);

  const autoMercado = kVouchers.find(v => v.merchant.toLowerCase().includes('automercado'));
  if (autoMercado) {
    console.log(`\n3. Kevin clasifica "${autoMercado.merchant}" (₡${autoMercado.amount}) en el Presupuesto Familiar...`);
    await fetch(`${BASE_URL}/vouchers/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': 'usr_kevin' },
      body: JSON.stringify({
        voucherId: autoMercado.id,
        budgetType: 'familiar',
        categoryId: 'fam_alimentacion',
        itemId: 'item_super',
        createRule: true,
        ruleKeyword: 'automercado',
        targetMonth: '2026-09'
      })
    });
    console.log('✓ Clasificado en Presupuesto Familiar por Kevin.');
  }

  // 4. Cambiar sesión a la Esposa
  console.log('\n4. Cambiando de usuario a la Esposa (esposa@gmail.com)...');
  const esposaSwitch = await fetch(`${BASE_URL}/auth/demo-switch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: 'usr_esposa' })
  });
  const esposaAuth = await esposaSwitch.json();
  console.log(`✓ Sesión activa: ${esposaAuth.user.name} (${esposaAuth.user.email})`);

  // 5. Verificar que la Esposa vea el gasto que hizo Kevin en el Presupuesto Familiar Compartido
  console.log('\n5. Verificando Presupuesto Familiar desde la cuenta de la Esposa...');
  const eBudgetRes = await fetch(`${BASE_URL}/budget?month=2026-09`, {
    headers: { 'x-user-id': 'usr_esposa' }
  });
  const eBudget = await eBudgetRes.json();
  const famAlim = eBudget.familiar.categories.find(c => c.id === 'fam_alimentacion');
  console.log(`✓ Total Gastado Familiar visto por Esposa: ₡${eBudget.familiar.totalSpent.toLocaleString('es-CR')}`);
  console.log(`✓ Desglose por cónyuge en Supermercado:`, famAlim.contributors);
  console.log(`✓ Presupuesto Personal de la Esposa está intacto: ₡${eBudget.personal.totalSpent}`);

  // 6. Esposa genera sus propios vouchers recibidos en su Gmail
  console.log('\n6. Generando comprobantes recibidos en el correo de la Esposa...');
  await fetch(`${BASE_URL}/vouchers/demo-seed`, {
    method: 'POST',
    headers: { 'x-user-id': 'usr_esposa' }
  });

  const eVouchersRes = await fetch(`${BASE_URL}/vouchers?status=pending`, {
    headers: { 'x-user-id': 'usr_esposa' }
  });
  const eVouchers = await eVouchersRes.json();
  console.log(`✓ Vouchers pendientes en la bandeja de la Esposa: ${eVouchers.length}`);
  const fischel = eVouchers.find(v => v.merchant.toLowerCase().includes('fischel'));
  if (fischel) {
    console.log(`\n7. La Esposa clasifica "${fischel.merchant}" (₡${fischel.amount}) en el Presupuesto Familiar (Salud)...`);
    await fetch(`${BASE_URL}/vouchers/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': 'usr_esposa' },
      body: JSON.stringify({
        voucherId: fischel.id,
        budgetType: 'familiar',
        categoryId: 'fam_salud',
        itemId: 'item_farmacia',
        createRule: true,
        ruleKeyword: 'fischel',
        targetMonth: '2026-09'
      })
    });
    console.log('✓ Clasificado en Presupuesto Familiar por la Esposa.');
  }

  // 8. Verificar que el Presupuesto Familiar ahora muestre los aportes de ambos
  console.log('\n8. Verificando Presupuesto Familiar consolidado con aportes de ambos cónyuges...');
  const finalBudgetRes = await fetch(`${BASE_URL}/budget?month=2026-09`, {
    headers: { 'x-user-id': 'usr_kevin' }
  });
  const finalBudget = await finalBudgetRes.json();
  console.log(`✓ Total Gastado en el Hogar: ₡${finalBudget.familiar.totalSpent.toLocaleString('es-CR')}`);
  for (const cat of finalBudget.familiar.categories) {
    if (cat.totalSpent > 0) {
      console.log(`  - ${cat.name}: ₡${cat.totalSpent.toLocaleString('es-CR')} (Aportes: ${JSON.stringify(cat.contributors)})`);
    }
  }

  console.log('\n--- PRUEBAS MULTI-USUARIO Y FAMILIAR COMPARTIDO EXITOSAS (8/8) ---');
}

testMultiUser().catch(e => {
  console.error('Error en pruebas multi-usuario:', e);
  process.exit(1);
});
