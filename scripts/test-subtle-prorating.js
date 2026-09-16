import http from 'http';
import { generateSessionToken } from '../server/security.js';
import { storage } from '../server/storage.js';

function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, body });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function run() {
  console.log('Testing categories and subcategories daily allowance...');

  const user = storage.getUserById('usr_kevin') || { id: 'usr_kevin', email: 'k25daniel@gmail.com', name: 'Kevin Bagnarello' };
  const token = generateSessionToken(user);

  const headers = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };

  const res = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/budgets',
    method: 'GET',
    headers
  });

  const budgets = Array.isArray(res.data) ? res.data : (res.data?.budgets || []);
  if (res.status !== 200 || !Array.isArray(budgets)) {
    console.error('Failed to get budgets:', res);
    process.exit(1);
  }

  console.log(`Found ${budgets.length} budgets.`);
  for (const b of budgets) {
    console.log(`\nBudget: "${b.name}" (${b.month || 'no-month'})`);
    console.log(`  daysInMonth: ${b.daysInMonth}, currentDay: ${b.currentDay}, daysRemaining: ${b.daysRemaining}`);
    console.log(`  Total Budgeted: ${b.totalBudgeted}, Spent: ${b.totalSpent}, Remaining: ${b.remaining}`);
    console.log(`  Budget Daily Allowance: ${b.dailyAllowance}`);

    for (const cat of b.categories || []) {
      console.log(`  -> Category: "${cat.name}"`);
      console.log(`     Budgeted: ${cat.totalBudgeted}, Spent: ${cat.totalSpent}, Remaining: ${cat.remaining}`);
      console.log(`     Daily Allowance: ${cat.dailyAllowance} (daysRemaining: ${cat.daysRemaining})`);

      if (b.daysRemaining > 0 && cat.remaining > 0) {
        const expectedCat = Math.round((cat.remaining / b.daysRemaining) * 100) / 100;
        if (cat.dailyAllowance !== expectedCat) {
          throw new Error(`Mismatch in cat dailyAllowance! Got ${cat.dailyAllowance}, expected ${expectedCat}`);
        }
      } else {
        if (cat.dailyAllowance !== 0) {
          throw new Error(`Expected 0 cat dailyAllowance for non-positive remaining, got ${cat.dailyAllowance}`);
        }
      }

      for (const item of cat.items || []) {
        console.log(`       -> Subcat: "${item.name}" (nature: ${item.nature})`);
        console.log(`          Budgeted: ${item.budgeted}, Spent: ${item.spent}, Remaining: ${item.remaining}`);
        console.log(`          Daily Allowance: ${item.dailyAllowance}`);

        if (b.daysRemaining > 0 && item.remaining > 0) {
          const expected = Math.round((item.remaining / b.daysRemaining) * 100) / 100;
          if (item.dailyAllowance !== expected) {
            throw new Error(`Mismatch in item dailyAllowance! Got ${item.dailyAllowance}, expected ${expected}`);
          }
        } else {
          if (item.dailyAllowance !== 0) {
            throw new Error(`Expected 0 dailyAllowance for non-positive remaining, got ${item.dailyAllowance}`);
          }
        }
      }
    }
  }

  console.log('\nAll assertions passed successfully! Prorrateo calculation is mathematically exact.');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
