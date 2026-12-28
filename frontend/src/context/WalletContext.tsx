import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { CONTRACT_ADDRESS, isContractConfigured, isSepoliaChain } from '../lib/blockchain/config';
import {
  detectMetaMaskProvider,
  formatEthAmount,
  getChainId,
  getConnectedAccounts,
  getWalletBalanceWei,
  parseBlockchainError,
  requestWalletAccounts,
  switchOrAddSepoliaNetwork,
} from '../lib/blockchain/give2learnService';
import type { DonationTxRecord } from '../lib/blockchain/types';

const DISCONNECTED_STORAGE_KEY = 'give2learn-wallet-disconnected';

interface WalletContextValue {
  hasMetaMask: boolean;
  isConnected: boolean;
  isConnecting: boolean;
  isSwitchingNetwork: boolean;
  address: string | null;
  chainId: number | null;
  isOnSepolia: boolean;
  balanceWei: bigint | null;
  balanceFormatted: string | null;
  contractAddress: string | null;
  isContractConfigured: boolean;
  error: string | null;
  donationHistory: DonationTxRecord[];
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToSepolia: () => Promise<boolean>;
  refreshBalance: () => Promise<void>;
  recordDonationTx: (record: DonationTxRecord) => void;
  updateDonationTx: (txHash: string, updates: Partial<DonationTxRecord>) => void;
  clearError: () => void;
}

const WalletContext = createContext<WalletContextValue | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [hasMetaMask, setHasMetaMask] = useState<boolean>(() => Boolean(detectMetaMaskProvider()));
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [balanceWei, setBalanceWei] = useState<bigint | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSwitchingNetwork, setIsSwitchingNetwork] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [donationHistory, setDonationHistory] = useState<DonationTxRecord[]>([]);

  const isConnected = Boolean(address);
  const isOnSepolia = isSepoliaChain(chainId);

  const loadBalance = useCallback(async (targetAddress: string, targetChainId: number | null) => {
    const provider = detectMetaMaskProvider();
    if (!provider || !isSepoliaChain(targetChainId)) {
      setBalanceWei(null);
      return;
    }

    try {
      const wei = await getWalletBalanceWei(provider, targetAddress);
      setBalanceWei(wei);
    } catch {
      setBalanceWei(null);
    }
  }, []);

  const refreshBalance = useCallback(async () => {
    if (!address) {
      setBalanceWei(null);
      return;
    }
    await loadBalance(address, chainId);
  }, [address, chainId, loadBalance]);

  useEffect(() => {
    const provider = detectMetaMaskProvider();
    setHasMetaMask(Boolean(provider));
    if (!provider) return;

    let mounted = true;

    const restoreIfAllowed = async () => {
      try {
        const manuallyDisconnected =
          typeof window !== 'undefined' &&
          window.localStorage.getItem(DISCONNECTED_STORAGE_KEY) === 'true';

        const currentChain = await getChainId(provider);
        if (!mounted) return;
        setChainId(currentChain);

        if (manuallyDisconnected) return;

        const accounts = await getConnectedAccounts(provider);
        if (!mounted) return;
        const first = accounts[0] ?? null;
        setAddress(first);
        if (first) {
          await loadBalance(first, currentChain);
        }
      } catch {
        // Silent restore failure — user can click Connect explicitly.
      }
    };

    void restoreIfAllowed();

    const handleAccountsChanged = (accountsArg: unknown) => {
      if (!mounted) return;
      const accounts = Array.isArray(accountsArg)
        ? accountsArg.filter((item): item is string => typeof item === 'string')
        : [];
      const nextAddress = accounts[0] ?? null;
      setAddress(nextAddress);
      setError(null);

      if (nextAddress) {
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(DISCONNECTED_STORAGE_KEY);
        }
        void getChainId(provider).then((currentChain) => {
          if (!mounted) return;
          setChainId(currentChain);
          void loadBalance(nextAddress, currentChain);
        });
      } else {
        setBalanceWei(null);
      }
    };

    const handleChainChanged = (chainIdHexArg: unknown) => {
      if (!mounted) return;
      const nextChainId =
        typeof chainIdHexArg === 'string' ? Number.parseInt(chainIdHexArg, 16) : null;
      const normalized =
        nextChainId !== null && Number.isFinite(nextChainId) ? nextChainId : null;
      setChainId(normalized);
      setError(null);

      void getConnectedAccounts(provider).then((accounts) => {
        if (!mounted) return;
        const active = accounts[0] ?? null;
        if (active) {
          setAddress(active);
          void loadBalance(active, normalized);
        } else {
          setBalanceWei(null);
        }
      });
    };

    provider.on?.('accountsChanged', handleAccountsChanged);
    provider.on?.('chainChanged', handleChainChanged);

    return () => {
      mounted = false;
      provider.removeListener?.('accountsChanged', handleAccountsChanged);
      provider.removeListener?.('chainChanged', handleChainChanged);
    };
  }, [loadBalance]);

  const connect = useCallback(async () => {
    const provider = detectMetaMaskProvider();
    if (!provider) {
      setError('MetaMask was not detected. Install the MetaMask browser extension to connect.');
      return;
    }

    setError(null);
    setIsConnecting(true);

    try {
      const accounts = await requestWalletAccounts(provider);
      const selected = accounts[0] ?? null;
      if (!selected) {
        setError('No wallet account was selected in MetaMask.');
        return;
      }

      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(DISCONNECTED_STORAGE_KEY);
      }

      const currentChain = await getChainId(provider);
      setAddress(selected);
      setChainId(currentChain);
      await loadBalance(selected, currentChain);
    } catch (err) {
      setError(parseBlockchainError(err));
    } finally {
      setIsConnecting(false);
    }
  }, [loadBalance]);

  const disconnect = useCallback(() => {
    setAddress(null);
    setBalanceWei(null);
    setError(null);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DISCONNECTED_STORAGE_KEY, 'true');
    }
  }, []);

  const switchToSepolia = useCallback(async (): Promise<boolean> => {
    const provider = detectMetaMaskProvider();
    if (!provider) {
      setError('MetaMask was not detected.');
      return false;
    }

    setError(null);
    setIsSwitchingNetwork(true);

    try {
      await switchOrAddSepoliaNetwork(provider);
      const updatedChain = await getChainId(provider);
      setChainId(updatedChain);
      if (address) {
        await loadBalance(address, updatedChain);
      }
      return isSepoliaChain(updatedChain);
    } catch (err) {
      setError(parseBlockchainError(err));
      return false;
    } finally {
      setIsSwitchingNetwork(false);
    }
  }, [address, loadBalance]);

  const recordDonationTx = useCallback((record: DonationTxRecord) => {
    setDonationHistory((prev) => [
      record,
      ...prev.filter((item) => item.txHash !== record.txHash),
    ]);
  }, []);

  const updateDonationTx = useCallback((txHash: string, updates: Partial<DonationTxRecord>) => {
    setDonationHistory((prev) =>
      prev.map((item) => (item.txHash === txHash ? { ...item, ...updates } : item)),
    );
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const balanceFormatted = balanceWei !== null ? formatEthAmount(balanceWei, 4) : null;

  return (
    <WalletContext.Provider
      value={{
        hasMetaMask,
        isConnected,
        isConnecting,
        isSwitchingNetwork,
        address,
        chainId,
        isOnSepolia,
        balanceWei,
        balanceFormatted,
        contractAddress: CONTRACT_ADDRESS,
        isContractConfigured,
        error,
        donationHistory,
        connect,
        disconnect,
        switchToSepolia,
        refreshBalance,
        recordDonationTx,
        updateDonationTx,
        clearError,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error('useWallet must be used inside a WalletProvider.');
  }
  return ctx;
}
