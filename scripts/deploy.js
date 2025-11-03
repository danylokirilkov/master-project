const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 Deploying DAOVotingSystem contract...\n");

  // Get signers
  const [deployer, ...voters] = await hre.ethers.getSigners();
  console.log("📝 Deploying with account:", deployer.address);
  console.log("💰 Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString());

  // Deploy contract
  const DAOVotingSystem = await hre.ethers.getContractFactory("DAOVotingSystem");
  const daoContract = await DAOVotingSystem.deploy();
  await daoContract.waitForDeployment();

  const contractAddress = await daoContract.getAddress();
  console.log("\n✅ DAOVotingSystem deployed to:", contractAddress);

  // Register sample voters for testing
  console.log("\n👥 Registering sample voters...");
  
  const sampleVoters = [
    { address: voters[0].address, tokens: 100, type: "Rational Agent" },
    { address: voters[1].address, tokens: 150, type: "Altruist Agent" },
    { address: voters[2].address, tokens: 75, type: "Opportunist Agent" },
    { address: voters[3].address, tokens: 125, type: "Neutral Agent" },
  ];

  const voterAddresses = sampleVoters.map(v => v.address);
  const voterTokens = sampleVoters.map(v => v.tokens);

  const tx = await daoContract.batchRegisterVoters(voterAddresses, voterTokens);
  await tx.wait();

  console.log("\n✅ Registered voters:");
  for (let i = 0; i < sampleVoters.length; i++) {
    console.log(`   ${sampleVoters[i].type}: ${sampleVoters[i].address} (${sampleVoters[i].tokens} tokens)`);
  }

  // Create sample proposals
  console.log("\n📋 Creating sample proposals...");

  const proposals = [
    {
      description: "Increase treasury allocation for development (Beneficial)",
      isBeneficial: true
    },
    {
      description: "Transfer 50% of funds to unknown wallet (Malicious)",
      isBeneficial: false
    },
    {
      description: "Implement quarterly transparency reports (Beneficial)",
      isBeneficial: true
    }
  ];

  for (const proposal of proposals) {
    const tx = await daoContract.createProposal(proposal.description, proposal.isBeneficial);
    await tx.wait();
    console.log(`   ✓ Created: ${proposal.description}`);
  }

  // Get total tokens and quorum
  const totalTokens = await daoContract.totalTokens();
  const quorum = await daoContract.getQuorumRequirement();
  
  console.log("\n📊 DAO Statistics:");
  console.log(`   Total Tokens: ${totalTokens}`);
  console.log(`   Quorum Required: ${quorum} tokens`);
  console.log(`   Proposal Count: ${await daoContract.proposalCount()}`);

  // Save contract info to frontend
  const contractInfo = {
    address: contractAddress,
    network: hre.network.name,
    chainId: hre.network.config.chainId,
    deployedAt: new Date().toISOString(),
    totalTokens: totalTokens.toString(),
    quorum: quorum.toString()
  };

  const frontendDir = path.join(__dirname, "../frontend/src");
  
  // Create frontend directory if it doesn't exist
  if (!fs.existsSync(frontendDir)) {
    fs.mkdirSync(frontendDir, { recursive: true });
  }

  // Save contract address and ABI
  fs.writeFileSync(
    path.join(frontendDir, "contractInfo.json"),
    JSON.stringify(contractInfo, null, 2)
  );

  // Copy ABI
  const artifactPath = path.join(__dirname, "../artifacts/contracts/DAOVotingSystem.sol/DAOVotingSystem.json");
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  
  fs.writeFileSync(
    path.join(frontendDir, "DAOVotingSystem.json"),
    JSON.stringify({ abi: artifact.abi }, null, 2)
  );

  console.log("\n📁 Contract info saved to frontend/src/");
  console.log("\n✅ Deployment complete!");
  console.log("\n📝 Next steps:");
  console.log("   1. Keep this terminal running (Hardhat node)");
  console.log("   2. Open a new terminal and run: cd frontend && npm install && npm run dev");
  console.log("   3. Connect MetaMask to localhost:8545");
  console.log("   4. Import one of the test accounts using the private key from Hardhat node");
  console.log("\n🎉 Happy voting!\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
