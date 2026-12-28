# Give2Learn

**Give Hope. Support Students. Build Trust.**

**Live Website:** [https://blockchain-eight-roan.vercel.app](https://blockchain-eight-roan.vercel.app)  
**Repository:** [https://github.com/elham-tulip/BLOCKCHAIN](https://github.com/elham-tulip/BLOCKCHAIN)  
**Smart Contract (Ethereum Sepolia):** *Pending deployment*

---

## Overview

Give2Learn is a transparent Web3 student charity platform that connects donors with university students and university-wide student support initiatives in Ethiopia.

The platform combines **off-chain human verification** (powered by Supabase) with **on-chain financial transparency** (powered by Solidity smart contracts on the Ethereum Sepolia testnet). Personal student data and supporting documents are kept strictly private and are never written to the blockchain.

> **Testnet Notice:** Donations on Give2Learn currently use **Ethereum Sepolia test ETH** only. Sepolia ETH has **no real-world monetary value**. Campaign fundraising targets are written in **Ethiopian Birr (ETB)** for local planning, with no fabricated ETB-to-ETH exchange rate.

---

## Target Users & Core Features

### 1. Students
- Register and sign in securely using Supabase Auth (passwords are hashed automatically by Supabase Auth; public signup always assigns the `student` role).
- Create, save as draft, edit, submit, and resubmit assistance applications across categories:
  - Education & Materials
  - Food & Basic Necessities
  - Accommodation
  - Transportation
  - Emergency Assistance
  - Other Student Needs
- Specify fundraising targets in **ETB** and explain their circumstances.
- Upload supporting documents (`PDF`, `JPEG`, `PNG`, `WebP`, max `10 MB`) to a **private** Supabase Storage bucket (`student-documents`).
- Track review statuses, administrator feedback, notifications, and approved campaigns.

### 2. Donors & Public Visitors
- **No account required** to browse approved campaigns, inspect the transparency ledger, or connect a wallet.
- Search and filter campaigns by type (Individual Student or University-Wide) and category.
- Connect **MetaMask** and switch/add **Ethereum Sepolia** (chain ID `11155111`) directly from the UI.
- View connected wallet address, Sepolia ETH balance, transaction lifecycle states (`pending`, `confirmed`, `failed`), transaction hashes, and **Sepolia Etherscan** links.

### 3. Platform Administrators
- Administrator accounts are created securely by the project owner directly in the database (never via public registration).
- Review student applications and inspect private supporting documents via short-lived signed URLs.
- Approve (automatically creating a verified individual campaign), request additional information, or reject applications with feedback and notifications.
- Create and manage **university-wide campaigns** with documented fund-management governance notes.
- Publish and verify approved campaigns on the `Give2Learn.sol` smart contract (`createCampaign` + `verifyCampaign`) and link their `onchain_campaign_id` in Supabase.
- Review immutable `audit_logs`.
- **Separation of controls:** Campaign verification (`VERIFIER_ROLE` / `can_verify_campaigns`) and fund withdrawal authorization (`TREASURY_ROLE` / `can_authorize_withdrawals`) are kept strictly separate.

### 4. Public Transparency Ledger
- Clearly separates **administrator-verified off-chain information** (Supabase PostgreSQL) from **blockchain-verified financial records** (Ethereum Sepolia).
- Displays approved campaign targets in ETB, indexed donation and withdrawal totals in Sepolia ETH, wallet addresses, block numbers, and Sepolia Etherscan links.
- Never displays fabricated transaction histories or invented impact totals.

---

## Architecture & Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, React Router, Ethers.js v6 (deployed on **Vercel**) |
| **Database, Auth & Storage** | **Supabase** PostgreSQL, Supabase Auth, private Storage bucket (`student-documents`), Row Level Security (RLS) |
| **Smart Contracts** | Solidity (`0.8.24`), OpenZeppelin Contracts v5 (`AccessControl`, `ReentrancyGuard`, `Pausable`), Hardhat |
| **Blockchain Network** | Ethereum Sepolia testnet (chain ID `11155111`) |
| **Wallet Integration** | MetaMask + Ethers.js v6 |

### Project Structure

```text
give2learn/
├── frontend/                   # React + TypeScript + Vite web application (Vercel)
│   ├── public/images/          # Campus & student photography
│   ├── src/
│   │   ├── components/         # Layout, UI primitives, ProtectedRoute, DonationPanel
│   │   ├── context/            # AuthContext (Supabase) & WalletContext (MetaMask/Ethers)
│   │   ├── data/               # Labeled preview fallback campaigns
│   │   ├── lib/
│   │   │   ├── blockchain/     # Contract ABI, Sepolia config, Ethers.js v6 service
│   │   │   ├── services/       # Student, admin, and public Supabase services
│   │   │   ├── format.ts
│   │   │   └── supabase.ts
│   │   ├── pages/              # Public, Student, Donor, and Admin pages
│   │   └── types/              # TypeScript interfaces
│   ├── tests/                  # Blockchain config & validation unit tests
│   └── vercel.json             # SPA routing & security headers
├── contracts/                  # Solidity smart contract & Hardhat test suite
│   ├── contracts/
│   │   ├── Give2Learn.sol      # Core donation, verification & withdrawal contract
│   │   └── mocks/              # Test-only reentrancy attack mock
│   ├── scripts/
│   │   ├── deploy.ts           # Safe Sepolia deployment script (blocks mainnet)
│   │   └── syncEvents.ts       # Idempotent Sepolia → Supabase event indexer
│   └── test/
│       └── Give2Learn.test.ts  # Automated unit & security tests
├── supabase/
│   ├── migrations/
│   │   ├── 001_schema.sql      # Core tables, enums, constraints & indexes
│   │   ├── 002_rls_policies.sql# Row Level Security & privilege protection trigger
│   │   ├── 003_storage_buckets.sql # Private student-documents bucket & policies
│   │   └── 004_auth_trigger.sql# Safe profile creation trigger (locks role = 'student')
│   └── sql/
│       └── promote_admin.sql   # Owner-only script to promote an admin account
└── docs/
    └── phase-3-supabase-setup.md
```

---

## Security Highlights

- **No personal data on-chain:** Campaigns link to Supabase via a non-PII `bytes32 externalRefHash`.
- **Private documents:** Supporting files live in `student-documents` (`public = false`) and are accessed only via short-lived signed URLs by the owning student or active admins.
- **Role escalation blocked:** Public signup trigger hard-locks `role = 'student'`, and a database trigger blocks non-admins from changing privilege flags.
- **Smart contract defenses:** OpenZeppelin `AccessControl`, `ReentrancyGuard`, `Pausable`, Checks-Effects-Interactions withdrawal pattern, direct ETH transfer rejection, and mainnet deployment guard (`chainId === 1` aborts).
- **Idempotent indexing:** `donations` and `withdrawals` enforce unique `(chain_id, tx_hash, log_index)` constraints alongside `indexer_checkpoints`.
- **Frontend secret safety:** Only public `VITE_*` variables are used in the frontend. `SUPABASE_SERVICE_ROLE_KEY` and `DEPLOYER_PRIVATE_KEY` are never exposed to the browser or committed to Git.

---

## Local Setup

### Prerequisites
- Node.js LTS and npm
- A Supabase project ([supabase.com](https://supabase.com))
- MetaMask browser extension (for wallet and Sepolia testing)

### 1. Database Setup (Supabase)
Run the SQL files in your Supabase **SQL Editor** in this exact order:
1. `supabase/migrations/001_schema.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_storage_buckets.sql`
4. `supabase/migrations/004_auth_trigger.sql`

To create an administrator account, add the user in **Authentication → Users**, then run `supabase/sql/promote_admin.sql` with that email address.

See [docs/phase-3-supabase-setup.md](docs/phase-3-supabase-setup.md) for the full guide.

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
# Fill in your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env
npm run dev
```

Open `http://localhost:5173`.

Typecheck and production build:

```bash
cd frontend
npm run typecheck
npm run build
```

### 3. Smart Contracts & Tests

```bash
cd contracts
npm install
npx hardhat compile
npx hardhat test
```

Latest verified contract test result: **12 passing, 0 failing** (Hardhat local network, Solidity `0.8.24`).

#### Test Coverage Summary
- Separate `DEFAULT_ADMIN_ROLE`, `VERIFIER_ROLE`, and `TREASURY_ROLE` assignment
- Zero-address constructor guards
- Rejection of direct untracked ETH transfers
- Individual and University-Wide campaign creation
- Prevention of duplicate `externalRefHash`, zero refs, zero recipients, and unauthorized creation
- Campaign verification and rejection restrictions
- Donation tracking and rejection of invalid amounts or unapproved/paused/completed campaigns
- Treasury-only withdrawals to designated recipients
- Paused-campaign withdrawal block and completed-campaign withdrawal support
- Reentrancy attack defense
- Emergency pause and admin-only recipient updates

---

## Environment Variables

> **Security Warning:** Never commit `.env` files, private keys, database passwords, or Supabase service-role keys. Use placeholders only in `.env.example`.

### Frontend (`frontend/.env`)
| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase public anon/publishable key |
| `VITE_SEPOLIA_CHAIN_ID` | Ethereum Sepolia chain ID (`11155111`) |
| `VITE_CONTRACT_ADDRESS` | Deployed `Give2Learn.sol` address *(pending deployment)* |
| `VITE_ETHERSCAN_BASE_URL` | Explorer URL (`https://sepolia.etherscan.io`) |

### Smart Contracts & Event Sync (`contracts/.env` — server/local only)
| Variable | Purpose |
| --- | --- |
| `SEPOLIA_RPC_URL` | Ethereum Sepolia RPC endpoint (e.g., Alchemy or Infura) |
| `DEPLOYER_PRIVATE_KEY` | Dedicated **testnet-only** wallet private key |
| `VERIFIER_ADDRESS` | Optional separate wallet for `VERIFIER_ROLE` |
| `TREASURY_ADDRESS` | Optional separate wallet for `TREASURY_ROLE` |
| `ETHERSCAN_API_KEY` | Optional key for verifying contract source on Sepolia Etherscan |
| `CONTRACT_ADDRESS` | Deployed contract address for `scripts/syncEvents.ts` |
| `SUPABASE_URL` | Supabase project URL for `scripts/syncEvents.ts` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for `scripts/syncEvents.ts` (**never** put in `frontend/`) |

---

## Sepolia Deployment & Event Sync (Pending)

1. Populate `contracts/.env` from `contracts/.env.example` using a dedicated Sepolia testnet wallet funded with faucet ETH.
2. Deploy to Ethereum Sepolia:
   ```bash
   cd contracts
   npm run deploy:sepolia
   ```
3. Copy the printed contract address into `frontend/.env` and Vercel environment variables as `VITE_CONTRACT_ADDRESS`.
4. After on-chain donations or withdrawals occur, run the idempotent event indexer:
   ```bash
   cd contracts
   npx hardhat run scripts/syncEvents.ts --network sepolia
   ```

---

## Screenshots

Screenshots will be added once final captures from the live deployment are ready:

- *Placeholder: Landing Page (Hero, Mission & Campaigns)*
- *Placeholder: Campaigns Browse & Filter Page*
- *Placeholder: Student Portal (Application & Private Document Upload)*
- *Placeholder: Administrator Verification Dashboard*
- *Placeholder: Donor MetaMask Wallet & Sepolia Donation Panel*
- *Placeholder: Public Transparency Ledger*

---

## Current Status

- **Frontend (React + TypeScript + Vite):** Implemented, typechecked, built, and live on [Vercel](https://blockchain-eight-roan.vercel.app)
- **Supabase (Schema, Auth, Private Storage, RLS):** Implemented and documented
- **Smart Contract (`Give2Learn.sol`):** Implemented and tested (**12 passing, 0 failing**) — **Sepolia deployment pending**
- **Event Sync Script (`syncEvents.ts`):** Implemented — ready to run after Sepolia deployment
