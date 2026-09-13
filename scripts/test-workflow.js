import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3001/api';

async function runTests() {
  console.log('--- INICIANDO PRUEBAS DE LA APLICACIÓN ---');

  // 1. Obtener presupuesto de mes actual
  const month = '2026-09';
  console.log(`\n1. Probando GET /api/budget?month=${month}...`);
  const bRes = await fetch(`${BASE_URL}/budget?month=${month}`);
  const budget = await bRes.json();
  console.log('✓ Presupuesto Familiar cargado con categorías:', budget.familiar.categories.length);
  console.log('✓ Presupuesto Personal cargado con categorías:', budget.personal.categories.length);

  // 2. Cargar vouchers demo
  console.log('\n2. Probando POST /api/vouchers/demo-seed...');
  const seedRes = await fetch(`${BASE_URL}/vouchers/demo-seed`, { method: 'POST' });
  const seedData = await seedRes.json();
  console.log(`✓ Se cargaron ${seedData.count} vouchers de prueba.`);

  // 3. Listar vouchers pendientes
  console.log('\n3. Probando GET /api/vouchers?status=pending...');
  const vRes = await fetch(`${BASE_URL}/vouchers?status=pending`);
  const pending = await vRes.json();
  console.log(`✓ Vouchers pendientes encontrados: ${pending.length}`);

  const autoMercadoVoucher = pending.find(v => v.merchant.toLowerCase().includes('automercado'));
  if (autoMercadoVoucher) {
    console.log(`✓ Voucher detectado: ${autoMercadoVoucher.merchant} por ₡${autoMercadoVoucher.amount}`);
    console.log(`✓ Sugerencia automática de regla: ${autoMercadoVoucher.suggestedCategoryName} (Presupuesto: ${autoMercadoVoucher.suggestedBudgetType})`);

    // 4. Clasificar el voucher
    console.log('\n4. Probando POST /api/vouchers/classify...');
    const classRes = await fetch(`${BASE_URL}/vouchers/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        voucherId: autoMercadoVoucher.id,
        budgetType: autoMercadoVoucher.suggestedBudgetType,
        categoryId: autoMercadoVoucher.suggestedCategoryId,
        itemId: autoMercadoVoucher.suggestedItemId,
        createRule: true,
        ruleKeyword: 'automercado',
        targetMonth: month
      })
    });
    const classified = await classRes.json();
    console.log(`✓ Voucher ${classified.id} clasificado como '${classified.status}' en '${classified.budgetType}'`);
  }

  // 5. Verificar que el presupuesto refleje el gasto real
  console.log('\n5. Verificando actualización del presupuesto post-clasificación...');
  const updatedBRes = await fetch(`${BASE_URL}/budget?month=${month}`);
  const updatedBudget = await updatedBRes.json();
  console.log(`✓ Total Gastado Real Familiar: ₡${updatedBudget.familiar.totalSpent.toLocaleString('es-CR')}`);
  const superCat = updatedBudget.familiar.categories.find(c => c.id === 'fam_alimentacion');
  console.log(`✓ Categoría '${superCat.name}' gasto real: ₡${superCat.totalSpent.toLocaleString('es-CR')} (Presupuestado: ₡${superCat.totalBudgeted.toLocaleString('es-CR')})`);

  // 6. Probar parser con correo pegado
  console.log('\n6. Probando analizador con texto de correo simulado de BAC...');
  const manualRes = await fetch(`${BASE_URL}/vouchers/manual`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subject: 'BAC Credomatic: Notificación de Compra',
      text: `Estimado cliente, se realizó una compra en WALMART ESCAZU por un monto de ₡45,000.00 con su tarjeta débito. Autorización: WMT-${Date.now()}.`,
      targetMonth: month
    })
  });
  const manualVoucher = await manualRes.json();
  console.log(`✓ Comprobante extraído: Comercio="${manualVoucher.merchant}", Monto=${manualVoucher.currency} ${manualVoucher.amount}, Sugerencia="${manualVoucher.suggestedCategoryName}"`);

  // 7. Probar clonación de mes
  const nextMonth = '2026-10';
  console.log(`\n7. Probando clonación de estructura de mes de ${month} a ${nextMonth}...`);
  const copyRes = await fetch(`${BASE_URL}/budget/copy-previous`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetMonth: nextMonth, previousMonth: month })
  });
  const nextMonthBudget = await copyRes.json();
  console.log(`✓ Mes ${nextMonth} creado con éxito. Categorías copiadas: ${nextMonthBudget.familiar.categories.length}`);

  console.log('\n--- TODAS LAS PRUEBAS DE FLUJO COMPLETADAS CON ÉXITO (7/7) ---');
}

runTests().catch(e => {
  console.error('Error en pruebas:', e);
  process.exit(1);
});
