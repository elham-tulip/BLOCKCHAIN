// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title Give2Learn
 * @notice Transparent student charity donation contract designed for Ethereum Sepolia.
 * @dev Privacy & currency rules:
 *      - NEVER store student names, personal data, or supporting documents on-chain.
 *      - Campaigns link to off-chain Supabase rows via `externalRefHash` (e.g. keccak256 of UUID).
 *      - ETB fundraising targets remain off-chain in Supabase.
 *      - This contract accepts native ETH (Sepolia ETH on testnet) with no on-chain FX rate.
 *      - Campaign verification (VERIFIER_ROLE) and fund withdrawal (TREASURY_ROLE)
 *        are intentionally separated roles.
 */
contract Give2Learn is AccessControl, Pausable, ReentrancyGuard {
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");
    bytes32 public constant TREASURY_ROLE = keccak256("TREASURY_ROLE");

    enum CampaignType {
        Individual,
        UniversityWide
    }

    enum CampaignStatus {
        Pending,
        Approved,
        Rejected,
        Paused,
        Completed
    }

    struct Campaign {
        uint256 id;
        bytes32 externalRefHash;
        CampaignType campaignType;
        CampaignStatus status;
        address payable recipient;
        uint256 totalDonated;
        uint256 totalWithdrawn;
        uint256 createdAt;
        uint256 verifiedAt;
    }

    uint256 private _nextCampaignId = 1;
    uint256 public totalDonationsAllCampaigns;
    uint256 public totalWithdrawalsAllCampaigns;

    mapping(uint256 => Campaign) private _campaigns;
    mapping(bytes32 => bool) private _usedExternalRefs;
    mapping(uint256 => mapping(address => uint256)) private _donorContributions;

    // ------------------------------------------------------------------------
    // Custom Errors
    // ------------------------------------------------------------------------
    error InvalidAddress();
    error InvalidAmount();
    error InvalidExternalRef();
    error DuplicateExternalRef();
    error CampaignNotFound(uint256 campaignId);
    error InvalidCampaignStatus(uint256 campaignId, CampaignStatus current);
    error InsufficientCampaignBalance(uint256 campaignId, uint256 available, uint256 requested);
    error DirectTransferNotAllowed();
    error TransferFailed();

    // ------------------------------------------------------------------------
    // Events
    // ------------------------------------------------------------------------
    event CampaignCreated(
        uint256 indexed campaignId,
        bytes32 indexed externalRefHash,
        CampaignType campaignType,
        address indexed recipient,
        address createdBy,
        uint256 timestamp
    );

    event CampaignVerified(
        uint256 indexed campaignId,
        address indexed verifiedBy,
        uint256 timestamp
    );

    event CampaignRejected(
        uint256 indexed campaignId,
        address indexed rejectedBy,
        bytes32 reasonHash,
        uint256 timestamp
    );

    event CampaignPaused(
        uint256 indexed campaignId,
        address indexed pausedBy,
        uint256 timestamp
    );

    event CampaignUnpaused(
        uint256 indexed campaignId,
        address indexed unpausedBy,
        uint256 timestamp
    );

    event CampaignCompleted(
        uint256 indexed campaignId,
        address indexed completedBy,
        uint256 timestamp
    );

    event CampaignRecipientUpdated(
        uint256 indexed campaignId,
        address indexed previousRecipient,
        address indexed newRecipient,
        uint256 timestamp
    );

    event DonationReceived(
        uint256 indexed campaignId,
        address indexed donor,
        uint256 amount,
        uint256 timestamp
    );

    event FundsWithdrawn(
        uint256 indexed campaignId,
        address indexed recipient,
        address indexed authorizedBy,
        uint256 amount,
        bytes32 reasonHash,
        uint256 timestamp
    );

    /**
     * @param admin Address receiving DEFAULT_ADMIN_ROLE (emergency pause + role management).
     * @param verifier Address receiving VERIFIER_ROLE (create/verify/reject/pause campaigns).
     * @param treasury Address receiving TREASURY_ROLE (authorize withdrawals).
     */
    constructor(address admin, address verifier, address treasury) {
        if (admin == address(0) || verifier == address(0) || treasury == address(0)) {
            revert InvalidAddress();
        }

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(VERIFIER_ROLE, verifier);
        _grantRole(TREASURY_ROLE, treasury);
    }

    // ------------------------------------------------------------------------
    // Reject untracked direct ETH transfers
    // ------------------------------------------------------------------------
    receive() external payable {
        revert DirectTransferNotAllowed();
    }

    fallback() external payable {
        revert DirectTransferNotAllowed();
    }

    // ------------------------------------------------------------------------
    // Emergency Contract-Wide Pause (Admin Only)
    // ------------------------------------------------------------------------
    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    // ------------------------------------------------------------------------
    // Campaign Lifecycle Management (VERIFIER_ROLE Only)
    // ------------------------------------------------------------------------

    /**
     * @notice Creates a new campaign in Pending status.
     * @param externalRefHash Non-PII hash linking to the off-chain Supabase campaign ID.
     * @param campaignType Individual or UniversityWide.
     * @param recipient Designated payout wallet (verified student or university-wide fund).
     */
    function createCampaign(
        bytes32 externalRefHash,
        CampaignType campaignType,
        address payable recipient
    ) external onlyRole(VERIFIER_ROLE) whenNotPaused returns (uint256 campaignId) {
        if (externalRefHash == bytes32(0)) revert InvalidExternalRef();
        if (_usedExternalRefs[externalRefHash]) revert DuplicateExternalRef();
        if (recipient == address(0)) revert InvalidAddress();

        campaignId = _nextCampaignId++;
        _usedExternalRefs[externalRefHash] = true;

        _campaigns[campaignId] = Campaign({
            id: campaignId,
            externalRefHash: externalRefHash,
            campaignType: campaignType,
            status: CampaignStatus.Pending,
            recipient: recipient,
            totalDonated: 0,
            totalWithdrawn: 0,
            createdAt: block.timestamp,
            verifiedAt: 0
        });

        emit CampaignCreated(
            campaignId,
            externalRefHash,
            campaignType,
            recipient,
            msg.sender,
            block.timestamp
        );
    }

    /**
     * @notice Approves a Pending campaign so it can accept donations.
     */
    function verifyCampaign(uint256 campaignId) external onlyRole(VERIFIER_ROLE) whenNotPaused {
        Campaign storage campaign = _requireCampaign(campaignId);
        if (campaign.status != CampaignStatus.Pending) {
            revert InvalidCampaignStatus(campaignId, campaign.status);
        }

        campaign.status = CampaignStatus.Approved;
        campaign.verifiedAt = block.timestamp;

        emit CampaignVerified(campaignId, msg.sender, block.timestamp);
    }

    /**
     * @notice Rejects a Pending campaign with an off-chain reason hash.
     */
    function rejectCampaign(
        uint256 campaignId,
        bytes32 reasonHash
    ) external onlyRole(VERIFIER_ROLE) {
        Campaign storage campaign = _requireCampaign(campaignId);
        if (campaign.status != CampaignStatus.Pending) {
            revert InvalidCampaignStatus(campaignId, campaign.status);
        }

        campaign.status = CampaignStatus.Rejected;

        emit CampaignRejected(campaignId, msg.sender, reasonHash, block.timestamp);
    }

    /**
     * @notice Temporarily pauses donations and withdrawals for a specific campaign.
     */
    function pauseCampaign(uint256 campaignId) external onlyRole(VERIFIER_ROLE) {
        Campaign storage campaign = _requireCampaign(campaignId);
        if (campaign.status != CampaignStatus.Approved) {
            revert InvalidCampaignStatus(campaignId, campaign.status);
        }

        campaign.status = CampaignStatus.Paused;

        emit CampaignPaused(campaignId, msg.sender, block.timestamp);
    }

    /**
     * @notice Resumes a paused campaign back to Approved status.
     */
    function unpauseCampaign(uint256 campaignId) external onlyRole(VERIFIER_ROLE) {
        Campaign storage campaign = _requireCampaign(campaignId);
        if (campaign.status != CampaignStatus.Paused) {
            revert InvalidCampaignStatus(campaignId, campaign.status);
        }

        campaign.status = CampaignStatus.Approved;

        emit CampaignUnpaused(campaignId, msg.sender, block.timestamp);
    }

    /**
     * @notice Marks an Approved or Paused campaign as Completed (no further donations).
     */
    function completeCampaign(uint256 campaignId) external onlyRole(VERIFIER_ROLE) {
        Campaign storage campaign = _requireCampaign(campaignId);
        if (
            campaign.status != CampaignStatus.Approved &&
            campaign.status != CampaignStatus.Paused
        ) {
            revert InvalidCampaignStatus(campaignId, campaign.status);
        }

        campaign.status = CampaignStatus.Completed;

        emit CampaignCompleted(campaignId, msg.sender, block.timestamp);
    }

    /**
     * @notice Allows DEFAULT_ADMIN_ROLE to update a campaign's recipient wallet safely.
     */
    function updateRecipient(
        uint256 campaignId,
        address payable newRecipient
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (newRecipient == address(0)) revert InvalidAddress();
        Campaign storage campaign = _requireCampaign(campaignId);

        address previousRecipient = campaign.recipient;
        campaign.recipient = newRecipient;

        emit CampaignRecipientUpdated(campaignId, previousRecipient, newRecipient, block.timestamp);
    }

    // ------------------------------------------------------------------------
    // Public Donations (No account required on-chain; Approved campaigns only)
    // ------------------------------------------------------------------------

    /**
     * @notice Donate Sepolia ETH to an approved campaign.
     */
    function donate(uint256 campaignId) external payable nonReentrant whenNotPaused {
        if (msg.value == 0) revert InvalidAmount();

        Campaign storage campaign = _requireCampaign(campaignId);
        if (campaign.status != CampaignStatus.Approved) {
            revert InvalidCampaignStatus(campaignId, campaign.status);
        }

        campaign.totalDonated += msg.value;
        totalDonationsAllCampaigns += msg.value;
        _donorContributions[campaignId][msg.sender] += msg.value;

        emit DonationReceived(campaignId, msg.sender, msg.value, block.timestamp);
    }

    // ------------------------------------------------------------------------
    // Authorized Withdrawals (TREASURY_ROLE Only — separate from VERIFIER_ROLE)
    // ------------------------------------------------------------------------

    /**
     * @notice Withdraws available funds to the campaign's designated recipient wallet.
     * @dev Follows Checks-Effects-Interactions and is protected by ReentrancyGuard.
     *      Allowed when campaign is Approved or Completed (not Rejected/Pending/Paused).
     */
    function withdraw(
        uint256 campaignId,
        uint256 amount,
        bytes32 reasonHash
    ) external onlyRole(TREASURY_ROLE) nonReentrant whenNotPaused {
        if (amount == 0) revert InvalidAmount();

        Campaign storage campaign = _requireCampaign(campaignId);
        if (
            campaign.status != CampaignStatus.Approved &&
            campaign.status != CampaignStatus.Completed
        ) {
            revert InvalidCampaignStatus(campaignId, campaign.status);
        }

        uint256 available = campaign.totalDonated - campaign.totalWithdrawn;
        if (amount > available) {
            revert InsufficientCampaignBalance(campaignId, available, amount);
        }

        // Effects BEFORE external interaction
        campaign.totalWithdrawn += amount;
        totalWithdrawalsAllCampaigns += amount;

        address payable recipient = campaign.recipient;

        emit FundsWithdrawn(
            campaignId,
            recipient,
            msg.sender,
            amount,
            reasonHash,
            block.timestamp
        );

        // External interaction
        (bool success, ) = recipient.call{value: amount}("");
        if (!success) revert TransferFailed();
    }

    // ------------------------------------------------------------------------
    // View Helpers
    // ------------------------------------------------------------------------

    function getCampaign(uint256 campaignId) external view returns (Campaign memory) {
        return _requireCampaign(campaignId);
    }

    function getCampaignBalance(uint256 campaignId) external view returns (uint256) {
        Campaign storage campaign = _requireCampaign(campaignId);
        return campaign.totalDonated - campaign.totalWithdrawn;
    }

    function getDonorContribution(
        uint256 campaignId,
        address donor
    ) external view returns (uint256) {
        _requireCampaign(campaignId);
        return _donorContributions[campaignId][donor];
    }

    function totalCampaigns() external view returns (uint256) {
        return _nextCampaignId - 1;
    }

    function _requireCampaign(uint256 campaignId) internal view returns (Campaign storage) {
        if (campaignId == 0 || campaignId >= _nextCampaignId) {
            revert CampaignNotFound(campaignId);
        }
        return _campaigns[campaignId];
    }
}
