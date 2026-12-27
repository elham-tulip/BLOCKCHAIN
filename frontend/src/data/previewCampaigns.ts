import type { PreviewCampaign } from '../types/campaign';

/**
 * PHASE 2 UI PREVIEW DATA ONLY.
 * These records are illustrative placeholders so the layout, filters, and
 * detail views can be evaluated before Supabase (Phase 3) and Ethereum Sepolia
 * smart contracts (Phase 6–7) are connected.
 *
 * No real student identities, no real money, and no fabricated blockchain
 * transaction hashes are included.
 */
export const PREVIEW_CAMPAIGNS: PreviewCampaign[] = [
  {
    id: 'preview-ind-01',
    slug: 'engineering-textbooks-aau',
    title: 'Core Engineering Textbooks & Lab Manuals',
    type: 'individual',
    category: 'education_materials',
    categoryLabel: 'Education & Materials',
    university: 'Addis Ababa University',
    departmentOrScope: '3rd-Year Civil Engineering (Sample Profile)',
    summary:
      'Support for required printed textbooks, drafting instruments, and laboratory manuals for the upcoming semester.',
    story:
      'This illustrative campaign demonstrates how an approved individual student request appears to donors. Once Phase 3 and Phase 4 are complete, only verified applications approved by a platform administrator will be published here, with supporting documents kept strictly private in Supabase Storage.',
    targetEtb: 14500,
    sepoliaEthReceived: '0.0000',
    status: 'active',
    verifiedByAdmin: true,
    recipientNote: 'Individual student campaign — private documents verified off-chain by an administrator.',
    imageUrl: '/images/student-library.jpg',
    imageAlt: 'Ethiopian university student studying with textbooks in a sunlit library',
    createdAt: 'Sample Preview',
    isDemoData: true,
  },
  {
    id: 'preview-ind-02',
    slug: 'semester-meal-support-bdu',
    title: 'Semester Meal & Basic Necessities Support',
    type: 'individual',
    category: 'food_necessities',
    categoryLabel: 'Food & Basic Necessities',
    university: 'Bahir Dar University',
    departmentOrScope: '2nd-Year Computer Science (Sample Profile)',
    summary:
      'Helping cover daily meals and essential hygiene supplies so a full-time student can stay focused on coursework.',
    story:
      'Many capable university students face unexpected gaps in family income during the academic year. This sample entry illustrates how clear, dignified explanations help donors understand the exact need without exposing sensitive personal information publicly.',
    targetEtb: 18000,
    sepoliaEthReceived: '0.0000',
    status: 'active',
    verifiedByAdmin: true,
    recipientNote: 'Individual student campaign — verification and withdrawal controls are kept separate.',
    imageUrl: '/images/hero-students.jpg',
    imageAlt: 'Ethiopian university students studying together outdoors on campus',
    createdAt: 'Sample Preview',
    isDemoData: true,
  },
  {
    id: 'preview-uni-01',
    slug: 'university-exam-week-meals',
    title: 'University-Wide Exam Week Meal Initiative',
    type: 'university',
    category: 'food_necessities',
    categoryLabel: 'Food & Basic Necessities',
    university: 'Addis Ababa University',
    departmentOrScope: 'Campus-Wide Student Initiative (Sample)',
    summary:
      'A coordinated fund supporting nutritious evening meals for financially vulnerable students during final exam weeks.',
    story:
      'University-wide campaigns bring together broader initiatives that assist dozens or hundreds of students at once. Every university-wide campaign must document an authorized recipient wallet and transparent disbursement process before being approved to accept Sepolia testnet donations.',
    targetEtb: 120000,
    sepoliaEthReceived: '0.0000',
    status: 'active',
    verifiedByAdmin: true,
    recipientNote: 'Authorized recipient & fund-management process reviewed prior to approval (demo placeholder).',
    imageUrl: '/images/campus-walk.jpg',
    imageAlt: 'Ethiopian university students walking along a tree-lined campus pathway',
    createdAt: 'Sample Preview',
    isDemoData: true,
  },
  {
    id: 'preview-uni-02',
    slug: 'shared-laptop-study-room',
    title: 'Shared Study Laptops & Reference Books Fund',
    type: 'university',
    category: 'education_materials',
    categoryLabel: 'Education & Materials',
    university: 'Hawassa University',
    departmentOrScope: 'Faculty Resource Initiative (Sample)',
    summary:
      'Pooling support to equip a shared student study space with refurbished laptops and foundational reference texts.',
    story:
      'Rather than focusing on a single learner, shared-resource campaigns expand access for entire cohorts of students who lack reliable study equipment. On-chain balances and authorized withdrawals will be publicly inspectable once the Sepolia smart contract is deployed in Phase 6.',
    targetEtb: 250000,
    sepoliaEthReceived: '0.0000',
    status: 'approved',
    verifiedByAdmin: true,
    recipientNote: 'Authorized institutional treasury process defined in backend records (demo placeholder).',
    imageUrl: '/images/hero-students.jpg',
    imageAlt: 'Group of Ethiopian university students collaborating around textbooks',
    createdAt: 'Sample Preview',
    isDemoData: true,
  },
  {
    id: 'preview-ind-03',
    slug: 'commuter-transport-stipend',
    title: 'Monthly Campus Commuter Transport Support',
    type: 'individual',
    category: 'transportation',
    categoryLabel: 'Transportation',
    university: 'Jimma University',
    departmentOrScope: '4th-Year Public Health (Sample Profile)',
    summary:
      'Covering reliable daily transit between off-campus housing, lecture halls, and clinical attachment sites.',
    story:
      'Students living off campus or completing clinical rotations often face rising transport costs that interrupt attendance. This preview card demonstrates how transportation requests are categorized and displayed for donors.',
    targetEtb: 9500,
    sepoliaEthReceived: '0.0000',
    status: 'active',
    verifiedByAdmin: true,
    recipientNote: 'Individual student campaign — no personal documents are stored on-chain.',
    imageUrl: '/images/campus-walk.jpg',
    imageAlt: 'University students walking to class with backpacks and notebooks',
    createdAt: 'Sample Preview',
    isDemoData: true,
  },
  {
    id: 'preview-ind-04',
    slug: 'dorm-bedding-accommodation',
    title: 'Emergency Off-Campus Housing Support',
    type: 'individual',
    category: 'accommodation',
    categoryLabel: 'Accommodation',
    university: 'Mekelle University',
    departmentOrScope: '2nd-Year Economics (Sample Profile)',
    summary:
      'Assisting a student with safe, temporary off-campus accommodation expenses for the remainder of the term.',
    story:
      'Safe housing is a prerequisite for consistent study. This sample campaign illustrates the accommodation category. In production, only campaigns approved through Give2Learn’s administrator verification process can appear publicly or receive donations.',
    targetEtb: 22000,
    sepoliaEthReceived: '0.0000',
    status: 'active',
    verifiedByAdmin: true,
    recipientNote: 'Individual student campaign — verified off-chain before listing.',
    imageUrl: '/images/student-library.jpg',
    imageAlt: 'Student reading in a quiet campus study environment',
    createdAt: 'Sample Preview',
    isDemoData: true,
  },
];
