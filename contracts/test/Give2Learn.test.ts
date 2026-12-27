import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";

const CampaignType = {
  Individual: 0,
  UniversityWide: 1,
} as const;

const CampaignStatus = {
  Pending: 0,
  Approved: 1,
  Rejected: 2,
  Paused: 3,
  Completed: 4,
} as const;

describe("Give2Learn Smart Contract", function () {
  async function deployFixture() {
    const [admin, verifier, treasury, studentRecipient, universityRecipient, donor1, donor2, attacker] =
      await ethers.getSigners();

    const Give2LearnFactory = await ethers.getContractFactory("Give2Learn");
    const contract = await Give2LearnFactory.deploy(
      admin.address,
      verifier.address,
      treasury.address,
    );
    await contract.waitForDeployment();

    const ref1 = ethers.keccak256(ethers.toUtf8Bytes("supabase-campaign-uuid-001"));
    const ref2 = ethers.keccak256(ethers.toUtf8Bytes("supabase-campaign-uuid-002"));
    const reasonHash = ethers.keccak256(ethers.toUtf8Bytes("approved-disbursement-note"));

    return {
      contract,
      admin,
      verifier,
      treasury,
      studentRecipient,
      universityRecipient,
      donor1,
      donor2,
      attacker,
      ref1,
      ref2,
      reasonHash,
    };
  }

  describe("Deployment & Access Control", function () {
    it("assigns separate admin, verifier, and treasury roles", async function () {
      const { contract, admin, verifier, treasury } = await loadFixture(deployFixture);

      const DEFAULT_ADMIN_ROLE = await contract.DEFAULT_ADMIN_ROLE();
      const VERIFIER_ROLE = await contract.VERIFIER_ROLE();
      const TREASURY_ROLE = await contract.TREASURY_ROLE();

      expect(await contract.hasRole(DEFAULT_ADMIN_ROLE, admin.address)).to.equal(true);
      expect(await contract.hasRole(VERIFIER_ROLE, verifier.address)).to.equal(true);
      expect(await contract.hasRole(TREASURY_ROLE, treasury.address)).to.equal(true);

      // Verifier cannot withdraw; Treasury cannot verify
      expect(await contract.hasRole(TREASURY_ROLE, verifier.address)).to.equal(false);
      expect(await contract.hasRole(VERIFIER_ROLE, treasury.address)).to.equal(false);
    });

    it("reverts if any constructor role address is zero", async function () {
      const [admin, verifier, treasury] = await ethers.getSigners();
      const Factory = await ethers.getContractFactory("Give2Learn");

      await expect(
        Factory.deploy(ethers.ZeroAddress, verifier.address, treasury.address),
      ).to.be.revertedWithCustomError(Factory, "InvalidAddress");

      await expect(
        Factory.deploy(admin.address, ethers.ZeroAddress, treasury.address),
      ).to.be.revertedWithCustomError(Factory, "InvalidAddress");

      await expect(
        Factory.deploy(admin.address, verifier.address, ethers.ZeroAddress),
      ).to.be.revertedWithCustomError(Factory, "InvalidAddress");
    });

    it("rejects direct ETH transfers to prevent untracked funds", async function () {
      const { contract, donor1 } = await loadFixture(deployFixture);

      await expect(
        donor1.sendTransaction({
          to: await contract.getAddress(),
          value: ethers.parseEther("0.1"),
        }),
      ).to.be.revertedWithCustomError(contract, "DirectTransferNotAllowed");
    });
  });

  describe("Campaign Creation & Verification", function () {
    it("creates Individual and UniversityWide campaigns in Pending status", async function () {
      const { contract, verifier, studentRecipient, universityRecipient, ref1, ref2 } =
        await loadFixture(deployFixture);

      await expect(
        contract
          .connect(verifier)
          .createCampaign(ref1, CampaignType.Individual, studentRecipient.address),
      )
        .to.emit(contract, "CampaignCreated")
        .withArgs(
          1n,
          ref1,
          CampaignType.Individual,
          studentRecipient.address,
          verifier.address,
          (v: bigint) => v > 0n,
        );

      await contract
        .connect(verifier)
        .createCampaign(ref2, CampaignType.UniversityWide, universityRecipient.address);

      expect(await contract.totalCampaigns()).to.equal(2n);

      const c1 = await contract.getCampaign(1n);
      expect(c1.campaignType).to.equal(CampaignType.Individual);
      expect(c1.status).to.equal(CampaignStatus.Pending);
      expect(c1.recipient).to.equal(studentRecipient.address);

      const c2 = await contract.getCampaign(2n);
      expect(c2.campaignType).to.equal(CampaignType.UniversityWide);
      expect(c2.recipient).to.equal(universityRecipient.address);
    });

    it("prevents duplicate externalRefHash, zero ref, zero recipient, or unauthorized creation", async function () {
      const { contract, verifier, studentRecipient, attacker, ref1 } =
        await loadFixture(deployFixture);

      await expect(
        contract
          .connect(attacker)
          .createCampaign(ref1, CampaignType.Individual, studentRecipient.address),
      ).to.be.reverted;

      await expect(
        contract
          .connect(verifier)
          .createCampaign(ethers.ZeroHash, CampaignType.Individual, studentRecipient.address),
      ).to.be.revertedWithCustomError(contract, "InvalidExternalRef");

      await expect(
        contract
          .connect(verifier)
          .createCampaign(ref1, CampaignType.Individual, ethers.ZeroAddress),
      ).to.be.revertedWithCustomError(contract, "InvalidAddress");

      await contract
        .connect(verifier)
        .createCampaign(ref1, CampaignType.Individual, studentRecipient.address);

      await expect(
        contract
          .connect(verifier)
          .createCampaign(ref1, CampaignType.Individual, studentRecipient.address),
      ).to.be.revertedWithCustomError(contract, "DuplicateExternalRef");
    });

    it("allows VERIFIER_ROLE to verify or reject Pending campaigns", async function () {
      const { contract, verifier, treasury, studentRecipient, universityRecipient, ref1, ref2, reasonHash } =
        await loadFixture(deployFixture);

      await contract
        .connect(verifier)
        .createCampaign(ref1, CampaignType.Individual, studentRecipient.address);
      await contract
        .connect(verifier)
        .createCampaign(ref2, CampaignType.UniversityWide, universityRecipient.address);

      // Treasury role MUST NOT be able to verify campaigns
      await expect(contract.connect(treasury).verifyCampaign(1n)).to.be.reverted;

      await expect(contract.connect(verifier).verifyCampaign(1n))
        .to.emit(contract, "CampaignVerified")
        .withArgs(1n, verifier.address, (v: bigint) => v > 0n);

      const c1 = await contract.getCampaign(1n);
      expect(c1.status).to.equal(CampaignStatus.Approved);
      expect(c1.verifiedAt).to.be.gt(0n);

      await expect(contract.connect(verifier).rejectCampaign(2n, reasonHash))
        .to.emit(contract, "CampaignRejected")
        .withArgs(2n, verifier.address, reasonHash, (v: bigint) => v > 0n);

      // Cannot verify a rejected campaign
      await expect(contract.connect(verifier).verifyCampaign(2n)).to.be.revertedWithCustomError(
        contract,
        "InvalidCampaignStatus",
      );
    });
  });

  describe("Donations", function () {
    it("accepts Sepolia ETH donations for Approved campaigns and tracks balances accurately", async function () {
      const { contract, verifier, studentRecipient, donor1, donor2, ref1 } =
        await loadFixture(deployFixture);

      await contract
        .connect(verifier)
        .createCampaign(ref1, CampaignType.Individual, studentRecipient.address);
      await contract.connect(verifier).verifyCampaign(1n);

      const amount1 = ethers.parseEther("0.25");
      const amount2 = ethers.parseEther("0.5");

      await expect(contract.connect(donor1).donate(1n, { value: amount1 }))
        .to.emit(contract, "DonationReceived")
        .withArgs(1n, donor1.address, amount1, (v: bigint) => v > 0n);

      await contract.connect(donor2).donate(1n, { value: amount2 });

      expect(await contract.getCampaignBalance(1n)).to.equal(amount1 + amount2);
      expect(await contract.getDonorContribution(1n, donor1.address)).to.equal(amount1);
      expect(await contract.getDonorContribution(1n, donor2.address)).to.equal(amount2);
      expect(await contract.totalDonationsAllCampaigns()).to.equal(amount1 + amount2);
    });

    it("rejects zero-value donations, non-existent IDs, and unapproved/paused/completed campaigns", async function () {
      const { contract, verifier, studentRecipient, donor1, ref1, reasonHash } =
        await loadFixture(deployFixture);

      await expect(
        contract.connect(donor1).donate(99n, { value: ethers.parseEther("0.1") }),
      ).to.be.revertedWithCustomError(contract, "CampaignNotFound");

      await contract
        .connect(verifier)
        .createCampaign(ref1, CampaignType.Individual, studentRecipient.address);

      // Pending campaign
      await expect(
        contract.connect(donor1).donate(1n, { value: ethers.parseEther("0.1") }),
      ).to.be.revertedWithCustomError(contract, "InvalidCampaignStatus");

      // Approve then test zero value
      await contract.connect(verifier).verifyCampaign(1n);
      await expect(
        contract.connect(donor1).donate(1n, { value: 0n }),
      ).to.be.revertedWithCustomError(contract, "InvalidAmount");

      // Pause blocks donations
      await contract.connect(verifier).pauseCampaign(1n);
      await expect(
        contract.connect(donor1).donate(1n, { value: ethers.parseEther("0.1") }),
      ).to.be.revertedWithCustomError(contract, "InvalidCampaignStatus");

      // Complete blocks donations
      await contract.connect(verifier).completeCampaign(1n);
      await expect(
        contract.connect(donor1).donate(1n, { value: ethers.parseEther("0.1") }),
      ).to.be.revertedWithCustomError(contract, "InvalidCampaignStatus");

      // Reject reasonHash helper unused warning silencer check
      expect(reasonHash).to.not.equal(ethers.ZeroHash);
    });
  });

  describe("Withdrawals & Security", function () {
    it("allows ONLY TREASURY_ROLE to withdraw available funds to the designated recipient", async function () {
      const { contract, verifier, treasury, studentRecipient, donor1, attacker, ref1, reasonHash } =
        await loadFixture(deployFixture);

      await contract
        .connect(verifier)
        .createCampaign(ref1, CampaignType.Individual, studentRecipient.address);
      await contract.connect(verifier).verifyCampaign(1n);

      const donationAmount = ethers.parseEther("1.0");
      const withdrawAmount = ethers.parseEther("0.4");
      await contract.connect(donor1).donate(1n, { value: donationAmount });

      // Verifier CANNOT withdraw
      await expect(contract.connect(verifier).withdraw(1n, withdrawAmount, reasonHash)).to.be.reverted;

      // Attacker CANNOT withdraw
      await expect(contract.connect(attacker).withdraw(1n, withdrawAmount, reasonHash)).to.be.reverted;

      // Cannot withdraw more than balance
      await expect(
        contract.connect(treasury).withdraw(1n, ethers.parseEther("2.0"), reasonHash),
      ).to.be.revertedWithCustomError(contract, "InsufficientCampaignBalance");

      // Cannot withdraw zero
      await expect(
        contract.connect(treasury).withdraw(1n, 0n, reasonHash),
      ).to.be.revertedWithCustomError(contract, "InvalidAmount");

      const recipientBefore = await ethers.provider.getBalance(studentRecipient.address);

      await expect(contract.connect(treasury).withdraw(1n, withdrawAmount, reasonHash))
        .to.emit(contract, "FundsWithdrawn")
        .withArgs(
          1n,
          studentRecipient.address,
          treasury.address,
          withdrawAmount,
          reasonHash,
          (v: bigint) => v > 0n,
        );

      const recipientAfter = await ethers.provider.getBalance(studentRecipient.address);
      expect(recipientAfter - recipientBefore).to.equal(withdrawAmount);
      expect(await contract.getCampaignBalance(1n)).to.equal(donationAmount - withdrawAmount);
      expect(await contract.totalWithdrawalsAllCampaigns()).to.equal(withdrawAmount);
    });

    it("blocks withdrawals on paused campaigns and allows them on completed campaigns", async function () {
      const { contract, verifier, treasury, studentRecipient, donor1, ref1, reasonHash } =
        await loadFixture(deployFixture);

      await contract
        .connect(verifier)
        .createCampaign(ref1, CampaignType.Individual, studentRecipient.address);
      await contract.connect(verifier).verifyCampaign(1n);
      await contract.connect(donor1).donate(1n, { value: ethers.parseEther("0.5") });

      await contract.connect(verifier).pauseCampaign(1n);
      await expect(
        contract.connect(treasury).withdraw(1n, ethers.parseEther("0.2"), reasonHash),
      ).to.be.revertedWithCustomError(contract, "InvalidCampaignStatus");

      // Completing a campaign still allows treasury to disburse collected funds
      await contract.connect(verifier).completeCampaign(1n);
      await expect(
        contract.connect(treasury).withdraw(1n, ethers.parseEther("0.5"), reasonHash),
      ).to.emit(contract, "FundsWithdrawn");
      expect(await contract.getCampaignBalance(1n)).to.equal(0n);
    });

    it("defends against reentrancy attacks during withdrawal", async function () {
      const { contract, verifier, treasury, donor1, ref1, reasonHash } =
        await loadFixture(deployFixture);

      const MockFactory = await ethers.getContractFactory("ReentrantRecipient");
      const maliciousRecipient = await MockFactory.deploy(await contract.getAddress());
      await maliciousRecipient.waitForDeployment();

      await contract
        .connect(verifier)
        .createCampaign(ref1, CampaignType.Individual, await maliciousRecipient.getAddress());
      await maliciousRecipient.setCampaignId(1n);
      await contract.connect(verifier).verifyCampaign(1n);

      await contract.connect(donor1).donate(1n, { value: ethers.parseEther("1.0") });

      await contract.connect(treasury).withdraw(1n, ethers.parseEther("0.25"), reasonHash);

      expect(await maliciousRecipient.attackSucceeded()).to.equal(false);
      expect(await contract.getCampaignBalance(1n)).to.equal(ethers.parseEther("0.75"));
    });

    it("enforces emergency contract pause and admin-only recipient updates", async function () {
      const { contract, admin, verifier, treasury, studentRecipient, universityRecipient, donor1, ref1, reasonHash } =
        await loadFixture(deployFixture);

      await contract
        .connect(verifier)
        .createCampaign(ref1, CampaignType.Individual, studentRecipient.address);
      await contract.connect(verifier).verifyCampaign(1n);

      await expect(contract.connect(verifier).pause()).to.be.reverted;

      await contract.connect(admin).pause();
      await expect(
        contract.connect(donor1).donate(1n, { value: ethers.parseEther("0.1") }),
      ).to.be.revertedWithCustomError(contract, "EnforcedPause");

      await contract.connect(admin).unpause();
      await contract.connect(donor1).donate(1n, { value: ethers.parseEther("0.2") });

      await expect(
        contract.connect(verifier).updateRecipient(1n, universityRecipient.address),
      ).to.be.reverted;

      await expect(contract.connect(admin).updateRecipient(1n, universityRecipient.address))
        .to.emit(contract, "CampaignRecipientUpdated")
        .withArgs(1n, studentRecipient.address, universityRecipient.address, (v: bigint) => v > 0n);

      await expect(
        contract.connect(treasury).withdraw(1n, ethers.parseEther("0.2"), reasonHash),
      ).to.emit(contract, "FundsWithdrawn");
    });
  });
});
