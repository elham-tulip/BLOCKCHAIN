/**
 * Human-readable ABI matching `contracts/contracts/Give2Learn.sol`.
 * Kept compact to minimize bundle size for slower connections.
 */
export const GIVE2LEARN_ABI = [
  // Read-only views
  'function totalCampaigns() view returns (uint256)',
  'function totalDonationsAllCampaigns() view returns (uint256)',
  'function totalWithdrawalsAllCampaigns() view returns (uint256)',
  'function getCampaign(uint256 campaignId) view returns (tuple(uint256 id, bytes32 externalRefHash, uint8 campaignType, uint8 status, address recipient, uint256 totalDonated, uint256 totalWithdrawn, uint256 createdAt, uint256 verifiedAt))',
  'function getCampaignBalance(uint256 campaignId) view returns (uint256)',
  'function getDonorContribution(uint256 campaignId, address donor) view returns (uint256)',
  'function paused() view returns (bool)',
  'function VERIFIER_ROLE() view returns (bytes32)',
  'function TREASURY_ROLE() view returns (bytes32)',
  'function hasRole(bytes32 role, address account) view returns (bool)',

  // Public donor write
  'function donate(uint256 campaignId) payable',

  // Admin / Verifier / Treasury writes (protected on-chain by AccessControl)
  'function createCampaign(bytes32 externalRefHash, uint8 campaignType, address recipient) returns (uint256 campaignId)',
  'function verifyCampaign(uint256 campaignId)',
  'function rejectCampaign(uint256 campaignId, bytes32 reasonHash)',
  'function pauseCampaign(uint256 campaignId)',
  'function unpauseCampaign(uint256 campaignId)',
  'function completeCampaign(uint256 campaignId)',
  'function withdraw(uint256 campaignId, uint256 amount, bytes32 reasonHash)',

  // Events
  'event CampaignCreated(uint256 indexed campaignId, bytes32 indexed externalRefHash, uint8 campaignType, address indexed recipient, address createdBy, uint256 timestamp)',
  'event CampaignVerified(uint256 indexed campaignId, address indexed verifiedBy, uint256 timestamp)',
  'event CampaignRejected(uint256 indexed campaignId, address indexed rejectedBy, bytes32 reasonHash, uint256 timestamp)',
  'event CampaignPaused(uint256 indexed campaignId, address indexed pausedBy, uint256 timestamp)',
  'event CampaignUnpaused(uint256 indexed campaignId, address indexed unpausedBy, uint256 timestamp)',
  'event CampaignCompleted(uint256 indexed campaignId, address indexed completedBy, uint256 timestamp)',
  'event DonationReceived(uint256 indexed campaignId, address indexed donor, uint256 amount, uint256 timestamp)',
  'event FundsWithdrawn(uint256 indexed campaignId, address indexed recipient, address indexed authorizedBy, uint256 amount, bytes32 reasonHash, uint256 timestamp)',

  // Custom errors (for friendly decoding in Ethers.js v6)
  'error InvalidAddress()',
  'error InvalidAmount()',
  'error InvalidExternalRef()',
  'error DuplicateExternalRef()',
  'error CampaignNotFound(uint256 campaignId)',
  'error InvalidCampaignStatus(uint256 campaignId, uint8 current)',
  'error InsufficientCampaignBalance(uint256 campaignId, uint256 available, uint256 requested)',
  'error DirectTransferNotAllowed()',
  'error TransferFailed()',
  'error EnforcedPause()',
] as const;

export const ONCHAIN_CAMPAIGN_STATUS = {
  Pending: 0,
  Approved: 1,
  Rejected: 2,
  Paused: 3,
  Completed: 4,
} as const;

export type OnChainCampaignStatusCode =
  (typeof ONCHAIN_CAMPAIGN_STATUS)[keyof typeof ONCHAIN_CAMPAIGN_STATUS];
