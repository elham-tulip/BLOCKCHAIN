// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Give2Learn} from "../Give2Learn.sol";

/**
 * @title ReentrantRecipient
 * @notice Test-only mock contract that attempts reentrancy during withdrawal payout.
 */
contract ReentrantRecipient {
    Give2Learn public immutable target;
    uint256 public campaignId;
    uint256 public reenterCount;
    bool public attackSucceeded;

    constructor(Give2Learn _target) {
        target = _target;
    }

    function setCampaignId(uint256 _campaignId) external {
        campaignId = _campaignId;
    }

    receive() external payable {
        if (reenterCount < 2) {
            reenterCount++;
            try target.withdraw(campaignId, msg.value, keccak256("reenter")) {
                attackSucceeded = true;
            } catch {
                // Expected: blocked by ReentrancyGuard / AccessControl / InsufficientBalance
            }
        }
    }
}
