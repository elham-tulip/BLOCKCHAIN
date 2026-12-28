# Give2Learn

**Give Hope. Support Students. Build Trust.**

Give2Learn is a student charity platform built to connect donors with university students and campus-wide initiatives in Ethiopia.

**Live Website:** [https://blockchain-eight-roan.vercel.app](https://blockchain-eight-roan.vercel.app)  
**GitHub Repository:** [https://github.com/elham-tulip/BLOCKCHAIN](https://github.com/elham-tulip/BLOCKCHAIN)

---

## Why Give2Learn?

Many capable university students in Ethiopia struggle to cover everyday academic costs like textbooks, meals, housing, and transportation. At the same time, people who want to help often hesitate because they cannot easily tell whether a request is genuine or how funds are handled.

Give2Learn solves this by bringing together two layers of trust:
1. **Real human review** — Administrators verify student applications privately using Supabase before a campaign can go live.
2. **Public blockchain records** — Approved donations and withdrawals are handled through a Solidity smart contract on the Ethereum Sepolia testnet so anyone can verify the transaction history.

> **Important note:** Right now, Give2Learn runs on the **Ethereum Sepolia testnet** using test ETH (no real money). Campaign goals are written in **Ethiopian Birr (ETB)** for practical planning, and we never show fake exchange rates or invented donation numbers.

---

## Who Uses It?

### Students
- Create an account and sign in securely (passwords are hashed automatically by Supabase Auth).
- Submit assistance applications for books, food, housing, transportation, emergencies, or other student needs.
- Set a goal in **ETB** and explain their situation in their own words.
- Upload supporting documents safely to **private** storage (`PDF`, `JPEG`, `PNG`, or `WebP`, up to `10 MB`).
- Follow review progress, read admin feedback, get notifications, and view their approved campaigns.

### Donors & Visitors
- **No account required.** Anyone can browse approved campaigns and check the public transparency ledger right away.
- Search and filter between **Individual Student** and **University-Wide** campaigns.
- Connect **MetaMask** on Ethereum Sepolia, view your wallet balance, and track transaction status (`pending`, `confirmed`, or `failed`) with direct **Sepolia Etherscan** links.

### Administrators
- Admin accounts are assigned directly in the database by the project owner (there is no public admin signup).
- Review student applications and view supporting documents securely via short-lived signed links.
- Approve campaigns, reject them, or ask students for more details—with every decision logged.
- Create **university-wide campaigns** with clear notes explaining how the funds are managed.
- **Separate safety controls:** Verifying campaigns (`VERIFIER_ROLE`) and authorizing withdrawals (`TREASURY_ROLE`) are kept as two different permissions.

---

## How the Project Is Built

| Part | What We Used |
| --- | --- |
| **Website (Frontend)** | React, TypeScript, Vite, Tailwind CSS, React Router, Ethers.js v6 (hosted on Vercel) |
| **Database, Auth & Files** | Supabase PostgreSQL, Supabase Auth, Private Storage, Row Level Security (RLS) |
| **Smart Contract** | Solidity (`0.8.24`), OpenZeppelin v5, Hardhat |
| **Network & Wallet** | Ethereum Sepolia testnet (chain ID `11155111`) and MetaMask |

### Folder Overview

```text
give2learn/
├── frontend/     # The web app (pages, MetaMask wallet, student & admin portals)
├── contracts/    # Solidity smart contract, automated tests, deploy & sync scripts
├── supabase/     # SQL setup for tables, security rules, private bucket & admin role
└── docs/         # Step-by-step Supabase setup guide
```

---

## Privacy & Security

- **No personal data on the blockchain:** Student names, emails, and documents stay off-chain in Supabase. Campaigns link to the blockchain only with a hashed reference ID.
- **Private student files:** Uploaded documents are never public. Only the student who uploaded them and authorized admins can open them with temporary signed links.
- **Protected accounts & roles:** Normal signups always start as `student`, and database rules stop users from giving themselves admin rights.
- **Hardened smart contract:** Uses OpenZeppelin `AccessControl`, `ReentrancyGuard`, and `Pausable`, rejects random direct ETH transfers, and blocks accidental mainnet deployment.
- **Safe secrets:** Real API keys, passwords, and private keys are never committed to GitHub or exposed in the browser.

---

## Running It Locally

### 1. Set up Supabase
Run these SQL files in order inside your Supabase **SQL Editor**:
1. `supabase/migrations/001_schema.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_storage_buckets.sql`
4. `supabase/migrations/004_auth_trigger.sql`

To promote an admin account, create the user in **Authentication → Users** first, then run `supabase/sql/promote_admin.sql` with that email. Full details are in [docs/phase-3-supabase-setup.md](docs/phase-3-supabase-setup.md).

### 2. Start the Website

```bash
cd frontend
npm install
cp .env.example .env
```

Add your public Supabase values (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`) to `frontend/.env`, then run:

```bash
npm run dev
```

Open `http://localhost:5173`. To check types and build for production:

```bash
npm run typecheck
npm run build
```

### 3. Run the Smart Contract Tests

```bash
cd contracts
npm install
npx hardhat compile
npx hardhat test
```

**Latest test result:** **12 passing, 0 failing**

The tests verify role separation, campaign creation and approval, valid and invalid donations, treasury-only withdrawals, paused campaigns, reentrancy attack protection, and emergency pause controls.

---

## Environment Variables (Placeholders Only)

**Frontend (`frontend/.env`)** — safe public values only:
- `VITE_SUPABASE_URL` — Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Your Supabase publishable/anon key
- `VITE_SEPOLIA_CHAIN_ID` — `11155111`
- `VITE_CONTRACT_ADDRESS` — Deployed `Give2Learn.sol` address on Sepolia
- `VITE_ETHERSCAN_BASE_URL` — `https://sepolia.etherscan.io`

**Smart Contracts (`contracts/.env`)** — keep private, never put in `frontend/`:
- `SEPOLIA_RPC_URL` — Sepolia RPC endpoint (Alchemy or Infura)
- `DEPLOYER_PRIVATE_KEY` — Dedicated **testnet-only** wallet key
- `VERIFIER_ADDRESS` — Optional separate wallet for campaign verification
- `TREASURY_ADDRESS` — Optional separate wallet for withdrawal approval
- `ETHERSCAN_API_KEY` — Optional key for verifying the contract on Sepolia Etherscan
- `CONTRACT_ADDRESS` — Deployed contract address (used by `scripts/syncEvents.ts`)
- `SUPABASE_URL` — Supabase URL (used by `scripts/syncEvents.ts`)
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only key (never expose in frontend code)

---

## License

Give2Learn — Educational Web3 student charity platform.
