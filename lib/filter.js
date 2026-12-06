// This app does not handle billing or insurance. Matching notices are dropped
// before the AI or the screen sees them. Keep the patterns specific: a word such
// as "balance" alone also appears in medical notices.
const BILLING = /\b(bill|bills|billed|billing|invoices?|payments?|co-?pays?|deductible|insurance|insurer|amount (due|owed)|(outstanding|account|unpaid) balance|balance (due|owed)|past due|you owe|(account|billing) statement|financial assistance)\b|\$\s?\d/i;

function isBilling(item) {
  return BILLING.test(`${item.from || ''} ${item.text || ''}`);
}

module.exports = { isBilling };
