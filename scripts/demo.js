// End-to-end testnet demo: fund two fresh accounts, create a request,
// pay it, then verify the receipt against the request. Secrets are never printed.
import { createAccount, fundWithFriendbot, createPaymentRequest, sendPayment, verifyPayment, getBalances } from '../src/stellar.js';

const merchant = createAccount();
const customer = createAccount();
console.log('Funding merchant and customer on testnet...');
await fundWithFriendbot(merchant.publicKey);
await fundWithFriendbot(customer.publicKey);

const request = createPaymentRequest({
  destination: merchant.publicKey, amount: '2.5', memo: 'orbitpay-order-001', label: 'Demo order',
});
console.log('Payment request:', JSON.stringify(request, null, 2));

const payment = await sendPayment({
  secret: customer.secret, destination: request.destination, amount: request.amount, memo: request.memo,
});
console.log('Payment submitted:', payment);

const receipt = await verifyPayment(payment.hash, request);
console.log('Verified receipt:', JSON.stringify(receipt, null, 2));
console.log('Merchant balances:', await getBalances(merchant.publicKey));
if (!receipt.matched) { console.error('Receipt did not match request'); process.exit(1); }
console.log('DEMO OK — tx hash:', payment.hash);
