// OrbitPay Guard core — pure, testable logic. No keys, no signing, ever.
export const NETWORKS = {
  testnet: { horizon: "https://horizon-testnet.stellar.org", passphrase: "Test SDF Network ; September 2015" },
  public: { horizon: "https://horizon.stellar.org", passphrase: "Public Global Stellar Network ; September 2015" },
};
const ACCOUNT_RE = /^G[A-Z2-7]{55}$/;
export const isAccountId = (s) => ACCOUNT_RE.test(String(s || "").trim());

export function validateRequest({ destination, amount, asset = "XLM", memo = "" }) {
  const errors = [], warnings = [];
  if (!isAccountId(destination)) errors.push("Destination is not a valid Stellar account ID (G…, 56 chars).");
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt <= 0) errors.push("Amount must be a positive number.");
  if (amt > 0 && amt < 0.0000001) errors.push("Amount is below one stroop (0.0000001).");
  if (!/^[A-Za-z0-9]{1,12}$/.test(asset)) errors.push("Asset code must be 1–12 alphanumeric characters.");
  if (new TextEncoder().encode(memo).length > 28) errors.push("Memo exceeds Stellar's 28-byte text memo limit.");
  if (!memo) warnings.push("No memo: exchanges and anchors often require one to credit the right user.");
  return { ok: errors.length === 0, errors, warnings };
}

// SEP-7 payment URI (web+stellar:pay) — wallets open this and the user signs there.
export function sep7PayUri({ destination, amount, asset = "XLM", issuer = "", memo = "", network = "testnet" }) {
  const p = new URLSearchParams({ destination, amount: String(amount) });
  if (asset !== "XLM") { p.set("asset_code", asset); if (issuer) p.set("asset_issuer", issuer); }
  if (memo) { p.set("memo", memo); p.set("memo_type", "MEMO_TEXT"); }
  if (network === "testnet") p.set("network_passphrase", NETWORKS.testnet.passphrase);
  return `web+stellar:pay?${p.toString()}`;
}

// Destination readiness from a Horizon account record (or null when 404).
export function assessDestination(account, asset = "XLM", issuer = "") {
  if (!account) return { ready: false, level: "blocked", reasons: ["Account does not exist on this network yet — it needs funding (≥1 XLM base reserve) before it can receive."] };
  const reasons = [];
  if (asset !== "XLM") {
    const line = (account.balances || []).find(b => b.asset_code === asset && (!issuer || b.asset_issuer === issuer));
    if (!line) return { ready: false, level: "blocked", reasons: [`No ${asset} trustline — the payment would fail. Ask the receiver to add the trustline first.`] };
    if (line.is_authorized === false) return { ready: false, level: "blocked", reasons: [`${asset} trustline exists but is not authorized by the issuer.`] };
    reasons.push(`${asset} trustline present, balance ${line.balance}.`);
  } else {
    const xlm = (account.balances || []).find(b => b.asset_type === "native");
    reasons.push(`Account funded, XLM balance ${xlm ? xlm.balance : "0"}.`);
  }
  if (account.flags?.auth_required) reasons.push("Issuer requires authorization for trustlines (auth_required).");
  return { ready: true, level: "ok", reasons };
}

// Human receipt from a Horizon transaction record.
export function summarizeTx(tx) {
  if (!tx) return null;
  return {
    hash: tx.hash, successful: !!tx.successful, ledger: tx.ledger,
    createdAt: tx.created_at, feeStroops: tx.fee_charged ?? tx.max_fee,
    operations: tx.operation_count, memo: tx.memo || null,
    verdict: tx.successful ? "Settled on-chain." : "Failed on-chain — no funds moved.",
  };
}

export async function horizonGet(network, path, fetchFn = fetch) {
  const res = await fetchFn(`${NETWORKS[network].horizon}${path}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Horizon ${res.status}`);
  return res.json();
}
