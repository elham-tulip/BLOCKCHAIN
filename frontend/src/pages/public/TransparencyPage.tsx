import { Link } from 'react-router-dom';
import { ExternalLink, FileCheck2, ShieldCheck, Wallet } from 'lucide-react';
import { PREVIEW_CAMPAIGNS } from '../../data/previewCampaigns';
import { formatEtb } from '../../lib/format';
import { Badge } from '../../components/ui/Badge';
import { NoticeBanner } from '../../components/ui/NoticeBanner';

export function TransparencyPage() {
  const individualCount = PREVIEW_CAMPAIGNS.filter((c) => c.type === 'individual').length;
  const universityCount = PREVIEW_CAMPAIGNS.filter((c) => c.type === 'university').length;

  return (
    <div className="py-12 sm:py-16">
      <div className="container-site">
        <div className="max-w-3xl">
          <p className="eyebrow">Public Transparency Ledger</p>
          <h1 className="section-heading mt-3">
            Verifiable records, clearly separated by source of truth
          </h1>
          <p className="section-lead">
            Give2Learn distinguishes between administrator-verified off-chain records and
            blockchain-verified Sepolia ETH transactions. We never display fabricated
            transaction histories or invented impact totals.
          </p>
        </div>

        <NoticeBanner tone="gold" title="Smart Contract Not Yet Deployed (Phase 2 Preview)" className="mt-6">
          On-chain metrics below intentionally read <strong>0.0000 Sepolia ETH</strong> and
          no transaction hashes are listed until the smart contract is tested and deployed
          on Ethereum Sepolia in <strong>Phase 6</strong> and indexed in <strong>Phase 7</strong>.
        </NoticeBanner>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="surface-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
              Sample Individual Campaigns
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-charcoal">
              {individualCount}
            </p>
            <p className="mt-1 text-xs text-charcoal-subtle">Preview data only</p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
              Sample University-Wide
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-charcoal">
              {universityCount}
            </p>
            <p className="mt-1 text-xs text-charcoal-subtle">Preview data only</p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
              Total Testnet Donations
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-forest">
              0.0000 ETH
            </p>
            <p className="mt-1 text-xs text-charcoal-subtle">Sepolia testnet only</p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
              Contract Withdrawals
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-forest">
              0.0000 ETH
            </p>
            <p className="mt-1 text-xs text-charcoal-subtle">Awaiting Phase 6 deployment</p>
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="rounded-card border border-sage-border bg-sage-soft/55 p-6">
            <div className="flex items-center gap-2 text-forest-dark">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-serif text-lg font-semibold">
                Administrator-Verified Records (PostgreSQL)
              </h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
              Student enrollment verification, supporting documents (kept private), review
              decisions, and ETB fundraising goals.
            </p>
          </div>

          <div className="rounded-card border border-gold/40 bg-gold-soft/45 p-6">
            <div className="flex items-center gap-2 text-charcoal">
              <Wallet className="h-5 w-5 text-gold-dark" aria-hidden="true" />
              <h2 className="font-serif text-lg font-semibold">
                Blockchain-Verified Records (Ethereum Sepolia)
              </h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
              Donation amounts, authorized withdrawals, campaign balances, wallet addresses,
              and immutable transaction hashes linked to Sepolia Etherscan.
            </p>
          </div>
        </div>

        <div className="mt-10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-charcoal">
                Campaign Balances (Preview Schema)
              </h2>
              <p className="mt-1 text-sm text-charcoal-muted">
                Targets are listed in ETB. On-chain balances will populate automatically
                from indexed Sepolia events.
              </p>
            </div>
            <a
              href="https://sepolia.etherscan.io"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline"
            >
              View Sepolia Etherscan
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-4 overflow-x-auto rounded-card border border-beige bg-ivory-soft">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-beige bg-ivory-deep/70 text-xs uppercase tracking-wider text-charcoal-subtle">
                <tr>
                  <th className="px-4 py-3 font-semibold">Campaign (Sample)</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Verification</th>
                  <th className="px-4 py-3 text-right font-semibold">Target (ETB)</th>
                  <th className="px-4 py-3 text-right font-semibold">On-Chain Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige/70">
                {PREVIEW_CAMPAIGNS.map((c) => (
                  <tr key={c.id} className="hover:bg-ivory/70">
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/campaigns/${c.slug}`}
                        className="font-medium text-charcoal hover:text-forest"
                      >
                        {c.title}
                      </Link>
                      <p className="text-xs text-charcoal-subtle">{c.university}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={c.type === 'university' ? 'forest' : 'sage'}>
                        {c.type === 'university' ? 'University-Wide' : 'Individual'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-forest-dark">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Preview Only
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-charcoal">
                      {formatEtb(c.targetEtb)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-charcoal-muted">
                      {c.sepoliaEthReceived} Sepolia ETH
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-10 rounded-card border border-beige bg-ivory-soft p-8 text-center">
          <h2 className="font-serif text-xl font-semibold text-charcoal">
            On-Chain Donation &amp; Withdrawal History
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-charcoal-muted">
            No Sepolia transactions are recorded yet. Real indexed events (with donor/treasury
            wallet addresses, amounts, block numbers, and Sepolia Etherscan links) will appear
            here once Phase 6 and Phase 7 are complete.
          </p>
        </div>
      </div>
    </div>
  );
}
