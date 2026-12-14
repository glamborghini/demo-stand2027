import assert from 'node:assert/strict';
import test from 'node:test';
import { balanceRows, connectedBalance, openingCompanies } from '../mobile/ksb/accounts.mjs';

test('the chat and connected dashboard preview the same accounts in desktop order', () => {
  assert.deepEqual(balanceRows.slice(0, 6).map(({ bank, digits }) => [bank, digits]), [
    ['alfa', '5250'], ['alfa', '1376'], ['vtb', '7184'], ['vtb', '9036'],
    ['sber', '8902'], ['sber', '1154'],
  ]);
  assert.equal(balanceRows.length, 20);
  assert.equal(new Set(balanceRows.map(row => row.digits)).size, balanceRows.length);
  assert.equal(connectedBalance, 7_695_071_030);
  assert.deepEqual(openingCompanies.map(company => company.balance),
    balanceRows.filter(row => row.bank === 'alfa').map(row => row.balance));
});
