import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccount, createPaymentRequest } from '../src/stellar.js';

test('creates a valid payment request', () => {
  const { publicKey } = createAccount();
  const r = createPaymentRequest({ destination: publicKey, amount: '2.5', memo: 'order-1' });
  assert.equal(r.amount, '2.5000000');
  assert.equal(r.asset, 'XLM');
  assert.equal(r.network, 'testnet');
});

test('rejects invalid destination, amount and long memo', () => {
  const { publicKey } = createAccount();
  assert.throws(() => createPaymentRequest({ destination: 'nope', amount: 1 }));
  assert.throws(() => createPaymentRequest({ destination: publicKey, amount: 0 }));
  assert.throws(() => createPaymentRequest({ destination: publicKey, amount: 1, memo: 'x'.repeat(29) }));
});
