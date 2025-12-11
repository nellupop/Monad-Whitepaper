# Flash Loan Contract Deployment Guide

## Pre-Deployment Checklist

### 1. Code Review
- [ ] All contracts reviewed
- [ ] Security considerations addressed
- [ ] Gas optimizations implemented
- [ ] Documentation complete
- [ ] Test coverage > 95%

### 2. Testing
- [ ] Unit tests passing
- [ ] Integration tests passing
- [ ] Testnet deployment successful
- [ ] Edge cases tested
- [ ] Reentrancy protection verified

### 3. Security
- [ ] External audit completed (recommended)
- [ ] Access controls verified
- [ ] Input validation tested
- [ ] Event emission verified
- [ ] Error handling tested

### 4. Infrastructure
- [ ] RPC endpoint configured
- [ ] Wallet/keys secured
- [ ] Gas price strategy defined
- [ ] Monitoring tools ready
- [ ] Emergency procedures documented

## Deployment Steps

### Step 1: Environment Setup

#### Hardhat Setup

```bash
# Install dependencies
npm install --save-dev hardhat @nomiclabs/hardhat-ethers ethers

# Create hardhat.config.js
cat > hardhat.config.js << EOL
require("@nomiclabs/hardhat-ethers");

module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    hardhat: {},
    goerli: {
      url: process.env.GOERLI_RPC_URL,
      accounts: [process.env.PRIVATE_KEY]
    },
    mainnet: {
      url: process.env.MAINNET_RPC_URL,
      accounts: [process.env.PRIVATE_KEY]
    }
  }
};
EOL

# Create .env file
cat > .env << EOL
PRIVATE_KEY=your_private_key_here
GOERLI_RPC_URL=your_goerli_rpc_url
MAINNET_RPC_URL=your_mainnet_rpc_url
ETHERSCAN_API_KEY=your_etherscan_api_key
EOL
```

#### Foundry Setup

```bash
# Initialize foundry project (if not already)
forge init

# Create foundry.toml
cat > foundry.toml << EOL
[profile.default]
src = 'contracts'
out = 'out'
libs = ['lib']
solc_version = '0.8.20'
optimizer = true
optimizer_runs = 200

[rpc_endpoints]
goerli = "\${GOERLI_RPC_URL}"
mainnet = "\${MAINNET_RPC_URL}"

[etherscan]
goerli = { key = "\${ETHERSCAN_API_KEY}" }
mainnet = { key = "\${ETHERSCAN_API_KEY}" }
EOL
```

### Step 2: Compile Contracts

#### Hardhat

```bash
npx hardhat compile
```

#### Foundry

```bash
forge build
```

### Step 3: Deploy to Testnet

#### Hardhat Deployment Script

Create `scripts/deploy.js`:

```javascript
const hre = require("hardhat");

async function main() {
  console.log("Deploying FlashLoan contract...");

  // Get deployer
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log("Account balance:", (await deployer.getBalance()).toString());

  // Deploy FlashLoan
  const FlashLoan = await ethers.getContractFactory("FlashLoan");
  const flashLoan = await FlashLoan.deploy();
  await flashLoan.deployed();

  console.log("FlashLoan deployed to:", flashLoan.address);
  console.log("Owner:", await flashLoan.owner());
  console.log("Fee Rate:", await flashLoan.getFeeRate());

  // Wait for a few confirmations
  console.log("Waiting for confirmations...");
  await flashLoan.deployTransaction.wait(5);

  // Verify contract on Etherscan
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("Verifying contract on Etherscan...");
    try {
      await hre.run("verify:verify", {
        address: flashLoan.address,
        constructorArguments: [],
      });
      console.log("Contract verified!");
    } catch (error) {
      console.log("Verification failed:", error.message);
    }
  }

  console.log("\nDeployment Summary:");
  console.log("===================");
  console.log("Network:", hre.network.name);
  console.log("FlashLoan:", flashLoan.address);
  console.log("Owner:", await flashLoan.owner());
  console.log("Block:", flashLoan.deployTransaction.blockNumber);
  console.log("Gas Used:", flashLoan.deployTransaction.gasLimit.toString());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

Run deployment:

```bash
# Testnet (Goerli)
npx hardhat run scripts/deploy.js --network goerli

# Local testing
npx hardhat run scripts/deploy.js --network localhost
```

#### Foundry Deployment

```bash
# Testnet (Goerli)
forge create contracts/FlashLoan.sol:FlashLoan \
  --rpc-url $GOERLI_RPC_URL \
  --private-key $PRIVATE_KEY \
  --verify \
  --etherscan-api-key $ETHERSCAN_API_KEY

# With gas price control
forge create contracts/FlashLoan.sol:FlashLoan \
  --rpc-url $GOERLI_RPC_URL \
  --private-key $PRIVATE_KEY \
  --gas-price 20gwei \
  --verify
```

### Step 4: Post-Deployment Verification

#### Verify Contract State

```javascript
// Using ethers.js
const flashLoan = await ethers.getContractAt("FlashLoan", deployedAddress);

// Check owner
const owner = await flashLoan.owner();
console.log("Owner:", owner);

// Check fee rate
const [feeRate, precision] = await flashLoan.getFeeRate();
console.log("Fee Rate:", feeRate.toString(), "/", precision.toString());

// Check reentrancy status (should be 1)
// Note: This is private, but can be verified through testing
```

#### Verify on Block Explorer

1. Go to Etherscan (or relevant explorer)
2. Search for contract address
3. Verify:
   - Contract creation successful
   - Owner address correct
   - No initial balance (unless funded)
   - Source code verified

### Step 5: Initial Configuration

#### Fund Contract with Tokens

```javascript
// Using ethers.js
const token = await ethers.getContractAt("IERC20", tokenAddress);

// Transfer tokens to flash loan contract
const amount = ethers.utils.parseEther("100000"); // 100k tokens
const tx = await token.transfer(flashLoan.address, amount);
await tx.wait();

console.log("Funded contract with", amount.toString(), "tokens");

// Verify balance
const balance = await flashLoan.availableBalance(token.address);
console.log("Contract balance:", balance.toString());
```

```bash
# Using cast (Foundry)
cast send $TOKEN_ADDRESS \
  "transfer(address,uint256)" \
  $FLASHLOAN_ADDRESS \
  100000000000000000000000 \
  --rpc-url $RPC_URL \
  --private-key $PRIVATE_KEY
```

### Step 6: Mainnet Deployment

#### Additional Pre-Mainnet Checks

- [ ] All testnet testing complete
- [ ] Security audit completed
- [ ] Gas costs acceptable
- [ ] Emergency procedures ready
- [ ] Monitoring dashboard live
- [ ] Team notified and ready

#### Mainnet Deployment Process

```bash
# IMPORTANT: Use a hardware wallet or secure key management
# Consider using a multisig for owner address

# Deploy to mainnet
npx hardhat run scripts/deploy.js --network mainnet

# Or with Foundry
forge create contracts/FlashLoan.sol:FlashLoan \
  --rpc-url $MAINNET_RPC_URL \
  --ledger \  # Use hardware wallet
  --verify \
  --etherscan-api-key $ETHERSCAN_API_KEY
```

#### Mainnet Post-Deployment

1. **Verify Contract**
   ```bash
   npx hardhat verify --network mainnet CONTRACT_ADDRESS
   ```

2. **Transfer Ownership** (if using multisig)
   ```javascript
   await flashLoan.transferOwnership(MULTISIG_ADDRESS);
   ```

3. **Fund Contract**
   ```javascript
   // Start with smaller amounts
   await token.transfer(flashLoan.address, initialAmount);
   ```

4. **Test with Small Amount**
   ```javascript
   // Deploy test receiver
   // Execute small flash loan
   // Verify everything works
   ```

5. **Gradually Increase Liquidity**
   - Start with $10k
   - Monitor for 24 hours
   - Increase to $100k
   - Monitor for 1 week
   - Scale as needed

## Deployment Costs

### Gas Estimates

| Network | Deployment Cost | Verification |
|---------|----------------|--------------|
| Ethereum Mainnet | ~2,500,000 gas | Included |
| Goerli Testnet | ~2,500,000 gas | Included |
| Polygon | ~2,500,000 gas | Included |
| Arbitrum | ~2,500,000 gas | Included |
| Optimism | ~2,500,000 gas | Included |

**Example Costs** (Ethereum Mainnet):
- Gas Price: 30 gwei
- Total Cost: 2.5M * 30 gwei = 0.075 ETH (~$120 at $1,600 ETH)

## Post-Deployment Monitoring

### Set Up Monitoring

```javascript
// Listen for events
flashLoan.on("FlashLoanExecuted", (receiver, token, amount, fee, initiator, event) => {
  console.log("Flash Loan Executed:");
  console.log("  Receiver:", receiver);
  console.log("  Token:", token);
  console.log("  Amount:", amount.toString());
  console.log("  Fee:", fee.toString());
  console.log("  Initiator:", initiator);
  console.log("  Block:", event.blockNumber);
  
  // Send to monitoring service
  sendToMonitoring({
    type: "flash_loan_executed",
    data: { receiver, token, amount, fee, initiator },
    block: event.blockNumber
  });
});

flashLoan.on("FlashLoanFailed", (receiver, token, amount, reason, event) => {
  console.log("Flash Loan Failed:");
  console.log("  Reason:", reason);
  
  // Alert team
  sendAlert({
    severity: "medium",
    message: `Flash loan failed: ${reason}`,
    data: { receiver, token, amount }
  });
});
```

### Key Metrics to Monitor

1. **Operational Metrics**
   - Total flash loans executed
   - Total volume
   - Total fees collected
   - Success rate
   - Average loan size

2. **Security Metrics**
   - Failed repayment attempts
   - Unusual patterns
   - Large loans
   - Repeated failures

3. **Performance Metrics**
   - Gas consumption
   - Transaction time
   - Network congestion impact

## Emergency Procedures

### Emergency Contacts

```
Team Lead: [contact info]
Security Lead: [contact info]
Dev Team: [contact info]
Auditor: [contact info]
```

### Emergency Actions

#### 1. Suspicious Activity

```javascript
// If suspicious activity detected:
// 1. Monitor closely
// 2. Document behavior
// 3. Prepare to pause if needed (requires upgrade for pause feature)

// Current contract has no pause - consider upgrade if needed
```

#### 2. Bug Discovered

```javascript
// 1. Assess severity
// 2. If critical: deploy new version
// 3. Migrate liquidity
// 4. Update documentation
// 5. Notify users
```

#### 3. Drain Protocol (if needed)

```javascript
// Emergency fee withdrawal
const balance = await token.balanceOf(flashLoan.address);
await flashLoan.withdrawFees(token.address, balance, safeAddress);
```

## Upgrade Path

Since the contract is not upgradeable, to deploy new version:

1. Deploy new FlashLoan contract
2. Withdraw all tokens from old contract
3. Fund new contract
4. Update documentation/UI with new address
5. Deprecate old contract
6. Monitor both during transition

## Rollback Plan

If issues occur:

1. Stop funding the contract
2. Withdraw all liquidity
3. Deploy fixed version
4. Resume operations with new version

## Documentation Updates

After deployment, update:

- [ ] README.md with contract address
- [ ] QUICK_REFERENCE.md with deployment info
- [ ] Frontend/UI with new address
- [ ] API documentation
- [ ] User guides
- [ ] Deployment log

## Deployment Log Template

```markdown
# Deployment Log

## Network: [Mainnet/Goerli/etc]
## Date: [YYYY-MM-DD HH:MM:SS UTC]

### Contract Addresses
- FlashLoan: 0x...
- Deployer: 0x...

### Transaction Details
- Deploy Tx: 0x...
- Block Number: ...
- Gas Used: ...
- Gas Price: ...
- Total Cost: ...

### Initial Configuration
- Owner: 0x...
- Initial Funding: ...
- Fee Rate: 0.09%

### Verification
- [ ] Etherscan verified
- [ ] Owner correct
- [ ] Fee rate correct
- [ ] Events emitting
- [ ] Test flash loan successful

### Team
- Deployed by: [name]
- Reviewed by: [name]
- Approved by: [name]

### Notes
[Any additional notes or observations]
```

## Resources

- [Hardhat Documentation](https://hardhat.org/getting-started/)
- [Foundry Documentation](https://book.getfoundry.sh/)
- [Etherscan Verification](https://etherscan.io/verifyContract)
- [OpenZeppelin Security](https://docs.openzeppelin.com/contracts/4.x/api/security)

## Support

For deployment issues:
1. Check logs for errors
2. Verify gas settings
3. Confirm RPC endpoint
4. Check account balance
5. Review network status

## Next Steps After Deployment

1. [ ] Update all documentation with contract address
2. [ ] Set up monitoring and alerts
3. [ ] Perform initial test transactions
4. [ ] Begin gradual liquidity addition
5. [ ] Monitor for 48 hours before announcing
6. [ ] Create user guides and tutorials
7. [ ] Set up support channels
8. [ ] Plan marketing/announcement
