import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  Lock,
  ShieldCheck,
  User,
  Wallet,
} from 'lucide-react';
import { PREVIEW_CAMPAIGNS } from '../../data/previewCampaigns';
import { formatEtb, getStatusLabel } from '../../lib/format';
import { Badge } from '../../components/ui/Badge';
import { NoticeBanner } from '../../components/ui/NoticeBanner';

export function CampaignDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const campaign = PREVIEW_CAMPAIGNS.find((c) => c.slug === slug);

  if (!campaign) {
    return (
      <div className="container-site py-20 text-center">
        <p className="eyebrow">Campaign Not Found</p>
        <h1 className="section-heading mt-3">We could not find that campaign</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-charcoal-muted">
          The campaign link may be outdated or the campaign is no longer publicly listed.
        </p>
        <Link to="/campaigns" className="btn-primary mt-6">
          Back to Campaigns
        </Link>
      </div>
    );
  }

  const isUniversity = campaign.type === 'university';

  return (
    <div className="py-10 sm:py-14">
      <div className="container-site">
        <Link
          to="/campaigns"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:text-forest-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to campaigns
        </Link>

        <NoticeBanner tone="gold" title="Phase 2 UI Preview" className="mt-5">
          This detail page displays illustrative sample data. Real donations via MetaMask
          on Ethereum Sepolia are scheduled for <strong>Phase 6–7</strong>—this preview
          does not simulate fake transactions.
        </NoticeBanner>

        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-card border border-beige bg-beige/40">
              <img
                src={campaign.imageUrl}
                alt={campaign.imageAlt}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <Badge tone={isUniversity ? 'forest' : 'sage'}>
                {isUniversity ? (
                  <>
                    <Building2 className="h-3 w-3" aria-hidden="true" />
                    University-Wide
                  </>
                ) : (
                  <>
                    <User className="h-3 w-3" aria-hidden="true" />
                    Individual Student
                  </>
                )}
              </Badge>
              <Badge tone="neutral">{campaign.categoryLabel}</Badge>
              <Badge tone="sage">{getStatusLabel(campaign.status)}</Badge>
              <Badge tone="gold">Sample Preview</Badge>
            </div>

            <h1 className="mt-4 font-serif text-3xl font-semibold leading-tight text-charcoal sm:text-4xl">
              {campaign.title}
            </h1>
            <p className="mt-2 text-sm font-medium text-charcoal-subtle">
              {campaign.university} · {campaign.departmentOrScope}
            </p>

            <div className="mt-8 border-t border-beige pt-7">
              <h2 className="font-serif text-xl font-semibold text-charcoal">
                Campaign Overview
              </h2>
              <p className="mt-3 text-base leading-relaxed text-charcoal-muted">
                {campaign.summary}
              </p>
              <p className="mt-4 text-base leading-relaxed text-charcoal-muted">
                {campaign.story}
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-card border border-sage-border bg-sage-soft/60 p-5">
                <div className="flex items-center gap-2 text-forest-dark">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <h3 className="font-sans text-xs font-semibold uppercase tracking-wider">
                    Admin-Verified Information
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                  {campaign.recipientNote}
                </p>
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-forest-dark">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Private documents stay off-chain in Supabase Storage.
                </p>
              </div>

              <div className="rounded-card border border-beige bg-ivory-soft p-5">
                <div className="flex items-center gap-2 text-charcoal">
                  <Wallet className="h-4 w-4 text-gold-dark" aria-hidden="true" />
                  <h3 className="font-sans text-xs font-semibold uppercase tracking-wider">
                    Blockchain Financial Record
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                  No on-chain campaign ID or transactions exist yet because the Sepolia
                  smart contract will be deployed in Phase 6.
                </p>
                <a
                  href="https://sepolia.etherscan.io"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline"
                >
                  Open Sepolia Etherscan
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-28 rounded-card border border-beige bg-ivory-soft p-6 shadow-subtle">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
                Fundraising Target (Local Planning)
              </p>
              <p className="mt-1 font-serif text-3xl font-semibold text-charcoal">
                {formatEtb(campaign.targetEtb)}
              </p>

              <div className="mt-5 border-t border-beige pt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
                  On-Chain Testnet Received
                </p>
                <p className="mt-1 text-lg font-semibold text-forest">
                  {campaign.sepoliaEthReceived} Sepolia ETH
                </p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-sage">
                  <div className="h-full w-0 rounded-full bg-forest" />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-charcoal-subtle">
                  ETB targets and Sepolia ETH testnet donations are shown separately.
                  No invented exchange rate is applied.
                </p>
              </div>

              <div className="mt-6 space-y-2.5">
                <Link to="/donor" className="btn-primary w-full">
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                  Donate with MetaMask (Phase 7)
                </Link>
                <Link to="/transparency" className="btn-secondary w-full">
                  Inspect Public Ledger
                </Link>
              </div>

              <div className="mt-6 rounded-md bg-ivory p-3.5 text-xs leading-relaxed text-charcoal-subtle">
                Only administrator-approved campaigns may receive Sepolia ETH donations
                once the smart contract is connected.
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
