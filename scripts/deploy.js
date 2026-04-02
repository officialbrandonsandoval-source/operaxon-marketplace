const hre = require("hardhat");

async function main() {
  console.log("Deploying AgentEscrow contract...");

  const USDC_MUMBAI = "0xdC520f79A44090b6290FC1b5d0BbD7a4e6d6a73c";
  const ARBITRATOR = process.env.ARBITRATOR_WALLET || "0x0000000000000000000000000000000000000000";

  const AgentEscrow = await hre.ethers.getContractFactory("AgentEscrow");
  const contract = await AgentEscrow.deploy(USDC_MUMBAI, ARBITRATOR);

  await contract.deployed();

  console.log("✓ AgentEscrow deployed to:", contract.address);
  console.log("\nAdd to .env:");
  console.log(`ESCROW_CONTRACT_ADDRESS=${contract.address}`);

  // Save to file
  const fs = require('fs');
  const envContent = `ESCROW_CONTRACT_ADDRESS=${contract.address}\n`;
  fs.appendFileSync('.env', envContent);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
