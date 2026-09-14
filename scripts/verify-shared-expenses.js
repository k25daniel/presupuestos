import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3001/api';

async function runVerification() {
  console.log('=== VERIFICANDO SINCRONIZACIÓN DE GASTOS COMPARTIDOS, HISTORIAL Y DUPLICACIÓN ===');

  const ts = Date.now();
  const aliceEmail = `alice_${ts}@test.com`;
  const bobEmail = `bob_${ts}@test.com`;

  // 1. Registrar Alice y Bob
  console.log('\n1. Registrando Alice y Bob...');
  const regA = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: aliceEmail, pin: '1234', name: 'Alice Test' })
  });
  const dataA = await regA.json();
  const tokenA = dataA.token;
  console.log('✓ Alice registrada:', dataA.user.name, 'ID:', dataA.user.id);

  const regB = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: bobEmail, pin: '1234', name: 'Bob Test' })
  });
  const dataB = await regB.json();
  const tokenB = dataB.token;
  console.log('✓ Bob registrado:', dataB.user.name, 'ID:', dataB.user.id);

  // 2. Alice crea un presupuesto con categorías e items
  console.log('\n2. Alice crea presupuesto "Casa Compartida"...');
  const bgtRes = await fetch(`${BASE_URL}/budgets`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`
    },
    body: JSON.stringify({
      name: 'Casa Compartida',
      icon: 'Home',
      currency: 'CRC',
      month: '2026-09',
      incomeEstimate: 1000000,
      categories: [
        {
          id: 'cat_super',
          name: 'Supermercado',
          icon: 'ShoppingCart',
          items: [
            { id: 'item_abarrotes', name: 'Abarrotes', budgeted: 200000 }
          ]
        }
      ]
    })
  });
  const budget = await bgtRes.json();
  console.log('✓ Presupuesto creado con ID:', budget.id, 'Total presupuestado:', budget.totalBudgeted);

  // 3. Alice comparte el presupuesto con Bob
  console.log('\n3. Alice comparte presupuesto con Bob...');
  const shareRes = await fetch(`${BASE_URL}/budgets/${budget.id}/share`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`
    },
    body: JSON.stringify({ targetEmail: bobEmail, role: 'editor' })
  });
  const sharedBudget = await shareRes.json();
  console.log('✓ Presupuesto compartido exitosamente con:', sharedBudget.sharedWith.map(s => s.email).join(', '));

  // 4. Bob añade un gasto clasificado en ese presupuesto
  console.log('\n4. Bob registra un gasto de ₡40.000 en Automercado...');
  const expRes = await fetch(`${BASE_URL}/vouchers/manual`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenB}`
    },
    body: JSON.stringify({
      targetBudgetId: budget.id,
      categoryId: 'cat_super',
      itemId: 'item_abarrotes',
      amount: 40000,
      merchant: 'Automercado Escazú',
      date: '2026-09-14'
    })
  });
  const createdVoucher = await expRes.json();
  console.log('✓ Gasto creado por Bob:', createdVoucher.id, createdVoucher);

  const classRes = await fetch(`${BASE_URL}/vouchers/classify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenB}`
    },
    body: JSON.stringify({
      voucherId: createdVoucher.id,
      budgetId: budget.id,
      categoryId: 'cat_super',
      itemId: 'item_abarrotes',
      createRule: false
    })
  });
  const classData = await classRes.json();
  console.log('✓ Respuesta de clasificar:', classRes.status, classData);

  // 5. Alice y Bob consultan el presupuesto: ambos DEBEN ver ₡40.000 gastados
  console.log('\n5. Verificando gasto reflejado en tiempo real...');
  const aliceBudgetRes = await fetch(`${BASE_URL}/budgets?month=2026-09`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const aliceBudgets = await aliceBudgetRes.json();
  const aliceView = aliceBudgets.budgets.find(b => b.id === budget.id);

  const bobBudgetRes = await fetch(`${BASE_URL}/budgets?month=2026-09`, {
    headers: { 'Authorization': `Bearer ${tokenB}` }
  });
  const bobBudgets = await bobBudgetRes.json();
  const bobView = bobBudgets.budgets.find(b => b.id === budget.id);

  console.log(`- Vista de Alice (Dueña): Gastado Real = ₡${aliceView.totalSpent.toLocaleString('es-CR')}`);
  console.log(`- Vista de Bob (Colaborador): Gastado Real = ₡${bobView.totalSpent.toLocaleString('es-CR')}`);

  if (aliceView.totalSpent !== 40000 || bobView.totalSpent !== 40000) {
    throw new Error(`FALLA: El gasto no se ve igual. Alice: ${aliceView.totalSpent}, Bob: ${bobView.totalSpent}`);
  }
  console.log('✅ ÉXITO: Ambos usuarios ven exactamente ₡40.000 gastados en tiempo real.');

  // 5b. Verificar desglose de la partida en específico
  console.log('\n5b. Verificando gastos asignados a la partida específica "Abarrotes"...');
  const targetItem = aliceView.categories[0].items.find(i => i.id === 'item_abarrotes');
  console.log(`- Partida: "${targetItem.name}", Gastado: ₡${targetItem.spent}, Vouchers adjuntos: ${targetItem.vouchers?.length}`);
  if (!targetItem.vouchers || targetItem.vouchers.length === 0) {
    throw new Error('FALLA: La partida no tiene la lista de vouchers adjunta');
  }
  const itemVoucher = targetItem.vouchers[0];
  console.log(`- Detalle del gasto en partida: "${itemVoucher.merchant}" por ₡${itemVoucher.amount} - Autor: ${itemVoucher.authorName}`);
  if (itemVoucher.amount !== 40000 || itemVoucher.authorEmail !== bobEmail) {
    throw new Error('FALLA: Los datos del gasto en la partida no corresponden al registro de Bob');
  }
  console.log('✅ ÉXITO: La partida contiene sus comprobantes específicos con autor y fecha.');

  // 6. Consultar historial de gastos (GET /api/budgets/:id/expenses)
  console.log('\n6. Verificando historial detallado de gastos...');
  const histRes = await fetch(`${BASE_URL}/budgets/${budget.id}/expenses`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const expenses = await histRes.json();
  console.log(`✓ Historial de gastos devuelto: ${expenses.length} item(s)`);
  const expenseItem = expenses[0];
  console.log(`- Comercio: ${expenseItem.merchant}`);
  console.log(`- Monto: ₡${Number(expenseItem.amount).toLocaleString('es-CR')}`);
  console.log(`- Partida: ${expenseItem.categoryName} -> ${expenseItem.itemName}`);
  console.log(`- Autor: ${expenseItem.authorName} (${expenseItem.authorEmail})`);

  if (!expenseItem.authorName || expenseItem.authorEmail !== bobEmail) {
    throw new Error('FALLA: El historial no contiene la información correcta del autor.');
  }
  console.log('✅ ÉXITO: El historial muestra claramente que Bob fue el autor del gasto.');

  // 7. Probar duplicación de presupuesto al mes siguiente (2026-10)
  console.log('\n7. Duplicando presupuesto a 2026-10...');
  const cloneRes = await fetch(`${BASE_URL}/budgets/${budget.id}/clone`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`
    },
    body: JSON.stringify({ targetMonth: '2026-10' })
  });
  const clonedBudget = await cloneRes.json();
  console.log(`✓ Presupuesto duplicado: "${clonedBudget.name}" en mes ${clonedBudget.month}`);
  console.log(`- Categorías intactas: ${clonedBudget.categories.length}`);
  console.log(`- Total presupuestado: ₡${clonedBudget.totalBudgeted.toLocaleString('es-CR')}`);
  console.log(`- Gastado real en mes nuevo: ₡${clonedBudget.totalSpent} (Debe ser 0)`);
  console.log(`- Colaboradores conservados: ${clonedBudget.sharedWith.map(s => s.email).join(', ')}`);

  if (clonedBudget.totalSpent !== 0) {
    throw new Error('FALLA: El presupuesto duplicado debe iniciar con gastos en 0');
  }
  if (!clonedBudget.sharedWith.some(s => s.email === bobEmail)) {
    throw new Error('FALLA: El presupuesto duplicado no conservó los colaboradores compartidos');
  }
  console.log('✅ ÉXITO: Duplicación conserva estructura y colaboradores con gastos en ₡0.');

  // 8. Bob o Alice eliminan el gasto del historial
  console.log('\n8. Eliminando el gasto por error...');
  const delRes = await fetch(`${BASE_URL}/vouchers/${expenseItem.id}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${tokenB}` }
  });
  const delData = await delRes.json();
  console.log('✓ Respuesta de eliminación:', delData);

  // Verificar que el presupuesto se actualizó a 0
  const postDelRes = await fetch(`${BASE_URL}/budgets?month=2026-09`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const postDelBudgets = await postDelRes.json();
  const postDelView = postDelBudgets.budgets.find(b => b.id === budget.id);
  console.log(`- Total gastado después de eliminar: ₡${postDelView.totalSpent}`);
  if (postDelView.totalSpent !== 0) {
    throw new Error('FALLA: El gasto eliminado aún sigue sumando al total.');
  }
  console.log('✅ ÉXITO: Gasto eliminado correctamente y balance recalculado a ₡0.');

  console.log('\n🎉 ¡TODAS LAS VERIFICACIONES COMPLETADAS CON ÉXITO!');
}

runVerification().catch(err => {
  console.error('\n❌ ERROR DURANTE LA VERIFICACIÓN:', err);
  process.exit(1);
});
