import assert from 'node:assert/strict';
import test from 'node:test';
import { afterExchange, afterTransfer, beforeExchange, displayAccount, exchangeAmount, payrollAmount } from '../mobile/mmb/account-balance.mjs';

test('exchange and payroll credits apply once and rewinding restores both balances', () => {
  const score = {};
  const heading = { setAttribute(name, value) { this[name] = value; } };
  const page = { querySelector: key => ({ '.mmb-score b': score, '.mmb-funds-total': heading })[key] };

  assert.equal(exchangeAmount, '4 000');
  assert.equal(payrollAmount, '380 000');
  for (const [state, points, rubles] of [
    [beforeExchange, '4 100', '1 570 880,95 ₽'],
    [afterExchange, '100', '1 574 880,95 ₽'],
    [afterTransfer, '100', '1 954 880,95 ₽'],
    [afterTransfer, '100', '1 954 880,95 ₽'],
    [afterExchange, '100', '1 574 880,95 ₽'],
    [beforeExchange, '4 100', '1 570 880,95 ₽'],
  ]) {
    displayAccount(page, state);
    assert.equal(score.textContent, points);
    assert.equal(heading.textContent.replaceAll('\u00a0', ' '), rubles);
    assert.equal(heading['aria-label'], heading.textContent);
  }
});
