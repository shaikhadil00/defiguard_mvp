async function main() {
  // Get the contract factory for DeFiGuard
  const DeFiGuard = await ethers.getContractFactory("DeFiGuard");

  console.log("🚀 Deploying DeFiGuard...");

  // Deploy contract
  const defiGuard = await DeFiGuard.deploy();

  // Wait until deployment is done
  await defiGuard.deployed();

  console.log("✅ DeFiGuard deployed to:", defiGuard.address);
}

// Run the deployment script
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error during deployment:", error);
    process.exit(1);
  });
