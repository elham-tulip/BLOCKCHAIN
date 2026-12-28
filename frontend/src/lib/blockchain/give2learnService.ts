import {
  BrowserProvider,
  Contract,
  Interface,
  formatEther,
  keccak256,
  parseEther,
  toUtf8Bytes,
  type TransactionReceipt,
  type TransactionResponse,
} from 'ethers';
import {
  CONTRACT_ADDRESS,
  buildSepoliaAddParams,
  isSepoliaChain,
} from './config';
import { GIVE2LEARN_ABI, ONCHAIN_CAMPAIGN_STATUS } from './give2learnAbi';
import type { Eip1193Provider, OnChainCampaignInfo } from './types';

export interface AmountValidationResult {
  valid: boolean;
  wei: bigint | null;
  error: string | null;
}

export function detectMetaMaskProvider(): Eip1193Provider | null {
  if (typeof window === 'undefined') return null;
  const eth = window.ethereum;
  if (!eth || typeof eth.request !== 'function') return null;
  return eth;
}

export function formatEthAmount(wei: bigint, decimals = 4): string {
  const raw = formatEther(wei);
  const [whole, frac = ''] = raw.split('.');
  if (decimals <= 0) return whole;
  const padded = frac.slice(0, decimals).padEnd(decimals, '0');
  return `${whole}.${padded}`;
}

export function validateDonationAmountEth(rawInput: string): AmountValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, wei: null, error: 'Enter a donation amount in Sepolia ETH.' };
  }

  if (!/^\d+(\.\d{1,18})?$/.test(trimmed)) {
    return {
      valid: false,
      wei: null,
      error: 'Enter a valid positive number (up to 18 decimal places).',
    };
  }

  try {
    const wei = parseEther(trimmed);
    if (wei <= 0n) {
      return { valid: false, wei: null, error: 'Donation amount must be greater than 0 ETH.' };
    }
    return { valid: true, wei, error: null };
  } catch {
    return { valid: false, wei: null, error: 'Invalid Sepolia ETH amount.' };
  }
}

export function parseBlockchainError(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    const err = error as {
      code?: number | string;
      shortMessage?: string;
      message?: string;
      reason?: string;
      info?: { error?: { code?: number } };
    };

    const code = err.code ?? err.info?.error?.code;

    if (code === 4001 || code === 'ACTION_REJECTED') {
      return 'Transaction or wallet request was rejected in MetaMask.';
    }
    if (code === -32002) {
      return 'A MetaMask request is already pending. Open MetaMask to review it.';
    }
    if (code === 'INSUFFICIENT_FUNDS') {
      return 'Insufficient Sepolia ETH balance to cover the donation and gas fee.';
    }
    if (code === 'CALL_EXCEPTION') {
      const msg = (err.reason || err.shortMessage || err.message || '').toLowerCase();
      if (msg.includes('invalidcampaignstatus')) {
        return 'This campaign is not currently approved to receive donations on-chain.';
      }
      if (msg.includes('campaignnotfound')) {
        return 'This campaign was not found on the deployed Give2Learn contract.';
      }
      if (msg.includes('enforcedpause')) {
        return 'Donations are temporarily paused by the platform administrator.';
      }
      if (msg.includes('invalidamount')) {
        return 'Donation amount must be greater than zero.';
      }
      return err.reason || err.shortMessage || 'Smart contract rejected the transaction.';
    }

    if (typeof err.shortMessage === 'string' && err.shortMessage.trim()) {
      return err.shortMessage;
    }
    if (typeof err.message === 'string' && err.message.trim()) {
      return err.message;
    }
  }

  return 'An unexpected wallet or blockchain error occurred.';
}

export async function requestWalletAccounts(provider: Eip1193Provider): Promise<string[]> {
  const result = await provider.request({ method: 'eth_requestAccounts' });
  return Array.isArray(result)
    ? result.filter((item): item is string => typeof item === 'string')
    : [];
}

export async function getConnectedAccounts(provider: Eip1193Provider): Promise<string[]> {
  const result = await provider.request({ method: 'eth_accounts' });
  return Array.isArray(result)
    ? result.filter((item): item is string => typeof item === 'string')
    : [];
}

export async function getChainId(provider: Eip1193Provider): Promise<number | null> {
  const result = await provider.request({ method: 'eth_chainId' });
  if (typeof result === 'string') {
    const parsed = Number.parseInt(result, 16);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export async function getWalletBalanceWei(
  provider: Eip1193Provider,
  address: string,
): Promise<bigint> {
  const browserProvider = new BrowserProvider(provider);
  return browserProvider.getBalance(address);
}

/**
 * Safely switches MetaMask to Ethereum Sepolia (chain ID 11155111).
 * If Sepolia is not yet registered in the wallet (error 4902), offers to add it.
 */
export async function switchOrAddSepoliaNetwork(provider: Eip1193Provider): Promise<void> {
  const params = buildSepoliaAddParams();
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: params.chainId }],
    });
  } catch (err) {
    const code = (err as { code?: number })?.code;
    if (code === 4902) {
      await provider.request({
        method: 'wallet_addEthereumChain',
        params: [params],
      });
      return;
    }
    throw err;
  }
}

export async function readOnChainCampaign(
  provider: Eip1193Provider,
  campaignId: number,
  contractAddress: string | null = CONTRACT_ADDRESS,
): Promise<OnChainCampaignInfo> {
  if (!contractAddress) {
    throw new Error('Give2Learn smart contract address is not configured.');
  }

  const browserProvider = new BrowserProvider(provider);
  const contract = new Contract(contractAddress, GIVE2LEARN_ABI, browserProvider);

  const raw = await contract.getCampaign(BigInt(campaignId));
  const totalDonatedWei = BigInt(raw.totalDonated);
  const totalWithdrawnWei = BigInt(raw.totalWithdrawn);

  return {
    id: Number(raw.id),
    externalRefHash: String(raw.externalRefHash),
    campaignType: Number(raw.campaignType),
    status: Number(raw.status) as OnChainCampaignInfo['status'],
    recipient: String(raw.recipient),
    totalDonatedWei,
    totalWithdrawnWei,
    balanceWei: totalDonatedWei - totalWithdrawnWei,
    createdAt: Number(raw.createdAt),
    verifiedAt: Number(raw.verifiedAt),
  };
}

export interface SubmittedDonation {
  txHash: string;
  waitForConfirmation: () => Promise<TransactionReceipt | null>;
}

/**
 * Submits a real Sepolia ETH donation to `Give2Learn.donate(campaignId)`.
 * Enforces configured contract address, Sepolia chain ID, valid amount, and
 * Approved on-chain status before sending the transaction.
 */
export async function submitDonation(
  provider: Eip1193Provider,
  campaignId: number,
  amountEth: string,
  contractAddress: string | null = CONTRACT_ADDRESS,
): Promise<SubmittedDonation> {
  if (!contractAddress) {
    throw new Error(
      'The Give2Learn smart contract is not deployed or VITE_CONTRACT_ADDRESS is not set.',
    );
  }

  const currentChainId = await getChainId(provider);
  if (!isSepoliaChain(currentChainId)) {
    throw new Error('Please switch MetaMask to Ethereum Sepolia before donating.');
  }

  const validation = validateDonationAmountEth(amountEth);
  if (!validation.valid || validation.wei === null) {
    throw new Error(validation.error ?? 'Invalid donation amount.');
  }

  // Verify on-chain campaign exists and is Approved before prompting for ETH transfer.
  const onChain = await readOnChainCampaign(provider, campaignId, contractAddress);
  if (onChain.status !== ONCHAIN_CAMPAIGN_STATUS.Approved) {
    throw new Error('This campaign is not currently approved to receive donations on-chain.');
  }

  const browserProvider = new BrowserProvider(provider);
  const signer = await browserProvider.getSigner();
  const contract = new Contract(contractAddress, GIVE2LEARN_ABI, signer);

  const tx: TransactionResponse = await contract.donate(BigInt(campaignId), {
    value: validation.wei,
  });

  return {
    txHash: tx.hash,
    waitForConfirmation: () => tx.wait(),
  };
}

/**
 * Deterministic non-PII hash linking an off-chain Supabase campaign UUID to Give2Learn.sol.
 */
export function computeExternalRefHash(supabaseCampaignId: string): string {
  return keccak256(toUtf8Bytes(supabaseCampaignId.trim()));
}

/**
 * Admin/Verifier on-chain action: creates a campaign in Pending status and returns
 * the emitted on-chain campaignId from the CampaignCreated event log.
 */
export async function createCampaignOnChain(
  provider: Eip1193Provider,
  params: {
    supabaseCampaignId: string;
    campaignType: 'individual' | 'university';
    recipientWallet: string;
  },
  contractAddress: string | null = CONTRACT_ADDRESS,
): Promise<{ txHash: string; onchainCampaignId: number }> {
  if (!contractAddress) {
    throw new Error('VITE_CONTRACT_ADDRESS is not configured.');
  }

  const currentChainId = await getChainId(provider);
  if (!isSepoliaChain(currentChainId)) {
    throw new Error('Switch MetaMask to Ethereum Sepolia before creating a campaign on-chain.');
  }

  const browserProvider = new BrowserProvider(provider);
  const signer = await browserProvider.getSigner();
  const contract = new Contract(contractAddress, GIVE2LEARN_ABI, signer);

  const externalRefHash = computeExternalRefHash(params.supabaseCampaignId);
  const typeEnum = params.campaignType === 'university' ? 1 : 0;

  const tx: TransactionResponse = await contract.createCampaign(
    externalRefHash,
    typeEnum,
    params.recipientWallet.trim(),
  );
  const receipt = await tx.wait();
  if (!receipt || receipt.status !== 1) {
    throw new Error('On-chain campaign creation reverted.');
  }

  const iface = new Interface(GIVE2LEARN_ABI);
  for (const log of receipt.logs) {
    try {
      const parsed = iface.parseLog({ topics: [...log.topics], data: log.data });
      if (parsed?.name === 'CampaignCreated') {
        return {
          txHash: tx.hash,
          onchainCampaignId: Number(parsed.args.campaignId),
        };
      }
    } catch {
      // Ignore unrelated logs
    }
  }

  throw new Error('Transaction confirmed, but CampaignCreated event was not found.');
}

/**
 * Admin/Verifier on-chain action: approves a Pending campaign so it accepts donations.
 */
export async function verifyCampaignOnChain(
  provider: Eip1193Provider,
  onchainCampaignId: number,
  contractAddress: string | null = CONTRACT_ADDRESS,
): Promise<{ txHash: string }> {
  if (!contractAddress) {
    throw new Error('VITE_CONTRACT_ADDRESS is not configured.');
  }

  const currentChainId = await getChainId(provider);
  if (!isSepoliaChain(currentChainId)) {
    throw new Error('Switch MetaMask to Ethereum Sepolia before verifying a campaign on-chain.');
  }

  const browserProvider = new BrowserProvider(provider);
  const signer = await browserProvider.getSigner();
  const contract = new Contract(contractAddress, GIVE2LEARN_ABI, signer);

  const tx: TransactionResponse = await contract.verifyCampaign(BigInt(onchainCampaignId));
  const receipt = await tx.wait();
  if (!receipt || receipt.status !== 1) {
    throw new Error('On-chain campaign verification reverted.');
  }

  return { txHash: tx.hash };
}
