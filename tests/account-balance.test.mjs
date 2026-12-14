import assert from 'node:assert/strict';
import test from 'node:test';
import { afterExchange, beforeExchange, displayAccount, exchangeAmount } from '../mobile/mmb/account-balance.mjs';

test('a completed exchange credits rubles once and rewinding restores both balances', () => {
  const score = {};
  const heading = { setAttribute(name, value) { this[name] = value; } };
  const page = { querySelector: key => ({ '.mmb-score b': score, '.mmb-funds-total': heading })[key] };

  assert.equal(exchangeAmount, '4 000');
  for (const [state, points, rubles] of [
    [beforeExchange, '12 000', '1 570 880,95 ₽'],
    [afterExchange, '8 000', '1 574 880,95 ₽'],
    [afterExchange, '8 000', '1 574 880,95 ₽'],
    [beforeExchange, '12 000', '1 570 880,95 ₽'],
  ]) {
    displayAccount(page, state);
    assert.equal(score.textContent, points);
    assert.equal(heading.textContent.replaceAll('\u00a0', ' '), rubles);
    assert.equal(heading['aria-label'], heading.textContent);
  }
});
