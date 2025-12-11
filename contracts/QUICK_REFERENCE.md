# Flash Loan Quick Reference Guide

## Contract Addresses

```solidity
// After deployment, update these addresses
FlashLoan: 0x... // Main flash loan contract
```

## Quick Start

### 1. Deploy Flash Loan Contract

```solidity
// Using Hardhat
const FlashLoan = await ethers.getContractFactory("FlashLoan");
const flashLoan = await FlashLoan.deploy();
await flashLoan.deployed();

// Using Foundry
forge create FlashLoan --private-key $PRIVATE_KEY
```

### 2. Fund the Contract

```solidity
// Transfer tokens to enable flash loans
await token.transfer(flashLoan.address, ethers.utils.parseEther("100000"));
```

### 3. Create Borrower Contract

```solidity
contract MyBorrower is IFlashLoanReceiver {
    function executeOperation(
        address token,
        uint256 amount,
        uint256 fee,
        address initiator,
        bytes calldata params
    ) external override returns (bool) {
        // Your logic here
        
        // Approve repayment
        IERC20(token).approve(msg.sender, amount + fee);
        return true;
    }
}
```

### 4. Execute Flash Loan

```solidity
// Call flash loan
await flashLoan.flashLoan(
    borrowerAddress,
    tokenAddress,
    amount,
    customParams
);
```

## Core Functions Reference

### flashLoan()

Executes a flash loan.

```solidity
function flashLoan(
    address receiver,     // Contract implementing IFlashLoanReceiver
    address token,        // ERC-20 token address
    uint256 amount,       // Amount to borrow
    bytes calldata params // Custom data for receiver
) external nonReentrant
```

**Reverts**:
- `InvalidReceiver`: receiver is address(0)
- `InvalidToken`: token is address(0)
- `InvalidAmount`: amount is 0
- `InsufficientContractBalance`: Not enough tokens
- `TransferFailed`: Token transfer failed
- `ExecutionFailed`: executeOperation returned false
- `FlashLoanNotRepaid`: Insufficient repayment
- `ReentrancyDetected`: Reentrancy attempt

### calculateFee()

Calculates the flash loan fee.

```solidity
function calculateFee(uint256 amount) public pure returns (uint256)
```

**Formula**: `fee = (amount * 9) / 10000`

**Examples**:
- 1,000 tokens → 0.9 fee
- 10,000 tokens → 9 fee
- 100,000 tokens → 90 fee

### availableBalance()

Returns available balance for a token.

```solidity
function availableBalance(address token) external view returns (uint256)
```

### withdrawFees()

Withdraws collected fees (owner only).

```solidity
function withdrawFees(
    address token,
    uint256 amount,
    address to
) external onlyOwner nonReentrant
```

### transferOwnership()

Transfers contract ownership (owner only).

```solidity
function transferOwnership(address newOwner) external onlyOwner
```

### getFeeRate()

Returns the fee rate configuration.

```solidity
function getFeeRate() external pure returns (
    uint256 feeRate,      // 9
    uint256 precision     // 10000
)
```

## Interface Reference

### IFlashLoanReceiver

Must be implemented by borrower contracts.

```solidity
interface IFlashLoanReceiver {
    function executeOperation(
        address token,
        uint256 amount,
        uint256 fee,
        address initiator,
        bytes calldata params
    ) external returns (bool);
}
```

**Implementation Requirements**:
1. Verify caller is flash loan contract
2. Execute your custom logic
3. Ensure you have amount + fee tokens
4. Approve flash loan contract for amount + fee
5. Return true

## Events Reference

### FlashLoanExecuted

Emitted when a flash loan completes successfully.

```solidity
event FlashLoanExecuted(
    address indexed receiver,
    address indexed token,
    uint256 amount,
    uint256 fee,
    address indexed initiator
)
```

### FeeCollected

Emitted when fees are collected.

```solidity
event FeeCollected(
    address indexed token,
    uint256 amount,
    uint256 timestamp
)
```

### FlashLoanFailed

Emitted when a flash loan fails.

```solidity
event FlashLoanFailed(
    address indexed receiver,
    address indexed token,
    uint256 amount,
    string reason
)
```

### OwnershipTransferred

Emitted when ownership changes.

```solidity
event OwnershipTransferred(
    address indexed previousOwner,
    address indexed newOwner
)
```

## Error Reference

```solidity
error InsufficientContractBalance();  // Not enough tokens in contract
error InvalidAmount();                // Amount is zero
error InvalidReceiver();              // Receiver is address(0)
error InvalidToken();                 // Token is address(0)
error FlashLoanNotRepaid();          // Loan not repaid in full
error ReentrancyDetected();          // Reentrancy attempt
error Unauthorized();                // Not owner
error TransferFailed();              // Token transfer failed
error ExecutionFailed();             // executeOperation returned false
```

## Common Patterns

### Pattern 1: Simple Flash Loan

```solidity
contract SimpleArbitrage is IFlashLoanReceiver {
    IFlashLoan public flashLoan;
    
    function executeOperation(
        address token,
        uint256 amount,
        uint256 fee,
        address initiator,
        bytes calldata params
    ) external override returns (bool) {
        require(msg.sender == address(flashLoan), "Unauthorized");
        
        // Your arbitrage logic
        
        // Ensure we have funds to repay
        uint256 totalDebt = amount + fee;
        require(IERC20(token).balanceOf(address(this)) >= totalDebt, "Insufficient balance");
        
        // Approve repayment
        IERC20(token).approve(address(flashLoan), totalDebt);
        
        return true;
    }
    
    function executeArbitrage(address token, uint256 amount) external {
        flashLoan.flashLoan(address(this), token, amount, "");
    }
}
```

### Pattern 2: Multi-Step Operation

```solidity
function executeOperation(
    address token,
    uint256 amount,
    uint256 fee,
    address initiator,
    bytes calldata params
) external override returns (bool) {
    // Step 1: Swap on DEX A
    uint256 tokensOut = swapOnDEXA(token, amount);
    
    // Step 2: Swap on DEX B
    uint256 finalTokens = swapOnDEXB(intermediateToken, tokensOut);
    
    // Step 3: Ensure profit
    uint256 totalDebt = amount + fee;
    require(finalTokens >= totalDebt, "Not profitable");
    
    // Step 4: Approve repayment
    IERC20(token).approve(msg.sender, totalDebt);
    
    return true;
}
```

### Pattern 3: Liquidation

```solidity
function executeOperation(
    address token,
    uint256 amount,
    uint256 fee,
    address initiator,
    bytes calldata params
) external override returns (bool) {
    // Decode liquidation target
    address borrower = abi.decode(params, (address));
    
    // Step 1: Liquidate position
    uint256 collateralReceived = lendingProtocol.liquidate(
        borrower,
        token,
        amount
    );
    
    // Step 2: Sell collateral
    uint256 tokensReceived = dex.sell(collateralToken, collateralReceived);
    
    // Step 3: Verify profit and repay
    uint256 totalDebt = amount + fee;
    require(tokensReceived >= totalDebt, "Not profitable");
    
    IERC20(token).approve(msg.sender, totalDebt);
    
    return true;
}
```

## Gas Costs (Approximate)

| Operation | Gas Cost |
|-----------|----------|
| Successful flash loan | ~150,000 |
| Failed validation (early) | ~25,000 |
| Failed repayment | ~100,000 |
| withdrawFees() | ~50,000 |
| calculateFee() | ~50 |

*Note: Actual costs vary based on token implementation and network conditions*

## Security Checklist

Before going live, ensure:

- [ ] Contract deployed on testnet first
- [ ] All tests passing (100% critical path coverage)
- [ ] Security audit completed
- [ ] Reentrancy protection verified
- [ ] Access controls tested
- [ ] Event emission verified
- [ ] Fee calculation verified
- [ ] Multi-token support tested
- [ ] Gas costs acceptable
- [ ] Emergency procedures documented
- [ ] Monitoring system in place
- [ ] Liquidity limits considered

## Common Issues and Solutions

### Issue 1: "FlashLoanNotRepaid" Error

**Cause**: Insufficient tokens returned to contract

**Solutions**:
- Ensure your logic generates enough tokens
- Check you're approving the correct amount (amount + fee)
- Verify no token transfer fees (some tokens have this)

### Issue 2: "ExecutionFailed" Error

**Cause**: executeOperation() returned false

**Solutions**:
- Add proper error handling in executeOperation()
- Ensure all operations succeed before returning
- Use require() statements for validation

### Issue 3: "ReentrancyDetected" Error

**Cause**: Attempting nested flash loans

**Solutions**:
- Avoid calling flashLoan() from within executeOperation()
- If needed, use separate transactions
- Consider batch flash loan feature (future)

### Issue 4: High Gas Costs

**Cause**: Complex operations in executeOperation()

**Solutions**:
- Optimize your logic
- Reduce external calls
- Use gas-efficient patterns
- Consider breaking into multiple steps

## Testing Commands

```bash
# Compile contracts (Hardhat)
npx hardhat compile

# Run tests (Hardhat)
npx hardhat test

# Deploy to testnet (Hardhat)
npx hardhat run scripts/deploy.js --network goerli

# Compile contracts (Foundry)
forge build

# Run tests (Foundry)
forge test

# Deploy to testnet (Foundry)
forge create FlashLoan --rpc-url $RPC_URL --private-key $PRIVATE_KEY

# Run gas report (Foundry)
forge test --gas-report
```

## Useful Resources

- [Contracts README](./README.md) - Full documentation
- [Testing Guide](./TESTING.md) - Comprehensive test scenarios
- [Architecture](./ARCHITECTURE.md) - System architecture details
- [Example Receiver](./examples/ExampleFlashLoanReceiver.sol) - Working example

## Support

For issues or questions:
1. Check the documentation
2. Review example implementations
3. Test on testnet first
4. Consult security best practices

## Version

- Solidity: ^0.8.20
- Fee Rate: 0.09%
- Last Updated: 2024
