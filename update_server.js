const fs = require('fs');
const path = require('path');

const serverFile = path.join(__dirname, 'server', 'index.js');
let code = fs.readFileSync(serverFile, 'utf8');

// computeEnrichedBudget
code = code.replace(/function computeEnrichedBudget\(budget\) \{/g, 'function computeEnrichedBudget(budget, userId) {');
code = code.replace(/const allVouchers = storage\.getVouchers\(\);/g, "const allVouchers = storage.getVouchers().filter(v => (v.userId || 'usr_kevin') === userId);");

// /api/budgets
code = code.replace(/const rawBudgets = storage\.getBudgetsByMonth\(month\);/g, 'const rawBudgets = storage.getBudgetsByMonth(month, req.user?.id);');
code = code.replace(/const enriched = rawBudgets\.map\(b => computeEnrichedBudget\(b\)\);/g, 'const enriched = rawBudgets.map(b => computeEnrichedBudget(b, req.user?.id));');
code = code.replace(/const activeId = storage\.getActiveBudgetId\(\);/g, 'const activeId = storage.getActiveBudgetId(req.user?.id);');

// /api/budgets/active
code = code.replace(/storage\.setActiveBudgetId\(budgetId\);/g, 'storage.setActiveBudgetId(req.user?.id, budgetId);');
code = code.replace(/activeBudgetId: storage\.getActiveBudgetId\(\)/g, 'activeBudgetId: storage.getActiveBudgetId(req.user?.id)');

// /api/budgets/:id
code = code.replace(/storage\.setActiveBudgetId\(raw\.id\);/g, 'storage.setActiveBudgetId(req.user?.id, raw.id);');
code = code.replace(/res\.json\(computeEnrichedBudget\(raw\)\);/g, 'res.json(computeEnrichedBudget(raw, req.user?.id));');

// /api/budgets (POST)
code = code.replace(/const created = storage\.createBudget\(req\.body\);/g, 'const created = storage.createBudget({ ...req.body, userId: req.user?.id });');
code = code.replace(/res\.json\(computeEnrichedBudget\(created\)\);/g, 'res.json(computeEnrichedBudget(created, req.user?.id));');

// /api/budgets/:id (PUT)
code = code.replace(/const updated = storage\.updateBudget\(req\.params\.id, req\.body\);/g, 'const updated = storage.updateBudget(req.params.id, req.body);');
code = code.replace(/res\.json\(computeEnrichedBudget\(updated\)\);/g, 'res.json(computeEnrichedBudget(updated, req.user?.id));');

// /api/budgets/:id (DELETE)
code = code.replace(/storage\.deleteBudget\(req\.params\.id\);/g, 'storage.deleteBudget(req.params.id, req.user?.id);');

// /api/budgets/:id/clone
code = code.replace(/const cloned = storage\.cloneBudget\(req\.params\.id, targetMonth, newName\);/g, 'const cloned = storage.cloneBudget(req.params.id, targetMonth, newName, req.user?.id);');
code = code.replace(/res\.json\(computeEnrichedBudget\(cloned\)\);/g, 'res.json(computeEnrichedBudget(cloned, req.user?.id));');

// Items and categories
code = code.replace(/res\.json\(computeEnrichedBudget\(storage\.getBudgetById\(req\.params\.id\)\)\);/g, 'res.json(computeEnrichedBudget(storage.getBudgetById(req.params.id), req.user?.id));');

// /api/vouchers
code = code.replace(/let vouchers = storage\.getVouchers\(\);/g, "let vouchers = storage.getVouchers().filter(v => (v.userId || 'usr_kevin') === req.user?.id);");

// /api/vouchers/manual
code = code.replace(/suggestedBudgetId: targetBudgetId \|\| storage\.getActiveBudgetId\(\)/g, 'suggestedBudgetId: targetBudgetId || storage.getActiveBudgetId(req.user?.id)');
code = code.replace(/\}\);(\s*res\.json\(voucher\);)/g, '}, req.user?.id);$1');

// /api/vouchers/demo-seed
code = code.replace(/const activeBudgetId = storage\.getActiveBudgetId\(\);/g, 'const activeBudgetId = storage.getActiveBudgetId(req.user?.id);');
code = code.replace(/\}\);(\s*if \(v\) added\.push\(v\);)/g, '}, req.user?.id);$1');

// Webhook Apple Pay
code = code.replace(/status: 'pending'\s*\}\);/g, "status: 'pending'\n    }, 'usr_kevin');");

// Register endpoint (inject after login)
const registerCode = `
app.post('/api/auth/register', (req, res) => {
  const { email, pin, name } = req.body;
  if (!email || !pin) {
    return res.status(400).json({ error: 'Correo y PIN son requeridos' });
  }
  const cleanEmail = email.toLowerCase().trim();
  let user = storage.getUserByEmail(cleanEmail);
  if (user) {
    return res.status(400).json({ error: 'El correo ya está registrado' });
  }
  
  user = {
    id: 'usr_' + Date.now().toString(36),
    name: name || email.split('@')[0],
    email: cleanEmail,
    pin: pin.toString().trim(),
    role: 'user',
    activeBudgetId: null
  };
  storage.saveUser(user);
  
  storage.setActiveSessionUserId(user.id);
  res.json({ success: true, user });
});
`;
code = code.replace(/app\.post\('\/api\/auth\/login', \(req, res\) => \{[\s\S]*?\}\);/g, match => match + '\n' + registerCode);

fs.writeFileSync(serverFile, code, 'utf8');
console.log('Server updated!');
