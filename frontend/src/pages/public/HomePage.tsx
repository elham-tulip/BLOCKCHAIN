import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Bus,
  ExternalLink,
  FileCheck2,
  HeartHandshake,
  Home,
  Lock,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import { PREVIEW_CAMPAIGNS } from '../../data/previewCampaigns';
import { CampaignCard } from '../../components/campaigns/CampaignCard';
import { Badge } from '../../components/ui/Badge';
import { NoticeBanner } from '../../components/ui/NoticeBanner';

const SUPPORT_AREAS = [
  {
    icon: BookOpen,
    title: 'Education & Materials',
    description: 'Textbooks, lab manuals, printing, and essential learning supplies.',
  },
  {
    icon: Utensils,
    title: 'Food & Basic Necessities',
    description: 'Daily meals and core living essentials during demanding semesters.',
  },
  {
    icon: Home,
    title: 'Accommodation',
    description: 'Safe off-campus housing and temporary lodging support.',
  },
  {
    icon: Bus,
    title: 'Transportation',
    description: 'Daily transit to lecture halls, libraries, and clinical placements.',
  },
  {
    icon: HeartHandshake,
    title: 'Emergency Assistance',
    description: 'Urgent, unforeseen disruptions that put a student’s term at risk.',
  },
  {
    icon: ShieldCheck,
    title: 'Other Student Needs',
    description: 'Documented academic barriers reviewed carefully before approval.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Student Applies Privately',
    description:
      'Students create a profile, describe their circumstances, set a target in ETB, and upload supporting documents to private storage.',
  },
  {
    step: '02',
    title: 'Administrator Verification',
    description:
      'Authorized administrators review every submission off-chain, request clarification when needed, and approve or reject campaigns.',
  },
  {
    step: '03',
    title: 'Transparent Support on Sepolia',
    description:
      'Once approved, donors connect MetaMask to contribute Sepolia ETH directly to the smart contract—every donation emits a verifiable on-chain event.',
  },
  {
    step: '04',
    title: 'Controlled Fund Disbursement',
    description:
      'Withdrawal authorization is kept separate from campaign verification, with every withdrawal logged on-chain and visible in the public ledger.',
  },
];

export function HomePage() {
  const individualCampaigns = PREVIEW_CAMPAIGNS.filter((c) => c.type === 'individual').slice(0, 3);
  const universityCampaigns = PREVIEW_CAMPAIGNS.filter((c) => c.type === 'university').slice(0, 2);

  return (
    <div>
      {/* 1–6: HERO SECTION */}
      <section className="border-b border-beige bg-ivory-soft">
        <div className="container-site grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-12 lg:py-20">
          <div className="lg:col-span-6">
            <p className="eyebrow">Ethiopian University Student Support</p>
            <h1 className="mt-4 font-serif text-4xl font-semibold leading-[1.15] text-charcoal sm:text-5xl">
              Give Hope. Support Students. Build Trust.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-charcoal-muted sm:text-lg">
              Give2Learn connects donors with verified university students and campus-wide
              initiatives across Ethiopia—combining dignified human review with publicly
              auditable blockchain records on Ethereum Sepolia.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/campaigns" className="btn-primary px-6 py-3 text-sm">
                Explore Campaigns
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/register?role=donor" className="btn-secondary px-6 py-3 text-sm">
                Become a Donor
              </Link>
            </div>

            <div className="mt-8 grid max-w-lg grid-cols-2 gap-4 border-t border-beige pt-6 sm:grid-cols-3">
              <div>
                <p className="font-serif text-lg font-semibold text-forest-dark">Verified</p>
                <p className="mt-0.5 text-xs text-charcoal-subtle">
                  Off-chain document review before listing
                </p>
              </div>
              <div>
                <p className="font-serif text-lg font-semibold text-forest-dark">Private</p>
                <p className="mt-0.5 text-xs text-charcoal-subtle">
                  Student files are never stored on-chain
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="font-serif text-lg font-semibold text-forest-dark">Auditable</p>
                <p className="mt-0.5 text-xs text-charcoal-subtle">
                  Sepolia ETH testnet ledger &amp; explorer links
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-card border border-beige bg-beige/40 shadow-elevated">
              <img
                src="/images/hero-students.jpg"
                alt="Ethiopian university students studying together outdoors with textbooks on a sunlit campus"
                className="aspect-[4/3] w-full object-cover"
                fetchPriority="high"
              />
            </div>
            <p className="mt-3 text-right text-xs text-charcoal-subtle">
              Supporting focused study across Ethiopian public universities.
            </p>
          </div>
        </div>
      </section>

      {/* 7: STUDENT-SUPPORT PROBLEM SECTION */}
      <section className="border-b border-beige bg-ivory py-16 sm:py-20">
        <div className="container-site">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="eyebrow">Why Give2Learn Exists</p>
              <h2 className="section-heading mt-3">
                Academic talent should not stall over basic semester expenses.
              </h2>
              <p className="section-lead">
                Across Ethiopia, motivated university students navigate real financial
                pressure around textbooks, daily meals, safe accommodation, and transit.
                At the same time, generous donors want clear assurance that requests are
                genuine and every contribution is accounted for.
              </p>
              <Link
                to="/register?role=student"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:text-forest-dark"
              >
                Are you a student seeking support? Learn how to apply
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {SUPPORT_AREAS.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-card border border-beige bg-ivory-soft p-5"
                >
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-sage text-forest">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 font-serif text-base font-semibold text-charcoal">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-charcoal-muted">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8: INDIVIDUAL CAMPAIGNS */}
      <section className="border-b border-beige bg-ivory-soft py-16 sm:py-20">
        <div className="container-site">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">Individual Campaigns</p>
              <h2 className="section-heading mt-3">Direct support for individual students</h2>
              <p className="section-lead">
                Each individual campaign addresses a documented need reviewed by an
                administrator while keeping sensitive personal documents strictly private.
              </p>
            </div>
            <Link to="/campaigns?type=individual" className="btn-secondary shrink-0">
              View All Individual
            </Link>
          </div>

          <NoticeBanner tone="gold" title="Illustrative Phase 2 Preview Data" className="mt-6">
            The campaigns below are sample placeholders for design evaluation—not live student
            requests. Real campaigns will load from Supabase PostgreSQL starting in Phase 3–4,
            and Sepolia ETH testnet donations connect in Phase 6–7.
          </NoticeBanner>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {individualCampaigns.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
        </div>
      </section>

      {/* 9: UNIVERSITY-WIDE CAMPAIGNS */}
      <section className="border-b border-beige bg-beige/30 py-16 sm:py-20">
        <div className="container-site">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">University-Wide Campaigns</p>
              <h2 className="section-heading mt-3">Shared initiatives that lift entire campuses</h2>
              <p className="section-lead">
                Broader funds support groups of students together—such as exam-week meal
                programs or shared study equipment. Every initiative requires a clearly
                defined authorized recipient process.
              </p>
            </div>
            <Link to="/campaigns?type=university" className="btn-secondary shrink-0">
              View All University-Wide
            </Link>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {universityCampaigns.map((campaign) => (
              <article
                key={campaign.id}
                className="surface-card grid overflow-hidden sm:grid-cols-12"
              >
                <div className="relative sm:col-span-5">
                  <img
                    src={campaign.imageUrl}
                    alt={campaign.imageAlt}
                    loading="lazy"
                    decoding="async"
                    className="h-full min-h-[220px] w-full object-cover"
                  />
                </div>
                <div className="flex flex-col p-6 sm:col-span-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="forest">
                      <Building2 className="h-3 w-3" aria-hidden="true" />
                      University-Wide
                    </Badge>
                    <Badge tone="gold">Sample</Badge>
                  </div>
                  <h3 className="mt-3 font-serif text-xl font-semibold leading-snug text-charcoal">
                    <Link to={`/campaigns/${campaign.slug}`} className="hover:text-forest">
                      {campaign.title}
                    </Link>
                  </h3>
                  <p className="mt-1 text-xs font-medium text-charcoal-subtle">
                    {campaign.university} · {campaign.categoryLabel}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
                    {campaign.summary}
                  </p>
                  <div className="mt-auto pt-5">
                    <p className="text-xs text-charcoal-subtle">
                      Target:{' '}
                      <span className="font-semibold text-charcoal">
                        {campaign.targetEtb.toLocaleString('en-US')} ETB
                      </span>
                    </p>
                    <Link
                      to={`/campaigns/${campaign.slug}`}
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:text-forest-dark"
                    >
                      Inspect campaign details
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 10: HOW IT WORKS */}
      <section id="how-it-works" className="scroll-mt-24 border-b border-beige bg-ivory py-16 sm:py-20">
        <div className="container-site">
          <div className="max-w-2xl">
            <p className="eyebrow">How It Works</p>
            <h2 className="section-heading mt-3">
              Four deliberate steps from application to accountable support
            </h2>
            <p className="section-lead">
              Technology never replaces human judgment. We combine structured off-chain
              review with transparent on-chain transaction records.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col rounded-card border border-beige bg-ivory-soft p-6"
              >
                <span className="font-serif text-2xl font-semibold text-gold-dark">
                  {item.step}
                </span>
                <h3 className="mt-3 font-serif text-lg font-semibold text-charcoal">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11: VERIFICATION AND TRUST */}
      <section id="trust" className="scroll-mt-24 border-b border-beige bg-sage-soft/70 py-16 sm:py-20">
        <div className="container-site">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-card border border-sage-border bg-ivory-soft">
                <img
                  src="/images/student-library.jpg"
                  alt="Ethiopian university student studying with textbooks in a calm library"
                  loading="lazy"
                  decoding="async"
                  className="aspect-[3/2] w-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="eyebrow">Verification &amp; Trust</p>
              <h2 className="section-heading mt-3">
                Built to protect student dignity and donor confidence
              </h2>
              <p className="section-lead">
                Every control on Give2Learn is intentionally separated so no single action
                can bypass review or expose private student information.
              </p>

              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                <div className="rounded-card border border-sage-border bg-ivory-soft p-5">
                  <FileCheck2 className="h-5 w-5 text-forest" aria-hidden="true" />
                  <h3 className="mt-3 font-serif text-base font-semibold text-charcoal">
                    Admin-Verified Campaigns
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-charcoal-muted">
                    Only approved campaigns can appear publicly or accept donations. Draft,
                    pending, rejected, and suspended campaigns are blocked from funding.
                  </p>
                </div>

                <div className="rounded-card border border-sage-border bg-ivory-soft p-5">
                  <Lock className="h-5 w-5 text-forest" aria-hidden="true" />
                  <h3 className="mt-3 font-serif text-base font-semibold text-charcoal">
                    Private Document Storage
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-charcoal-muted">
                    Supporting documents live in private Supabase Storage with Row Level
                    Security—accessible only to authorized administrators and the owning student.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 12: BLOCKCHAIN TRANSPARENCY EXPLANATION */}
      <section className="border-b border-beige bg-ivory-soft py-16 sm:py-20">
        <div className="container-site">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="eyebrow">Blockchain Transparency</p>
              <h2 className="section-heading mt-3">
                Clear separation between what people verify and what the ledger proves
              </h2>
              <p className="section-lead">
                Give2Learn does not hide behind cryptocurrency jargon. We use the Ethereum
                Sepolia testnet for one concrete reason: making financial transactions
                independently inspectable by anyone.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/transparency" className="btn-primary">
                  Open Transparency Dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="https://sepolia.etherscan.io"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary"
                >
                  Sepolia Etherscan
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
              <div className="rounded-card border border-beige bg-ivory p-6">
                <Badge tone="sage">Off-Chain (Admin-Verified)</Badge>
                <ul className="mt-4 space-y-2.5 text-sm text-charcoal-muted">
                  <li>• Student identity &amp; enrollment verification</li>
                  <li>• Supporting documents (stored privately)</li>
                  <li>• Campaign descriptions &amp; ETB target</li>
                  <li>• Approval, rejection, and audit notes</li>
                </ul>
              </div>

              <div className="rounded-card border border-gold/40 bg-gold-soft/45 p-6">
                <Badge tone="gold">On-Chain (Sepolia-Verified)</Badge>
                <ul className="mt-4 space-y-2.5 text-sm text-charcoal-muted">
                  <li>• Campaign ID &amp; approved funding status</li>
                  <li>• Donation amounts in Sepolia ETH</li>
                  <li>• Authorized withdrawals &amp; balances</li>
                  <li>• Transaction hashes &amp; timestamps</li>
                </ul>
              </div>

              <div className="rounded-card border border-beige bg-ivory px-5 py-4 text-xs leading-relaxed text-charcoal-subtle sm:col-span-2">
                <strong className="text-charcoal">Currency rule:</strong> Campaign targets are
                written in <strong>Ethiopian Birr (ETB)</strong> for clear local planning.
                Testnet donations use <strong>Sepolia ETH</strong>, which has no real-world
                monetary value. Give2Learn never displays fabricated exchange rates or
                real-money claims.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 13: FINAL CALL TO ACTION */}
      <section className="bg-forest py-16 text-ivory-soft sm:py-20">
        <div className="container-site flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-soft">
              Join Give2Learn
            </p>
            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-ivory-soft sm:text-4xl">
              Help build a transparent path for Ethiopia’s university students.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ivory/80">
              Browse sample campaigns as a visitor, explore the transparency ledger, or
              prepare your role in the student and donor portals as we connect the backend
              and Sepolia smart contract in upcoming phases.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/campaigns" className="btn-gold px-6 py-3">
              Explore Campaigns
            </Link>
            <Link
              to="/register"
              className="btn-base border border-ivory/35 bg-transparent px-6 py-3 text-ivory-soft hover:bg-ivory/10"
            >
              Create an Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
