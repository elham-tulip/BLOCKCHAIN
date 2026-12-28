import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import {
  SEPOLIA_CHAIN_ID,
  getEtherscanAddressUrl,
  getEtherscanTxUrl,
} from '../../lib/blockchain/config';
import {
  detectMetaMaskProvider,
  formatEthAmount,
  parseBlockchainError,
  readOnChainCampaign,
  submitDonation,
  validateDonationAmountEth,
} from '../../lib/blockchain/give2learnService';
import type { TxLifecycleStatus } from '../../lib/blockchain/types';
import { formatShortAddress } from '../../lib/format';
import { Badge } from '../ui/Badge';

interface DonationPanelProps {
  campaignTitle: string;
  campaignSlug?: string;
  /** Real on-chain campaign ID (only set once created & approved on Sepolia). */
  onchainCampaignId?: number;
  /** Off-chain admin verification status. */
  isAdminVerified: boolean;
  /** Fallback display value when contract/on-chain ID is not yet linked. */
  fallbackReceivedEth?: string;
}

export function DonationPanel({
  campaignTitle,
  campaignSlug,
  onchainCampaignId,
  isAdminVerified,
  fallbackReceivedEth = '0.0000',
}: DonationPanelProps) {
  const {
    hasMetaMask,
    isConnected,
    isConnecting,
    isSwitchingNetwork,
    address,
    chainId,
    isOnSepolia,
    balanceFormatted,
    contractAddress,
    isContractConfigured,
    error: walletError,
    connect,
    disconnect,
    switchToSepolia,
    refreshBalance,
    recordDonationTx,
    updateDonationTx,
  } = useWallet();

  const [amountInput, setAmountInput] = useState('0.01');
  const [txStatus, setTxStatus] = useState<TxLifecycleStatus>('idle');
  const [txHash, setTxHash] = useState<string | null>(null);
  const [txError, setTxError] = useState<string | null>(null);
  const [liveOnChainEth, setLiveOnChainEth] = useState<string | null>(null);
  const [refreshingCampaign, setRefreshingCampaign] = useState(false);

  const hasLiveCampaign =
    isContractConfigured && typeof onchainCampaignId === 'number' && onchainCampaignId > 0;

  const refreshOnChainState = async () => {
    const provider = detectMetaMaskProvider();
    if (!provider || !hasLiveCampaign || !onchainCampaignId || !contractAddress) return;
    setRefreshingCampaign(true);
    try {
      const info = await readOnChainCampaign(provider, onchainCampaignId, contractAddress);
      setLiveOnChainEth(formatEthAmount(info.totalDonatedWei, 4));
    } catch {
      // Non-fatal: keep last known display
    } finally {
      setRefreshingCampaign(false);
    }
  };

  const handleDonate = async (e: FormEvent) => {
    e.preventDefault();
    setTxError(null);
    setTxHash(null);

    if (!isAdminVerified) {
      setTxError('Only administrator-approved campaigns can accept donations.');
      return;
    }

    if (!hasLiveCampaign || !onchainCampaignId) {
      setTxError(
        'This campaign is not yet linked to a deployed Sepolia smart contract campaign ID.',
      );
      return;
    }

    const provider = detectMetaMaskProvider();
    if (!provider || !address) {
      setTxError('Connect MetaMask before donating.');
      return;
    }

    if (!isOnSepolia) {
      setTxError(`Please switch MetaMask to Ethereum Sepolia (chain ID ${SEPOLIA_CHAIN_ID}).`);
      return;
    }

    const validation = validateDonationAmountEth(amountInput);
    if (!validation.valid) {
      setTxError(validation.error);
      return;
    }

    try {
      setTxStatus('awaiting_signature');
      const submitted = await submitDonation(
        provider,
        onchainCampaignId,
        amountInput.trim(),
        contractAddress,
      );

      setTxHash(submitted.txHash);
      setTxStatus('pending');

      recordDonationTx({
        txHash: submitted.txHash,
        campaignId: onchainCampaignId,
        campaignTitle,
        campaignSlug,
        donorAddress: address,
        amountEth: amountInput.trim(),
        status: 'pending',
        timestampIso: new Date().toISOString(),
      });

      const receipt = await submitted.waitForConfirmation();

      if (receipt && receipt.status === 1) {
        setTxStatus('confirmed');
        updateDonationTx(submitted.txHash, {
          status: 'confirmed',
          blockNumber: receipt.blockNumber,
        });
        await Promise.all([refreshBalance(), refreshOnChainState()]);
      } else {
        const failureMsg = 'Transaction reverted on Ethereum Sepolia.';
        setTxStatus('failed');
        setTxError(failureMsg);
        updateDonationTx(submitted.txHash, {
          status: 'failed',
          errorMessage: failureMsg,
        });
      }
    } catch (err) {
      const msg = parseBlockchainError(err);
      setTxStatus('failed');
      setTxError(msg);
      if (txHash) {
        updateDonationTx(txHash, {
          status: 'failed',
          errorMessage: msg,
        });
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Live / fallback received balance */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
            On-Chain Testnet Received
          </p>
          <p className="mt-1 text-lg font-semibold text-forest">
            {liveOnChainEth ?? fallbackReceivedEth} Sepolia ETH
          </p>
        </div>
        {hasLiveCampaign && isOnSepolia && (
          <button
            type="button"
            onClick={() => void refreshOnChainState()}
            disabled={refreshingCampaign}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-beige text-charcoal-muted hover:bg-ivory hover:text-forest"
            title="Refresh on-chain balance"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshingCampaign ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {/* Wallet status box */}
      <div className="rounded-md border border-beige bg-ivory p-3.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-charcoal">Donor Wallet (No Account Needed)</span>
          <Badge tone={isConnected ? (isOnSepolia ? 'sage' : 'gold') : 'neutral'}>
            {isConnected ? (isOnSepolia ? 'Sepolia' : `Chain ${chainId ?? '?'}`) : 'Disconnected'}
          </Badge>
        </div>

        {isConnected && address ? (
          <div className="mt-2 space-y-1.5 text-charcoal-muted">
            <div className="flex items-center justify-between gap-2">
              <a
                href={getEtherscanAddressUrl(address)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-forest hover:underline"
              >
                {formatShortAddress(address)}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              <span className="font-medium text-charcoal">
                {balanceFormatted !== null ? `${balanceFormatted} ETH` : '—'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {!isOnSepolia && (
                <button
                  type="button"
                  onClick={() => void switchToSepolia()}
                  disabled={isSwitchingNetwork}
                  className="btn-gold px-2.5 py-1 text-xs"
                >
                  {isSwitchingNetwork ? 'Switching…' : 'Switch to Sepolia'}
                </button>
              )}
              <button
                type="button"
                onClick={disconnect}
                className="font-medium text-charcoal-subtle hover:text-charcoal hover:underline"
              >
                Disconnect
              </button>
            </div>
          </div>
        ) : hasMetaMask ? (
          <div className="mt-2.5">
            <button
              type="button"
              onClick={() => void connect()}
              disabled={isConnecting}
              className="btn-secondary w-full py-2 text-xs"
            >
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              {isConnecting ? 'Connecting MetaMask…' : 'Connect MetaMask'}
            </button>
          </div>
        ) : (
          <p className="mt-2 leading-relaxed text-charcoal-subtle">
            MetaMask is not installed in this browser.{' '}
            <a
              href="https://metamask.io/download/"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-forest underline"
            >
              Install MetaMask
            </a>{' '}
            to donate Sepolia ETH.
          </p>
        )}
      </div>

      {/* Contract deployment guard notice */}
      {!hasLiveCampaign && (
        <div className="rounded-md border border-gold/40 bg-gold-soft/60 p-3 text-xs leading-relaxed text-charcoal">
          <p className="font-semibold">Not Yet Live On-Chain</p>
          <p className="mt-1 text-charcoal-muted">
            {!isContractConfigured
              ? 'The Give2Learn smart contract has not been deployed to Sepolia yet (VITE_CONTRACT_ADDRESS is empty). No real or fake donations can be submitted.'
              : 'This sample preview campaign is not linked to an approved on-chain campaign ID yet.'}
          </p>
        </div>
      )}

      {/* Donation form */}
      <form onSubmit={(e) => void handleDonate(e)} className="space-y-3">
        <div>
          <label
            htmlFor="donation-amount-eth"
            className="block text-xs font-semibold uppercase tracking-wider text-charcoal-subtle"
          >
            Amount (Sepolia ETH)
          </label>
          <input
            id="donation-amount-eth"
            type="text"
            inputMode="decimal"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            disabled={!hasLiveCampaign || txStatus === 'awaiting_signature' || txStatus === 'pending'}
            placeholder="0.01"
            className="mt-1.5 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
          <p className="mt-1 text-[11px] leading-relaxed text-charcoal-subtle">
            Testnet Sepolia ETH only — no real money value, no invented ETB conversion.
          </p>
        </div>

        <button
          type="submit"
          disabled={
            !hasLiveCampaign ||
            !isConnected ||
            !isOnSepolia ||
            txStatus === 'awaiting_signature' ||
            txStatus === 'pending'
          }
          className="btn-primary w-full"
        >
          {txStatus === 'awaiting_signature' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Confirm in MetaMask…
            </>
          ) : txStatus === 'pending' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Waiting for Sepolia confirmation…
            </>
          ) : (
            <>
              <Wallet className="h-4 w-4" aria-hidden="true" />
              Donate Sepolia ETH
            </>
          )}
        </button>
      </form>

      {/* Transaction state feedback */}
      {txStatus === 'pending' && txHash && (
        <div className="rounded-md border border-sage-border bg-sage-soft/70 p-3 text-xs text-forest-dark">
          <p className="font-semibold">Transaction Submitted (Pending)</p>
          <a
            href={getEtherscanTxUrl(txHash)}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1 font-mono underline"
          >
            {formatShortAddress(txHash)}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      )}

      {txStatus === 'confirmed' && txHash && (
        <div className="rounded-md border border-sage-border bg-sage-soft p-3 text-xs text-forest-dark">
          <p className="flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Donation Confirmed on Sepolia!
          </p>
          <a
            href={getEtherscanTxUrl(txHash)}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1 font-mono underline"
          >
            View on Sepolia Etherscan ({formatShortAddress(txHash)})
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      )}

      {(txError || walletError) && (
        <div
          role="alert"
          className="rounded-md border border-gold/60 bg-gold-soft px-3 py-2.5 text-xs text-charcoal"
        >
          <p className="flex items-start gap-1.5">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-dark" aria-hidden="true" />
            <span>{txError ?? walletError}</span>
          </p>
          {txHash && txStatus === 'failed' && (
            <a
              href={getEtherscanTxUrl(txHash)}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 font-mono text-forest underline"
            >
              Inspect failed tx on Etherscan
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
