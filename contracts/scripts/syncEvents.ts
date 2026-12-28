import { ethers } from "hardhat";
import * as dotenv from "dotenv";

dotenv.config();

/**
 * Reliable, idempotent Sepolia -> Supabase event synchronization script.
 *
 * Usage (requires server-only env vars in contracts/.env — NEVER in frontend):
 *   SEPOLIA_RPC_URL=...
 *   CONTRACT_ADDRESS=0x...
 *   SUPABASE_URL=https://...
 *   SUPABASE_SERVICE_ROLE_KEY=...
 *
 * Run:
 *   npx hardhat run scripts/syncEvents.ts --network sepolia
 *
 * Guarantees:
 * - Reads from `indexer_checkpoints.last_indexed_block + 1` forward.
 * - Uses Supabase upsert with unique conflict `(chain_id, tx_hash, log_index)`
 *   so re-running or restarting NEVER creates duplicate donation/withdrawal rows.
 * - Updates `campaigns.total_donated_wei` and `campaigns.total_withdrawn_wei`
 *   from authoritative on-chain `getCampaign()` totals.
 */

const SEPOLIA_CHAIN_ID = 11155111;

async function supabaseRequest(
  baseUrl: string,
  serviceKey: string,
  path: string,
  init?: RequestInit,
) {
  const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Supabase REST ${res.status} on ${path}: ${body}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function main() {
  const contractAddress = process.env.CONTRACT_ADDRESS?.trim() || "";
  const supabaseUrl = process.env.SUPABASE_URL?.trim() || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";

  if (!contractAddress || !supabaseUrl || !serviceKey) {
    throw new Error(
      "Missing required env vars: CONTRACT_ADDRESS, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  const checkpointId = `give2learn-${SEPOLIA_CHAIN_ID}-${contractAddress.toLowerCase()}`;
  const checkpoints = (await supabaseRequest(
    supabaseUrl,
    serviceKey,
    `indexer_checkpoints?id=eq.${encodeURIComponent(checkpointId)}&select=last_indexed_block`,
  )) as Array<{ last_indexed_block: number }>;

  const startBlock =
    checkpoints.length > 0 ? Number(checkpoints[0].last_indexed_block) + 1 : 0;
  const latestBlock = await ethers.provider.getBlockNumber();

  if (startBlock > latestBlock) {
    console.log(`Already synced through block ${latestBlock}. Nothing to do.`);
    return;
  }

  console.log(`Syncing Give2Learn events from block ${startBlock} to ${latestBlock}...`);

  const contract = await ethers.getContractAt("Give2Learn", contractAddress);

  // Load Supabase campaign mapping: onchain_campaign_id -> UUID
  const campaigns = (await supabaseRequest(
    supabaseUrl,
    serviceKey,
    `campaigns?onchain_campaign_id=not.is.null&select=id,onchain_campaign_id`,
  )) as Array<{ id: string; onchain_campaign_id: number }>;

  const campaignMap = new Map<number, string>();
  for (const c of campaigns) {
    campaignMap.set(Number(c.onchain_campaign_id), c.id);
  }

  const touchedCampaignIds = new Set<number>();

  // 1. Index DonationReceived events
  const donationLogs = await contract.queryFilter(
    contract.filters.DonationReceived(),
    startBlock,
    latestBlock,
  );

  for (const log of donationLogs) {
    if (!("args" in log)) continue;
    const onchainId = Number(log.args.campaignId);
    const supabaseCampaignId = campaignMap.get(onchainId);
    if (!supabaseCampaignId) continue;

    const timestampIso = new Date(Number(log.args.timestamp) * 1000).toISOString();

    await supabaseRequest(
      supabaseUrl,
      serviceKey,
      `donations?on_conflict=chain_id,tx_hash,log_index`,
      {
        method: "POST",
        headers: { Prefer: "resolution=ignore-duplicates" },
        body: JSON.stringify({
          campaign_id: supabaseCampaignId,
          donor_wallet: String(log.args.donor),
          amount_wei: log.args.amount.toString(),
          chain_id: SEPOLIA_CHAIN_ID,
          tx_hash: log.transactionHash,
          log_index: log.index,
          block_number: log.blockNumber,
          block_timestamp: timestampIso,
          status: "confirmed",
        }),
      },
    );
    touchedCampaignIds.add(onchainId);
  }

  // 2. Index FundsWithdrawn events
  const withdrawalLogs = await contract.queryFilter(
    contract.filters.FundsWithdrawn(),
    startBlock,
    latestBlock,
  );

  for (const log of withdrawalLogs) {
    if (!("args" in log)) continue;
    const onchainId = Number(log.args.campaignId);
    const supabaseCampaignId = campaignMap.get(onchainId);
    if (!supabaseCampaignId) continue;

    const timestampIso = new Date(Number(log.args.timestamp) * 1000).toISOString();

    await supabaseRequest(
      supabaseUrl,
      serviceKey,
      `withdrawals?on_conflict=chain_id,tx_hash,log_index`,
      {
        method: "POST",
        headers: { Prefer: "resolution=ignore-duplicates" },
        body: JSON.stringify({
          campaign_id: supabaseCampaignId,
          recipient_wallet: String(log.args.recipient),
          amount_wei: log.args.amount.toString(),
          reason: String(log.args.reasonHash),
          chain_id: SEPOLIA_CHAIN_ID,
          tx_hash: log.transactionHash,
          log_index: log.index,
          block_number: log.blockNumber,
          block_timestamp: timestampIso,
          status: "confirmed",
        }),
      },
    );
    touchedCampaignIds.add(onchainId);
  }

  // 3. Reconcile authoritative on-chain totals for touched campaigns
  for (const onchainId of touchedCampaignIds) {
    const supabaseCampaignId = campaignMap.get(onchainId);
    if (!supabaseCampaignId) continue;
    const onchain = await contract.getCampaign(BigInt(onchainId));
    await supabaseRequest(supabaseUrl, serviceKey, `campaigns?id=eq.${supabaseCampaignId}`, {
      method: "PATCH",
      body: JSON.stringify({
        total_donated_wei: onchain.totalDonated.toString(),
        total_withdrawn_wei: onchain.totalWithdrawn.toString(),
      }),
    });
  }

  // 4. Advance checkpoint safely
  await supabaseRequest(supabaseUrl, serviceKey, `indexer_checkpoints?on_conflict=id`, {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({
      id: checkpointId,
      chain_id: SEPOLIA_CHAIN_ID,
      contract_address: contractAddress,
      last_indexed_block: latestBlock,
      updated_at: new Date().toISOString(),
    }),
  });

  console.log(
    `Sync complete: ${donationLogs.length} donations, ${withdrawalLogs.length} withdrawals indexed through block ${latestBlock}.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
