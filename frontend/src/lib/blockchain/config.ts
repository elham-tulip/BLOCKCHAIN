const DEFAULT_SEPOLIA_CHAIN_ID = 11155111;
const DEFAULT_ETHERSCAN_BASE_URL = 'https://sepolia.etherscan.io';
const ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;

function parseChainId(raw: string | undefined): number {
  const parsed = Number(raw?.trim());
  if (Number.isInteger(parsed) && parsed > 0) {
    return parsed;
  }
  return DEFAULT_SEPOLIA_CHAIN_ID;
}

const env =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env
    : ({} as Record<string, string | undefined>);

export const SEPOLIA_CHAIN_ID = parseChainId(env.VITE_SEPOLIA_CHAIN_ID);
export const SEPOLIA_CHAIN_ID_HEX = `0x${SEPOLIA_CHAIN_ID.toString(16)}`;
export const ETHERSCAN_BASE_URL = (
  env.VITE_ETHERSCAN_BASE_URL?.trim() || DEFAULT_ETHERSCAN_BASE_URL
).replace(/\/+$/, '');

const rawContractAddress = env.VITE_CONTRACT_ADDRESS?.trim() ?? '';

/**
 * Valid Ethereum address only when explicitly provided in `frontend/.env`.
 * We never invent or hardcode a fake contract address.
 */
export const CONTRACT_ADDRESS: string | null = ADDRESS_REGEX.test(rawContractAddress)
  ? rawContractAddress
  : null;

export const isContractConfigured = Boolean(CONTRACT_ADDRESS);

export function isValidEthereumAddress(address: string | null | undefined): boolean {
  return typeof address === 'string' && ADDRESS_REGEX.test(address.trim());
}

export function isSepoliaChain(chainId: number | null | undefined): boolean {
  return chainId === SEPOLIA_CHAIN_ID;
}

export function buildSepoliaAddParams() {
  return {
    chainId: SEPOLIA_CHAIN_ID_HEX,
    chainName: 'Ethereum Sepolia',
    nativeCurrency: {
      name: 'Sepolia Ether',
      symbol: 'ETH',
      decimals: 18,
    },
    rpcUrls: ['https://rpc.sepolia.org'],
    blockExplorerUrls: [ETHERSCAN_BASE_URL],
  };
}

export function getEtherscanTxUrl(txHash: string, baseUrl = ETHERSCAN_BASE_URL): string {
  return `${baseUrl.replace(/\/+$/, '')}/tx/${txHash}`;
}

export function getEtherscanAddressUrl(address: string, baseUrl = ETHERSCAN_BASE_URL): string {
  return `${baseUrl.replace(/\/+$/, '')}/address/${address}`;
}
