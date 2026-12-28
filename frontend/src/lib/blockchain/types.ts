import type { OnChainCampaignStatusCode } from './give2learnAbi';

export interface Eip1193RequestArgs {
  method: string;
  params?: unknown[] | Record<string, unknown>;
}

export interface Eip1193Provider {
  isMetaMask?: boolean;
  request: (args: Eip1193RequestArgs) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
}

export type TxLifecycleStatus =
  | 'idle'
  | 'awaiting_signature'
  | 'pending'
  | 'confirmed'
  | 'failed';

export interface DonationTxRecord {
  txHash: string;
  campaignId: number;
  campaignTitle: string;
  campaignSlug?: string;
  donorAddress: string;
  amountEth: string;
  status: Exclude<TxLifecycleStatus, 'idle' | 'awaiting_signature'>;
  timestampIso: string;
  blockNumber?: number;
  errorMessage?: string;
}

export interface OnChainCampaignInfo {
  id: number;
  externalRefHash: string;
  campaignType: number;
  status: OnChainCampaignStatusCode;
  recipient: string;
  totalDonatedWei: bigint;
  totalWithdrawnWei: bigint;
  balanceWei: bigint;
  createdAt: number;
  verifiedAt: number;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}
