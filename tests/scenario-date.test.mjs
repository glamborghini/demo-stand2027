import assert from 'node:assert/strict';
import test from 'node:test';

let ScenarioDate;
globalThis.HTMLElement = class {};
globalThis.customElements = { define(_, component) { ScenarioDate = component; } };
const { formatScenarioDate } = await import('../mobile/mmb/scenario-date.mjs');
delete globalThis.HTMLElement;
delete globalThis.customElements;

test('labels agree across New Year and show the year of an earlier operation', () => {
  const local = new Date(2027, 0, 1, 0, 3);
  assert.equal(formatScenarioDate('today', local), '1 января');
  assert.match(formatScenarioDate('prior-operations', local), /^26 декабря 2026/);
  assert.equal(formatScenarioDate('current-month-in', local), 'январе');
  assert.equal(formatScenarioDate('previous-month', local), 'декабрь');
  assert.equal(formatScenarioDate('loan-issued', local), '03.01.2025');
  assert.equal(formatScenarioDate('clock', local), '00:03');
});

test('upcoming payments keep their order and use local calendar days', () => {
  for (const [day, tax, contribution] of [
    [28, '28.12.2026', '03.01.2027'],
    [29, '28.01.2027', '03.02.2027'],
  ]) {
    const date = new Date(2026, 11, day);
    assert.equal(formatScenarioDate('tax-due', date), tax);
    assert.equal(formatScenarioDate('contribution-due', date), contribution);
  }
  assert.equal(formatScenarioDate('prior-operations', new Date(2028, 2, 6)), '29 февраля');
});

test('visible labels cross midnight and replayed pages use the new device date', t => {
  const now = new Date(2026, 11, 31, 23, 59, 59, 990);
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: now.getTime() });
  const date = new ScenarioDate();
  date.getAttribute = () => 'today';
  date.connectedCallback();
  assert.equal(date.textContent, '31 декабря');
  t.mock.timers.tick(10);
  assert.equal(date.textContent, '1 января');
  date.disconnectedCallback();
  t.mock.timers.tick(86400_000);
  assert.equal(date.textContent, '1 января');
  date.connectedCallback();
  assert.equal(date.textContent, '2 января');
  date.disconnectedCallback();
});
