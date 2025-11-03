# DAO Voting Platform - Trust-Based Governance

A blockchain-based voting platform for Decentralized Autonomous Organizations (DAOs) implementing dynamic trust coefficients based on game-theoretic principles.

**Master's Thesis Project:** *"Designing a voting mechanism on a blockchain platform for decentralized autonomous organizations using game theory"*

## 📋 Overview

This platform demonstrates a sophisticated voting mechanism where:
- **Trust coefficient** (t_i ∈ [0, 1.5]) dynamically adjusts based on voting behavior
- **Voting formula:** Q = Σ(k_i × p_i × t_i) where k_i ∈ {-1, 0, 1}, p_i = tokens/totalTokens
- **Quorum rule:** 50% + 1 of total tokens must participate
- **Trust updates:** Rewards for beneficial votes, penalties for harmful votes and abstentions

## 🏗️ Architecture

### Smart Contract (`contracts/DAOVotingSystem.sol`)
- **Solidity 0.8.20** with OpenZeppelin integration
- Dynamic trust coefficient system
- Automated trust updates based on voting outcomes
- Quorum-based proposal execution

### Frontend (`frontend/`)
- **React** with Vite for fast development
- **Ethers.js** for blockchain interaction
- **TailwindCSS** for modern UI
- **Recharts** for trust evolution visualization

### Backend
- **Hardhat** for local blockchain and deployment
- Automated deployment script with sample data

## 🚀 Quick Start

### Prerequisites

- Node.js (v16 or higher)
- MetaMask browser extension
- Git

### Installation

1. **Clone and setup:**
```bash
git clone <repository-url>
cd University
npm install
```

2. **Install frontend dependencies:**
```bash
cd frontend
npm install
cd ..
```

### Running the Platform

#### Step 1: Compile Smart Contract
```bash
npx hardhat compile
```

#### Step 2: Start Local Blockchain
```bash
npx hardhat node
```
Keep this terminal running. You'll see 20 test accounts with private keys.

#### Step 3: Deploy Contract (in new terminal)
```bash
npx hardhat run scripts/deploy.js --network localhost
```

The deployment script will:
- Deploy DAOVotingSystem contract
- Register 4 sample voters with tokens
- Create 3 sample proposals (2 beneficial, 1 malicious)
- Save contract info to `frontend/src/contractInfo.json`

#### Step 4: Start Frontend (in new terminal)
```bash
cd frontend
npm run dev
```

The app will open at `http://localhost:3000`

#### Step 5: Configure MetaMask

1. **Add Localhost Network:**
   - Network Name: Localhost 8545
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `1337`
   - Currency Symbol: `ETH`

2. **Import Test Account:**
   - Copy a private key from the Hardhat node terminal
   - MetaMask → Import Account → Paste private key

3. **Connect to the App:**
   - Click "Connect Wallet" in the app
   - Approve the connection in MetaMask

## 🎮 Using the Platform

### For Registered Voters

1. **View Your Stats:**
   - Token balance
   - Trust coefficient (starts at 1.0)
   - Consecutive abstentions count

2. **Create Proposals:**
   - Write a description
   - Mark as beneficial (H) or malicious (M)
   - Submit to blockchain

3. **Vote on Proposals:**
   - **👍 For:** Support the proposal
   - **👎 Against:** Oppose the proposal
   - **🤝 Abstain:** Skip voting

4. **Trust Updates After Voting:**
   - ✅ **+0.1** for beneficial vote (correct decision)
   - ❌ **-0.4/-0.3/-0.2** for harmful vote (depends on trust level)
   - ⚠️ **-0.1** for abstaining on beneficial proposal
   - ⚠️ **-0.2** for 3 consecutive abstentions

### For New Users

Click **"Register as Voter"** and enter token amount (e.g., 100)

## 📊 Game Theory Mechanics

### Trust Coefficient System

Trust coefficient t_i represents voter reliability:

```
t_i ∈ [0, 1.5]
- 0.0 = Completely unreliable
- 1.0 = Standard trust (initial value)
- 1.5 = Highly trusted voter
```

### Voting Weight Formula

Each vote contributes to proposal result Q:

```
Q = Σ(k_i × p_i × t_i)

where:
- k_i = vote decision (-1, 0, or +1)
- p_i = voter's token proportion (tokens_i / totalTokens)
- t_i = voter's trust coefficient (scaled 0-150, where 100 = 1.0)
```

**Proposal passes if Q > 0, rejected if Q < 0**

### Trust Update Rules

Based on thesis Section 2.3:

| Scenario | Trust Change | Condition |
|----------|-------------|-----------|
| Beneficial vote | +0.1 | Voted correctly (max 1.5) |
| Harmful vote | -0.4 | Current trust > 1.0 |
| Harmful vote | -0.3 | Current trust 0.5-1.0 |
| Harmful vote | -0.2 | Current trust ≤ 0.5 |
| Abstain on beneficial | -0.1 | Proposal was beneficial |
| 3 consecutive abstentions | -0.2 | Additional penalty |

## 🧪 Testing

### Run Hardhat Tests
```bash
npx hardhat test
```

### Manual Testing Scenarios

1. **Beneficial Proposal with Correct Votes:**
   - Create beneficial proposal
   - All voters vote "For"
   - Check trust increases by 0.1

2. **Malicious Proposal Rejection:**
   - Create malicious proposal
   - Vote "Against"
   - Verify trust increases

3. **Abstention Penalties:**
   - Abstain on 3 consecutive proposals
   - Observe trust decrease

4. **Quorum Testing:**
   - Check quorum progress bar
   - Proposal auto-executes at 50%+ tokens

## 📁 Project Structure

```
University/
├── contracts/
│   └── DAOVotingSystem.sol      # Main smart contract
├── scripts/
│   └── deploy.js                 # Deployment script
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Main React component
│   │   ├── main.jsx             # React entry point
│   │   ├── index.css            # Tailwind styles
│   │   ├── contractInfo.json    # Generated after deployment
│   │   └── DAOVotingSystem.json # Contract ABI
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── hardhat.config.js
├── package.json
└── README.md
```

## 🔧 Key Features

### Smart Contract
- ✅ Dynamic trust coefficient (0-1.5 range)
- ✅ Weighted voting with Q formula
- ✅ Automatic quorum detection (50% + 1)
- ✅ Trust updates after each vote
- ✅ Consecutive abstention tracking
- ✅ Beneficial vs. malicious proposal types
- ✅ Event emission for all key actions

### Frontend
- ✅ MetaMask wallet integration
- ✅ Real-time trust coefficient display
- ✅ Proposal creation interface
- ✅ Visual quorum progress bars
- ✅ Trust evolution chart (Recharts)
- ✅ Responsive design (Tailwind)
- ✅ Color-coded trust levels
- ✅ Vote history tracking

## 🎓 Thesis Integration

This implementation demonstrates:

1. **Section 2.3 - Trust Mechanism:**
   - Dynamic trust updates based on voting behavior
   - Penalty/reward system implementation
   - Trust bounds enforcement (0-1.5)

2. **Section 2.4 - Voting Algorithm:**
   - Q-value calculation
   - Quorum rules
   - Proposal execution logic

3. **Section 3.1 - Validation:**
   - Real blockchain deployment
   - Interactive testing environment
   - Visual trust evolution tracking

## 🔒 Security Considerations

- Trust values stored on-chain (immutable history)
- One vote per address per proposal
- Quorum prevents minority control
- Trust penalties discourage malicious behavior

## 🛠️ Development

### Modify Smart Contract
```bash
# Edit contracts/DAOVotingSystem.sol
npx hardhat compile
npx hardhat run scripts/deploy.js --network localhost
```

### Modify Frontend
```bash
cd frontend
# Edit src/App.jsx
# Changes auto-reload with Vite
```

### Add New Features

Example: Add voter types (Rational, Altruist, Opportunist)

1. Update contract struct
2. Modify deployment script
3. Update frontend display

## 📝 Common Commands

```bash
# Compile contracts
npx hardhat compile

# Start local blockchain
npx hardhat node

# Deploy to localhost
npx hardhat run scripts/deploy.js --network localhost

# Run tests
npx hardhat test

# Start frontend
cd frontend && npm run dev

# Clean build artifacts
npx hardhat clean
```

## 🐛 Troubleshooting

### "Nonce too high" error
Reset MetaMask: Settings → Advanced → Clear activity tab data

### Contract not found
Ensure Hardhat node is running and deployment completed successfully

### Frontend not connecting
Check MetaMask is connected to localhost:8545 (Chain ID 1337)

### Trust not updating
Click "Execute Proposal (Test)" button to manually trigger trust updates

## 📚 References

- [Hardhat Documentation](https://hardhat.org/docs)
- [Ethers.js Documentation](https://docs.ethers.org/)
- [React Documentation](https://react.dev/)
- [Solidity Documentation](https://docs.soliditylang.org/)

## 📄 License

MIT License - Free for academic and educational use

## 👨‍🎓 Author

Master's Thesis Project
*"Designing a voting mechanism on a blockchain platform for decentralized autonomous organizations using game theory"*

---

**For thesis defense presentation:**
1. Start Hardhat node
2. Deploy contract
3. Open frontend
4. Demonstrate voting scenarios
5. Show trust evolution chart
6. Explain Q-value formula
7. Discuss game theory implications
