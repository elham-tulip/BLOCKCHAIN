# Give2Learn Smart Contracts

Solidity smart contract suite for Give2Learn, tested with **Hardhat** and designed for **Ethereum Sepolia**.

## Security & Design Rules

- **No personal data on-chain:** Student names, IDs, emails, and supporting documents remain strictly off-chain in Supabase. Campaigns link to Supabase using a `bytes32 externalRefHash` (e.g. `keccak256` of the Supabase UUID).
- **No on-chain FX rate:** ETB fundraising targets remain off-chain in Supabase. Donations use Sepolia ETH only.
- **Role separation:**
  - `DEFAULT_ADMIN_ROLE` — emergency pause/unpause, role management, recipient wallet updates
  - `VERIFIER_ROLE` — create, verify, reject, pause, unpause, and complete campaigns (cannot withdraw)
  - `TREASURY_ROLE` — authorize withdrawals to the campaign's designated recipient wallet (cannot verify)
- **Defenses:** OpenZeppelin `AccessControl`, `ReentrancyGuard`, `Pausable`, Checks-Effects-Interactions withdrawal pattern, direct ETH transfer rejection (`receive`/`fallback` revert).
- **Mainnet blocked:** `scripts/deploy.ts` aborts if `chainId === 1`.

## Commands

```powershell
cd c:\Users\PC\give2learn\contracts
npm install
npm run compile
npm test
```

## Preparing for Sepolia Deployment (After Tests Pass)

1. Copy `.env.example` to `.env` (gitignored).
2. Add your Sepolia RPC URL (Alchemy/Infura) and a **dedicated testnet wallet** private key funded with Sepolia ETH from a faucet.
3. Optionally set separate `VERIFIER_ADDRESS` and `TREASURY_ADDRESS` wallets.
4. Run `npm run deploy:sepolia`.
5. Save the deployed contract address into `frontend/.env` as `VITE_CONTRACT_ADDRESS`.
