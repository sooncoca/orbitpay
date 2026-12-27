import http from 'node:http';
import { createPaymentRequest, verifyPayment, getBalances } from './stellar.js';

const requests = new Map();
const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, { 'content-type': type });
  res.end(type === 'application/json' ? JSON.stringify(body, null, 2) : body);
};
const readJson = req => new Promise((resolve, reject) => {
  let data = '';
  req.on('data', c => { data += c; if (data.length > 1e6) req.destroy(); });
  req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(e); } });
});

const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>OrbitPay — verifiable Stellar payment requests</title>
<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;line-height:1.55;color:#17202a}
.card{border:1px solid #d5dbdb;border-radius:14px;padding:20px;margin:18px 0}input,button{font:inherit;padding:10px;margin:4px 0;width:100%;box-sizing:border-box}
button{background:#0b5fff;color:#fff;border:0;border-radius:8px;cursor:pointer}pre{background:#f4f6f7;padding:14px;overflow:auto;border-radius:8px}
.badge{display:inline-block;background:#eaf2ff;color:#0b5fff;padding:2px 10px;border-radius:999px;font-size:.85em}</style></head>
<body><span class="badge">Stellar testnet</span><h1>OrbitPay</h1>
<p>Payment requests a small merchant or creator can share, and receipts anyone can verify on-chain — no account, no custody, no screenshot trust.</p>
<div class="card"><h2>1. Create a payment request</h2>
<input id="dest" placeholder="Destination Stellar address (G...)"><input id="amount" placeholder="Amount in XLM" type="number" step="any">
<input id="memo" placeholder="Memo / order id (max 28 bytes)"><button onclick="createReq()">Create request</button><pre id="out1"></pre></div>
<div class="card"><h2>2. Verify a payment</h2>
<input id="hash" placeholder="Transaction hash"><button onclick="verify()">Verify on Horizon</button><pre id="out2"></pre></div>
<script>
async function post(url,body){const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return r.json()}
async function createReq(){out1.textContent=JSON.stringify(await post('/api/requests',{destination:dest.value,amount:amount.value,memo:memo.value}),null,2)}
async function verify(){out2.textContent=JSON.stringify(await post('/api/verify',{hash:hash.value}),null,2)}
</script></body></html>`;

export const app = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/') return send(res, 200, page, 'text/html; charset=utf-8');
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true, network: 'testnet' });
    if (req.method === 'POST' && url.pathname === '/api/requests') {
      const body = await readJson(req);
      const request = createPaymentRequest(body);
      requests.set(request.id, request);
      return send(res, 201, request);
    }
    if (req.method === 'POST' && url.pathname === '/api/verify') {
      const { hash, expected } = await readJson(req);
      if (!/^[0-9a-f]{64}$/i.test(hash || '')) return send(res, 400, { error: 'hash must be 64 hex characters' });
      return send(res, 200, await verifyPayment(hash, expected || {}));
    }
    if (req.method === 'GET' && url.pathname.startsWith('/api/accounts/')) {
      const id = decodeURIComponent(url.pathname.split('/').pop());
      return send(res, 200, { account: id, balances: await getBalances(id) });
    }
    return send(res, 404, { error: 'not found' });
  } catch (e) {
    return send(res, 400, { error: e.message });
  }
});

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`OrbitPay listening on http://localhost:${port}`));
}
