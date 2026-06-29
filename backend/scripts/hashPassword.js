#!/usr/bin/env node
/**
 * Helper: print a bcrypt hash for any password so you can paste it
 * into seed.sql (or use it in an UPDATE statement).
 *
 *   node scripts/hashPassword.js "Demo@1234"
 */
const bcrypt = require('bcryptjs');

const pwd = process.argv[2];
if (!pwd) {
  console.error('Usage: node scripts/hashPassword.js <password>');
  process.exit(1);
}

const hash = bcrypt.hashSync(pwd, 10);
console.log(hash);
