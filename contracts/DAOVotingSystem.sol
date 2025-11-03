// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title DAOVotingSystem
 * @dev Implements a DAO voting mechanism with dynamic trust coefficients
 * based on game-theoretic principles for master's thesis demonstration
 * 
 * Trust coefficient t_i ∈ [0, 1.5] (stored as 0-150 where 100 = 1.0)
 * Voting formula: Q = Σ(k_i * p_i * t_i)
 * where k_i ∈ {-1, 0, 1}, p_i = tokens_i / totalTokens
 */
contract DAOVotingSystem {
    
    // ========== STRUCTS ==========
    
    struct Voter {
        address voterAddress;
        uint256 tokens;
        uint256 trust; // Scaled 0-150 (100 = 1.0, 150 = 1.5)
        bool hasVoted;
        int8 vote; // -1 = against, 0 = abstain, 1 = for
        uint8 consecutiveAbstentions;
    }
    
    struct Proposal {
        uint256 id;
        string description;
        bool isBeneficial; // true = H (honest/beneficial), false = M (malicious)
        bool executed;
        bool passed;
        int256 result; // Q value from formula
        uint256 totalVotes;
        uint256 createdAt;
    }
    
    // ========== STATE VARIABLES ==========
    
    mapping(address => Voter) public voters;
    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => mapping(address => bool)) public hasVotedOnProposal;
    
    address[] public voterAddresses;
    uint256 public proposalCount;
    uint256 public totalTokens;
    
    // Trust adjustment constants (scaled by 10 for precision)
    uint256 constant TRUST_REWARD = 10; // +0.1
    uint256 constant TRUST_PENALTY_HIGH = 40; // -0.4 (trust > 1.0)
    uint256 constant TRUST_PENALTY_MID = 30; // -0.3 (0.5 < trust ≤ 1.0)
    uint256 constant TRUST_PENALTY_LOW = 20; // -0.2 (trust ≤ 0.5)
    uint256 constant ABSTENTION_PENALTY = 10; // -0.1
    uint256 constant CONSECUTIVE_ABSTENTION_PENALTY = 20; // -0.2
    
    uint256 constant MAX_TRUST = 150; // 1.5
    uint256 constant DEFAULT_TRUST = 100; // 1.0
    uint256 constant MIN_TRUST = 0; // 0.0
    
    // ========== EVENTS ==========
    
    event VoterRegistered(address indexed voter, uint256 tokens, uint256 trust);
    event ProposalCreated(uint256 indexed proposalId, string description, bool isBeneficial);
    event VoteCast(address indexed voter, uint256 indexed proposalId, int8 vote);
    event ProposalExecuted(uint256 indexed proposalId, bool passed, int256 result);
    event TrustUpdated(address indexed voter, uint256 oldTrust, uint256 newTrust);
    
    // ========== CONSTRUCTOR ==========
    
    constructor() {
        // Initialize contract deployer as first voter with default trust
        _registerVoter(msg.sender, 100);
    }
    
    // ========== VOTER MANAGEMENT ==========
    
    /**
     * @dev Register a new voter with tokens and default trust
     * @param _tokens Number of governance tokens
     */
    function registerVoter(uint256 _tokens) external {
        require(_tokens > 0, "Tokens must be greater than 0");
        require(voters[msg.sender].tokens == 0, "Voter already registered");
        _registerVoter(msg.sender, _tokens);
    }
    
    /**
     * @dev Internal function to register voter
     */
    function _registerVoter(address _voter, uint256 _tokens) internal {
        voters[_voter] = Voter({
            voterAddress: _voter,
            tokens: _tokens,
            trust: DEFAULT_TRUST,
            hasVoted: false,
            vote: 0,
            consecutiveAbstentions: 0
        });
        
        voterAddresses.push(_voter);
        totalTokens += _tokens;
        
        emit VoterRegistered(_voter, _tokens, DEFAULT_TRUST);
    }
    
    /**
     * @dev Batch register voters (for testing/demo purposes)
     */
    function batchRegisterVoters(address[] memory _voters, uint256[] memory _tokens) external {
        require(_voters.length == _tokens.length, "Arrays length mismatch");
        
        for (uint i = 0; i < _voters.length; i++) {
            if (voters[_voters[i]].tokens == 0 && _tokens[i] > 0) {
                _registerVoter(_voters[i], _tokens[i]);
            }
        }
    }
    
    // ========== PROPOSAL MANAGEMENT ==========
    
    /**
     * @dev Create a new proposal
     * @param _description Description of the proposal
     * @param _isBeneficial Whether proposal is beneficial (H) or malicious (M)
     */
    function createProposal(string memory _description, bool _isBeneficial) external returns (uint256) {
        require(voters[msg.sender].tokens > 0, "Only registered voters can create proposals");
        
        uint256 proposalId = proposalCount++;
        
        proposals[proposalId] = Proposal({
            id: proposalId,
            description: _description,
            isBeneficial: _isBeneficial,
            executed: false,
            passed: false,
            result: 0,
            totalVotes: 0,
            createdAt: block.timestamp
        });
        
        emit ProposalCreated(proposalId, _description, _isBeneficial);
        return proposalId;
    }
    
    // ========== VOTING LOGIC ==========
    
    /**
     * @dev Cast a vote on a proposal
     * @param _proposalId ID of the proposal
     * @param _decision Vote decision: -1 (against), 0 (abstain), 1 (for)
     */
    function vote(uint256 _proposalId, int8 _decision) external {
        require(_proposalId < proposalCount, "Proposal does not exist");
        require(voters[msg.sender].tokens > 0, "Not a registered voter");
        require(!hasVotedOnProposal[_proposalId][msg.sender], "Already voted on this proposal");
        require(_decision >= -1 && _decision <= 1, "Invalid vote decision");
        require(!proposals[_proposalId].executed, "Proposal already executed");
        
        Proposal storage proposal = proposals[_proposalId];
        Voter storage voter = voters[msg.sender];
        
        // Record vote
        hasVotedOnProposal[_proposalId][msg.sender] = true;
        voter.hasVoted = true;
        voter.vote = _decision;
        proposal.totalVotes += voter.tokens;
        
        // Calculate weighted vote contribution: k_i * p_i * t_i
        // p_i = tokens_i / totalTokens
        // We multiply by 1000 for precision and store as int256
        int256 weightedVote = int256(_decision) * int256(voter.tokens) * int256(voter.trust);
        proposal.result += weightedVote;
        
        emit VoteCast(msg.sender, _proposalId, _decision);
        
        // Check if quorum reached (50% + 1 of total tokens)
        if (proposal.totalVotes * 2 > totalTokens) {
            _executeProposal(_proposalId);
        }
    }
    
    /**
     * @dev Execute proposal and update trust coefficients
     * @param _proposalId ID of the proposal to execute
     */
    function _executeProposal(uint256 _proposalId) internal {
        Proposal storage proposal = proposals[_proposalId];
        require(!proposal.executed, "Proposal already executed");
        
        // Determine if proposal passed based on Q value
        proposal.passed = proposal.result > 0;
        proposal.executed = true;
        
        // Update trust for all voters who participated
        _updateAllTrust(_proposalId);
        
        emit ProposalExecuted(_proposalId, proposal.passed, proposal.result);
    }
    
    /**
     * @dev Manually execute proposal if quorum not reached (for testing)
     */
    function executeProposal(uint256 _proposalId) external {
        require(_proposalId < proposalCount, "Proposal does not exist");
        Proposal storage proposal = proposals[_proposalId];
        require(!proposal.executed, "Proposal already executed");
        
        proposal.passed = proposal.result > 0;
        proposal.executed = true;
        
        _updateAllTrust(_proposalId);
        
        emit ProposalExecuted(_proposalId, proposal.passed, proposal.result);
    }
    
    // ========== TRUST UPDATE MECHANISM ==========
    
    /**
     * @dev Update trust coefficients for all voters based on voting behavior
     * Trust adjustment rules from thesis Section 2.3:
     * - Beneficial vote: +0.1 (max 1.5)
     * - Harmful vote: -0.4/-0.3/-0.2 depending on trust level
     * - Abstention on beneficial: -0.1
     * - 3 consecutive abstentions: -0.2
     */
    function _updateAllTrust(uint256 _proposalId) internal {
        Proposal storage proposal = proposals[_proposalId];
        
        for (uint i = 0; i < voterAddresses.length; i++) {
            address voterAddr = voterAddresses[i];
            
            if (hasVotedOnProposal[_proposalId][voterAddr]) {
                _updateVoterTrust(voterAddr, _proposalId);
            }
        }
    }
    
    /**
     * @dev Update trust for a specific voter based on their vote
     */
    function _updateVoterTrust(address _voterAddr, uint256 _proposalId) internal {
        Voter storage voter = voters[_voterAddr];
        Proposal storage proposal = proposals[_proposalId];
        
        uint256 oldTrust = voter.trust;
        uint256 newTrust = oldTrust;
        
        // Determine if vote was beneficial or harmful
        bool votedBeneficially = _isVoteBeneficial(voter.vote, proposal.isBeneficial, proposal.passed);
        
        if (voter.vote == 0) {
            // Abstention logic
            voter.consecutiveAbstentions++;
            
            if (proposal.isBeneficial) {
                // Penalty for abstaining on beneficial proposal
                newTrust = _decreaseTrust(newTrust, ABSTENTION_PENALTY);
            }
            
            if (voter.consecutiveAbstentions >= 3) {
                // Additional penalty for 3 consecutive abstentions
                newTrust = _decreaseTrust(newTrust, CONSECUTIVE_ABSTENTION_PENALTY);
                voter.consecutiveAbstentions = 0; // Reset counter
            }
        } else {
            // Reset abstention counter
            voter.consecutiveAbstentions = 0;
            
            if (votedBeneficially) {
                // Reward for beneficial vote
                newTrust = _increaseTrust(newTrust, TRUST_REWARD);
            } else {
                // Penalty for harmful vote (depends on current trust level)
                uint256 penalty = _getPenaltyAmount(oldTrust);
                newTrust = _decreaseTrust(newTrust, penalty);
            }
        }
        
        voter.trust = newTrust;
        
        if (oldTrust != newTrust) {
            emit TrustUpdated(_voterAddr, oldTrust, newTrust);
        }
    }
    
    /**
     * @dev Determine if a vote was beneficial
     */
    function _isVoteBeneficial(int8 _vote, bool _isBeneficial, bool _passed) internal pure returns (bool) {
        if (_isBeneficial) {
            // For beneficial proposals: voting FOR and it passes, or voting AGAINST and it fails
            return (_vote == 1 && _passed) || (_vote == -1 && !_passed);
        } else {
            // For malicious proposals: voting AGAINST and it fails, or voting FOR and it passes (harmful)
            return (_vote == -1 && !_passed) || (_vote == 1 && _passed);
        }
    }
    
    /**
     * @dev Get penalty amount based on current trust level
     */
    function _getPenaltyAmount(uint256 _currentTrust) internal pure returns (uint256) {
        if (_currentTrust > 100) {
            return TRUST_PENALTY_HIGH; // -0.4
        } else if (_currentTrust > 50) {
            return TRUST_PENALTY_MID; // -0.3
        } else {
            return TRUST_PENALTY_LOW; // -0.2
        }
    }
    
    /**
     * @dev Increase trust with max cap
     */
    function _increaseTrust(uint256 _current, uint256 _increase) internal pure returns (uint256) {
        uint256 newTrust = _current + _increase;
        return newTrust > MAX_TRUST ? MAX_TRUST : newTrust;
    }
    
    /**
     * @dev Decrease trust with min floor
     */
    function _decreaseTrust(uint256 _current, uint256 _decrease) internal pure returns (uint256) {
        if (_current < _decrease) {
            return MIN_TRUST;
        }
        return _current - _decrease;
    }
    
    // ========== VIEW FUNCTIONS ==========
    
    /**
     * @dev Get voter's trust coefficient
     */
    function getVoterTrust(address _voter) external view returns (uint256) {
        return voters[_voter].trust;
    }
    
    /**
     * @dev Get voter's trust as decimal (trust / 100)
     */
    function getVoterTrustDecimal(address _voter) external view returns (uint256 whole, uint256 decimal) {
        uint256 trust = voters[_voter].trust;
        whole = trust / 100;
        decimal = trust % 100;
    }
    
    /**
     * @dev Get voter details
     */
    function getVoter(address _voter) external view returns (
        address voterAddress,
        uint256 tokens,
        uint256 trust,
        uint8 consecutiveAbstentions
    ) {
        Voter memory v = voters[_voter];
        return (v.voterAddress, v.tokens, v.trust, v.consecutiveAbstentions);
    }
    
    /**
     * @dev Get proposal details
     */
    function getProposal(uint256 _proposalId) external view returns (
        uint256 id,
        string memory description,
        bool isBeneficial,
        bool executed,
        bool passed,
        int256 result,
        uint256 totalVotes
    ) {
        Proposal memory p = proposals[_proposalId];
        return (p.id, p.description, p.isBeneficial, p.executed, p.passed, p.result, p.totalVotes);
    }
    
    /**
     * @dev Check if quorum reached for proposal
     */
    function isQuorumReached(uint256 _proposalId) external view returns (bool) {
        return proposals[_proposalId].totalVotes * 2 > totalTokens;
    }
    
    /**
     * @dev Get all voter addresses
     */
    function getAllVoters() external view returns (address[] memory) {
        return voterAddresses;
    }
    
    /**
     * @dev Get quorum requirement
     */
    function getQuorumRequirement() external view returns (uint256) {
        return (totalTokens / 2) + 1;
    }
}
