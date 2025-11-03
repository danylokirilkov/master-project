const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DAOVotingSystem", function () {
  let daoContract;
  let owner, voter1, voter2, voter3, voter4;

  beforeEach(async function () {
    [owner, voter1, voter2, voter3, voter4] = await ethers.getSigners();

    const DAOVotingSystem = await ethers.getContractFactory("DAOVotingSystem");
    daoContract = await DAOVotingSystem.deploy();
    await daoContract.waitForDeployment();

    // Register voters
    await daoContract.connect(voter1).registerVoter(100);
    await daoContract.connect(voter2).registerVoter(150);
    await daoContract.connect(voter3).registerVoter(75);
  });

  describe("Voter Registration", function () {
    it("Should register a voter with default trust", async function () {
      const voter = await daoContract.getVoter(voter1.address);
      expect(voter[1]).to.equal(100); // tokens
      expect(voter[2]).to.equal(100); // trust (1.0)
    });

    it("Should not allow duplicate registration", async function () {
      await expect(
        daoContract.connect(voter1).registerVoter(50)
      ).to.be.revertedWith("Voter already registered");
    });

    it("Should not allow registration with zero tokens", async function () {
      await expect(
        daoContract.connect(voter4).registerVoter(0)
      ).to.be.revertedWith("Tokens must be greater than 0");
    });

    it("Should update total tokens correctly", async function () {
      const totalTokens = await daoContract.totalTokens();
      // owner (100) + voter1 (100) + voter2 (150) + voter3 (75) = 425
      expect(totalTokens).to.equal(425);
    });
  });

  describe("Proposal Creation", function () {
    it("Should create a beneficial proposal", async function () {
      await daoContract.connect(voter1).createProposal("Test Proposal", true);
      const proposal = await daoContract.getProposal(0);
      
      expect(proposal[1]).to.equal("Test Proposal");
      expect(proposal[2]).to.equal(true); // isBeneficial
      expect(proposal[3]).to.equal(false); // executed
    });

    it("Should create a malicious proposal", async function () {
      await daoContract.connect(voter1).createProposal("Malicious Proposal", false);
      const proposal = await daoContract.getProposal(0);
      
      expect(proposal[2]).to.equal(false); // isBeneficial
    });

    it("Should increment proposal count", async function () {
      await daoContract.connect(voter1).createProposal("Proposal 1", true);
      await daoContract.connect(voter2).createProposal("Proposal 2", false);
      
      const count = await daoContract.proposalCount();
      expect(count).to.equal(2);
    });

    it("Should not allow non-voters to create proposals", async function () {
      await expect(
        daoContract.connect(voter4).createProposal("Test", true)
      ).to.be.revertedWith("Only registered voters can create proposals");
    });
  });

  describe("Voting Mechanism", function () {
    beforeEach(async function () {
      await daoContract.connect(voter1).createProposal("Beneficial Proposal", true);
    });

    it("Should allow voter to vote FOR", async function () {
      await daoContract.connect(voter1).vote(0, 1);
      const hasVoted = await daoContract.hasVotedOnProposal(0, voter1.address);
      expect(hasVoted).to.equal(true);
    });

    it("Should allow voter to vote AGAINST", async function () {
      await daoContract.connect(voter1).vote(0, -1);
      const hasVoted = await daoContract.hasVotedOnProposal(0, voter1.address);
      expect(hasVoted).to.equal(true);
    });

    it("Should allow voter to ABSTAIN", async function () {
      await daoContract.connect(voter1).vote(0, 0);
      const hasVoted = await daoContract.hasVotedOnProposal(0, voter1.address);
      expect(hasVoted).to.equal(true);
    });

    it("Should not allow double voting", async function () {
      await daoContract.connect(voter1).vote(0, 1);
      await expect(
        daoContract.connect(voter1).vote(0, -1)
      ).to.be.revertedWith("Already voted on this proposal");
    });

    it("Should not allow invalid vote decision", async function () {
      await expect(
        daoContract.connect(voter1).vote(0, 2)
      ).to.be.revertedWith("Invalid vote decision");
    });

    it("Should update total votes correctly", async function () {
      await daoContract.connect(voter1).vote(0, 1);
      const proposal = await daoContract.getProposal(0);
      expect(proposal[6]).to.equal(100); // totalVotes = voter1's tokens
    });
  });

  describe("Quorum and Execution", function () {
    beforeEach(async function () {
      await daoContract.connect(voter1).createProposal("Beneficial Proposal", true);
    });

    it("Should calculate quorum requirement correctly", async function () {
      const quorum = await daoContract.getQuorumRequirement();
      // (425 / 2) + 1 = 213
      expect(quorum).to.equal(213);
    });

    it("Should detect when quorum is reached", async function () {
      await daoContract.connect(voter1).vote(0, 1); // 100 tokens
      await daoContract.connect(voter2).vote(0, 1); // 150 tokens
      
      const isReached = await daoContract.isQuorumReached(0);
      expect(isReached).to.equal(true); // 250 > 213
    });

    it("Should auto-execute proposal when quorum reached", async function () {
      await daoContract.connect(voter1).vote(0, 1);
      await daoContract.connect(voter2).vote(0, 1);
      
      const proposal = await daoContract.getProposal(0);
      expect(proposal[3]).to.equal(true); // executed
    });

    it("Should pass proposal with positive Q value", async function () {
      // All vote FOR on beneficial proposal
      await daoContract.connect(voter1).vote(0, 1);
      await daoContract.connect(voter2).vote(0, 1);
      
      const proposal = await daoContract.getProposal(0);
      expect(proposal[4]).to.equal(true); // passed
    });
  });

  describe("Trust Coefficient Updates", function () {
    it("Should increase trust for beneficial vote", async function () {
      await daoContract.connect(voter1).createProposal("Beneficial Proposal", true);
      
      // All vote FOR - proposal passes
      await daoContract.connect(voter1).vote(0, 1);
      await daoContract.connect(voter2).vote(0, 1);
      
      const voter = await daoContract.getVoter(voter1.address);
      expect(voter[2]).to.equal(110); // 100 + 10 (0.1 increase)
    });

    it("Should decrease trust for harmful vote", async function () {
      await daoContract.connect(voter1).createProposal("Beneficial Proposal", true);
      
      // voter1 votes AGAINST beneficial proposal
      await daoContract.connect(voter1).vote(0, -1);
      // Others vote FOR to make it pass
      await daoContract.connect(voter2).vote(0, 1);
      
      const voter = await daoContract.getVoter(voter1.address);
      expect(voter[2]).to.be.lessThan(100); // Trust decreased
    });

    it("Should penalize abstention on beneficial proposal", async function () {
      await daoContract.connect(voter1).createProposal("Beneficial Proposal", true);
      
      await daoContract.connect(voter1).vote(0, 0); // Abstain
      await daoContract.connect(voter2).vote(0, 1);
      
      const voter = await daoContract.getVoter(voter1.address);
      expect(voter[2]).to.equal(90); // 100 - 10 (0.1 decrease)
    });

    it("Should track consecutive abstentions", async function () {
      // Create and abstain on 3 proposals
      for (let i = 0; i < 3; i++) {
        await daoContract.connect(voter1).createProposal(`Proposal ${i}`, true);
        await daoContract.connect(voter1).vote(i, 0); // Abstain
        await daoContract.connect(voter2).vote(i, 1); // Others vote to execute
      }
      
      const voter = await daoContract.getVoter(voter1.address);
      // Should have additional penalty for 3 consecutive abstentions
      expect(voter[2]).to.be.lessThan(80); // Significant trust loss
      expect(voter[3]).to.equal(0); // Counter reset after 3
    });

    it("Should not exceed max trust (1.5)", async function () {
      // Create multiple beneficial proposals and vote correctly
      for (let i = 0; i < 10; i++) {
        await daoContract.connect(voter1).createProposal(`Proposal ${i}`, true);
        await daoContract.connect(voter1).vote(i, 1);
        await daoContract.connect(voter2).vote(i, 1);
      }
      
      const voter = await daoContract.getVoter(voter1.address);
      expect(voter[2]).to.be.lessThanOrEqual(150); // Max 1.5
    });

    it("Should not go below min trust (0.0)", async function () {
      // Create malicious proposals and vote FOR them (harmful)
      for (let i = 0; i < 10; i++) {
        await daoContract.connect(voter1).createProposal(`Malicious ${i}`, false);
        await daoContract.connect(voter1).vote(i, 1); // Vote FOR malicious
        await daoContract.connect(voter2).vote(i, -1); // Others reject
      }
      
      const voter = await daoContract.getVoter(voter1.address);
      expect(voter[2]).to.be.greaterThanOrEqual(0); // Min 0.0
    });
  });

  describe("Q-Value Calculation", function () {
    it("Should calculate Q correctly for unanimous FOR votes", async function () {
      await daoContract.connect(voter1).createProposal("Test Proposal", true);
      
      await daoContract.connect(voter1).vote(0, 1);
      await daoContract.connect(voter2).vote(0, 1);
      await daoContract.connect(voter3).vote(0, 1);
      
      const proposal = await daoContract.getProposal(0);
      expect(proposal[5]).to.be.greaterThan(0); // Q > 0, should pass
    });

    it("Should calculate Q correctly for unanimous AGAINST votes", async function () {
      await daoContract.connect(voter1).createProposal("Test Proposal", true);
      
      await daoContract.connect(voter1).vote(0, -1);
      await daoContract.connect(voter2).vote(0, -1);
      await daoContract.connect(voter3).vote(0, -1);
      
      const proposal = await daoContract.getProposal(0);
      expect(proposal[5]).to.be.lessThan(0); // Q < 0, should fail
    });

    it("Should weight votes by token share", async function () {
      await daoContract.connect(voter1).createProposal("Test Proposal", true);
      
      // voter2 has more tokens (150) than voter1 (100)
      await daoContract.connect(voter1).vote(0, -1);
      await daoContract.connect(voter2).vote(0, 1);
      
      const proposal = await daoContract.getProposal(0);
      // voter2's vote should outweigh voter1's
      expect(proposal[5]).to.be.greaterThan(0);
    });
  });

  describe("View Functions", function () {
    it("Should return voter trust coefficient", async function () {
      const trust = await daoContract.getVoterTrust(voter1.address);
      expect(trust).to.equal(100);
    });

    it("Should return trust as decimal", async function () {
      const [whole, decimal] = await daoContract.getVoterTrustDecimal(voter1.address);
      expect(whole).to.equal(1);
      expect(decimal).to.equal(0);
    });

    it("Should return all voters", async function () {
      const voters = await daoContract.getAllVoters();
      expect(voters.length).to.equal(4); // owner + 3 registered voters
    });
  });

  describe("Edge Cases", function () {
    it("Should handle voting on non-existent proposal", async function () {
      await expect(
        daoContract.connect(voter1).vote(999, 1)
      ).to.be.revertedWith("Proposal does not exist");
    });

    it("Should not allow voting on executed proposal", async function () {
      await daoContract.connect(voter1).createProposal("Test", true);
      
      // Execute by reaching quorum
      await daoContract.connect(voter1).vote(0, 1);
      await daoContract.connect(voter2).vote(0, 1);
      
      // Try to vote again (different voter)
      await expect(
        daoContract.connect(voter3).vote(0, 1)
      ).to.be.revertedWith("Proposal already executed");
    });

    it("Should handle abstentions in Q calculation", async function () {
      await daoContract.connect(voter1).createProposal("Test", true);
      
      await daoContract.connect(voter1).vote(0, 0); // Abstain
      await daoContract.connect(voter2).vote(0, 1);
      await daoContract.connect(voter3).vote(0, 1);
      
      const proposal = await daoContract.getProposal(0);
      // Abstentions should not affect Q (k_i = 0)
      expect(proposal[5]).to.be.greaterThan(0);
    });
  });
});
