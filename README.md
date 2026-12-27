# Give2Learn

**Give Hope. Support Students. Build Trust.**

A Web3 student charity platform connecting donors with verified university students and university-wide initiatives in Ethiopia.

## Architecture

- `frontend/` — React, TypeScript, Vite, Tailwind CSS, React Router, Ethers.js v6 (deployed on Vercel)
- `backend/` — Node.js LTS, TypeScript, Express.js, Prisma ORM, Zod (Phase 3+) (deployed on Render)
- `contracts/` — Solidity, Hardhat, Ethereum Sepolia (Phase 6+)
- `supabase/` — RLS policies, private storage buckets, auth triggers (Phase 3+)

## Currency & Trust Rules

- Campaign targets are expressed in **ETB**.
- Testnet donations use **Ethereum Sepolia ETH** only (no real-money donations, no invented ETB-to-ETH rates).
- Personal student data and private documents are never stored on-chain.
- Campaign verification and fund withdrawal authorization are separate controls.

## Development Status

- **Phase 1:** Workspace inspection & architecture approval (Complete)
- **Phase 2:** Design system, landing page, navigation, responsive UI foundation (Complete — awaiting review)
- **Phase 3–10:** Pending

## Running Phase 2 Locally

```bash
cd frontend
npm install
npm run dev
```

Typecheck and build:

```bash
cd frontend
npm run typecheck
npm run build
```
