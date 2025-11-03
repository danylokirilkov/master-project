# Quick Start Guide - DAO Voting Platform

## 🚀 Get Running in 5 Minutes

### Prerequisites Check
- ✅ Node.js installed? Run: `node --version` (need v16+)
- ✅ MetaMask installed? Check browser extensions
- ✅ Git installed? Run: `git --version`

### Step-by-Step Setup

#### 1️⃣ Install Dependencies (2 minutes)
```bash
# In project root
npm install

# In frontend folder
cd frontend
npm install
cd ..
```

#### 2️⃣ Start Blockchain (30 seconds)
```bash
# Terminal 1
npx hardhat node
```
**⚠️ KEEP THIS TERMINAL OPEN!**

You'll see output like:
```
Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/

Accounts
========
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
...
```

#### 3️⃣ Deploy Contract (30 seconds)
```bash
# Terminal 2 (new terminal)
npx hardhat compile
npx hardhat run scripts/deploy.js --network localhost
```

Look for:
```
✅ DAOVotingSystem deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
✅ Registered voters:
   Rational Agent: 0x70997... (100 tokens)
   ...
```

#### 4️⃣ Start Frontend (30 seconds)
```bash
# Terminal 3 (new terminal)
cd frontend
npm run dev
```

Browser opens automatically at `http://localhost:3000`

#### 5️⃣ Configure MetaMask (1 minute)

**Add Network:**
- Click MetaMask extension
- Networks → Add Network → Add network manually
- Fill in:
  ```
  Network name: Localhost 8545
  RPC URL: http://127.0.0.1:8545
  Chain ID: 1337
  Currency symbol: ETH
  ```
- Save

**Import Test Account:**
- Go back to Terminal 1 (Hardhat node)
- Copy **Private Key** from Account #0
- MetaMask → Click account icon → Import Account
- Paste private key → Import
- You should see **10000 ETH** balance

#### 6️⃣ Connect & Vote! (30 seconds)
1. Click **"Connect Wallet"** in the app
2. Approve connection in MetaMask
3. You'll see your stats (100 tokens, trust 1.0)
4. Scroll down to proposals
5. Click **👍 For** or **👎 Against** on any proposal
6. Confirm transaction in MetaMask
7. Watch your trust coefficient update!

## 🎯 What to Try

### Experiment 1: Beneficial Vote
1. Vote **FOR** on "Increase treasury allocation" (beneficial)
2. After execution, your trust increases: `1.0 → 1.1`

### Experiment 2: Harmful Vote
1. Vote **FOR** on "Transfer 50% of funds" (malicious)
2. Other voters reject it
3. Your trust decreases: `1.0 → 0.7`

### Experiment 3: Abstention Penalty
1. Vote **Abstain** on a beneficial proposal 3 times
2. Trust decreases each time
3. After 3rd: extra penalty applied

### Experiment 4: Create Your Own Proposal
1. Scroll to "Create Proposal"
2. Enter description: "Hire new developers"
3. Check "This is a beneficial proposal"
4. Click **Create Proposal**
5. Switch accounts in MetaMask and vote on it!

## 🔄 Switch Between Test Accounts

To test voting from different perspectives:

1. MetaMask → Click account icon
2. Import Account → Paste another private key from Terminal 1
3. Switch between accounts
4. Each account can vote once per proposal

**Pre-registered test accounts from deployment:**
- Account #1: 100 tokens (Rational Agent)
- Account #2: 150 tokens (Altruist Agent)
- Account #3: 75 tokens (Opportunist Agent)
- Account #4: 125 tokens (Neutral Agent)

## ❗ Common Issues

### "Nonce too high" error
**Fix:** MetaMask → Settings → Advanced → Clear activity tab data

### "Cannot read properties of null"
**Fix:** Make sure Hardhat node is running in Terminal 1

### Frontend shows "Not registered"
**Fix:** Click "Register as Voter" and enter token amount (e.g., 100)

### MetaMask not connecting
**Fix:** 
- Check you're on "Localhost 8545" network
- Try disconnecting and reconnecting
- Refresh browser page

### Proposal not executing
**Fix:** Click "Execute Proposal (Test)" button manually

## 📊 Understanding the Numbers

### Trust Coefficient
- `1.50` = Maximum trust (excellent voter)
- `1.00` = Standard trust (starting value)
- `0.50` = Low trust (questionable decisions)
- `0.00` = Minimum trust (very poor record)

### Quorum Progress
- Shows % of tokens that voted
- Need `50% + 1` to execute automatically
- Green bar = quorum reached
- Blue bar = still collecting votes

### Q Value (Result)
- Positive number = proposal passes
- Negative number = proposal rejected
- Larger absolute value = stronger consensus

## 🎓 For Your Thesis Defense

**Demo Script:**

1. **Show the Dashboard** (30 sec)
   - Explain trust coefficient system
   - Point out quorum requirement

2. **Create Beneficial Proposal** (1 min)
   - Live creation
   - Explain H vs M marking

3. **Vote and Show Trust Update** (1 min)
   - Cast vote
   - Show trust increase/decrease
   - Explain Q formula

4. **Show Trust Evolution Chart** (30 sec)
   - Point out trend line
   - Discuss game theory implications

5. **Explain Code** (2 min)
   - Open `DAOVotingSystem.sol`
   - Show `_updateVoterTrust` function
   - Explain penalty/reward logic

**Total time: ~5 minutes**

## 🔗 Next Steps

- Read full [README.md](./README.md) for detailed documentation
- Check [contracts/DAOVotingSystem.sol](./contracts/DAOVotingSystem.sol) for implementation
- Run tests: `npx hardhat test`
- Modify trust rules and redeploy
- Add new features (voter types, time-locked proposals, etc.)

## 💡 Tips

- Keep Hardhat node terminal visible to see transaction logs
- Use browser console (F12) to see detailed errors
- Each new deployment requires MetaMask reset (clear activity)
- Save screenshots of trust evolution for thesis

---

**Happy voting! 🗳️**

Need help? Check the full README or open an issue.
