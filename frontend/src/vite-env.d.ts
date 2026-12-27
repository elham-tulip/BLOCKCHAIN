/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_SEPOLIA_CHAIN_ID?: string;
  readonly VITE_CONTRACT_ADDRESS?: string;
  readonly VITE_ETHERSCAN_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
