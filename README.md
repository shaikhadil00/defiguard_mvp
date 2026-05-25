# DeFiGuard - MVP
This is a minimal MVP for the  DeFiGuard project.

A Hybrid AI-Powered Blockchain Fraud Detection System merges forensic rules with machine learning to track transactions, detect fraud patterns, and predict risks. It combines rule-based and AI scores, provides explainable trails, and generates law-enforcement-ready reports for transparent investigations.

The command for Run
npx hardhat node

npx hardhat run --network localhost scripts/deploy.js

npx hardhat run --network localhost scripts/interact.js

npx hardhat run --network localhost scripts/simulate.js

npx hardhat run scripts/detectPatterns.js

npx hardhat run scripts/exportData.js


Contents:
- contracts/: Solidity contract (DeFiGuard.sol)
- scripts/: Hardhat deploy script (deploy.js)
- backend/: Simple exchange connector + oracle (Node.js)
- ai/: synthetic transaction generator and IsolationForest baseline model
- infrastructure/: docker-compose for Redis + Neo4j (optional)

Quick start (recommended order):
1. Run a local Ethereum node (Hardhat) and deploy contract
   - cd contracts
   - npm install
   - npx hardhat node
   - in another terminal: npx hardhat run --network localhost scripts/deploy.js
   - copy deployed contract address and ABI to backend/ (see notes)

2. Start Redis (or use docker-compose)
   - docker-compose -f infrastructure/docker-compose.yml up -d redis

3. Start backend
   - cd backend
   - npm install
   - edit contract-config.json with privateKey and deployed contract address (or leave to skip on-chain anchoring)
   - node index.js

4. Generate synthetic transactions and post to webhook
   - cd ai/data_gen
   - python3 sim.py
   - for each tx in sim_txs.json: curl -X POST http://localhost:3001/webhook/tx -H "Content-Type: application/json" -d @tx.json

5. Run AI model (optional)
   - cd ai/models
   - python3 isolation_train.py
   - inspect wallet_scores.json

Notes:
- After deploying contracts, export ABI:
  npx hardhat compile
  the ABI will be in artifacts/contracts/DeFiGuard.sol/DeFiGuard.json - copy the abi to backend/DeFiGuard.abi.json
- For production, secure private keys in KMS and use multisig for contract owner.
