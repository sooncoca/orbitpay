import * as StellarSdk from '@stellar/stellar-sdk';

export const HORIZON_URL = process.env.STELLAR_HORIZON_URL || 'https://horizon-testnet.stellar.org';
export const NETWORK_PASSPHRASE = StellarSdk.Networks.TESTNET;
export const server = new StellarSdk.Horizon.Server(HORIZON_URL);

export function createAccount() {
  const kp = StellarSdk.Keypair.random();
  return { publicKey: kp.publicKey(), secret: kp.secret() };
}

export async function fundWithFriendbot(publicKey) {
  const res = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(publicKey)}`);
  if (!res.ok) throw new Error(`Friendbot failed: ${res.status} ${await res.text()}`);
  return res.json();
}

export async function getBalances(publicKey) {
  const account = await server.loadAccount(publicKey);
  return account.balances.map(b => ({
    asset: b.asset_type === 'native' ? 'XLM' : `${b.asset_code}:${b.asset_issuer}`,
    balance: b.balance,
  }));
}

/** Create a shareable payment request. Memo is capped at 28 bytes by Stellar. */
export function createPaymentRequest({ destination, amount, memo = '', label = '' }) {
  if (!StellarSdk.StrKey.isValidEd25519PublicKey(destination)) throw new Error('Invalid Stellar destination address');
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt <= 0) throw new Error('Amount must be a positive number');
  if (Buffer.byteLength(memo, 'utf8') > 28) throw new Error('Memo must be 28 bytes or less');
  const id = Buffer.from(`${destination}:${amt}:${memo}`).toString('base64url').slice(0, 22);
  return { id, destination, amount: amt.toFixed(7), asset: 'XLM', memo, label, network: 'testnet', createdAt: new Date().toISOString() };
}

export async function sendPayment({ secret, destination, amount, memo = '' }) {
  const source = StellarSdk.Keypair.fromSecret(secret);
  const account = await server.loadAccount(source.publicKey());
  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(StellarSdk.Operation.payment({ destination, asset: StellarSdk.Asset.native(), amount: Number(amount).toFixed(7) }))
    .addMemo(memo ? StellarSdk.Memo.text(memo) : StellarSdk.Memo.none())
    .setTimeout(180)
    .build();
  tx.sign(source);
  const result = await server.submitTransaction(tx);
  return { hash: result.hash, ledger: result.ledger, successful: result.successful };
}

/** Verify a transaction hash against an expected payment request. */
export async function verifyPayment(hash, expected = {}) {
  const tx = await server.transactions().transaction(hash).call();
  const ops = await server.operations().forTransaction(hash).call();
  const payment = ops.records.find(o => o.type === 'payment');
  if (!payment) return { hash, successful: tx.successful, matched: false, reason: 'No payment operation in transaction' };
  const checks = {
    successful: tx.successful === true,
    destination: !expected.destination || payment.to === expected.destination,
    amount: !expected.amount || Number(payment.amount) === Number(expected.amount),
    memo: !expected.memo || tx.memo === expected.memo,
    asset: payment.asset_type === 'native',
  };
  return {
    hash, successful: tx.successful, ledger: tx.ledger, createdAt: tx.created_at,
    from: payment.from, to: payment.to, amount: payment.amount, asset: 'XLM', memo: tx.memo || '',
    checks, matched: Object.values(checks).every(Boolean),
    explorer: `https://stellar.expert/explorer/testnet/tx/${hash}`,
  };
}
