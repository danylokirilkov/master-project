import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import contractABI from './DAOVotingSystem.json';
import contractInfo from './contractInfo.json';

function App() {
  // State management
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  
  // DAO state
  const [voterInfo, setVoterInfo] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [totalTokens, setTotalTokens] = useState(0);
  const [quorumRequired, setQuorumRequired] = useState(0);
  
  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [newProposalDesc, setNewProposalDesc] = useState('');
  const [newProposalBeneficial, setNewProposalBeneficial] = useState(true);
  const [trustHistory, setTrustHistory] = useState([]);
  
  // Connect wallet
  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        setError('Please install MetaMask to use this application');
        return;
      }

      const web3Provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await web3Provider.send("eth_requestAccounts", []);
      const web3Signer = await web3Provider.getSigner();
      
      setProvider(web3Provider);
      setSigner(web3Signer);
      setAccount(accounts[0]);
      setIsConnected(true);
      
      // Initialize contract
      const daoContract = new ethers.Contract(
        contractInfo.address,
        contractABI.abi,
        web3Signer
      );
      setContract(daoContract);
      
      setSuccess('Wallet connected successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
      setError('Failed to connect wallet: ' + err.message);
    }
  };

  // Load DAO data
  const loadDAOData = async () => {
    if (!contract || !account) return;
    
    try {
      setLoading(true);
      
      // Get voter info
      const voter = await contract.getVoter(account);
      setVoterInfo({
        address: voter[0],
        tokens: voter[1].toString(),
        trust: voter[2].toString(),
        consecutiveAbstentions: voter[3].toString()
      });
      
      // Get total tokens and quorum
      const total = await contract.totalTokens();
      const quorum = await contract.getQuorumRequirement();
      setTotalTokens(total.toString());
      setQuorumRequired(quorum.toString());
      
      // Load proposals
      const proposalCount = await contract.proposalCount();
      const proposalList = [];
      
      for (let i = 0; i < proposalCount; i++) {
        const proposal = await contract.getProposal(i);
        const hasVoted = await contract.hasVotedOnProposal(i, account);
        const isQuorumReached = await contract.isQuorumReached(i);
        
        proposalList.push({
          id: proposal[0].toString(),
          description: proposal[1],
          isBeneficial: proposal[2],
          executed: proposal[3],
          passed: proposal[4],
          result: proposal[5].toString(),
          totalVotes: proposal[6].toString(),
          hasVoted,
          isQuorumReached
        });
      }
      
      setProposals(proposalList);
      
    } catch (err) {
      console.error(err);
      setError('Failed to load DAO data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Create proposal
  const createProposal = async (e) => {
    e.preventDefault();
    if (!contract || !newProposalDesc) return;
    
    try {
      setLoading(true);
      setError('');
      
      const tx = await contract.createProposal(newProposalDesc, newProposalBeneficial);
      await tx.wait();
      
      setSuccess('Proposal created successfully!');
      setNewProposalDesc('');
      setTimeout(() => setSuccess(''), 3000);
      
      await loadDAOData();
    } catch (err) {
      console.error(err);
      setError('Failed to create proposal: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Vote on proposal
  const vote = async (proposalId, decision) => {
    if (!contract) return;
    
    try {
      setLoading(true);
      setError('');
      
      // Store trust before voting
      const trustBefore = voterInfo ? parseInt(voterInfo.trust) : 100;
      
      const tx = await contract.vote(proposalId, decision);
      await tx.wait();
      
      setSuccess(`Vote cast successfully! (${decision === 1 ? 'For' : decision === -1 ? 'Against' : 'Abstain'})`);
      setTimeout(() => setSuccess(''), 3000);
      
      // Reload data to see updated trust
      await loadDAOData();
      
      // Add to trust history
      const trustAfter = voterInfo ? parseInt(voterInfo.trust) : 100;
      setTrustHistory(prev => [...prev, {
        proposal: proposalId,
        trustBefore: trustBefore / 100,
        trustAfter: trustAfter / 100,
        timestamp: new Date().toLocaleTimeString()
      }]);
      
    } catch (err) {
      console.error(err);
      setError('Failed to vote: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Execute proposal manually (for testing when quorum not reached)
  const executeProposal = async (proposalId) => {
    if (!contract) return;
    
    try {
      setLoading(true);
      setError('');
      
      const tx = await contract.executeProposal(proposalId);
      await tx.wait();
      
      setSuccess('Proposal executed successfully!');
      setTimeout(() => setSuccess(''), 3000);
      
      await loadDAOData();
    } catch (err) {
      console.error(err);
      setError('Failed to execute proposal: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Register as voter
  const registerVoter = async () => {
    if (!contract) return;
    
    try {
      setLoading(true);
      setError('');
      
      const tokens = prompt('Enter number of tokens (e.g., 100):');
      if (!tokens || isNaN(tokens)) {
        setError('Invalid token amount');
        return;
      }
      
      const tx = await contract.registerVoter(parseInt(tokens));
      await tx.wait();
      
      setSuccess('Registered as voter successfully!');
      setTimeout(() => setSuccess(''), 3000);
      
      await loadDAOData();
    } catch (err) {
      console.error(err);
      setError('Failed to register: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load data when contract is ready
  useEffect(() => {
    if (contract && account) {
      loadDAOData();
    }
  }, [contract, account]);

  // Listen for account changes
  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          loadDAOData();
        } else {
          setIsConnected(false);
          setAccount('');
        }
      });
    }
  }, []);

  // Helper functions
  const formatTrust = (trust) => {
    const trustValue = parseInt(trust) / 100;
    return trustValue.toFixed(2);
  };

  const getTrustColor = (trust) => {
    const trustValue = parseInt(trust);
    if (trustValue >= 120) return 'text-green-600';
    if (trustValue >= 80) return 'text-blue-600';
    if (trustValue >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getQuorumPercentage = (totalVotes) => {
    if (totalTokens === 0) return 0;
    return ((parseInt(totalVotes) / parseInt(totalTokens)) * 100).toFixed(1);
  };

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="card mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                DAO Voting Platform
              </h1>
              <p className="text-gray-600">
                Trust-Based Governance using Game Theory
              </p>
            </div>
            
            {!isConnected ? (
              <button onClick={connectWallet} className="btn-primary">
                Connect Wallet
              </button>
            ) : (
              <div className="text-right">
                <div className="text-sm text-gray-600">Connected</div>
                <div className="font-mono text-xs text-gray-800">
                  {account.substring(0, 6)}...{account.substring(38)}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Error/Success Messages */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
            {success}
          </div>
        )}

        {isConnected && (
          <>
            {/* Voter Info */}
            {voterInfo && parseInt(voterInfo.tokens) > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="card">
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">Your Tokens</h3>
                  <div className="text-3xl font-bold text-primary">
                    {voterInfo.tokens}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    {((parseInt(voterInfo.tokens) / parseInt(totalTokens)) * 100).toFixed(2)}% of total
                  </div>
                </div>

                <div className="card">
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">Trust Coefficient</h3>
                  <div className={`text-3xl font-bold ${getTrustColor(voterInfo.trust)}`}>
                    {formatTrust(voterInfo.trust)}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Range: 0.0 - 1.5
                  </div>
                </div>

                <div className="card">
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">Abstentions</h3>
                  <div className="text-3xl font-bold text-gray-800">
                    {voterInfo.consecutiveAbstentions}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Consecutive (max 3)
                  </div>
                </div>
              </div>
            ) : (
              <div className="card mb-8 text-center">
                <p className="text-gray-600 mb-4">You are not registered as a voter</p>
                <button onClick={registerVoter} className="btn-primary" disabled={loading}>
                  Register as Voter
                </button>
              </div>
            )}

            {/* DAO Statistics */}
            <div className="card mb-8">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">DAO Statistics</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <div className="text-sm text-gray-600">Total Tokens</div>
                  <div className="text-2xl font-bold text-gray-800">{totalTokens}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-600">Quorum Required</div>
                  <div className="text-2xl font-bold text-gray-800">{quorumRequired}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-600">Total Proposals</div>
                  <div className="text-2xl font-bold text-gray-800">{proposals.length}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-600">Active Proposals</div>
                  <div className="text-2xl font-bold text-gray-800">
                    {proposals.filter(p => !p.executed).length}
                  </div>
                </div>
              </div>
            </div>

            {/* Create Proposal */}
            {voterInfo && parseInt(voterInfo.tokens) > 0 && (
              <div className="card mb-8">
                <h3 className="text-xl font-semibold text-gray-800 mb-4">Create Proposal</h3>
                <form onSubmit={createProposal}>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={newProposalDesc}
                      onChange={(e) => setNewProposalDesc(e.target.value)}
                      className="input"
                      rows="3"
                      placeholder="Describe the proposal..."
                      required
                    />
                  </div>
                  <div className="mb-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={newProposalBeneficial}
                        onChange={(e) => setNewProposalBeneficial(e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm font-medium text-gray-700">
                        This is a beneficial proposal (H) - uncheck for malicious (M)
                      </span>
                    </label>
                  </div>
                  <button type="submit" className="btn-primary" disabled={loading}>
                    {loading ? 'Creating...' : 'Create Proposal'}
                  </button>
                </form>
              </div>
            )}

            {/* Proposals List */}
            <div className="space-y-6 mb-8">
              <h3 className="text-2xl font-semibold text-gray-800">Proposals</h3>
              
              {proposals.length === 0 ? (
                <div className="card text-center text-gray-600">
                  No proposals yet. Create the first one!
                </div>
              ) : (
                proposals.map((proposal) => (
                  <div key={proposal.id} className="card">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="badge-info">Proposal #{proposal.id}</span>
                          {proposal.isBeneficial ? (
                            <span className="badge-success">Beneficial (H)</span>
                          ) : (
                            <span className="badge-danger">Malicious (M)</span>
                          )}
                          {proposal.executed && (
                            <span className={proposal.passed ? 'badge-success' : 'badge-danger'}>
                              {proposal.passed ? '✓ Passed' : '✗ Rejected'}
                            </span>
                          )}
                        </div>
                        <h4 className="text-lg font-semibold text-gray-800 mb-2">
                          {proposal.description}
                        </h4>
                      </div>
                    </div>

                    {/* Voting Progress */}
                    <div className="mb-4">
                      <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Quorum Progress</span>
                        <span>{getQuorumPercentage(proposal.totalVotes)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            proposal.isQuorumReached ? 'bg-green-500' : 'bg-blue-500'
                          }`}
                          style={{ width: `${Math.min(getQuorumPercentage(proposal.totalVotes), 100)}%` }}
                        ></div>
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        {proposal.totalVotes} / {quorumRequired} tokens voted
                      </div>
                    </div>

                    {/* Voting Result */}
                    {proposal.executed && (
                      <div className="mb-4 p-3 bg-gray-100 rounded">
                        <div className="text-sm font-semibold text-gray-700">
                          Result (Q value): {proposal.result}
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          Formula: Q = Σ(k_i × p_i × t_i)
                        </div>
                      </div>
                    )}

                    {/* Vote Buttons */}
                    {!proposal.executed && voterInfo && parseInt(voterInfo.tokens) > 0 && (
                      <div className="flex gap-2">
                        {!proposal.hasVoted ? (
                          <>
                            <button
                              onClick={() => vote(proposal.id, 1)}
                              className="btn-success flex-1"
                              disabled={loading}
                            >
                              👍 For
                            </button>
                            <button
                              onClick={() => vote(proposal.id, 0)}
                              className="btn-warning flex-1"
                              disabled={loading}
                            >
                              🤝 Abstain
                            </button>
                            <button
                              onClick={() => vote(proposal.id, -1)}
                              className="btn-danger flex-1"
                              disabled={loading}
                            >
                              👎 Against
                            </button>
                          </>
                        ) : (
                          <div className="w-full text-center py-2 bg-gray-100 rounded text-gray-600">
                            ✓ You have voted on this proposal
                          </div>
                        )}
                      </div>
                    )}

                    {/* Execute button for testing */}
                    {!proposal.executed && proposal.totalVotes > 0 && (
                      <div className="mt-3">
                        <button
                          onClick={() => executeProposal(proposal.id)}
                          className="btn bg-purple-600 text-white hover:bg-purple-700 text-sm"
                          disabled={loading}
                        >
                          Execute Proposal (Test)
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Trust Evolution Chart */}
            {trustHistory.length > 0 && (
              <div className="card">
                <h3 className="text-xl font-semibold text-gray-800 mb-4">
                  Your Trust Evolution
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={trustHistory}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="timestamp" />
                    <YAxis domain={[0, 1.5]} />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="trustAfter"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      name="Trust Coefficient"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className="mt-8 text-center text-white text-sm">
          <p>Master's Thesis: "Designing a voting mechanism on a blockchain platform</p>
          <p>for decentralized autonomous organizations using game theory"</p>
          <p className="mt-2 opacity-75">Contract: {contractInfo.address}</p>
        </div>
      </div>
    </div>
  );
}

export default App;
