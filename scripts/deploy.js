async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  const DeFiGuard = await ethers.getContractFactory("DeFiGuard");
  const instance = await DeFiGuard.deploy();
  await instance.deployed();

  console.log("DeFiGuard deployed to:", instance.address);
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error(error);
    process.exit(1);
  });
