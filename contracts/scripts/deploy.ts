import { ethers, network } from "hardhat";

async function main() {
  const { chainId } = await network.provider.getNetwork();

  // Safety guard: NEVER allow accidental Ethereum mainnet deployment.
  if (chainId === 1n) {
    throw new Error("ABORTED: Mainnet deployment is forbidden for this release. Use Sepolia (11155111).");
  }

  const [deployer] = await ethers.getSigners();
  if (!deployer) {
    throw new Error("No deployer signer available. Check DEPLOYER_PRIVATE_KEY in contracts/.env.");
  }

  const verifierAddress = process.env.VERIFIER_ADDRESS?.trim() || deployer.address;
  const treasuryAddress = process.env.TREASURY_ADDRESS?.trim() || deployer.address;

  console.log(`Deploying Give2Learn on network "${network.name}" (chainId: ${chainId})...`);
  console.log(`Admin address:    ${deployer.address}`);
  console.log(`Verifier address: ${verifierAddress}`);
  console.log(`Treasury address: ${treasuryAddress}`);

  const Give2Learn = await ethers.getContractFactory("Give2Learn");
  const contract = await Give2Learn.deploy(deployer.address, verifierAddress, treasuryAddress);
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  console.log(`Give2Learn deployed at: ${contractAddress}`);
  console.log("Next: Set VITE_CONTRACT_ADDRESS in frontend/.env (no private keys!).");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
