const { ethers } = require("ethers");
require("dotenv").config();

// Connect to local Hardhat node
const provider = new ethers.providers.JsonRpcProvider("http://127.0.0.1:8545");
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

// ABI of DeFiGuard contract (simplified)
const abi = [
  "function setFlag(address _addr, bool _status) external",
  "function anchorEvidence(bytes32 _hash) external"
];

const contractAddress = process.env.CONTRACT_ADDRESS;
const contract = new ethers.Contract(contractAddress, abi, wallet);

// Example: anchor evidence
async function anchorExample() {
  const hash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("sample evidence"));
  const tx = await contract.anchorEvidence(hash);
  await tx.wait();
  console.log("Anchored evidence hash:", hash);
}

anchorExample().catch(console.error);
