import re
import os

filepath = os.path.join(os.path.dirname(__file__), 'server', 'index.js')
with open(filepath, 'r') as f:
    code = f.read()

# computeEnrichedBudget
code = re.sub(r'function computeEnrichedBudget\(budget\) \{', 'function computeEnrichedBudget(budget, userId) {', code)
code = re.sub(r'const allVouchers = storage\.getVouchers\(\);', "const allVouchers = storage.getVouchers().filter(v => (v.userId || 'usr_kevin') === userId);", code)

# /api/budgets
code = re.sub(r'const rawBudgets = storage\.getBudgetsByMonth\(month\);', 'const rawBudgets = storage.getBudgetsByMonth(month, req.user?.id);', code)
code = re.sub(r'const enriched = rawBudgets\.map\(b => computeEnrichedBudget\(b\)\);', 'const enriched = rawBudgets.map(b => computeEnrichedBudget(b, req.user?.id));', code)
code = re.sub(r'const activeId = storage\.getActiveBudgetId\(\);', 'const activeId = storage.getActiveBudgetId(req.user?.id);', code)

# /api/budgets/active
code = re.sub(r'storage\.setActiveBudgetId\(budgetId\);', 'storage.setActiveBudgetId(req.user?.id, budgetId);', code)
code = re.sub(r'activeBudgetId: storage\.getActiveBudgetId\(\)', 'activeBudgetId: storage.getActiveBudgetId(req.user?.id)', code)

# /api/budgets/:id
code = re.sub(r'storage\.setActiveBudgetId\(raw\.id\);', 'storage.setActiveBudgetId(req.user?.id, raw.id);', code)
code = re.sub(r'res\.json\(computeEnrichedBudget\(raw\)\);', 'res.json(computeEnrichedBudget(raw, req.user?.id));', code)

# /api/budgets (POST)
code = re.sub(r'const created = storage\.createBudget\(req\.body\);', 'const created = storage.createBudget({ ...req.body, userId: req.user?.id });', code)
code = re.sub(r'res\.json\(computeEnrichedBudget\(created\)\);', 'res.json(computeEnrichedBudget(created, req.user?.id));', code)

# /api/budgets/:id (PUT)
code = re.sub(r'const updated = storage\.updateBudget\(req\.params\.id, req\.body\);', 'const updated = storage.updateBudget(req.params.id, req.body);', code)
code = re.sub(r'res\.json\(computeEnrichedBudget\(updated\)\);', 'res.json(computeEnrichedBudget(updated, req.user?.id));', code)

# /api/budgets/:id (DELETE)
code = re.sub(r'storage\.deleteBudget\(req\.params\.id\);', 'storage.deleteBudget(req.params.id, req.user?.id);', code)

# /api/budgets/:id/clone
code = re.sub(r'const cloned = storage\.cloneBudget\(req\.params\.id, targetMonth, newName\);', 'const cloned = storage.cloneBudget(req.params.id, targetMonth, newName, req.user?.id);', code)
code = re.sub(r'res\.json\(computeEnrichedBudget\(cloned\)\);', 'res.json(computeEnrichedBudget(cloned, req.user?.id));', code)

# Items and categories
code = re.sub(r'res\.json\(computeEnrichedBudget\(storage\.getBudgetById\(req\.params\.id\)\)\);', 'res.json(computeEnrichedBudget(storage.getBudgetById(req.params.id), req.user?.id));', code)

# /api/vouchers
code = re.sub(r'let vouchers = storage\.getVouchers\(\);', "let vouchers = storage.getVouchers().filter(v => (v.userId || 'usr_kevin') === req.user?.id);", code)

# /api/vouchers/manual
code = re.sub(r'suggestedBudgetId: targetBudgetId \|\| storage\.getActiveBudgetId\(\)', 'suggestedBudgetId: targetBudgetId || storage.getActiveBudgetId(req.user?.id)', code)
code = re.sub(r'\}\);\s*res\.json\(voucher\);', '}, req.user?.id);\n    res.json(voucher);', code)

# /api/vouchers/demo-seed
code = re.sub(r'const activeBudgetId = storage\.getActiveBudgetId\(\);', 'const activeBudgetId = storage.getActiveBudgetId(req.user?.id);', code)
code = re.sub(r'\}\);\s*if \(v\) added\.push\(v\);', '}, req.user?.id);\n      if (v) added.push(v);', code)

# Webhook Apple Pay
code = re.sub(r"status: 'pending'\s*\}\);", "status: 'pending'\n    }, 'usr_kevin');", code)


register_code = """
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
"""
def repl(match):
    return match.group(0) + '\n' + register_code

code = re.sub(r"app\.post\('/api/auth/login', \(req, res\) => \{[\s\S]*?\}\);", repl, code)

with open(filepath, 'w') as f:
    f.write(code)

print("Updated server/index.js")
